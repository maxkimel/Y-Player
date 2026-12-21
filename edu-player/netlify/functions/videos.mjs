import {createHmac,timingSafeEqual} from 'node:crypto';
import {TOPICS,KNOWN,DISCOVERY_EDITIONS,KODESH_EDITIONS,EDITION_COUNT,KODESH_TOPICS,CHANNEL_ID,SUBSCRIPTION_BATCH,validVideoIds,qualify,searchRelevant,topicOf} from '../../lib/core.mjs';
export const config={path:'/api/videos',rateLimit:{windowLimit:10,windowSize:60,aggregateBy:['ip','domain']}};
const BASE='https://www.googleapis.com/youtube/v3/';
const ALLOWED_PARAMS=new Set(['mode','topic','q','language','filter','cursor','region','id','channel','v','edition']);
const CACHE='public, max-age=21600, durable';
const QUOTA_CACHE='public, max-age=120, durable';
const fail=(message,status=400)=>Response.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
const success=(data,cache=true)=>Response.json(data,{headers:{'Cache-Control':'no-store',...(cache?{'Netlify-CDN-Cache-Control':data.quotaLimited?QUOTA_CACHE:CACHE,'Netlify-Vary':'query=mode|topic|q|language|filter|cursor|region|id|channel|v|edition'}:{})}});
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
async function details(ids){
 const out=[],unique=[...new Set(ids.filter(id=>/^[\w-]{11}$/.test(id||'')))];
 await Promise.all(Array.from({length:Math.ceil(unique.length/50)},async(_,i)=>{const r=await yt('videos',{part:'snippet,contentDetails,status',id:unique.slice(i*50,i*50+50).join(',')});out.push(...(r.items||[]));}));
 return new Map(out.map(v=>[v.id,v]));
}
function browseQuery(topic,language){const t=TOPICS[topic];return language==='he'?t.he:t.query;}
function kodeshStreams(topic,q,language,edition){
 const t=KODESH_TOPICS[topic==='all'&&!q?KODESH_EDITIONS[edition]:topic];
 const langs=language==='all'?['en','he']:[language];
 return langs.map(lang=>({topic:'torah',lang,query:q?(q+' '+(lang==='he'?'שיעור תורה':'Torah shiur')):t[lang]}));
}
async function uploadStreams(channels){
 const r=await yt('channels',{part:'snippet,contentDetails',id:channels.join(','),maxResults:50});
 const streams=[],creators=[];
 for(const id of channels){
  const c=(r.items||[]).find(x=>x.id===id),playlist=c?.contentDetails?.relatedPlaylists?.uploads;
  if(!playlist||!/^[\w-]{10,100}$/.test(playlist))continue;
  streams.push({channel:id,playlist,topic:'other'});creators.push({id,name:(c.snippet?.title||'YouTube creator').slice(0,150)});
 }
 return {streams,creators};
}
async function uploadPage(stream,maxResults){
 const page=await yt('playlistItems',{part:'contentDetails',playlistId:stream.playlist,maxResults,...(stream.token?{pageToken:stream.token}:{})});
 return {stream,ids:(page.items||[]).map(item=>item.contentDetails?.videoId).filter(Boolean),next:page.nextPageToken};
}
async function limitedDiscovery({topic,q,strict,language,region}){
 const {streams}=await uploadStreams(Object.keys(KNOWN));
 const settled=await Promise.allSettled(streams.map(stream=>uploadPage(stream,20)));
 const pages=settled.filter(page=>page.status==='fulfilled').map(page=>page.value);
 if(!pages.length)return null;
 const metadata=await details(pages.flatMap(page=>page.ids));
 const results=new Map();
 for(const {stream,ids} of pages)for(const id of ids){
  const item=metadata.get(id);
  if(item?.snippet?.channelId!==stream.channel)continue;
  const video=qualify(item,{strict,language,region});
  if(!video||(topic!=='all'&&video.topic!==topic)||(q&&!searchRelevant({...video,description:item.snippet.description||video.description},q)))continue;
  results.set(id,video);
 }
 return success({videos:[...results.values()].sort((first,second)=>second.published.localeCompare(first.published)),nextCursor:null,partial:false,quotaLimited:true});
}
export default async function handler(req){
 if(req.method!=='GET')return fail('GET required',405);
 if(!process.env.YOUTUBE_API_KEY)return fail('The site owner must configure YOUTUBE_API_KEY in Netlify.',503);
 const u=new URL(req.url);for(const k of u.searchParams.keys())if(!ALLOWED_PARAMS.has(k)||u.searchParams.getAll(k).length!==1)return fail('Invalid request parameters.');
 const mode=u.searchParams.get('mode')||'browse',version=u.searchParams.get('v')||'6',channel=u.searchParams.get('channel')||'';
 if(version!=='6'&&version!=='5')return fail('Unsupported app version. Refresh the page.');
 const creatorMode=mode==='creator'||mode==='subscriptions';
 const language=u.searchParams.get('language')||'all',filter=u.searchParams.get('filter')||'broad',region=u.searchParams.get('region')||'';
 if(!['all','en','he'].includes(language)||!['strict','broad'].includes(filter)||!(region===''||/^[A-Z]{2}$/.test(region)))return fail('Invalid filters.');
 if(!['browse','search','manual','kodesh','creator','subscriptions','library'].includes(mode))return fail('Unknown request.');
 if((['manual','library'].includes(mode)&&[...u.searchParams.keys()].some(k=>!['mode','id','v'].includes(k)))||(!['manual','library'].includes(mode)&&u.searchParams.has('id'))||(!creatorMode&&u.searchParams.has('channel'))||((mode==='browse'||creatorMode)&&u.searchParams.has('q')))return fail('Invalid request parameters.');
 const channels=channel.split(',').filter(Boolean);
 if(creatorMode&&(!channels.length||channels.length>SUBSCRIPTION_BATCH||new Set(channels).size!==channels.length||channels.some(c=>!CHANNEL_ID.test(c))||(mode==='creator'&&channels.length!==1)))return fail('Invalid creator.');
 const topic=u.searchParams.get('topic')||'all',q=compact(u.searchParams.get('q'));
 const editionValue=u.searchParams.get('edition'),edition=editionValue===null?0:Number(editionValue);
 if(editionValue!==null&&(!/^[0-3]$/.test(editionValue)||!Number.isInteger(edition)||edition>=EDITION_COUNT||!['browse','kodesh'].includes(mode)||topic!=='all'||q))return fail('Invalid discovery edition.');
 if(creatorMode&&topic!=='all')return fail('Invalid creator request.');
 try{
  if(mode==='library'){
   const ids=(u.searchParams.get('id')||'').split(',');
   if(!ids.length||ids.length>50||validVideoIds(ids,50).length!==ids.length)return fail('Invalid saved video IDs.');
   const found=await details(ids),videos=[],unavailable=[];
   for(const id of ids){const v=qualify(found.get(id));if(v)videos.push(v);else unavailable.push(id);}
   return success({videos,unavailable,nextCursor:null,partial:false},false);
  }
  if(mode==='manual'){
   const id=u.searchParams.get('id')||'';if(!/^[\w-]{11}$/.test(id))return fail('Invalid video link.');
   const v=(await details([id])).get(id);if(!v||!['public','unlisted'].includes(v.status?.privacyStatus)||v.status?.embeddable!==true)return fail('This video is private, unavailable, or does not allow embedded playback.',422);
   return success({video:{id,title:v.snippet?.title||'Your selected video',published:v.snippet?.publishedAt||'',madeForKids:v.status?.madeForKids===true}},false);
  }
  if(mode==='browse'&&topic!=='all'&&!Object.hasOwn(TOPICS,topic))return fail('Unknown subject.');
  if(mode==='kodesh'&&!Object.hasOwn(KODESH_TOPICS,topic))return fail('Unknown Kodesh subject.');
  if((mode==='search'||(mode==='kodesh'&&q))&&(q.length<2||q.length>120))return fail('Enter a subject between 2 and 120 characters.');
  const scope=JSON.stringify([6,mode,topic,q,language,filter,region,channels,edition]);let cursor;
  try{cursor=readCursor(u.searchParams.get('cursor'),scope);}catch{return fail('This results page expired. Start a new search.');}
  let streams,creators=[];
  if(cursor)streams=cursor.streams;
  else if(creatorMode){const uploads=await uploadStreams(channels);streams=uploads.streams;creators=uploads.creators;if(!streams.length)return success({videos:[],creators,nextCursor:null,partial:false},mode!=='subscriptions');}
  else if(mode==='kodesh')streams=kodeshStreams(topic,q,language,edition);
  else if(mode==='search')streams=[{topic:'other',query:q}];
  else streams=(topic==='all'?DISCOVERY_EDITIONS[edition]:[topic]).map(t=>({topic:t,query:browseQuery(t,language)}));
  const results=await Promise.allSettled(streams.map(async s=>{
   if(creatorMode)return uploadPage(s,50);
   const lang=s.lang||language;
   const r=await yt('search',{part:'snippet',type:'video',q:s.query,maxResults:mode==='browse'?40:streams.length>1?25:50,safeSearch:'strict',videoEmbeddable:'true',videoSyndicated:'true',...(filter==='strict'?{videoCategoryId:'27'}:{}),...(lang!=='all'?{relevanceLanguage:lang==='he'?'he':'en'}:{}),...(region?{regionCode:region}:{}),...(s.token?{pageToken:s.token}:{})});
   return {stream:s,ids:(r.items||[]).map(i=>i.id?.videoId).filter(Boolean),next:r.nextPageToken};
  }));
  const pages=results.filter(x=>x.status==='fulfilled').map(x=>x.value),errors=results.filter(x=>x.status==='rejected');
  if(!pages.length){
   const quotaError=errors.find(error=>error.reason?.status===429);
   if(!cursor&&quotaError&&(mode==='browse'||mode==='search')){
    const limited=await limitedDiscovery({topic:mode==='search'?'all':topic,q,strict:filter==='strict',language,region}).catch(()=>null);
    if(limited)return limited;
   }
   throw (quotaError||errors[0])?.reason||new Error('No search streams available.');
  }
  const all=await details(pages.flatMap(p=>p.ids));
  const seen=new Set(),videos=[];
  const max=Math.max(0,...pages.map(p=>p.ids.length));
  for(let i=0;i<max;i++)for(const p of pages){
   const id=p.ids[i],item=all.get(id);if(!id||seen.has(id))continue;
   if(creatorMode&&item?.snippet?.channelId!==p.stream.channel)continue;
   const v=qualify(item,{strict:filter==='strict',language:p.stream.lang||language,region,fallback:mode==='kodesh'?'other':p.stream.topic});
   if(!v)continue;
   if(mode==='kodesh'&&topicOf(item.snippet.title,item.snippet.description,'other')!=='torah')continue;
   if((mode==='search'||(mode==='kodesh'&&q))&&!searchRelevant({...v,description:item.snippet.description||v.description},q))continue;
   seen.add(id);videos.push(v);
  }
  if(creatorMode)videos.sort((a,b)=>String(b.published).localeCompare(String(a.published)));
  const nextStreams=pages.filter(p=>p.next).map(p=>({...p.stream,token:p.next}));
  return success({videos,creators,nextCursor:nextStreams.length?signCursor({scope,streams:nextStreams,expires:Date.now()+23*3600000}):null,partial:errors.length>0},!errors.length&&mode!=='subscriptions');
 }catch(e){return fail(e?.status?e.message:'Unable to fetch educational videos. Check Netlify logs or try again.',e?.status||502);}
}
