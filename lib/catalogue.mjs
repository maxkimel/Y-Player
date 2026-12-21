import {CHANNEL_ID,qualify,searchRelevant,TOPICS,KODESH_TOPICS} from './core.mjs';
import {SEEDS} from './seeds.mjs';
import {youtube} from './youtube.mjs';
const DAY=86400000,MAX_CHANNELS=500,MAX_AGE=7*DAY,MAX_PENDING=150,PER_CHANNEL=24;
const KEY='catalogue-v7',QUEUE='pending-creators',LOCK='refresh-lease';
const empty=()=>({schema:1,updatedAt:0,seedOffset:0,channels:{},unresolved:[]});
export async function blobStore(){const {getStore}=await import('@netlify/blobs');return getStore({name:'mindkind-v7',consistency:'strong'});}
export const readCatalogue=async store=>(await store.get(KEY,{type:'json'}))||empty();
const readQueue=async store=>(await store.get(QUEUE,{type:'json'}))||[];
export function creatorReference(input){
 const s=String(input||'').trim();
 if(CHANNEL_ID.test(s))return s;
 if(/^@[\p{L}\p{N}_.-]{3,30}$/u.test(s))return s;
 try{const u=new URL(s);if(!['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)||u.protocol!=='https:')return null;
 const p=decodeURIComponent(u.pathname).replace(/\/$/,'');return p.startsWith('/channel/')?creatorReference(p.slice(9)):p.startsWith('/@')?creatorReference(p.slice(1)):null;}catch{return null;}
}
async function mutate(store,key,fn){
 for(let i=0;i<5;i++){const old=await store.getWithMetadata(key,{type:'json'});const value=fn(old?.data);if(value===null)return false;const res=await store.setJSON(key,value,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});if(res.modified)return true;}
 return false;
}
export async function enqueue(store,refs,catalogue){
 const cat=catalogue||await readCatalogue(store),known=new Set(Object.keys(cat.channels));
 const knownRefs=new Set(Object.values(cat.channels).map(c=>String(c.ref||'').toLowerCase()));
 const clean=[...new Set(refs.map(creatorReference).filter(Boolean))].filter(ref=>!known.has(ref)&&!knownRefs.has(ref.toLowerCase()));
 if(!clean.length)return true;
 let full=false;const changed=await mutate(store,QUEUE,old=>{const pending=(old||[]).filter(p=>p.at>Date.now()-14*DAY),keys=new Set(pending.map(p=>p.ref.toLowerCase()));for(const ref of clean)if(!keys.has(ref.toLowerCase())){if(pending.length>=MAX_PENDING){full=true;continue;}pending.push({ref,at:Date.now()});keys.add(ref.toLowerCase());}return pending;});return changed&&!full;
}
async function lease(store,now){
 let won=false;
 for(let i=0;i<3;i++){const prior=await store.getWithMetadata(LOCK,{type:'json'});if(prior?.data?.until>now)return false;const r=await store.setJSON(LOCK,{until:now+60000},prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true});if(r.modified){won=true;break;}}
 return won;
}
async function resolve(api,entry){
 const query=CHANNEL_ID.test(entry.ref)?{id:entry.ref}:{forHandle:entry.ref};
 let r;try{r=await api('channels',{part:'snippet,contentDetails',...query});}catch(e){if([400,404].includes(e.upstreamStatus))return null;throw e;}const c=r.items?.[0];
 if(!c||!CHANNEL_ID.test(c.id)||!c.contentDetails?.relatedPlaylists?.uploads)return null;
 return {id:c.id,name:c.snippet?.title||'YouTube creator',playlist:c.contentDetails.relatedPlaylists.uploads,topic:entry.topic||'other',ref:entry.ref};
}
async function uploads(api,c,now){
 const p=await api('playlistItems',{part:'contentDetails',playlistId:c.playlist,maxResults:PER_CHANNEL});
 const ids=(p.items||[]).map(x=>x.contentDetails?.videoId).filter(id=>/^[\w-]{11}$/.test(id||''));
 if(!ids.length)return {...c,updatedAt:now,videos:[]};
 const d=await api('videos',{part:'snippet,contentDetails,status',id:[...new Set(ids)].join(',')});
 const videos=[];
 for(const item of d.items||[]){if(item.snippet?.channelId!==c.id)continue;const v=qualify(item,{fallback:c.topic==='torah'?'other':c.topic});if(!v)continue;
  // Torah creators do not automatically tag unrelated uploads as Torah.
  videos.push({...v,description:String(item.snippet?.description||'').slice(0,1200),regionRestriction:item.contentDetails?.regionRestriction||null});
 }
 return {...c,updatedAt:now,videos};
}
export async function refreshCatalogue(store,{api=youtube,now=Date.now(),limit=12}={}){
 const cat=await readCatalogue(store);
 if(!await lease(store,now))return cat;
 try{
  const pending=await readQueue(store),jobs=[],seedCount=Math.min(limit, Math.max(0,SEEDS.length-cat.seedOffset));
  // Reserve up to a third for discovered creators after the initial bootstrap.
  const newSeedCount=pending.length&&cat.seedOffset>0?Math.min(seedCount,Math.ceil(limit*2/3)):seedCount;
  const seeds=SEEDS.slice(cat.seedOffset,cat.seedOffset+newSeedCount);
  jobs.push(...seeds.map(e=>({...e,seed:true})));
  const freshPending=pending.filter(p=>p.at>now-14*DAY&&!cat.channels[p.ref]).slice(0,Math.min(4,limit-jobs.length));
  jobs.push(...freshPending.map(p=>({ref:p.ref,topic:'other',queued:true})));
  const selected=new Set(jobs.map(j=>j.ref));
  const existing=Object.values(cat.channels).filter(c=>!selected.has(c.id)).sort((a,b)=>a.updatedAt-b.updatedAt).filter(c=>c.updatedAt<now-6*3600000);
  jobs.push(...existing.slice(0,limit-jobs.length).map(c=>({ref:c.id,existing:c})));
  // Each stage is bounded. All qualification remains identical to live search.
  const results=await Promise.allSettled(jobs.map(async job=>{
   const c=job.existing||await resolve(api,job);
   if(!c)return {job,missing:true};
   const row=await uploads(api,c,now);return {job,row};
  }));
  // Do not burn through seeds on transient API errors; retry failed seed positions.
  // Keep successful later seeds once, advancing only through the contiguous prefix.
  let advance=0;for(let i=0;i<seeds.length;i++){if(results[i].status!=='fulfilled')break;advance++;}
  cat.seedOffset+=advance;
  const consumed=[];
  for(const result of results){if(result.status!=='fulfilled')continue;const {job,row,missing}=result.value;
   if(job.queued)consumed.push(job.ref);
   if(missing){if(job.seed)cat.unresolved=[...new Set([...cat.unresolved,job.ref])].slice(-500);continue;}
   if(row&& (cat.channels[row.id]||Object.keys(cat.channels).length<MAX_CHANNELS)&&(row.videos.length||job.seed||job.existing))cat.channels[row.id]=row;
  }
  for(const [id,c] of Object.entries(cat.channels))if(c.updatedAt<now-MAX_AGE)delete cat.channels[id];
  cat.updatedAt=now;await store.setJSON(KEY,cat);
  if(consumed.length)await mutate(store,QUEUE,old=>(old||[]).filter(p=>!consumed.includes(p.ref)));
  // If every call failed, don't hide the reason on an empty installation.
  if(!Object.keys(cat.channels).length&&results.length&&results.every(r=>r.status==='rejected'))throw results[0].reason;
  return cat;
 }finally{/* Lease is intentionally short-lived; no delete race with a later worker. */}
}
const norm=s=>String(s||'').normalize('NFKC').toLowerCase();
function hash(s){let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function languageOf(v){return /^(he|iw)/i.test(v.language||'')?'he': /^en/i.test(v.language||'')?'en':v.language?'other':/[\u0590-\u05ff]/.test(v.title)?'he':/[a-z]{3}/i.test(v.title)?'en':'unknown';}
const kodeshPattern={gemara:/gemara|gemora|talmud|גמרא|תלמוד/i,parasha:/parash|parsh|פרש[הת]/i,halacha:/halach|halakh|הלכ[הת]/i,thought:/jewish thought|philosoph|mussar|מחשבת ישראל|אמונה|השקפה/i,dafyomi:/daf yomi|דף יומי/i,tanakh:/tanach|tanakh|bible|chumash|תנ[״"׳]?ך|חומש/i,mussar:/mussar|chasid|hasid|chassid|מוסר|חסידות/i};
export function catalogueResults(cat,{mode='browse',topic='all',q='',language='all',filter='broad',region='',edition=0,page=0,now=Date.now()}={}){
 let candidates=Object.values(cat.channels).filter(c=>c.updatedAt>=now-MAX_AGE).flatMap(c=>c.videos);
 const seen=new Set();candidates=candidates.filter(v=>{
  if(seen.has(v.id))return false;seen.add(v.id);
  if(filter==='strict'&&v.category!=='27')return false;
  if(region&&(v.regionRestriction?.blocked?.includes(region)||(v.regionRestriction?.allowed&&!v.regionRestriction.allowed.includes(region))))return false;
  const lang=languageOf(v);
  if(language!=='all'&&lang!=='unknown'&&lang!==language)return false;
  if(mode==='kodesh'){if(v.topic!=='torah')return false;if(topic!=='all'&&!kodeshPattern[topic]?.test(v.title+' '+v.description))return false;if(language==='all'&&lang==='other')return false;}
  else if(mode==='browse'){if(topic==='all'&&v.topic==='torah')return false;if(topic!=='all'&&v.topic!==topic)return false;}
  return !q||searchRelevant(v,q);
 });
 const salt=String(Math.floor(cat.updatedAt/3600000))+':'+edition;
 if(q){const tokens=norm(q).split(/\s+/).filter(x=>x.length>1);const score=v=>tokens.reduce((n,t)=>n+(norm(v.title).includes(t)?5:0)+(norm(v.channel).includes(t)?2:0)+(norm(v.description).includes(t)?1:0),0);candidates.sort((a,b)=>score(b)-score(a)||String(b.published).localeCompare(String(a.published)));}
 else {
  // Interleave channels for a representative, rotating sample across the full catalogue.
  const groups=new Map();
  for(const v of candidates){if(!groups.has(v.channelId))groups.set(v.channelId,[]);groups.get(v.channelId).push(v);}
  const ordered=[...groups].sort((a,b)=>hash(salt+a[0])-hash(salt+b[0])).map(([,vs])=>vs.sort((a,b)=>hash(salt+a.id)-hash(salt+b.id)));
  candidates=[];for(let i=0;i<PER_CHANNEL;i++)for(const g of ordered)if(g[i])candidates.push(g[i]);
 }
 const size=q?96:192,from=page*size;
 const videos=candidates.slice(from,from+size).map(({regionRestriction,...v})=>v);
 return {videos,total:candidates.length,channelCount:Object.values(cat.channels).filter(c=>c.videos.length&&c.updatedAt>=now-MAX_AGE).length,updatedAt:cat.updatedAt,hasMore:from+size<candidates.length};
}
