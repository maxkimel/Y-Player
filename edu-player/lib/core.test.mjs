import test from 'node:test';
import assert from 'node:assert/strict';
import {duration,qualify,newProfile,applyFeedback,rank,visible,orderFeed,searchRelevant,topicOf,DELAYS} from './core.mjs';
const sample=(id='abc12345678',snippet={},details={},status={})=>({id,snippet:{title:'How quantum physics works: explained',description:'An educational lesson on quantum physics',channelTitle:'Small independent educator',channelId:'UC_small_creator_example',categoryId:'27',liveBroadcastContent:'none',defaultAudioLanguage:'en-US',thumbnails:{high:{url:'https://i.ytimg.com/vi/abc12345678/hqdefault.jpg'}},...snippet},contentDetails:{duration:'PT12M34S',...details},status:{embeddable:true,privacyStatus:'public',...status}});
test('duration floor excludes every sub-four-minute result; no ceiling',()=>{
 assert.equal(duration('PT2H3M4S'),7384);
 for(const d of ['PT1M','PT3M','PT3M59S','PT0S','bad'])assert.equal(qualify(sample(undefined,{}, {duration:d})),null);
 assert.equal(qualify(sample(undefined,{}, {duration:'PT4M'})).seconds,240);
 assert.equal(qualify(sample(undefined,{}, {duration:'PT5H'})).seconds,18000);
});
test('small creators qualify without whitelist, thumbnails returned, broad mode can admit other categories',()=>{
 const v=qualify(sample());assert.ok(v);assert.equal(v.known,false);assert.match(v.thumbnail,/^https:\/\/i.ytimg.com/);
 assert.ok(qualify(sample(undefined,{categoryId:'22',title:'How to repair a bicycle: tutorial',description:'Step by step repair lesson'})));
 assert.equal(qualify(sample(undefined,{categoryId:'22',title:'How to repair a bicycle: tutorial',description:'Step by step repair lesson'}),{strict:true}),null);
 assert.ok(qualify(sample(),{strict:true}));
});
test('blocks entertainment, explicit Shorts, unavailable, restricted and non-educational metadata',()=>{
 for(const s of [{title:'My crazy vlog',categoryId:'27'},{title:'Prank reaction video'},{title:'Quantum physics #shorts'},{description:'#shorts'},{title:'Official music video'},{title:'A random day',description:'Just fun',categoryId:'22'},{liveBroadcastContent:'live'}])assert.equal(qualify(sample(undefined,s)),null,JSON.stringify(s));
 for(const st of [{embeddable:false},{privacyStatus:'private'},{privacyStatus:'unlisted'}])assert.equal(qualify(sample(undefined,{}, {},st)),null);
 assert.equal(qualify(sample(undefined,{}, {contentRating:{ytRating:'ytAgeRestricted'}})),null);
 assert.equal(qualify(sample(undefined,{}, {regionRestriction:{blocked:['IL']}}),{region:'IL'}),null);
 // A normal chemistry lesson is not a reaction video.
 assert.ok(qualify(sample(undefined,{title:'Chemical reaction explained',description:'Learn the fundamentals of chemistry'})));
});
test('Torah and Hebrew instructional content, explicit language filter',()=>{
 const v=qualify(sample(undefined,{title:'שיעור גמרא מסכת בבא מציעא',description:'לימוד דף יומי',defaultAudioLanguage:'he',categoryId:'22'}),{language:'he'});
 assert.ok(v);assert.equal(v.topic,'torah');assert.equal(searchRelevant(v,'גמרא בבא מציעא'),true);assert.equal(searchRelevant(v,'calculus'),false);
 assert.equal(qualify(sample(undefined,{},{}),{language:'he'}),null);
 assert.notEqual(topicOf('שיעור מתמטיקה','מורה מסביר אלגברה'),'torah');
});
test('preferences preserve old delay for manual, independently set education and manual delays',()=>{
 const p=newProfile({delay:60,interests:{math:3}});assert.equal(p.manualDelay,60);assert.equal(p.educationDelay,10);assert.equal(p.interests.math,3);assert.equal(p.interests.torah,2);assert.ok([0,10,30,120].every(d=>DELAYS.includes(d)));
});
test('learning signals are bounded, hide creator works, no hard five-result or channel cap',()=>{
 const p=newProfile(),v=qualify(sample());const old=rank(v,p,'seed');applyFeedback(p,v,'more');assert.ok(rank(v,p,'seed')>old);
 for(let i=0;i<40;i++)applyFeedback(p,v,'more');assert.equal(p.learning[v.topic],1.25);
 const cards=Array.from({length:71},(_,i)=>({...v,id:'id'+i,channelId:'channel'+i%12}));
 assert.equal(orderFeed(cards,p,'day').length,71);
 applyFeedback(p,v,'block');assert.equal(visible(v,p),false);
 p.interests.math=0;const math={...cards[0],topic:'math'};assert.equal(visible(math,p),false);assert.equal(visible(math,p,{search:true}),true);
});
test('mission-based discovery admits thoughtful content irrespective of entertainment category',()=>{
 const cases=[
  {categoryId:'24', title:'The Quiet Geometry of Subways',description:'A video essay examining how station layouts influence daily movement and public life.'},
  {categoryId:'24', title:'Why this scene works',description:'A critical analysis of camera movement, blocking and sound design.'},
  {categoryId:'22', title:'The ritual of celebrity',description:'Cultural commentary examining the economics of celebrity culture and the psychology of spectators.'},
  {categoryId:'10', title:'How this song works',description:'An analysis of the chord progression, melodic structure and music theory.'},
  {categoryId:'20', title:'Gameplay: a level design analysis',description:'A video essay examining how levels teach players to reason about space and game design.'},
  {categoryId:'24', title:'Reaction to a film: critical analysis',description:'Film criticism exploring the historical context of its depiction of class and society.'},
  {categoryId:'22', title:'Behind the scenes of practical effects',description:'An in-depth breakdown of how animators create realistic movement with models, lighting, and sound effects.'},
  {categoryId:'24', title:'Cities on the water: a documentary',description:'A portrait of life, trade and adaptation.'},
  {categoryId:'22', title:'ראיון על תרבות',description:'דיון מעמיק על השפעת הקולנוע על החברה הישראלית.'}
 ];
 for(const c of cases){assert.ok(qualify(sample(undefined,c)),JSON.stringify(c));assert.equal(qualify(sample(undefined,c),{strict:true}),null);}
 assert.equal(qualify(sample(undefined,cases[0])).format,'essay');
 assert.equal(qualify(sample(undefined,cases[7])).format,'documentary');
 assert.equal(newProfile({format:'essay'}).format,'essay');
 assert.equal(newProfile({format:'documentary'}).format,'documentary');
});
test('mission filter does not admit passive entertainment via a category label or a promotional disclaimer',()=>{
 for(const c of [
  {categoryId:'24',title:'Celebrity gossip and drama',description:'Learn more at my website! Subscribe for more gossip.'},
  {categoryId:'27',title:'Day in my life: shopping haul',description:'Educational content. Subscribe for the next episode.'},
  {categoryId:'20',title:'Gameplay highlights',description:'Funny moments with friends. Episode 14.'},
  {categoryId:'10',title:'Official music video',description:'Stream my new song everywhere. Learn more at the link.'},
  {categoryId:'22',title:'You won’t believe what happened',description:'A documentary style video essay!'},
  {categoryId:'27',title:'My weekend',description:'Educational content.'}
 ])assert.equal(qualify(sample(undefined,c)),null,JSON.stringify(c));
});
