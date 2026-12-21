import {createHmac,timingSafeEqual} from 'node:crypto';
import {TOPICS,DEFAULT_TOPICS,qualify,searchRelevant} from '../../lib/core.mjs';
export const config={path:'/api/videos',rateLimit:{windowLimit:10,windowSize:60,aggregateBy:['ip','domain']}};
const BASE='https://www.googleapis.com/youtube/v3/';
const ALLOWED_PARAMS=new Set(['mode','topic','q','language','filter','cursor','region','id']);
const CACHE='public, max-age=21600, durable';
const fail=(message,status=400)=>Response.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
const success=(data,cache=true)=>Response.json(data,{headers:{'Cache-Control':'no-store',...(cache?{'Netlify-CDN-Cache-Control':CACHE,'Netlify-Vary':'query=mode|topic|q|language|filter|cursor|region|id'}:{})}});
async function yt(path,params){
 const u=new URL(path,BASE);for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=='')u.searchParams.set(k,String(v));
 u.searchParams.set('key',process.env.YOUTUBE_API_KEY);
 const r=await fetch(u,{signal:AbortSignal.timeout(8500)});
 if(!r.ok){const b=await r.json().catch(()=>({}));const reasons=b.error?.errors?.map(x=>x.reason)||[];
  if(r.status===429||reasons.some(x=>/quota|rateLimit/i.test(x))){const e=new Error('YouTube’s shared search quota is temporarily exhausted. Try again later.');e.status=429;throw e;}
  const e=new Error(r.status===403?'YouTube API access was denied. Check the project’s API key and API restrictions.':'YouTube is temporarily unavailable. Please try again.');e.status=502;throw e;
 }return r.json();
}
const compact=(str)=>String(str||'').normalize('NFKC').trim().replace(/\s+/g,' ');
function signCursor(data){const payload=Buffer.from(JSON.stringify(data)).toString('base64url');const sig=createHmac('sha256',process.env.YOUTUBE_API_KEY).update(payload).digest('base64url');return payload+'.'+sig;}
function readCursor(token,scope){
 if(!token)return null;if(token.length>4000||!/^[\w-]+\.[\w-]+$/.test(token))throw new Error('Invalid cursor');
 const [payload,sig]=token.split('.');const mac=createHmac('sha256',process.env.YOUTUBE_API_KEY).update(payload).digest('base64url');
 if(sig.length!==mac.length||!timingSafeEqual(Buffer.from(sig),Buffer.from(mac)))throw new Error('Invalid cursor');
 const data=JSON.parse(Buffer.from(payload,'base64url').toString());if(data.scope!==scope||Date.now()>data.expires||!Array.isArray(data.streams)||data.streams.length>6)throw new Error('Expired cursor');
 return data;
}
async function details(ids){const out=[];const unique=[...new Set(ids)];await Promise.all(Array.from({length:Math.ceil(unique.length/50)},async(_,i)=>{const r=await yt('videos',{part:'snippet,contentDetails,status',id:unique.slice(i*50,i*50+50).join(',')});out.push(...(r.items||[]));}));return new Map(out.map(v=>[v.id,v]));}
function browseQuery(topic,language){const t=TOPICS[topic];return language==='he'?t.he:t.query;}
export default async function handler(req){
 if(req.method!=='GET')return fail('GET required',405);
 if(!process.env.YOUTUBE_API_KEY)return fail('The site owner must configure YOUTUBE_API_KEY in Netlify.',503);
 const u=new URL(req.url);for(const k of u.searchParams.keys())if(!ALLOWED_PARAMS.has(k)||u.searchParams.getAll(k).length!==1)return fail('Invalid request parameters.');
 const mode=u.searchParams.get('mode')||'browse';
 if((mode==='manual'&&[...u.searchParams.keys()].some(k=>!['mode','id'].includes(k)))||(mode!=='manual'&&u.searchParams.has('id'))||(mode==='browse'&&u.searchParams.has('q')))return fail('Invalid request parameters.');
 const language=u.searchParams.get('language')||'all',filter=u.searchParams.get('filter')||'broad',region=u.searchParams.get('region')||'';
 if(!['all','en','he'].includes(language)||!['strict','broad'].includes(filter)||!(region===''||/^[A-Z]{2}$/.test(region)))return fail('Invalid filters.');
 if(!['browse','search','manual'].includes(mode))return fail('Unknown request.');
 try{
  if(mode==='manual'){
   const id=u.searchParams.get('id')||'';if(!/^[\w-]{11}$/.test(id))return fail('Invalid video link.');
   const v=(await details([id])).get(id);if(!v||!['public','unlisted'].includes(v.status?.privacyStatus)||v.status?.embeddable!==true)return fail('This video is private, unavailable, or does not allow embedded playback.',422);
   return success({video:{id,title:v.snippet?.title||'Your selected video',madeForKids:v.status?.madeForKids===true}},false);
  }
  const topic=u.searchParams.get('topic')||'all',q=compact(u.searchParams.get('q'));
  if(mode==='browse'&&topic!=='all'&&!Object.hasOwn(TOPICS,topic))return fail('Unknown subject.');
  if(mode==='search'&&(q.length<2||q.length>120))return fail('Enter a subject between 2 and 120 characters.');
  const scope=JSON.stringify([mode,topic,q,language,filter,region]);let cursor;
  try{cursor=readCursor(u.searchParams.get('cursor'),scope);}catch{return fail('This results page expired. Start a new search.');}
  const streams=cursor?cursor.streams:mode==='search'?[{topic:'other',query:q}]: (topic==='all'?DEFAULT_TOPICS:[topic]).map(t=>({topic:t,query:browseQuery(t,language)}));
  // One YouTube search per stream/page, not a search for each approved channel.
  const results=await Promise.allSettled(streams.map(async s=>{
   const r=await yt('search',{part:'snippet',type:'video',q:s.query,maxResults:streams.length>1?25:50,safeSearch:'strict',videoEmbeddable:'true',videoSyndicated:'true',...(filter==='strict'?{videoCategoryId:'27'}:{}),...(language!=='all'?{relevanceLanguage:language==='he'?'he':'en'}:{}),...(region?{regionCode:region}:{}),...(s.token?{pageToken:s.token}:{})});
   return {stream:s,ids:(r.items||[]).map(i=>i.id?.videoId).filter(Boolean),next:r.nextPageToken};
  }));
  const pages=results.filter(x=>x.status==='fulfilled').map(x=>x.value),errors=results.filter(x=>x.status==='rejected');
  if(!pages.length)throw errors[0]?.reason||new Error('No search streams available.');
  const all=await details(pages.flatMap(p=>p.ids));
  const seen=new Set(),videos=[];
  // Round robin interleaves subjects in the general discovery feed.
  const max=Math.max(0,...pages.map(p=>p.ids.length));
  for(let i=0;i<max;i++)for(const p of pages){const id=p.ids[i];if(!id||seen.has(id))continue;seen.add(id);const v=qualify(all.get(id),{strict:filter==='strict',language,region,fallback:p.stream.topic});if(v&&(mode!=='search'||searchRelevant({...v,description:all.get(id)?.snippet?.description||v.description},q)))videos.push(v);}
  const nextStreams=pages.filter(p=>p.next).map(p=>({...p.stream,token:p.next}));
  return success({videos,nextCursor:nextStreams.length?signCursor({scope,streams:nextStreams,expires:Date.now()+23*3600000}):null,partial:errors.length>0},!errors.length);
 }catch(e){return fail(e?.status?e.message:'Unable to fetch educational videos. Check Netlify logs or try again.',e?.status||502);}
}
