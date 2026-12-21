// Rules shared by the browser and Netlify. No popularity or viewing-time signals.
export const MISSION_STATEMENT = 'I consider YouTube content educational when it contributes meaningfully to my knowledge, understanding, skills or intellectual development. This extends beyond traditional academic subjects to include thoughtful video essays, cultural commentary, documentaries, critical analysis and well-researched explorations of virtually any subject. I value content that encourages curiosity, challenges my assumptions, introduces new perspectives or deepens my appreciation of how and why things work. Entertainment can absolutely be educational when it offers genuine substance and insight. However, I exclude superficial content, passive entertainment, celebrity voyeurism and videos primarily designed to capture attention without providing meaningful or lasting intellectual value.';
export const TOPICS = {
  science: {name:'Science & nature',pattern:'physics|quantum|astronom|cosmolog|space|universe|chemistr|geolog|climate|science|nature|ecolog|animal|biology|wildlife|מדע|פיזיקה|כימיה|אסטרונומיה|טבע',query:'science explained',he:'מדע פיזיקה הרצאה'},
  math: {name:'Math & logic',pattern:'math|algebra|calculus|geometry|probability|statistics|theorem|logic|number theory|מתמטיקה|אלגברה|חשבון דיפרנציאלי|לוגיקה|סטטיסטיקה',query:'mathematics concepts explained',he:'מתמטיקה שיעור'},
  health: {name:'Medicine & biology',pattern:'medicin|medical|health|biolog|anatom|physiolog|disease|neuro|genetic|cell|immun|evolution|nutrition|רפואה|ביולוגיה|אנטומיה|פיזיולוגיה|בריאות',query:'biology medicine educational lecture',he:'רפואה ביולוגיה הרצאה'},
  history: {name:'History & archaeology',pattern:'histor|ancient|medieval|empire|archaeolog|renaissance|revolution|civilization|world war|holocaust|historical|היסטוריה|ארכאולוגיה|ארכיאולוגיה|עתיקות',query:'history documentary',he:'היסטוריה הרצאה'},
  philosophy: {name:'Philosophy & ideas',pattern:'philosoph|ethics|ethical|moral|religion|theolog|plato|aristotle|kant|nietzsche|faith|stoic|פילוסופיה|אתיקה|מוסר|אפלטון|אריסטו',query:'philosophy ideas video essay',he:'פילוסופיה הרצאה'},
  society: {name:'Society, law & politics',pattern:'politic|government|democra|constitution|society|sociolog|law|legal|public policy|geopolitic|international relations|פוליטיקה|ממשל|משפט|דמוקרטיה|חברה',query:'government society politics explained',he:'חברה משפט הרצאה'},
  economics: {name:'Economics & business',pattern:'econom|finance|financial|market|invest|business|trade|inflation|capitalism|entrepreneur|monetary|accounting|כלכלה|עסקים|השקעות|מסחר',query:'economics business concepts explained',he:'כלכלה שיעור'},
  tech: {name:'Technology & AI',pattern:'comput|programming|algorithm|artificial intelligence|machine learning|engineering|software|robot|technology|cybersecurity|coding|electronics|מחשבים|תכנות|בינה מלאכותית|הנדסה|אלקטרוניקה',query:'technology explained',he:'מחשבים תכנות מדריך'},
  psychology: {name:'Psychology & learning',pattern:'psycholog|cognition|cognitive|brain|memory|behavior|behaviour|learning science|education|attention|consciousness|פסיכולוגיה|זיכרון|קוגניציה|תודעה',query:'psychology cognitive science explained',he:'פסיכולוגיה הרצאה'},
  arts: {name:'Art, music & literature',pattern:'literatur|literary|poetry|novel|painting|sculpture|art history|music theory|music education|architecture|shakespeare|drawing|photography|אמנות|ספרות|ציור|מוזיקה|צילום',query:'art and music theory explained',he:'אמנות ספרות שיעור'},
  culture: {name:'Culture, media & criticism',pattern:'cultur|cinema|film|media literacy|media studies|video essay|criticism|game design|screenwriting|storytelling|filmmaking|practical effects|special effects|visual effects|cultural commentary|pop culture|animation|documentary|תרבות|קולנוע|ביקורת|תקשורת|ניתוח סרט|סרט תיעודי',query:'cultural commentary video essay',he:'תרבות קולנוע ביקורת ניתוח'},
  language: {name:'Languages & linguistics',pattern:'linguistic|language|phonetic|grammar|syntax|semantics|etymology|french|english lesson|hebrew lesson|vocabulary|בלשנות|דקדוק|אוצר מילים|שפות',query:'language learning linguistics lesson',he:'שפה בלשנות שיעור'},
  torah: {name:'Torah & Jewish learning',pattern:'torah|talmud|gemara|gemora|mishnah|mishna|halach|halakh|shiur|parash|parsh[ai]|daf yomi|tanach|tanakh|chumash|rambam|\\brashi\\b|midrash|mussar|hasid|chasid|jewish thought|judaism|rav kook|rabbi sacks|chabad|תורה|גמרא|תלמוד|משנה|הלכה|פרשה|פרשת|דף יומי|תנ[״"׳]?ך|חומש|רמב[״"]ם|רש[״"]י|מחשבת ישראל|חסידות|מדרש|יהדות',query:'Torah shiur',he:'שיעור תורה'},
  skills: {name:'Practical skills & hobbies',pattern:'diy|repair|woodwork|gardening|cook|recipe|baking|sewing|knitting|craft|how to|tutorial|workshop|mechanic|home improvement|fitness|exercise|technique|carpentry|plumbing|בישול|תיקון|נגרות|גינון|יצירה|תפירה',query:'practical skills tutorial',he:'מדריך מעשי בישול יצירה'}
};
export const KNOWN = Object.fromEntries([
 ['UCEBb1b_L6zDS3xTUrIALZOw','MIT OpenCourseWare'],['UC4EY_qnSeAP1xGsh61eOoJA','YaleCourses'],['UC1t6kKXoBvjdr8m9KJ2Fx7A','Gresham College'],['UCYeF244yNGuFefuFKqxIAXw','Royal Institution'],['UCX6b17PVsYBQ0ip5gyeme-Q','CrashCourse'],['UCYO_jab_esuFRV4b17AJtAw','3Blue1Brown'],['UC4a-Gbdw7vOaccHmFo40b9g','Khan Academy'],['UC7_gcs09iThXybpVgjHZ_7g','PBS Space Time'],['UC9-y-6csu5WGm29I7JiwpnA','Computerphile'],['UCoxcjq-8xIDTYp3uz647V5A','Numberphile']
]);
export const DELAYS=[0,10,20,30,60,90,120,180,300];
export const MIN_SECONDS=240;
export const DEFAULT_TOPICS=['science','history','economics','skills','philosophy','culture'];
// Finite discovery editions: cacheable shared queries, not a unique cache-buster per visitor.
export const DISCOVERY_EDITIONS=[
 ['science','history','philosophy','culture'],
 ['math','health','economics','arts'],
 ['tech','psychology','society','language'],
 ['skills','culture','science','history']
];
export const KODESH_EDITIONS=['all','gemara','thought','parasha'];
export const EDITION_COUNT=DISCOVERY_EDITIONS.length;
export function nextEdition(previous,random=Math.random){
 return Number.isInteger(previous)&&previous>=0&&previous<EDITION_COUNT?(previous+1)%EDITION_COUNT:Math.min(EDITION_COUNT-1,Math.floor(Math.max(0,random())*EDITION_COUNT));
}
export function validVideoIds(list,max=200){
 return Array.isArray(list)?[...new Set(list.filter(id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id)))].slice(0,max):[];
}
export function toggleLibrary(list,id){
 const clean=validVideoIds(list);if(!validVideoIds([id]).length)return clean;
 return clean.includes(id)?clean.filter(x=>x!==id):validVideoIds([id,...clean]);
}
export function rememberDiscovery(previous,shown,max=96){return validVideoIds([...shown,...validVideoIds(previous,max)],max);}
export const KODESH_TOPICS={
 all:{name:'All Kodesh',heName:'כל לימודי הקודש',en:'Torah Jewish learning shiur',he:'שיעור תורה לימוד יהדות'},
 gemara:{name:'Gemara',heName:'גמרא',en:'Gemara Talmud shiur',he:'שיעור גמרא'},
 parasha:{name:'Parasha',heName:'פרשת השבוע',en:'Torah Parasha shiur',he:'שיעור פרשת השבוע'},
 halacha:{name:'Halacha',heName:'הלכה',en:'Halacha Jewish law shiur',he:'שיעור הלכה'},
 thought:{name:'Jewish thought',heName:'מחשבת ישראל',en:'Jewish thought Torah philosophy shiur',he:'שיעור מחשבת ישראל'},
 dafyomi:{name:'Daf Yomi',heName:'דף יומי',en:'Daf Yomi shiur',he:'שיעור דף יומי'},
 tanakh:{name:'Tanakh',heName:'תנ״ך',en:'Tanakh Bible Torah study',he:'שיעור תנ״ך'},
 mussar:{name:'Mussar & Chassidut',heName:'מוסר וחסידות',en:'Mussar Chassidut Torah shiur',he:'שיעור מוסר חסידות'}
};
export const CHANNEL_ID=/^UC[A-Za-z0-9_-]{22}$/;
export const SUBSCRIPTION_BATCH=6;
export function sanitizeSubscriptions(value){
 if(!Array.isArray(value))return [];
 const map=new Map();
 for(const row of value){if(row&&CHANNEL_ID.test(row.id)&&typeof row.name==='string'&&row.name.trim())map.set(row.id,{id:row.id,name:row.name.trim().slice(0,150)});}
 return [...map.values()].slice(0,200);
}
export function toggleSubscription(value,id,name){
 const list=sanitizeSubscriptions(value);
 if(list.some(x=>x.id===id))return list.filter(x=>x.id!==id);
 return sanitizeSubscriptions([...list,{id,name}]);
}
export function publicationLabel(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(value))return '';
 const d=new Date(value);return Number.isNaN(d.valueOf())?'':new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(d);
}
// Evaluate the substance suggested by metadata, not whether the uploader labels
// the video as Education, Entertainment, Gaming, Music, or another category.
// Only explicit Shorts and unusually clear attention-bait/promotion are hard exclusions.
// Ambiguous formats (vlogs, reactions, interviews, gameplay) need stronger evidence.
const shortReject=/#shorts?\b|(?:youtube\.com|youtu\.be)\/shorts\//i;
const clearBait=/\b(?:you won[’']t believe|shocking truth|secret they don[’']t want you to know|guaranteed profit|guaranteed returns|get rich quick|free money giveaway|subscribe to win)\b/i;
const passiveFormat=/(?:\b(?:official (?:music video|audio|trailer)|music video|trailer|teaser|bloopers|pranks?|giveaway|reaction(?: video| to)|reacts to|vlog|day in my life|behind the scenes|unboxing|haul|channel update|channel announcement|special announcement|merch|fundraiser|fundraising|gameplay|let[’']s play|compilation|highlights|celebrity gossip|celebrity drama|celebrity net worth|paparazzi|celebrity dating|celebrity breakup|celebrity wedding|funniest moments|watch me|(?:best|top) \d+ moments|try not to laugh)\b|סרטון קצר|מתיחה|טריילר|רכילות|ולוג)/iu;
const explicitLearning=/(?:\b(?:explains?|explained|explaining|explanation|lecture|lesson|tutorial|course|seminar|workshop|documentary|study|analysis|analyses|guide|introduction|overview|demonstrat\w*|step[- ]by[- ]step|how to|how (?:does|do|is|are|did|can|was|were)|why (?:does|do|is|are|did|we|you)|what (?:is|are|was|were)|learn(?:ing)?|teach(?:ing)?|training|case study|history of|science of|principles of|techniques?|shiur|daf yomi|parash(?:a|at)|parsha|gemara|talmud study|torah study)\b|שיעור|הרצאה|הסבר|מדריך|לימוד|קורס|פרשת השבוע|דף יומי|סוגיה|שיעורי|ביאור)/iu;
const editorialDepth=/(?:\b(?:video essays?|review essays?|critical (?:analysis|review|essay|discussion|thinking)|cultural commentary|social commentary|political analysis|historical context|historical analysis|lessons from|what we can learn from|documentar(?:y|ies)|investigative (?:report|journalism|documentary)|case stud(?:y|ies)|deep dive|in[- ]depth (?:analysis|discussion|exploration|interview|look|report|review|breakdown)|research[- ]based|evidence[- ]based|well[- ]researched|peer[- ]reviewed|primary sources|original research|film (?:analysis|criticism|theory)|literary (?:analysis|criticism)|visual analysis|music theory|musical analysis|game design|level design|tactical analysis|sports analysis|match analysis|strategy breakdown|film study|media literacy|media criticism|philosophical (?:analysis|argument|discussion)|(?:examin(?:es|ing)|investigat(?:es|ing)|analy[sz](?:es|ing)|break(?:s|ing)? down) (?:the|how|why|what|a|an)|breakdown of|(?:explor(?:es|ing)|discuss(?:es|ing)) (?:the (?:history|science|culture|psychology|philosophy|ethics|economics|meaning|impact|origins|evolution|mechanics|context)|how|why)|(?:research|sources|references|citations) (?:and|from|for|include)|(?:how|why) .{1,80} (?:works?|matters?|changed|evolved|shapes?|affects?|was made|were made))\b|סרט תיעודי|תחקיר|מסה וידאו|ביקורת תרבות|ניתוח ביקורתי|ניתוח קולנועי|ניתוח ספרותי|ניתוח מוזיקלי|הקשר היסטורי|דיון מעמיק|מחקר|איך .{1,60} עובד|למה .{1,60} חשוב)/iu;
// These source/format guards are intentionally applied before descriptions:
// talk-show promotional copy and keyword-packed descriptions cannot rescue clips.
const clipSource=/\b(?:the tonight show|tonight show starring|jimmy fallon|jimmy kimmel live|the late show with|the late late show|the graham norton show|the ellen show|watch what happens live|the kelly clarkson show|the drew barrymore show|access hollywood|entertainment tonight|tmz|podcast cringe)\b|^shotv$/iu;
const clipTitle=/\b(?:fallon flashback|the tonight show|tonight show starring|lip sync battle|wheel of musical impressions|whisper challenge|imposter challenge|best friends challenge|will it fit\?|celebrity gossip|celebrity rumors|paparazzi|breaks? (?:their|his|her) silence|insane comeback|you won't believe|celebrity (?:beef|feud|drama)|podcast cringe|stand[- ]?up clip|comedy clip|funniest bits|best of .{1,40} comedy)\b/iu;
const sensational=/\b(?:INSANE|SHOCKING|WILD|CRAZY|UNBELIEVABLE|EXPOSED|DESTROYED|BREAKING)\b.*\b(?:comeback|reaction|rumou?rs|viral|beef|drama|celebrity|fans?|moment|challenge)\b/iu;
const celebrityInterview=/\b(?:interview|talks?|shares?|opens? up|reveals?|teases?|promotes?|joins?|interrupts?|freaked out|didn[’']t realize|celebrates? \d+ years)\b/i;
const promoContext=/\b(?:new (?:movie|album|song|show|single|tour)|in theaters|press tour|fan response|viral ad|super bowl rumours?|celebrity|proposal|red carpet|dating|breakup|cast member|upcoming (?:movie|film|album|tour)|talk show|monologue|gifts?|rumou?rs)\b/i;
const fullComedy=/\b(?:full (?:stand[- ]?up |comedy )?special|(?:stand[- ]?up|comedy) (?:comedy )?special|full stand[- ]?up (?:comedy|show|performance))\b/i;
const comedyExcerpt=/\b(?:clip|clips|excerpt|preview|trailer|teaser|reaction|reacts|highlights|best moments|compilation|interview|shorts?)\b/i;
// Educational discussion about gaming is welcome; directions for winning or
// progressing inside a specific game are not. Metadata alone isn't infallible.
const gameContext=/\b(?:video games?|gaming|gameplay|gamer|game design|game industry|games industry|gta\s*(?:[ivx]+|\d+)?|grand theft auto|minecraft|fortnite|roblox|elden ring|red dead redemption|call of duty|warzone|skyrim|zelda|baldur[’']?s gate|valorant|genshin impact|league of legends|world of warcraft|clash royale|destiny 2|pokemon|pokémon|cyberpunk 2077|assassin[’']?s creed|loot locations?|loot drops?|boss fight|side quests?|speedrun|walkthrough|xp farm|achievement hunting)\b|משחקי מחשב|משחקי וידאו|גיימינג|גיימפליי/iu;
const gameAnalysis=/\b(?:gam(?:e|es|ing) industry|video game industry|game development|game design|level design|narrative design|interactive storytelling|video essay|critical analysis|cultural (?:commentary|analysis)|historical (?:context|analysis)|history of (?:gaming|video games?|the games? industry)|(?:philosophy|psychology|economics|politics|themes?|messages?|meaning|symbolism|ethics|art|history|behind the scenes|impact|legacy|innovation) (?:of|in|behind)|(?:why|how) .{1,125} (?:revolutioni[sz]\w*|revolutionary|changed|transformed|reshaped|reinvented|redefined|influenced|shaped|innovated|tells? (?:a|its) story|works?|matters?)|(?:revolutionary|groundbreaking|industry[- ]changing) (?:game|design|technology)|(?:game|gaming|games|gameplay|narrative|storytelling|mechanics|design) analysis|documentary)\b|ניתוח משחק|תעשיית המשחקים|עיצוב משחקים|משמעות המשחק|מסרים במשחק|ביקורת משחקים|סרט תיעודי/iu;
const definiteProgress=/\b(?:walkthrough|walk[- ]through|let[’']s play|full gameplay|gameplay (?:part|episode)|playthrough|speedrun|100% completion|all (?:loot|collectibles?|chests?|secrets?|rewards?|achievements?|trophies|weapons?|locations?)|(?:loot|chest|collectible|secret|weapon|item|treasure) locations?|(?:mission|quest|boss|level|chapter|raid) (?:guide|walkthrough|solution)|(?:best|meta|op|overpowered) (?:loadouts?|builds?|weapons?|settings|gear|classes|perks)|(?:xp|experience|money|gold|resource|diamond|loot) farm(?:ing)?|cheat codes?|glitches? (?:to|for) (?:get|earn|unlock)|(?:beginner(?:s|’s|’)?|starter|ultimate|progression) guide|(?:tips|tricks) (?:and|&) (?:tips|tricks)|how to (?:win|beat|complete|finish|clear|unlock|find|locate|farm|grind|level up|rank up|collect|get|earn|make money|obtain|reach|escape|progress|advance|upgrade|equip|craft|solve|survive)|where to (?:find|get|loot|buy|collect|unlock|farm)|how (?:do|can) (?:i|you|we) (?:unlock|find|beat|get)|(?:location|locations) guide)\b|איך (?:להשיג|למצוא|לנצח|לעבור|לפתוח)|מיקום (?:של|כל)|מדריך משימות|מדריך למתחילים|איך לעלות רמה/iu;
const gameplayInstruction=/\b(?:guide|tutorial|tip(?:s)?|tricks?|how to|step[- ]by[- ]step|level up|rank up|loot|loadout|quest|mission|boss|unlock|farm|gameplay|playthrough|walkthrough|best build)\b|מדריך|טיפים|טריקים|משימה|שלב/iu;
function gamingFilter(title,desc,category){
 const inGame=category==='20'||gameContext.test(title)||gameContext.test(desc.slice(0,450));
 if(!inGame)return {reject:false,analysis:false};
 const titleAnalysis=gameAnalysis.test(title),descAnalysis=gameAnalysis.test(desc.slice(0,2000));
 // Explicit progression instructions always lose, even with an educational disclaimer.
 if(definiteProgress.test(title))return {reject:true,analysis:false};
 if(gameplayInstruction.test(title)&&!titleAnalysis)return {reject:true,analysis:false};
 // Reject gameplay-only and ambiguous clips; analysis needs actual critical signals.
 if(!titleAnalysis&&!descAnalysis)return {reject:true,analysis:false};
 return {reject:false,analysis:true};
}
const educationCats=new Set(['27','28']);
const entertainmentCats=new Set(['10','17','20','23','24']);
function formatOf(title,desc){
 const content=title+' '+desc.slice(0,1000);
 if(/\bdocumentar(?:y|ies)\b|סרט תיעודי|תחקיר/iu.test(content))return 'documentary';
 if(/\b(?:lecture|seminar|shiur)\b|שיעור|הרצאה/iu.test(title))return 'lecture';
 if(/\b(?:tutorial|how to|step[- ]by[- ]step)\b|מדריך/iu.test(title))return 'tutorial';
 if(editorialDepth.test(content))return 'essay';
 return 'explainer';
}
function substantiveMetadata(title,desc,category,known){
 const description=desc.slice(0,3500).split(/\r?\n/).filter(line=>!/^\s*(?:subscribe|follow me|follow us|shop|buy now|use code|affiliate links?|learn more at|learn more:|support (?:me|the channel)|sponsor(?:ed)? by)\b/i.test(line)).join(' ').replace(/\blearn more\b/gi,''),titleLearning=explicitLearning.test(title),descLearning=explicitLearning.test(description),
       titleDepth=editorialDepth.test(title),descDepth=editorialDepth.test(description);
 const risky=passiveFormat.test(title);
 if(risky){
   // A film-analysis reaction, music breakdown, educational vlog or gameplay design
   // essay can qualify. A generic "educational" disclaimer does not rescue a passive title.
   return (titleDepth&&(descLearning||descDepth||/\b(?:video essay|documentary|critical analysis|cultural commentary|historical analysis)\b/iu.test(title)))||(titleLearning&&(descLearning||descDepth))||(descDepth&&description.trim().split(/\s+/).length>=12);
 }
 // A strong description can establish substance even if an essay's creative title is abstract.
 return titleDepth||descDepth||titleLearning||descLearning||
   (known&&educationCats.has(category)&&topicOf(title,'','other')!=='other');
}
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const safeNumber=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
export function duration(s='') {
 const m=/^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s);
 return m?(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0):0;
}
function matches(text,pattern){return (text.match(new RegExp(pattern,'giu'))||[]).length;}
export function topicOf(title='',description='',fallback='other'){
 if(matches(title,TOPICS.torah.pattern)>0 || matches(description.slice(0,1000),TOPICS.torah.pattern)>=2)return 'torah';
 const ranked=Object.entries(TOPICS).map(([key,t])=>[key,matches(title,t.pattern)*4+Math.min(4,matches(description.slice(0,1200),t.pattern))]).sort((a,b)=>b[1]-a[1]);
 return ranked[0][1]>0?ranked[0][0]:fallback;
}
function thumb(s){for(const k of ['maxres','standard','high','medium','default']){const url=s.thumbnails?.[k]?.url;try{const u=new URL(url);if(u.protocol==='https:'&&['i.ytimg.com','img.youtube.com'].includes(u.hostname))return u.href;}catch{}}return '';}
export function qualify(v,{strict=false,language='all',region='',fallback='other'}={}){
 const s=v?.snippet||{},d=v?.contentDetails||{},st=v?.status||{},title=s.title||'',desc=s.description||'',category=String(s.categoryId||''),known=Object.hasOwn(KNOWN,s.channelId||'');
 const seconds=duration(d.duration);
 if(!/^[\w-]{11}$/.test(v?.id||'')||!s.channelId||!title||!seconds||seconds<MIN_SECONDS||st.embeddable!==true||st.privacyStatus!=='public'||s.liveBroadcastContent!=='none'||d.contentRating?.ytRating==='ytAgeRestricted')return null;
 if(clearBait.test(title)||shortReject.test(title)||shortReject.test(desc)||clipSource.test(s.channelTitle||'')||clipTitle.test(title)||sensational.test(title))return null;
 const game=gamingFilter(title,desc,category);if(game.reject)return null;
 // Short celebrity interviews and promotion are not rescued by words such as "history" or "explains".
 if(celebrityInterview.test(title)&&promoContext.test(title+' '+desc.slice(0,600))&&!editorialDepth.test(title))return null;
 if(seconds<1200&&celebrityInterview.test(title)&&!editorialDepth.test(title)&&!explicitLearning.test(title)&&!(editorialDepth.test(desc)&&!promoContext.test(title+' '+desc.slice(0,600))))return null;
 const longComedy=seconds>=2100&&fullComedy.test(title)&&!comedyExcerpt.test(title);
 if(fullComedy.test(title)&&!longComedy&&!editorialDepth.test(title))return null;
 // Entertainment-labeled uploads need more than a boilerplate 'learn' phrase
 // in the description. Real essay/analysis/documentary signals remain valid.
 if(!longComedy&&!game.analysis&&entertainmentCats.has(category)&&!explicitLearning.test(title)&&!editorialDepth.test(title)&&!editorialDepth.test(desc))return null;
 if(region&&(d.regionRestriction?.blocked?.includes(region)||(d.regionRestriction?.allowed&&!d.regionRestriction.allowed.includes(region))))return null;
 const lang=(s.defaultAudioLanguage||s.defaultLanguage||'').toLowerCase();
 if(language!=='all'&&lang&&!lang.startsWith(language==='he'?'he':language)&&!(language==='he'&&lang.startsWith('iw')))return null;
 const topic=longComedy||game.analysis?'culture':topicOf(title,desc,fallback);
 // The optional Education-only setting still restricts category; broad mode never
 // excludes a genre solely because the uploader chose an entertainment category.
 if(strict&&category!=='27')return null;
 if(!longComedy&&!game.analysis&&!substantiveMetadata(title,desc,category,known))return null;
 return {id:v.id,title,channel:s.channelTitle||'YouTube creator',channelId:s.channelId,description:desc.slice(0,360),thumbnail:thumb(s),seconds,topic,published:s.publishedAt||'',known,category,language:lang,madeForKids:st.madeForKids===true,
   format:longComedy?'comedy':game.analysis?'essay':formatOf(title,desc)};
}
export function newProfile(old={}){
 const rating={...Object.fromEntries(Object.keys(TOPICS).map(k=>[k,2])),other:2};
 for(const k of Object.keys(rating))rating[k]=clamp(safeNumber(old.interests?.[k],2),0,3);
 const validDelay=(v,d)=>DELAYS.includes(Number(v))?Number(v):d;
 return {interests:rating,depth:['quick','deep'].includes(old.depth)?old.depth:'balanced',exploration:[0,5,10,15,20,25,30,35,40,45,50].includes(Number(old.exploration))?Number(old.exploration):15,learning:{...(old.learning||{})},channelLearning:{...(old.channelLearning||{})},blockedChannels:Array.isArray(old.blockedChannels)?old.blockedChannels.slice(0,500):[],exclude:String(old.exclude||'').slice(0,300),manualDelay:validDelay(old.manualDelay??old.delay,60),educationDelay:validDelay(old.educationDelay,10),format:['lecture','tutorial','explainer','essay','documentary','comedy'].includes(old.format)?old.format:'any'};
}
export function applyFeedback(p,v,kind){
 const a={more:.3,less:-.3,learned:.2}[kind]||0;
 if(kind==='block'){p.blockedChannels=[...new Set([...p.blockedChannels,v.channelId])].slice(-500);return p;}
 p.learning[v.topic]=clamp(safeNumber(p.learning[v.topic],0)+a,-1.25,1.25);
 p.channelLearning[v.channelId]=clamp(safeNumber(p.channelLearning[v.channelId],0)+a/2,-.6,.6);
 if(Object.keys(p.channelLearning).length>500)delete p.channelLearning[Object.keys(p.channelLearning)[0]];
 return p;
}
export function visible(v,p,{search=false,strict=false,maxMinutes=0}={}){
 if(p.blockedChannels.includes(v.channelId))return false;
 if(!search&&p.interests[v.topic]===0)return false;
 if(strict&&v.category!=='27')return false;
 if(maxMinutes&&v.seconds>maxMinutes*60)return false;
 return !p.exclude.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).some(x=>v.title.toLowerCase().includes(x));
}
function stable(s){let h=2166136261;for(const x of s){h^=x.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
export function rank(v,p,seed){return 3*safeNumber(p.interests[v.topic],2)+2*safeNumber(p.learning[v.topic],0)+safeNumber(p.channelLearning[v.channelId],0)+(p.format===v.format?1.2:0)+stable(seed+v.id)*2;}
export function orderFeed(videos,p,seed){
 const ranked=[...videos].sort((a,b)=>rank(b,p,seed)-rank(a,p,seed));const result=[],counts=new Map();
 // Diversify the first page without limiting the total number per channel.
 for(let round=0;ranked.length;round++){
   for(let i=0;i<ranked.length;){const v=ranked[i],n=counts.get(v.channelId)||0;if(n<=round){result.push(v);counts.set(v.channelId,n+1);ranked.splice(i,1);}else i++;}
 }
 return result;
}
export function rotatingFeed(videos,p,seed,recent=[],bilingual=false){
 const seen=new Set(validVideoIds(recent,96));
 const ranked=orderFeed(videos,p,seed);
 const prioritize=list=>[...list.filter(v=>!seen.has(v.id)),...list.filter(v=>seen.has(v.id))];
 if(!bilingual)return prioritize(ranked);
 const hebrew=v=>/^(he|iw)/i.test(v.language||'')||(!v.language&&/[\u0590-\u05ff]/.test(v.title||''));
 const he=prioritize(ranked.filter(hebrew)),en=prioritize(ranked.filter(v=>!hebrew(v))),result=[];
 // Alternate both language groups when available; fall back gracefully when one is empty.
 for(let i=0;i<Math.max(he.length,en.length);i++){if(en[i])result.push(en[i]);if(he[i])result.push(he[i]);}
 return result;
}
export function searchRelevant(v,q){
 const stop=new Set(['how','what','why','does','with','from','about','the','and','for','of','to','in','is','are','explained','lecture','tutorial','lesson','learn','explain','של','על','את','מה','איך']);
 const tokens=(q.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(t=>t.length>=2&&!stop.has(t));
 if(!tokens.length)return true;
 const hay=(v.title+' '+v.channel+' '+v.description).toLowerCase();
 return tokens.filter(t=>hay.includes(t)).length>=Math.max(1,Math.ceil(tokens.length*.5));
}

// A user can make the discovery mix more exploratory; the filter itself never
// relaxes. All signals are explicit, origin-local actions (no watch-time).
const RELATED={science:['math','health','tech'],math:['science','tech','economics'],health:['science','psychology'],history:['society','philosophy','culture','torah'],philosophy:['history','psychology','society','torah'],society:['history','economics','philosophy'],economics:['math','society','tech'],tech:['science','math','skills'],psychology:['health','philosophy','society'],arts:['culture','history','skills'],culture:['arts','history','philosophy'],language:['culture','history','psychology'],skills:['tech','arts','science'],torah:['history','philosophy','language']};
export function recordInterest(p,topic,amount=.12){
 if(!Object.hasOwn(TOPICS,topic))return;
 p.learning[topic]=clamp(safeNumber(p.learning[topic],0)+amount,-1.25,1.25);
}
export function personalFeed(videos,p,seed,recent=[],{subscriptions=[],saved=[],bilingual=false}={}){
 const recentIds=new Set(recent),followed=new Set(subscriptions.map(s=>s.id)),savedIds=new Set(saved);
 const priority=new Set(Object.keys(TOPICS).filter(k=>p.interests[k]>=3||safeNumber(p.learning[k],0)>.15));
 if(!priority.size)for(const k of DEFAULT_TOPICS)if(p.interests[k]>0)priority.add(k);
 const related=new Set([...priority].flatMap(k=>RELATED[k]||[]).filter(k=>!priority.has(k)));
 const depth=v=>p.depth==='quick'?(v.seconds<=1200?1.6:0):p.depth==='deep'?(v.seconds>=1800?1.6:0):0;
 const strength=v=>rank(v,p,seed)+depth(v)+(followed.has(v.channelId)?3:0)+(savedIds.has(v.id)?1:0)-(recentIds.has(v.id)?50:0);
 const ordered=[...videos].sort((a,b)=>strength(b)-strength(a));
 const buckets=[[],[],[]];
 for(const v of ordered)buckets[followed.has(v.channelId)||priority.has(v.topic)?0:related.has(v.topic)?1:2].push(v);
 // 20-slot cycle: 60/25/15 by default, with adjustable exploration.
 const explorer=Math.round(p.exploration/5),relatedCount=Math.min(5,20-explorer),familiar=20-explorer-relatedCount;
 const cycle=[];let a=0,b=0,c=0;
 for(let i=0;i<20;i++){const demands=[familiar*(i+1)/20-a,relatedCount*(i+1)/20-b,explorer*(i+1)/20-c];const k=demands.indexOf(Math.max(...demands));cycle.push(k);if(k===0)a++;else if(k===1)b++;else c++;}
 const result=[],count=new Map();const he=v=>/^(he|iw)/i.test(v.language||'')||(!v.language&&/[\u0590-\u05ff]/.test(v.title||''));
 while(buckets.some(x=>x.length)){
  const target=cycle[result.length%20],order=[target,...[0,1,2].filter(k=>k!==target)];
  const all=buckets.flat(),newAvailable=all.some(v=>!recentIds.has(v.id));
  const matching=v=>!newAvailable||!recentIds.has(v.id);
  const min=Math.min(...all.filter(matching).map(v=>count.get(v.channelId)||0));
  const preferredLanguage=bilingual?result.length%2===1:null;
  let picked=null;
  for(const enforceLang of bilingual?[true,false]:[false]){
   for(const k of order){const index=buckets[k].findIndex(v=>matching(v)&&(count.get(v.channelId)||0)<=min&&(!enforceLang||he(v)===preferredLanguage));if(index>=0){picked=buckets[k].splice(index,1)[0];break;}}
   if(picked)break;
  }
  if(!picked)break;
  result.push(picked);count.set(picked.channelId,(count.get(picked.channelId)||0)+1);
 }
 return result;
}
