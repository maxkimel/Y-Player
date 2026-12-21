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

test('all examples of superficial celebrity, talk-show and sports content are rejected despite misleading learning metadata',()=>{
 const titles=[
 "MrBeast Interrupts Jimmy's Monologue, Trump Gifts World Leaders Personalized Golf Clubs",
 "The History of Party Songs with Justin Timberlake | The Tonight Show Starring Jimmy Fallon",
 'KATSEYE Talk Their WILD Era, Viral Gap Ad and the Fan Response to "Gnarly" | The Tonight Show',
 'Angine de Poitrine: Zugzegk | The Tonight Show Starring Jimmy Fallon',
 "Jennifer Lawrence Didn't Realize Hunger Games Fans Were Screaming for Her | Fallon Flashback",
 'Erykah Badu: Breezy | The Tonight Show Starring Jimmy Fallon',
 'Justin Timberlake Explains Who Is Bringing "SexyBack," Celebrates 20 Years of FutureSex/LoveSounds',
 'Lip Sync Battle with Will Ferrell, Kevin Hart and Jimmy Fallon | Fallon Flashback',
 'Robert De Niro, Ben Stiller and Ariana Grande Talk Focker In-Law and Intense Heimlich Maneuver Scene',
 'Camp Winnipesaukee with Justin Timberlake | The Tonight Show Starring Jimmy Fallon',
 'Jennifer Lopez Shares Her Inspiration for The JLO Show: Live in Las Vegas, Teases Tour and New Music',
 'Kevin Hart Crashes the Best Friends Challenge with Dwayne Johnson | The Tonight Show',
 'Justin Timberlake: FutureSex / LoveSound, SexyBack, Summer Love, My Love | The Tonight Show',
 'ADÉLA Freaked Out When Nicole Kidman Mentioned Her & Gives Jimmy an Iconic Swaggerina Dance Lesson',
 'Wheel of Musical Impressions on The Tonight Show Starring Jimmy Fallon',
 'Imposter Challenge with SUGA | The Tonight Show Starring Jimmy Fallon',
 'Will It Fit? with BTS | The Tonight Show Starring Jimmy Fallon',
 "Taylor Swift Talks Travis Kelce's Proposal, Addresses Selena Gomez, Ed Sheeran & Super Bowl Rumors",
 'Whisper Challenge with Zendaya | The Tonight Show Starring Jimmy Fallon',
 'Gianmarco Soresi Stand-Up: ChatGPT, Musical Theater Major | The Tonight Show Starring Jimmy Fallon',
 'Trump Lights National Christmas Tree at the White House, Jensen Huang Testifies Before Senate',
 'Noga Erez: People, I hope you know the world is ending./Call Your Mommy | The Tonight Show',
 'Billy Joel and Jimmy Fallon Form 2-Man Doo-Wop Group Using iPad App',
 'Password with Billy Crystal, Joe Keery and St. Vincent | The Tonight Show Starring Jimmy Fallon'
 ];
 const desc='A video essay exploring the history of cinema and culture with expert analysis. Learn about the historical context.';
 for(const title of titles)assert.equal(qualify(sample(undefined,{title,description:desc,channelTitle:'The Tonight Show Starring Jimmy Fallon',categoryId:'24'})),null,title);
 assert.equal(qualify(sample(undefined,{title:"NBA Legends Break Their Silence on Tacko Fall's INSANE Comeback",description:desc,channelTitle:'SHOTV',categoryId:'17'})),null);
 assert.equal(qualify(sample(undefined,{title:'Bert Kreischer vs Shane Gillis (ft. Louis CK)',description:desc,channelTitle:'Podcast Cringe',categoryId:'23'},{duration:'PT24M4S'})),null);
 assert.equal(qualify(sample(undefined,{title:'Celebrity actress talks about her new movie and viral reaction',description:desc,categoryId:'24'})),null);
});
test('real sports analysis, in-depth interviews and complete long comedy specials can qualify; clips cannot',()=>{
 assert.ok(qualify(sample(undefined,{title:'Basketball tactics: how the pick and roll works',description:'Tactical analysis of spacing and decisions in basketball.',categoryId:'17'})));
 assert.ok(qualify(sample(undefined,{title:'Interview: In-depth discussion of the physics of black holes',description:'A research-based discussion of astrophysics.',categoryId:'24'},{duration:'PT45M'})));
 const comedy={title:'An Evening of Stand-Up Comedy — full special',description:'A complete show',categoryId:'23'};
 assert.equal(qualify(sample(undefined,comedy,{duration:'PT1H2M'})).format,'comedy');
 assert.equal(qualify(sample(undefined,comedy,{duration:'PT5M'})),null);
 assert.equal(qualify(sample(undefined,{...comedy,title:'Full stand-up special clip or teaser'},{duration:'PT47M'})),null);
 assert.equal(qualify(sample(undefined,comedy,{duration:'PT1H2M'}),{strict:true}),null);
});
