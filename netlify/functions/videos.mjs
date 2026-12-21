import {blobStore,readCatalogue,refreshCatalogue,catalogueResults,enqueue,creatorReference} from '../../lib/catalogue.mjs';
import {youtube as yt,nextPacificReset} from '../../lib/youtube.mjs';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {TOPICS,DISCOVERY_EDITIONS,KODESH_EDITIONS,EDITION_COUNT,KODESH_TOPICS,CHANNEL_ID,SUBSCRIPTION_BATCH,validVideoIds,qualify,searchRelevant,topicOf} from '../../lib/core.mjs';
export const config={path:'/api/videos',rateLimit:{windowLimit:10,windowSize:60,aggregateBy:['ip','domain']}};
const ALLOWED_PARAMS=new Set(['mode','topic','q','language','filter','cursor','region','id','channel','v','edition']);
const CACHE='public, max-age=21600, durable';
const fail=(message,status=400,extra={})=>Response.json({error:message,...extra},{status,headers:{'Cache-Control':'no-store'}});
const success=(data,cache=true)=>Response.json(data,{headers:{'Cache-Control':'no-store',...(cache?{'Netlify-CDN-Cache-Control':CACHE,'Netlify-Vary':'query=mode|topic|q|language|filter|cursor|region|id|channel|v|edition'}:{})}});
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
export async function legacyHandler(req){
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
   if(creatorMode){
    const r=await yt('playlistItems',{part:'contentDetails',playlistId:s.playlist,maxResults:50,...(s.token?{pageToken:s.token}:{})});
    return {stream:s,ids:(r.items||[]).map(i=>i.contentDetails?.videoId).filter(Boolean),next:r.nextPageToken};
   }
   const lang=s.lang||language;
   const r=await yt('search',{part:'snippet',type:'video',q:s.query,maxResults:mode==='browse'?40:streams.length>1?25:50,safeSearch:'strict',videoEmbeddable:'true',videoSyndicated:'true',...(filter==='strict'?{videoCategoryId:'27'}:{}),...(lang!=='all'?{relevanceLanguage:lang==='he'?'he':'en'}:{}),...(region?{regionCode:region}:{}),...(s.token?{pageToken:s.token}:{})});
   return {stream:s,ids:(r.items||[]).map(i=>i.id?.videoId).filter(Boolean),next:r.nextPageToken};
  }));
  const pages=results.filter(x=>x.status==='fulfilled').map(x=>x.value),errors=results.filter(x=>x.status==='rejected');
  if(!pages.length)throw errors[0]?.reason||new Error('No search streams available.');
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
 }catch(e){return fail(e?.status?e.message:'Unable to fetch educational videos. Check Netlify logs or try again.',e?.status||502,{...(e.code?{code:e.code}:{}),...(e.resetAt?{resetAt:e.resetAt}:{})});}
}

// V7 uses the shared catalogue for ordinary browsing and searches. Only an
// explicitly requested live extension invokes search.list (one page per call).
const V7_CACHE='public, max-age=300, durable';
const shared=(data,cache=V7_CACHE)=>Response.json(data,{headers:{'Cache-Control':'no-store','Netlify-CDN-Cache-Control':cache,'Netlify-Vary':'query=mode|topic|q|language|filter|cursor|region|v|edition|collection'}});
const quotaError=resetAt=>fail('MindKind’s shared YouTube search quota has been reached. The educational catalogue is still available.',429,{code:'YOUTUBE_SEARCH_QUOTA',resetAt});
function v7Error(e){return fail(e.status?e.message:'The educational catalogue could not load. Please try again shortly.',e.status||502,{...(e.code?{code:e.code}:{}),...(e.resetAt?{resetAt:e.resetAt}:{})});}
export function createHandler({getStore=blobStore}={}){
 return async function handler(req){
  const url=new URL(req.url),p=url.searchParams,version=p.get('v')||'7',mode=p.get('mode')||'browse';
  if(!['5','6','7'].includes(version))return fail('Unsupported app version. Refresh the page.');
  if(!process.env.YOUTUBE_API_KEY)return fail('The site owner must configure YOUTUBE_API_KEY in Netlify.',503);
  if(mode==='suggest'){
   if(req.method!=='POST')return fail('POST required',405);
   if([...p.keys()].some(k=>!['mode','v'].includes(k))||p.getAll('mode').length!==1||p.getAll('v').length!==1)return fail('Invalid parameters.');
   try{
    const body=await req.text();if(body.length>1024)return fail('Invalid creator suggestion.');
    const ref=creatorReference(JSON.parse(body).creator);if(!ref)return fail('Enter a YouTube @handle or channel URL.');
    const store=await getStore(),accepted=await enqueue(store,[ref]);if(!accepted)return fail('Creator suggestions are busy. Try again later.',503);
    return success({accepted:true,message:'Your suggestion was received for automated catalogue checks. Only qualifying educational uploads can appear.'},false);
   }catch(e){return fail(e instanceof SyntaxError?'Invalid creator suggestion.':'Creator suggestions are temporarily unavailable.',e instanceof SyntaxError?400:503);}
  }
  if(req.method!=='GET')return fail('GET required',405);
  if(['manual','library','creator','subscriptions'].includes(mode)){
   url.searchParams.set('v','6');return legacyHandler(new Request(url,{method:'GET'}));
  }
  const fields=new Set([...ALLOWED_PARAMS,'collection']);
  for(const k of p.keys())if(!fields.has(k)||p.getAll(k).length!==1||['id','channel'].includes(k))return fail('Invalid request parameters.');
  if(!['browse','search','kodesh','live'].includes(mode))return fail('Unknown request.');
  const topic=p.get('topic')||'all',q=compact(p.get('q')),language=p.get('language')||'all',filter=p.get('filter')||'broad',region=p.get('region')||'',collection=p.get('collection')||'general',edition=Number(p.get('edition')||0);
  if(!['all','en','he'].includes(language)||!['strict','broad'].includes(filter)||!(region===''||/^[A-Z]{2}$/.test(region))||!Number.isInteger(edition)||edition<0||edition>=EDITION_COUNT)return fail('Invalid filters.');
  if(p.has('collection')&&mode!=='live'||!['general','kodesh'].includes(collection)||p.has('edition')&&(!['browse','kodesh'].includes(mode)||q||topic!=='all'))return fail('Invalid request.');
  if((mode==='kodesh'||mode==='live'&&collection==='kodesh')?!Object.hasOwn(KODESH_TOPICS,topic):topic!=='all'&&!Object.hasOwn(TOPICS,topic))return fail('Unknown subject.');
  if((mode==='search'||mode==='live'||q)&&(q.length<2||q.length>120)||mode==='browse'&&q)return fail('Enter a subject between 2 and 120 characters.');
  const scope=JSON.stringify([7,mode,topic,q,language,filter,region,edition,collection]);let cursor;
  try{cursor=readCursor(p.get('cursor'),scope);}catch{return fail('This results page expired. Start a new search.');}
  try{
   const store=await getStore();
   if(mode==='live'){
    const blocked=await store.get('search-quota',{type:'json'});if(blocked?.resetAt&&Date.parse(blocked.resetAt)>Date.now())return quotaError(blocked.resetAt);
    try{
     const query=collection==='kodesh'?q+' '+(language==='he'||/[\u0590-\u05ff]/.test(q)?'שיעור תורה':'Torah'):q;
     const r=await yt('search',{part:'snippet',type:'video',q:query,maxResults:50,safeSearch:'strict',videoEmbeddable:'true',videoSyndicated:'true',...(filter==='strict'?{videoCategoryId:'27'}:{}),...(language!=='all'?{relevanceLanguage:language}:{}),...(region?{regionCode:region}:{}),...(cursor?.streams?.[0]?.token?{pageToken:cursor.streams[0].token}:{})});
     const ids=(r.items||[]).map(x=>x.id?.videoId).filter(Boolean),found=await details(ids),videos=[];
     for(const id of [...new Set(ids)]){const item=found.get(id),v=qualify(item,{strict:filter==='strict',language,region});if(!v||collection==='kodesh'&&v.topic!=='torah'||!searchRelevant({...v,description:item.snippet?.description||''},q))continue;videos.push(v);}
     // Discover new creators only from results that pass the same filter. Do not
     // persist queries, visitor identities, manually pasted URLs or preferences.
     try{await enqueue(store,[...new Set(videos.map(v=>v.channelId))].slice(0,12));}catch(e){console.warn('Creator queue unavailable',e.code||'error');}
     return shared({videos,nextCursor:r.nextPageToken?signCursor({scope,streams:[{token:r.nextPageToken}],expires:Date.now()+6*3600000}):null,source:'live',partial:false},CACHE);
    }catch(e){if(e.code==='YOUTUBE_SEARCH_QUOTA'){const resetAt=e.resetAt||nextPacificReset();try{await store.setJSON('search-quota',{resetAt});}catch{}return quotaError(resetAt);}throw e;}
   }
   let cat=await readCatalogue(store);
   if(!cat.updatedAt||(!Object.keys(cat.channels).length&&Date.now()-cat.updatedAt>60000))cat=await refreshCatalogue(store,{limit:12});
   const page=cursor?.streams?.[0]?.page||0;
   if(!Number.isInteger(page)||page<0||page>100)return fail('Invalid catalogue page.');
   const result=catalogueResults(cat,{mode,topic,q,language,filter,region,edition,page});
   return shared({...result,source:'catalogue',warming:cat.seedOffset<12,nextCursor:result.hasMore?signCursor({scope,streams:[{page:page+1}],expires:Date.now()+6*3600000}):null,partial:false},result.channelCount?V7_CACHE:'public, max-age=15');
  }catch(e){return v7Error(e);}
 };
}
export default createHandler();
