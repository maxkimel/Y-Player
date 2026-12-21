import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHandler} from '../netlify/functions/videos.mjs';
import {nextPacificReset} from './youtube.mjs';
import {catalogueResults,refreshCatalogue,enqueue,readCatalogue,creatorReference} from './catalogue.mjs';
import {SEEDS} from './seeds.mjs';
import {newProfile,personalFeed} from './core.mjs';
class Store {
 constructor(){this.data=new Map();this.counter=0;}
 async get(key){return this.data.has(key)?structuredClone(this.data.get(key).data):null;}
 async getWithMetadata(key){return this.data.has(key)?structuredClone(this.data.get(key)):null;}
 async setJSON(key,value,opts={}){const prev=this.data.get(key);if(opts.onlyIfNew&&prev||opts.onlyIfMatch&&prev?.etag!==opts.onlyIfMatch)return {modified:false};const etag=String(++this.counter);this.data.set(key,{data:structuredClone(value),etag});return {modified:true,etag};}
}
const channel='UC'+'a'.repeat(22),channel2='UC'+'b'.repeat(22),id='a'.repeat(11),id2='b'.repeat(11);
const video=(id,title='Calculus lesson: derivatives explained',opts={})=>({id,snippet:{title,description:'A detailed educational lesson about calculus and derivatives.',channelId:channel,channelTitle:'Independent maths teacher',categoryId:'27',liveBroadcastContent:'none',defaultAudioLanguage:'en',publishedAt:'2026-01-02T00:00:00Z',...opts.snippet},contentDetails:{duration:'PT15M',...opts.contentDetails},status:{privacyStatus:'public',embeddable:true,...opts.status}});
const now=Date.now();
const row=(id,title,topic='math',lang='en',cid=channel)=>({id,title,channel:'Independent educator',description:title+' detailed educational analysis',channelId:cid,topic,language:lang,category:'27',seconds:900,published:'2026-01-02T00:00:00Z',format:'lecture'});
const cat=()=>({schema:1,updatedAt:now,seedOffset:20,unresolved:[],channels:{[channel]:{id:channel,updatedAt:now,videos:[row(id,'Calculus derivative lesson'),row(id2,'Torah shiur on Jewish thought','torah','he')]}}});
const req=(mode,params={},opts={})=>new Request('https://example.net/api/videos?'+new URLSearchParams({v:'7',mode,...params}),opts);
test('325 bounded seed candidates, exact handles/IDs, no arbitrary URLs',()=>{
 assert.ok(SEEDS.length>=300&&SEEDS.length<=500);assert.equal(new Set(SEEDS.map(x=>x.ref.toLowerCase())).size,SEEDS.length);
 assert.equal(creatorReference('https://www.youtube.com/@Veritasium'),'@Veritasium');assert.equal(creatorReference('https://evil.example/@Veritasium'),null);assert.equal(creatorReference(channel),channel);assert.equal(creatorReference('https://youtube.com/watch?v=abcd'),null);
});
test('scheduled refresh resolves exact creators, uses playlists and details only, rejects game progression and short clips',async()=>{
 const store=new Store(),calls=[];
 const api=async (method,p)=>{calls.push([method,p]);if(method==='channels')return {items:[{id:channel,snippet:{title:'Independent maths teacher'},contentDetails:{relatedPlaylists:{uploads:'UU'+'a'.repeat(22)}}}]};if(method==='playlistItems')return {items:[{contentDetails:{videoId:id}},{contentDetails:{videoId:id2}},{contentDetails:{videoId:'c'.repeat(11)}}]};if(method==='videos')return {items:[video(id),video(id2,'GTA 6 loot locations',{snippet:{categoryId:'20'}}),video('c'.repeat(11),'Calculus lecture',{contentDetails:{duration:'PT1M'}})]};throw Error('Unexpected search call');};
 const result=await refreshCatalogue(store,{api,now,limit:1});assert.equal(result.seedOffset,1);assert.equal(result.channels[channel].videos.length,1);assert.equal(result.channels[channel].videos[0].id,id);assert.equal(calls.length,3);assert.ok(calls[0][1].forHandle);assert.ok(calls.every(([m])=>m!=='search'));
 await refreshCatalogue(store,{api,now,limit:1});assert.equal(calls.length,3,'lease prevents duplicate cold bootstrap');
 assert.equal((await readCatalogue(store)).channels[channel].videos[0].title,'Calculus lesson: derivatives explained');
});
test('catalogue respects topic, query, language, stale data, and filters',()=>{
 const c=cat();
 assert.deepEqual(catalogueResults(c,{mode:'browse',now}).videos.map(v=>v.id),[id]);
 assert.deepEqual(catalogueResults(c,{mode:'kodesh',language:'he',now}).videos.map(v=>v.id),[id2]);
 assert.equal(catalogueResults(c,{mode:'kodesh',language:'en',now}).videos.length,0);
 assert.equal(catalogueResults(c,{mode:'search',q:'calculus derivatives',now}).videos.length,1);
 assert.equal(catalogueResults(c,{mode:'search',q:'baseball',now}).videos.length,0);
 assert.equal(catalogueResults(c,{mode:'browse',now:now+8*86400000}).videos.length,0);
});
test('V7 catalogue-first browse, search and Kodesh are query-quota-free; live quota message and shared flag are distinct',async()=>{
 const store=new Store();await store.setJSON('catalogue-v7',cat());const h=createHandler({getStore:async()=>store});const prev=process.env.YOUTUBE_API_KEY,original=globalThis.fetch;process.env.YOUTUBE_API_KEY='mock-private';let calls=[];
 globalThis.fetch=async u=>{calls.push(new URL(u));return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});};
 try{
  for(const [mode,params] of [['browse',{edition:1}],['search',{q:'calculus'}],['kodesh',{}]]){const r=await h(req(mode,params));assert.equal(r.status,200);assert.ok((await r.json()).videos.length);}
  assert.equal(calls.length,0);
  const legacy=await h(new Request('https://example.net/api/videos?v=6&mode=browse&edition=1'));assert.equal(legacy.status,200);assert.equal(calls.length,0);
  const a=await h(req('live',{q:'calculus'}));assert.equal(a.status,429);const body=await a.json();assert.equal(body.code,'YOUTUBE_SEARCH_QUOTA');assert.ok(Date.parse(body.resetAt)>Date.now());assert.ok(!JSON.stringify(body).includes('mock-private'));assert.equal(calls.length,1);
  const b=await h(req('live',{q:'physics'}));assert.equal(b.status,429);assert.equal(calls.length,1);
  const c=await h(req('browse',{edition:2}));assert.equal(c.status,200);assert.equal(calls.length,1);
 }finally{globalThis.fetch=original;if(prev===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=prev;}
});
test('V7 live search uses one search call, queues only qualifying new channels, supports suggestion POST',async()=>{
 const store=new Store();await store.setJSON('catalogue-v7',cat());const h=createHandler({getStore:async()=>store});const prev=process.env.YOUTUBE_API_KEY,original=globalThis.fetch;process.env.YOUTUBE_API_KEY='mock-private';let calls=[];
 globalThis.fetch=async u=>{const url=new URL(u);calls.push(url);if(url.pathname.endsWith('/search'))return Response.json({items:[{id:{videoId:id}}],nextPageToken:'page2'});return Response.json({items:[video(id,'Calculus derivatives explained',{snippet:{channelId:channel2}})]});};
 try{
  const r=await h(req('live',{q:'calculus'}));assert.equal(r.status,200);const b=await r.json();assert.equal(b.videos.length,1);assert.ok(b.nextCursor);assert.equal(calls.filter(u=>u.pathname.endsWith('/search')).length,1);
  assert.deepEqual((await store.get('pending-creators')).map(x=>x.ref),[channel2]);
  assert.equal((await h(req('live',{q:'different',cursor:b.nextCursor}))).status,400);
  const response=await h(req('suggest',{}, {method:'POST',body:JSON.stringify({creator:'https://youtube.com/@Veritasium'})}));assert.equal(response.status,200);
  assert.ok((await store.get('pending-creators')).some(x=>x.ref==='@Veritasium'));
  assert.equal((await h(req('suggest',{}, {method:'POST',body:JSON.stringify({creator:'https://bad.example/@Veritasium'})}))).status,400);
 }finally{globalThis.fetch=original;if(prev===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=prev;}
});
test('Pacific reset handles winter, summer, and DST transitions',()=>{
 assert.equal(nextPacificReset(Date.parse('2026-12-21T18:00:00Z')),'2026-12-22T08:00:00.000Z');
 assert.equal(nextPacificReset(Date.parse('2026-07-21T18:00:00Z')),'2026-07-22T07:00:00.000Z');
 assert.equal(nextPacificReset(Date.parse('2026-03-08T07:00:00Z')),'2026-03-08T08:00:00.000Z');
 assert.equal(nextPacificReset(Date.parse('2026-03-08T10:00:00Z')),'2026-03-09T07:00:00.000Z');
});
test('personal feed uses preferences, exploration, channel diversity, recent history, bilingual mix',()=>{
 const p=newProfile({interests:{science:3,history:1},exploration:15,depth:'deep'}),videos=Array.from({length:60},(_,i)=>row(String(i).padStart(11,'0'),'Educational video '+i,['science','math','history'][i%3],i%2?'en':'he','UC'+String(i).padStart(22,'0')));
 const ordered=personalFeed(videos,p,'seed',[videos[0].id]);assert.equal(ordered.length,60);assert.equal(new Set(ordered.map(v=>v.id)).size,60);assert.equal(ordered.at(-1).id,videos[0].id);assert.ok(ordered.slice(0,20).some(v=>v.topic==='history'));assert.ok(ordered.slice(0,20).filter(v=>v.topic==='science').length>=8);
 const mixed=personalFeed(videos,p,'seed',[],{bilingual:true});assert.equal(mixed[0].language,'en');assert.equal(mixed[1].language,'he');
});
test('mini-player controls preserve iframe and keep countdown when switching mode; onboarding optional',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8'),css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 for(const key of ['minimizeWatch','restoreWatch','questionnaireDialog','skipSurvey','liveSearchBtn','suggestCreatorForm'])assert.ok(html.includes('id="'+key+'"'));
 const switcher=app.slice(app.indexOf('function setMini'),app.indexOf("$('minimizeWatch').addEventListener"));assert.ok(switcher.includes('d.show()'));assert.ok(switcher.includes('d.showModal()'));assert.doesNotMatch(switcher,/replaceChildren|cleanupWatch|attachPlayer|startTimer/);assert.match(switcher,/switchingWatchMode=true/);assert.match(app,/!switchingWatchMode&&!\$\('watchDialog'\)\.open/);assert.match(css,/mini-player iframe\{min-height:200px/);
});
