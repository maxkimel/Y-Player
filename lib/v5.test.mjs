import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizeSubscriptions,toggleSubscription,publicationLabel} from './core.mjs';
import {suggestionsFor} from '../public/suggestions.mjs';
import {legacyHandler as handler} from '../netlify/functions/videos.mjs';
const enId='UC'+'a'.repeat(22),heId='UC'+'b'.repeat(22);
const enVideo={id:'abcdefghijk',snippet:{title:'Torah study: understanding Talmud',description:'A Gemara shiur about the Mishnah.',channelId:enId,channelTitle:'English Torah',categoryId:'27',defaultAudioLanguage:'en',publishedAt:'2025-03-12T19:50:00Z',liveBroadcastContent:'none'},contentDetails:{duration:'PT10M'},status:{embeddable:true,privacyStatus:'public'}};
const heVideo={...enVideo,id:'bcdefghijkl',snippet:{...enVideo.snippet,title:'שיעור גמרא מסכת בבא מציעא',description:'לימוד דף יומי במסכת בבא מציעא',channelId:heId,channelTitle:'שיעורי תורה',defaultAudioLanguage:'he',publishedAt:'2025-04-07T21:00:00Z'}};
const junk={...enVideo,id:'cdefghijklm',snippet:{...enVideo.snippet,title:'NBA Legends Break Their Silence on INSANE Comeback',description:'A history of sport',categoryId:'24'}};
const offTopic={...enVideo,id:'defghijklmn',snippet:{...enVideo.snippet,title:'Calculus tutorial',description:'An educational lesson about calculus',defaultAudioLanguage:'en'}};
const req=(p)=>new Request('https://site.netlify.app/api/videos?'+new URLSearchParams({v:'5',...p}));
test('subscriptions sanitize, deduplicate, toggle independently; UTC original publication date',()=>{
 let s=sanitizeSubscriptions([{id:enId,name:' English Torah '},{id:enId,name:'English Torah'},{id:'bad',name:'invalid'}]);assert.deepEqual(s,[{id:enId,name:'English Torah'}]);
 s=toggleSubscription(s,heId,'שיעורי תורה');assert.equal(s.length,2);s=toggleSubscription(s,enId,'English Torah');assert.equal(s.length,1);
 assert.equal(publicationLabel('2025-04-07T23:55:00Z'),'Apr 7, 2025');assert.equal(publicationLabel('bad'),'');
});
test('typeahead suggestions use relevant search phrases, bilingual content and creators with no API calls',()=>{
 assert.ok(suggestionsFor('quan').some(s=>s.label==='quantum physics explained'));
 assert.ok(suggestionsFor('גמ',{kodesh:true}).some(s=>s.label.includes('גמרא')));
 assert.ok(suggestionsFor('English',{subscriptions:[{id:enId,name:'English Torah'}]}).some(s=>s.id===enId&&s.type==='creator'));
 assert.equal(suggestionsFor('calculus')[0].type,'search');assert.equal(suggestionsFor('zzzzzz').at(-1).exact,true);
});
test('bilingual Kodesh makes independent English and Hebrew searches, excludes unrelated videos, and paginates both',async()=>{
 const old=globalThis.fetch,key=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='mock-secret';const queries=[];
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname.endsWith('/search')){queries.push(u);const he=u.searchParams.get('relevanceLanguage')==='he';return Response.json({items:[{id:{videoId:he?heVideo.id:enVideo.id}},{id:{videoId:offTopic.id}}],nextPageToken:u.searchParams.has('pageToken')?undefined:'next'});}return Response.json({items:[enVideo,heVideo,offTopic]});};
 try{
  const response=await handler(req({mode:'kodesh',topic:'all',language:'all'}));assert.equal(response.status,200);const body=await response.json();
  assert.deepEqual(body.videos.map(v=>v.id),[enVideo.id,heVideo.id]);assert.ok(body.nextCursor);
  assert.deepEqual(queries.map(u=>u.searchParams.get('relevanceLanguage')).sort(),['en','he']);
  assert.ok(queries.some(u=>u.searchParams.get('q').includes('שיעור')));
  const next=await handler(req({mode:'kodesh',topic:'all',language:'all',cursor:body.nextCursor}));assert.equal(next.status,200);assert.equal((await next.json()).nextCursor,null);
  assert.equal((await handler(req({mode:'kodesh',topic:'gemara',language:'all',cursor:body.nextCursor}))).status,400);
 }finally{globalThis.fetch=old;if(key===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=key;}
});
test('creator and following feeds retrieve actual exact-channel upload playlists; same filters; subscription requests are not shared-cacheable',async()=>{
 const old=globalThis.fetch,key=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='mock-secret';let calls=[];
 globalThis.fetch=async url=>{const u=new URL(url);calls.push(u);if(u.pathname.endsWith('/channels'))return Response.json({items:u.searchParams.get('id').split(',').map((id)=>({id,snippet:{title:id===enId?'English Torah':'שיעורי תורה'},contentDetails:{relatedPlaylists:{uploads:id===enId?'UU'+'a'.repeat(22):'UU'+'b'.repeat(22)}}}))});
 if(u.pathname.endsWith('/playlistItems')){const isEn=u.searchParams.get('playlistId')==='UU'+'a'.repeat(22);return Response.json({items:[{contentDetails:{videoId:isEn?enVideo.id:heVideo.id}},{contentDetails:{videoId:junk.id}},{contentDetails:{videoId:isEn?heVideo.id:enVideo.id}}],nextPageToken:u.searchParams.has('pageToken')?undefined:'next'});}
 return Response.json({items:[enVideo,heVideo,junk]});};
 try{
  const response=await handler(req({mode:'creator',channel:enId}));assert.equal(response.status,200);let body=await response.json();assert.deepEqual(body.videos.map(v=>v.id),[enVideo.id]);assert.equal(body.creators[0].name,'English Torah');assert.ok(body.nextCursor);
  assert.ok(calls.every(u=>!u.pathname.endsWith('/search')));assert.equal((await handler(req({mode:'creator',channel:heId,cursor:body.nextCursor}))).status,400);
  const next=await handler(req({mode:'creator',channel:enId,cursor:body.nextCursor}));assert.equal(next.status,200);assert.equal((await next.json()).nextCursor,null);
  const following=await handler(req({mode:'subscriptions',channel:enId+','+heId}));assert.equal(following.status,200);body=await following.json();assert.deepEqual(body.videos.map(v=>v.id),[heVideo.id,enVideo.id]);assert.equal(following.headers.get('Netlify-CDN-Cache-Control'),null);
  assert.equal((await handler(req({mode:'creator',channel:'fake'}))).status,400);
  assert.equal((await handler(req({mode:'subscriptions',channel:enId+','+enId}))).status,400);
  assert.equal((await handler(req({mode:'search',q:'Torah',channel:enId}))).status,400);
 }finally{globalThis.fetch=old;if(key===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=key;}
});
