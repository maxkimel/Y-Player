import test from 'node:test';
import assert from 'node:assert/strict';
import {legacyHandler as handler,config} from '../netlify/functions/videos.mjs';
const req=(p,method='GET')=>new Request('https://example.net/api/videos?'+new URLSearchParams(p),{method});
const video=(id,opts={})=>({id,snippet:{title:'Calculus lesson '+id,description:'Step by step calculus tutorial',channelId:'UCindependent',channelTitle:'Independent maths teacher',categoryId:'27',liveBroadcastContent:'none',thumbnails:{medium:{url:'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg'}},...opts.snippet},contentDetails:{duration:'PT10M',...opts.contentDetails},status:{embeddable:true,privacyStatus:'public',...opts.status}});
const ids=Array.from({length:35},(_,i)=>'a'+String(i).padStart(10,'0'));
test('public API retrieves 35 candidates and pages, checks filters and keeps key private',async()=>{
 const original=globalThis.fetch,prev=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='private-test-only';
 let calls=[];globalThis.fetch=async url=>{
  const u=new URL(url);calls.push(u);
  if(u.pathname.endsWith('/search'))return Response.json({items:ids.map(videoId=>({id:{videoId}})),nextPageToken:u.searchParams.has('pageToken')?null:'next-page'});
  return Response.json({items:u.searchParams.get('id').split(',').map(id=>video(id,id===ids[0]?{contentDetails:{duration:'PT2M'}}:{}))});
 };
 try{
  const a=await handler(req({mode:'search',q:'calculus'}));assert.equal(a.status,200);assert.match(a.headers.get('Netlify-CDN-Cache-Control'),/durable/);
  const data=await a.json();assert.equal(data.videos.length,34);assert.ok(data.nextCursor);assert.equal(calls.filter(x=>x.pathname.endsWith('/search')).length,1);assert.equal(calls[0].searchParams.get('q'),'calculus');assert.ok(!JSON.stringify(data).includes('private-test-only'));
  const b=await handler(req({mode:'search',q:'calculus',cursor:data.nextCursor}));assert.equal(b.status,200);assert.equal((await b.json()).nextCursor,null);assert.ok(calls.find(x=>x.searchParams.get('pageToken')==='next-page'));
  assert.equal((await handler(req({mode:'search',q:'other',cursor:data.nextCursor}))).status,400);
  const bad=data.nextCursor.slice(0,-1)+(data.nextCursor.endsWith('a')?'b':'a');assert.equal((await handler(req({mode:'search',q:'calculus',cursor:bad}))).status,400);
  await handler(req({mode:'search',q:'calculus',filter:'strict',language:'he'}));const s=calls.filter(x=>x.pathname.endsWith('/search')).at(-1);assert.equal(s.searchParams.get('videoCategoryId'),'27');assert.equal(s.searchParams.get('relevanceLanguage'),'he');assert.equal(s.searchParams.get('safeSearch'),'strict');
  assert.equal((await handler(req({mode:'search',q:'calculus',bad:'1'}))).status,400);assert.equal((await handler(req({mode:'search',q:'calculus'},'POST'))).status,405);
 }finally{globalThis.fetch=original;if(prev===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=prev;}
});
test('manual checks only availability, permits non-education and short durations, ignores private/unembeddable',async()=>{
 const original=globalThis.fetch,prev=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='test';
 try{
  globalThis.fetch=async()=>Response.json({items:[video(ids[0],{snippet:{title:'Entertainment',categoryId:'24'},contentDetails:{duration:'PT1M'},status:{privacyStatus:'unlisted'}})]});
  const a=await handler(req({mode:'manual',id:ids[0]}));assert.equal(a.status,200);assert.equal((await a.json()).video.title,'Entertainment');assert.equal(a.headers.get('Netlify-CDN-Cache-Control'),null);
  globalThis.fetch=async()=>Response.json({items:[video(ids[0],{status:{embeddable:false}})]});assert.equal((await handler(req({mode:'manual',id:ids[0]}))).status,422);
 }finally{globalThis.fetch=original;if(prev===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=prev;}
});
test('quota failure is reported; rate limit is defined on public endpoint',async()=>{
 const original=globalThis.fetch,prev=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='test';
 try{globalThis.fetch=async()=>Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});const a=await handler(req({mode:'search',q:'calculus'}));assert.equal(a.status,429);assert.match((await a.json()).error,/quota/i);assert.equal(config.path,'/api/videos');assert.equal(config.rateLimit.windowLimit,10);}
 finally{globalThis.fetch=original;if(prev===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=prev;}
});
test('live search endpoint applies the mission across categories rather than treating entertainment as a blanket exclusion',async()=>{
 const original=globalThis.fetch,prev=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='test';
 const fixtures=[
  video(ids[0],{snippet:{title:'The sound of cinema',description:'A video essay examining the role of sound in storytelling, film and memory.',categoryId:'24'}}),
  video(ids[1],{snippet:{title:'Cinema celebrities: paparazzi sightings',description:'Celebrity gossip, passive entertainment and photos.',categoryId:'24'}}),
  video(ids[2],{snippet:{title:'Cinema history documentary',description:'A documentary about the historical context of early cinema.',categoryId:'27'}})
 ];let searches=[];
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname.endsWith('/search')){searches.push(u);return Response.json({items:fixtures.map(v=>({id:{videoId:v.id}}))});}return Response.json({items:fixtures});};
 try{
  const broad=await handler(req({mode:'search',q:'cinema'}));assert.equal(broad.status,200);assert.deepEqual((await broad.json()).videos.map(v=>v.id),[ids[0],ids[2]]);assert.equal(searches[0].searchParams.has('videoCategoryId'),false);
  const strict=await handler(req({mode:'search',q:'cinema',filter:'strict'}));assert.equal(strict.status,200);assert.deepEqual((await strict.json()).videos.map(v=>v.id),[ids[2]]);assert.equal(searches[1].searchParams.get('videoCategoryId'),'27');
 }finally{globalThis.fetch=original;if(prev===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=prev;}
});
