import {timingSafeEqual} from 'node:crypto';
import {SOURCES,TOPICS,qualify,select,searchSources,queryMatch} from '../../lib/core.mjs';
const reply=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const chunks=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
async function yt(path,params){
  const url=new URL('https://www.googleapis.com/youtube/v3/'+path);for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));url.searchParams.set('key',process.env.YOUTUBE_API_KEY);
  const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok){if(r.status===403||r.status===429)throw new Error('YouTube API denied the request or quota was reached. Check your Google Cloud API settings.');throw new Error('YouTube API request failed ('+r.status+').');}return r.json();
}
async function details(ids){const batches=await Promise.all(chunks([...new Set(ids)],50).map(id=>yt('videos',{part:'snippet,contentDetails,status',id:id.join(',')})));return batches.flatMap(b=>b.items||[]);}
function cleanProfile(raw={}){
  const p={};p.interests=Object.fromEntries(Object.keys(TOPICS).map(t=>[t,Math.max(0,Math.min(3,Number(raw.interests?.[t]??2)||0))]));
  p.learning=Object.fromEntries(Object.keys(TOPICS).map(t=>[t,Math.max(-1.25,Math.min(1.25,Number(raw.learning?.[t]||0)||0))]));
  p.channelLearning=Object.fromEntries(SOURCES.map(c=>[c.id,Math.max(-.6,Math.min(.6,Number(raw.channelLearning?.[c.id]||0)||0))]));
  p.blockedChannels=Array.isArray(raw.blockedChannels)?raw.blockedChannels.filter(x=>SOURCES.some(c=>c.id===x)):[];
  p.seen=Array.isArray(raw.seen)?raw.seen.filter(x=>typeof x==='string'&&/^[\w-]{11}$/.test(x)).slice(-500):[];
  for(const k of ['level','format','discovery'])p[k]=String(raw[k]||'').slice(0,25);
  for(const [k,def,max] of [['maxMinutes',90,180],['preferredMinutes',30,180],['dailyMinutes',120,300]])p[k]=Math.max(5,Math.min(max,Number(raw[k])||def));
  p.exclude=String(raw.exclude||'').slice(0,300);p.institutionsOnly=raw.institutionsOnly===true;return p;
}
export default async function handler(req){
  if(req.method!=='POST')return reply({error:'POST required'},405);
  if(!process.env.YOUTUBE_API_KEY||!process.env.PLAYER_PASSWORD)return reply({error:'Setup required: add YOUTUBE_API_KEY and PLAYER_PASSWORD in Netlify.'},503);
  const supplied=Buffer.from(req.headers.get('x-player-password')||'');const expected=Buffer.from(process.env.PLAYER_PASSWORD);if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return reply({error:'Incorrect personal access password.'},401);
  try{
    const bodyText=await req.text();if(bodyText.length>25000)return reply({error:'Request too large'},413);const b=JSON.parse(bodyText);const p=cleanProfile(b.profile);const region=/^[A-Z]{2}$/.test(b.region||'')?b.region:'';
    if(b.mode==='link'){
      if(!/^[\w-]{11}$/.test(b.id||''))return reply({error:'Invalid video ID'},400);
      const [raw]=await details([b.id]);const v=raw&&qualify(raw,p,region);return v?reply({videos:[v]}):reply({error:'This video does not meet the strict educational-source, topic, or duration rules.'},422);
    }
    const seed=/^\d{4}-\d{2}-\d{2}$/.test(b.day||'')?b.day:new Date().toISOString().slice(0,10);
    let ids=[],query='';
    if(b.mode==='topic'){
      query=String(b.query||'').trim().slice(0,120);if(query.length<3)return reply({error:'Enter a specific subject.'},400);
      const sources=searchSources(query,p);const results=await Promise.all(sources.map(c=>yt('search',{part:'snippet',type:'video',channelId:c.id,q:query,maxResults:12,videoEmbeddable:'true',videoSyndicated:'true',relevanceLanguage:'en',...(region?{regionCode:region}:{})})));
      ids=results.flatMap(r=>(r.items||[]).map(x=>x.id.videoId).filter(Boolean));
      // A deliberate subject request may temporarily override a zero interest, not source safety or excluded keywords.
      for(const k of Object.keys(p.interests))p.interests[k]=Math.max(1,p.interests[k]);
    } else if(b.mode==='daily'){
      const sources=SOURCES.filter(c=>(!p.institutionsOnly||c.type==='institution')&&!p.blockedChannels.includes(c.id));
      if(sources.length){const channels=await yt('channels',{part:'contentDetails',id:sources.map(c=>c.id).join(',')});const playlists=(channels.items||[]).map(c=>c.contentDetails?.relatedPlaylists?.uploads).filter(Boolean);
      const pages=await Promise.all(playlists.map(playlistId=>yt('playlistItems',{part:'contentDetails',playlistId,maxResults:40})));ids=pages.flatMap(r=>(r.items||[]).map(i=>i.contentDetails?.videoId).filter(Boolean));
      // Every third day also draw from the next archive page.
      if(Number(seed.slice(-2))%3===0){const archive=await Promise.all(pages.map((r,i)=>r.nextPageToken?yt('playlistItems',{part:'contentDetails',playlistId:playlists[i],maxResults:40,pageToken:r.nextPageToken}):Promise.resolve({items:[]})));ids.push(...archive.flatMap(r=>(r.items||[]).map(i=>i.contentDetails?.videoId).filter(Boolean)));}}
    }else return reply({error:'Unknown mode'},400);
    let videos=(await details(ids)).map(v=>qualify(v,p,region)).filter(Boolean);
    if(query)videos=videos.filter(v=>queryMatch(v,query));
    return reply({videos:select(videos,p,seed+query,5,!query),eligibleCount:videos.length});
  }catch(e){return reply({error:e instanceof SyntaxError?'Invalid request.':(e.message?.startsWith('YouTube API')?e.message:'Could not retrieve videos. Try again later.')},502);}
}
