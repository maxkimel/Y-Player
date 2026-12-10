export const TOPICS = {
  science: ['Science & physics','physics|quantum|astronomy|cosmology|space|universe|chemistry|chemical|energy|particle|thermodynamic|relativity|geology|climate'],
  math: ['Mathematics & logic','math|algebra|calculus|geometry|probability|statistics|theorem|logic|number theory|differential equation'],
  health: ['Medicine & biology','medicine|medical|health|biology|biological|anatomy|physiology|disease|cancer|neuro|genetic|cell|immun|evolution'],
  history: ['History & archaeology','history|historical|ancient|medieval|empire|archaeolog|renaissance|revolution|civilization|world war|holocaust'],
  philosophy: ['Philosophy, ethics & religion','philosoph|ethics|ethical|moral|religion|theology|judaism|bible|biblical|plato|aristotle|kant|nietzsche|faith'],
  society: ['Politics, law & society','politic|government|democracy|constitution|society|sociology|law|legal|public policy|geopolitic|international relations'],
  economics: ['Economics, finance & business','econom|finance|financial|market|invest|business|trade|inflation|capitalism|entrepreneur|monetary'],
  tech: ['Computing, engineering & AI','comput|programming|algorithm|artificial intelligence|machine learning|engineering|software|robot|technology|cybersecurity'],
  psychology: ['Psychology & learning','psycholog|cognition|cognitive|brain|memory|behavior|behaviour|learning science|education|attention|consciousness'],
  arts: ['Literature, art & culture','literature|literary|poetry|novel|painting|sculpture|art history|music|architecture|shakespeare|culture'],
  language: ['Languages & linguistics','linguistic|language|phonetic|grammar|syntax|semantics|etymology|french|hebrew']
};
// Independently curated channel IDs, not a YouTube verification or accuracy rating.
export const SOURCES = [
  ['UCEBb1b_L6zDS3xTUrIALZOw','MIT OpenCourseWare','institution',['math','science','health','tech','economics','society','arts','language'],'advanced','lecture'],
  ['UC4EY_qnSeAP1xGsh61eOoJA','YaleCourses','institution',['history','philosophy','society','economics','psychology','health','arts','science','language'],'advanced','lecture'],
  ['UC1t6kKXoBvjdr8m9KJ2Fx7A','Gresham College','institution',Object.keys(TOPICS),'intermediate','lecture'],
  ['UCYeF244yNGuFefuFKqxIAXw','The Royal Institution','institution',['science','health','math','tech'],'intermediate','lecture'],
  ['UCX6b17PVsYBQ0ip5gyeme-Q','CrashCourse','educator',Object.keys(TOPICS),'intro','explainer'],
  ['UCYO_jab_esuFRV4b17AJtAw','3Blue1Brown','educator',['math','tech'],'intermediate','visual'],
  ['UC4a-Gbdw7vOaccHmFo40b9g','Khan Academy','educator',['math','science','health','economics','arts','history'],'intro','lesson'],
  ['UC7_gcs09iThXybpVgjHZ_7g','PBS Space Time','educator',['science'],'advanced','explainer'],
  ['UC9-y-6csu5WGm29I7JiwpnA','Computerphile','educator',['tech'],'intermediate','explainer'],
  ['UCoxcjq-8xIDTYp3uz647V5A','Numberphile','educator',['math'],'intermediate','visual']
].map(([id,name,type,topics,level,format])=>({id,name,type,topics,level,format}));
export const MIN_SECONDS=300;
const rejectTitle = /#shorts?\b|\b(shorts?|trailer|teaser|bloopers|prank|giveaway|reaction video|reaction to|vlog|behind the scenes|fundrais(?:er|ing)|donat(?:e|ion)|channel update|announcement|subscribe|merch|unboxing|live stream|livestream|podcast|highlights|sneak peek|you won't believe|you won’t believe|shocking truth|secret they don't want|secret they don’t want)\b/i;
const rejectShort = /#shorts?\b|youtube\.com\/shorts\//i;
export function duration(s='') {
  const m=/^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s);
  return m ? (+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0) : 0;
}
export function tagVideo(s,source){
  const title=(s.title||'').toLowerCase(), desc=(s.description||'').slice(0,1100).toLowerCase();
  const matches=source.topics.map(t=>{let r=new RegExp('\\b(?:'+TOPICS[t][1]+')','gi'); return [t,(title.match(r)||[]).length*4+(desc.match(r)||[]).length];}).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return matches[0]?.[0] || (source.topics.length===1?source.topics[0]:null);
}
export function qualify(v,p={},region='') {
  const s=v.snippet||{}, d=v.contentDetails||{}, st=v.status||{}, source=SOURCES.find(c=>c.id===s.channelId);
  if(!source || (p.institutionsOnly && source.type!=='institution'))return null;
  const seconds=duration(d.duration);
  if(!seconds || seconds<MIN_SECONDS || seconds>3*3600 || st.embeddable!==true || st.privacyStatus!=='public' || s.liveBroadcastContent!=='none')return null;
  if(!['27','28'].includes(String(s.categoryId)) || rejectTitle.test(s.title||'') || rejectShort.test(s.description||'') || d.contentRating?.ytRating==='ytAgeRestricted')return null;
  const lang=(s.defaultAudioLanguage||s.defaultLanguage||'').toLowerCase(); if(lang && !lang.startsWith('en'))return null;
  if(region && (d.regionRestriction?.blocked?.includes(region) || (d.regionRestriction?.allowed && !d.regionRestriction.allowed.includes(region))))return null;
  if((p.blockedChannels||[]).includes(source.id))return null;
  const topic=tagVideo(s,source); if(!topic || Number(p.interests?.[topic])===0)return null;
  const exclude=(p.exclude||'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>x.length>1);
  if(exclude.some(x=>(s.title||'').toLowerCase().includes(x)))return null;
  return {id:v.id,title:s.title,channel:s.channelTitle,channelId:source.id,sourceType:source.type,topic,level:source.level,format:source.format,seconds,published:s.publishedAt,description:(s.description||'').slice(0,350)};
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const stable=(s)=>{let h=2166136261;for(const x of s){h^=x.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
export function rank(v,p,seed){
  const base=clamp(Number(p.interests?.[v.topic]??2)||0,0,3);
  const learned=clamp(Number(p.learning?.[v.topic]||0),-1.25,1.25);
  const channel=clamp(Number(p.channelLearning?.[v.channelId]||0),-.6,.6);
  return 3*base+2*learned+channel+(p.level===v.level?2:0)+(p.format===v.format?2:0)+(v.seconds<=60*(p.preferredMinutes||30)?1:0)+(v.sourceType==='institution'?.35:0)+stable(seed+v.id)*1.6;
}
export function select(videos,p,seed,limit=5,explore=true){
  const seen=new Set(p.seen||[]); const list=videos.filter(v=>!seen.has(v.id)&&v.seconds<=60*(p.maxMinutes||90)).sort((a,b)=>rank(b,p,seed)-rank(a,p,seed));
  const out=[];const channels=new Set(), topics=new Map();
  const budget=60*(p.dailyMinutes||120);let total=0;
  const take=(v)=>{if(!v || channels.has(v.channelId)||total+v.seconds>budget||out.length>=limit)return false;out.push(v);channels.add(v.channelId);topics.set(v.topic,(topics.get(v.topic)||0)+1);total+=v.seconds;return true;};
  const diversity=explore && p.discovery!=='focused';
  if(diversity){ const reserve=list.find(v=>Number(p.interests?.[v.topic]??2)===1); for(const v of list){if(out.length>=limit-1 && reserve)break;if(v===reserve|| (topics.get(v.topic)||0)>=2)continue;take(v);}if(reserve)take(reserve); }
  for(const v of list){if(diversity&&(topics.get(v.topic)||0)>=2)continue;take(v);}
  if(!diversity)for(const v of list)take(v);
  return out;
}
export function queryMatch(v,query){
  const stop=new Set(['what','how','does','the','and','with','about','from','into','explain','learn','for','are','why','can','this','that','work']);
  const terms=query.toLowerCase().match(/[a-z0-9]+/g)?.filter(x=>x.length>2&&!stop.has(x))||[];
  const hay=(v.title+' '+v.description).toLowerCase();
  return terms.length>0 && terms.filter(t=>hay.includes(t)).length>=Math.ceil(terms.length*.6);
}
export function searchSources(query,p={}){
  const q=query.toLowerCase(); const tags=Object.keys(TOPICS).filter(t=>new RegExp('\\b(?:'+TOPICS[t][1]+')','i').test(q));
  return SOURCES.filter(s=>(!p.institutionsOnly||s.type==='institution')&&!(p.blockedChannels||[]).includes(s.id)).sort((a,b)=> (b.topics.filter(t=>tags.includes(t)).length*3+(b.topics.length<=3?1:0))-(a.topics.filter(t=>tags.includes(t)).length*3+(a.topics.length<=3?1:0))).slice(0,8);
}
export function applyFeedback(p,v,kind){
  const amount={more:.3,less:-.3,learned:.2}[kind]||0;
  p.learning??={}; p.channelLearning??={};
  p.learning[v.topic]=clamp((p.learning[v.topic]||0)+amount,-1.25,1.25);
  p.channelLearning[v.channelId]=clamp((p.channelLearning[v.channelId]||0)+amount/2,-.6,.6);
  if(kind==='block')p.blockedChannels=[...new Set([...(p.blockedChannels||[]),v.channelId])];
  return p;
}
