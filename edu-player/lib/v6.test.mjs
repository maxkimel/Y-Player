import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {KNOWN,DISCOVERY_EDITIONS,EDITION_COUNT,nextEdition,rotatingFeed,rememberDiscovery,validVideoIds,toggleLibrary,newProfile,qualify} from './core.mjs';
import handler from '../netlify/functions/videos.mjs';

const channel='UC'+'a'.repeat(22);
const video=(id,title,description,categoryId='20',lang='en')=>({id,snippet:{title,description,categoryId,channelTitle:'Independent creator',channelId:channel,liveBroadcastContent:'none',defaultAudioLanguage:lang,publishedAt:'2025-03-12T19:50:00Z'},contentDetails:{duration:'PT14M'},status:{privacyStatus:'public',embeddable:true}});
const a='abcdefghijk',b='bcdefghijkl',c='cdefghijklm';
const mockDesc='Educational video essay about gameplay and game design.';
test('rejects progression, loot, quests, unlocks and gameplay guides even with educational descriptions or false categories',()=>{
 const cases=[
 ['GTA 6: how to get the best weapons','20'],['GTA 6: All hidden loot locations','27'],
 ['Where to find loot in GTA VI','27'],['Minecraft how to find diamonds','20'],
 ['Elden Ring boss guide: how to beat Radahn','27'],['Fortnite best loadout and ways to earn XP','20'],
 ['Skyrim quest walkthrough','20'],['GTA 6 beginner guide','22'],['GTA 6 Walkthrough - Part 3','27'],
 ['Roblox how to unlock the next level','27'],['Call of Duty best weapons and OP builds','20'],
 ['How to get rich in Grand Theft Auto 6','27'],['All treasure locations in Red Dead Redemption','20'],
 ['איך למצוא נשקים במשחקי מחשב','27']
 ];
 for(const [title,cat] of cases)assert.equal(qualify(video(a,title,mockDesc,cat)),null,title);
});
test('accepts genuine industry, game-design and narrative analysis; real-world tutorials remain eligible',()=>{
 for(const [title,description] of [
  ['Why GTA 6 Could Revolutionize the Gaming Industry','Examining the evolution of open-world design and its consequences.'],
  ['Why Grand Theft Auto VI Is Revolutionary','A critical analysis of the medium.'],
  ['The messages of Red Dead Redemption 2','The philosophy and ethics of its narrative.'],
  ['Gaming industry economics','A historical overview of the industry.'],
  ['How loot systems changed game design','An analysis of reward systems and the psychology of games.'],
  ['Gameplay: a level design analysis','A video essay examining how levels teach players to reason about space and game design.'],
  ['The art of The Last of Us','An in-depth video essay about its themes of loss and ethical ambiguity.']
 ])assert.ok(qualify(video(a,title,description)),title);
 assert.ok(qualify(video(a,'How to find the derivative of a quadratic','A calculus tutorial, with worked examples.','27')));
});
test('every successive edition rotates to a different bounded bank and recent recommendations are deprioritized',()=>{
 assert.equal(EDITION_COUNT,4);assert.equal(nextEdition(null,()=>0),0);
 let n=0,editions=[n];for(let i=0;i<3;i++){n=nextEdition(n);editions.push(n);}assert.deepEqual(editions,[0,1,2,3]);assert.equal(nextEdition(n),0);
 assert.equal(new Set(DISCOVERY_EDITIONS.map(x=>x.join(','))).size,4);
 assert.ok(DISCOVERY_EDITIONS.every(x=>x.length===4));
 const videos=[{id:a,topic:'history',channelId:'a',language:'en'},{id:b,topic:'history',channelId:'b',language:'en'},{id:c,topic:'torah',channelId:'c',language:'he'}],p=newProfile();
 assert.equal(rotatingFeed(videos,p,'new',[a]).at(-1).id,a);
 const bilingual=rotatingFeed(videos,p,'new',[],true);assert.equal(bilingual[0].language,'en');assert.equal(bilingual[1].language,'he');
 assert.deepEqual(rememberDiscovery([a,b],[c,a]),[c,a,b]);
 assert.deepEqual(toggleLibrary([b],a),[a,b]);assert.deepEqual(toggleLibrary([a,b],a),[b]);assert.deepEqual(validVideoIds([a,'wrong',a,b]),[a,b]);
});
const req=p=>new Request('https://mindkind.example/api/videos?'+new URLSearchParams({v:'6',...p}));
test('first-page discovery and search fall back to filtered uploads when YouTube search is out of quota',async()=>{
 const original=globalThis.fetch,old=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='test';
 const knownChannel=Object.keys(KNOWN)[0],playlist='UU'+knownChannel.slice(2);
 const eligible=video(a,'How quantum physics works','A science lecture about quantum physics and particles.','27');
 const unrelated=video(b,'History of ancient Rome','A documentary about the Roman empire and its history.','27');
 const blocked=video(c,'Quantum physics #shorts','A short clip about quantum physics.','27');
 const fixtures=[eligible,unrelated,blocked].map(item=>({...item,snippet:{...item.snippet,channelId:knownChannel}}));
 let playlistCalls=0;
 globalThis.fetch=async input=>{
  const url=new URL(input);
  if(url.pathname.endsWith('/search'))return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});
  if(url.pathname.endsWith('/channels')){
   assert.ok(url.searchParams.get('id').split(',').includes(knownChannel));
   return Response.json({items:[{id:knownChannel,contentDetails:{relatedPlaylists:{uploads:playlist}}}]});
  }
  if(url.pathname.endsWith('/playlistItems')){
   playlistCalls++;assert.equal(url.searchParams.get('playlistId'),playlist);
   return Response.json({items:[a,b,c].map(videoId=>({contentDetails:{videoId}}))});
  }
  assert.ok(url.pathname.endsWith('/videos'));
  return Response.json({items:fixtures});
 };
 try{
  const browse=await handler(req({mode:'browse',topic:'science',filter:'strict',language:'en'}));
  assert.equal(browse.status,200);assert.match(browse.headers.get('Netlify-CDN-Cache-Control'),/max-age=120/);
  const data=await browse.json();assert.deepEqual(data.videos.map(item=>item.id),[a]);assert.equal(data.nextCursor,null);assert.equal(data.quotaLimited,true);
  const search=await handler(req({mode:'search',q:'quantum physics'}));
  assert.deepEqual((await search.json()).videos.map(item=>item.id),[a]);
  const empty=await (await handler(req({mode:'search',q:'woodworking'}))).json();
  assert.deepEqual(empty.videos,[]);assert.equal(empty.quotaLimited,true);
  assert.equal((await handler(req({mode:'kodesh',topic:'all'}))).status,429);
  assert.equal(playlistCalls,3);
 }finally{globalThis.fetch=original;if(old===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=old;}
});
test('discovery API edition selects distinct live query pools with cache separation and scoped pagination',async()=>{
 const original=globalThis.fetch,old=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='mock-key';let queries=[];
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname.endsWith('/search')){queries.push(u.searchParams.get('q'));return Response.json({items:[{id:{videoId:a}}],nextPageToken:u.searchParams.has('pageToken')?undefined:'page2'});}return Response.json({items:[video(a,'How quantum physics works','Learn physics in a lecture','27')]});};
 try{
  const first=await handler(req({mode:'browse',topic:'all',edition:0}));assert.equal(first.status,200);assert.match(first.headers.get('Netlify-Vary'),/edition/);const body=await first.json();assert.ok(body.nextCursor);const initial=queries.slice();assert.equal(initial.length,4);
  queries=[];const second=await handler(req({mode:'browse',topic:'all',edition:1}));assert.equal(second.status,200);assert.equal(queries.length,4);assert.notDeepEqual(queries,initial);
  assert.equal((await handler(req({mode:'browse',topic:'all',edition:1,cursor:body.nextCursor}))).status,400);
  assert.equal((await handler(req({mode:'browse',topic:'all',edition:0,cursor:body.nextCursor}))).status,200);
  assert.equal((await handler(req({mode:'browse',topic:'all',edition:999}))).status,400);
  assert.equal((await handler(req({mode:'search',q:'calculus',edition:0}))).status,400);
  queries=[];await handler(req({mode:'kodesh',topic:'all',edition:1,language:'all'}));assert.equal(queries.length,2);assert.ok(queries.some(q=>q.includes('Gemara')));assert.ok(queries.some(q=>q.includes('גמרא')));
 }finally{globalThis.fetch=original;if(old===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=old;}
});
test('library checks saved IDs using ordinary video details, reuses same game filter, preserves order and does not share cache',async()=>{
 const original=globalThis.fetch,old=process.env.YOUTUBE_API_KEY;process.env.YOUTUBE_API_KEY='mock-key';let calls=[];
 const eligible=video(a,'Game industry economics','An analysis of the economic history of video games'),progress=video(b,'GTA 6 walkthrough','Learn how to find every secret');
 globalThis.fetch=async url=>{calls.push(new URL(url));return Response.json({items:[eligible,progress]});};
 try{
  const r=await handler(req({mode:'library',id:[a,b,c].join(',')}));assert.equal(r.status,200);const body=await r.json();assert.deepEqual(body.videos.map(v=>v.id),[a]);assert.deepEqual(body.unavailable,[b,c]);assert.equal(r.headers.get('Netlify-CDN-Cache-Control'),null);assert.equal(calls.length,1);assert.ok(calls[0].pathname.endsWith('/videos'));
  assert.equal((await handler(req({mode:'library',id:a+','+a}))).status,400);
  assert.equal((await handler(req({mode:'manual',id:b}))).status,200);
 }finally{globalThis.fetch=original;if(old===undefined)delete process.env.YOUTUBE_API_KEY;else process.env.YOUTUBE_API_KEY=old;}
});
test('MindKind identity, local fonts, manifest and SVG logo variants included; V5 local storage key retained',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),html=read('public/index.html'),app=read('public/app.mjs'),css=read('public/style.css');
 assert.ok(html.includes('MindKind'));assert.ok(html.includes('Feed your curiosity, not the algorithm.'));assert.match(html,/href="#library"/);assert.match(html,/id="watchSave"/);assert.match(app,/KEY='deliberate-learning-v3'/);
 assert.match(app,/nextEdition\(state.editions\[section\]\)/);assert.match(app,/params.edition=edition/);assert.match(app,/mode='library'/);
 for(const color of ['#293D40','#DAD8CE','#AA7050','#F0E3CD'])assert.ok(css.includes(color));
 for(const asset of ['mindkind-logo.svg','mindkind-logo-transparent.svg','mindkind-nav.svg','mindkind-emblem.svg']){const svg=read('public/brand/'+asset);assert.match(svg,/<svg/);assert.ok(svg.includes('#293D40'));assert.ok(svg.includes('#AA7050'));assert.ok(svg.includes('#F0E3CD'));}
 const manifest=JSON.parse(read('public/manifest.webmanifest'));assert.equal(manifest.name,'MindKind');for(const icon of manifest.icons)assert.ok(existsSync(new URL('../public/'+icon.src,import.meta.url)));
 for(const font of ['Lora_400Regular.ttf','Lora_700Bold.ttf','Inter_400Regular.ttf','Inter_700Bold.ttf'])assert.ok(existsSync(new URL('../public/fonts/'+font,import.meta.url)));
});
