import {TOPICS,KODESH_TOPICS,DELAYS,CHANNEL_ID,SUBSCRIPTION_BATCH,sanitizeSubscriptions,toggleSubscription,publicationLabel,newProfile,applyFeedback,visible,rotatingFeed,nextEdition,EDITION_COUNT,validVideoIds,toggleLibrary,rememberDiscovery,topicOf,personalFeed,recordInterest} from './core.mjs';
import {parseLink} from './manual.mjs';
import {suggestionsFor} from './suggestions.mjs';
// Keep the existing origin-local storage key: rebranding must not reset V2–V5 preferences.
const $=id=>document.getElementById(id),KEY='deliberate-learning-v3',OLD='deliberate-learning-v1',PAGE=24;
const validEdition=n=>Number.isInteger(n)&&n>=0&&n<EDITION_COUNT?n:null;
function loadState(){
 try{
  const saved=JSON.parse(localStorage.getItem(KEY)||'null'),legacy=!saved?JSON.parse(localStorage.getItem(OLD)||'null'):null,raw=saved||legacy||{};
  return {onboarded:raw.onboarded===true||(raw.onboarded===undefined&&(!!saved||!!legacy)),profile:newProfile(raw.profile||{}),feedback:Object.fromEntries(Object.entries(raw.feedback||{}).filter(([,v])=>v?.at>Date.now()-30*86400000).slice(-500)),subscriptions:sanitizeSubscriptions(raw.subscriptions),library:validVideoIds(raw.library),editions:{discover:validEdition(raw.editions?.discover),kodesh:validEdition(raw.editions?.kodesh)},recentDiscovery:{discover:validVideoIds(raw.recentDiscovery?.discover,96),kodesh:validVideoIds(raw.recentDiscovery?.kodesh,96)},recent:(Array.isArray(raw.recent)?raw.recent:[]).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.slice(0,120)).slice(0,20),filters:{language:['en','he'].includes(raw.filters?.language)?raw.filters.language:'all',kodeshLanguage:['en','he'].includes(raw.filters?.kodeshLanguage)?raw.filters.kodeshLanguage:'all',filter:raw.filters?.filter==='strict'?'strict':'broad',maxMinutes:[0,15,30,60,120].includes(Number(raw.filters?.maxMinutes))?Number(raw.filters.maxMinutes):0}};
 }catch{return {onboarded:false,profile:newProfile(),feedback:{},subscriptions:[],library:[],editions:{discover:null,kodesh:null},recentDiscovery:{discover:[],kodesh:[]},recent:[],filters:{language:'all',kodeshLanguage:'all',filter:'broad',maxMinutes:0}};}
}
let state=loadState();function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}
let section='discover',activeTopic='all',activeQuery='',creatorId='',creatorName='',subscriptionGroup=0,raw=[],shown=PAGE,nextCursor=null,loading=false,controller=null,requestId=0,partial=false,lastError='',current=null,timer=null,watchId=0,manualController=null,player=null;
let edition=0,feedSeed='',recentlyShown=[],libraryQueue=[],unavailableSaved=new Set();
let catalogueInfo='',liveCursor=null,liveStarted=false,liveExhausted=false,liveBusy=false,liveWarning='',warming=false;
const creatorNames=new Map(state.subscriptions.map(x=>[x.id,x.name]));
let suggestionItems=[],suggestionIndex=-1;
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const button=(txt,cls,fn)=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
const isFollowing=id=>state.subscriptions.some(s=>s.id===id);
const isRotating=()=>['discover','kodesh'].includes(section)&&!activeQuery&&activeTopic==='all';
const isCatalogue=()=>['discover','kodesh','subscriptions','creator','library'].includes(section);
function labelDelay(n){if(!n)return 'No delay';return n<60?n+' sec':n%60===0?(n/60)+' min':Math.floor(n/60)+' min '+(n%60)+' sec';}
function delayOptions(select,value){select.replaceChildren(...DELAYS.map(n=>{const o=el('option','',labelDelay(n));o.value=String(n);return o;}));select.value=String(value);}
function updateManualDelay(){$('manualDelayNote').textContent='Viewing delay: '+labelDelay(state.profile.manualDelay)+'. Change this in Settings.';}
function formatDuration(v){let n=v.seconds,m=Math.floor(n/60),s=n%60;return m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');}
function notice(text,error=false){$('notice').hidden=!text;$('notice').textContent=text;$('notice').classList.toggle('error',error);}
function manualStatus(text){$('manualStatus').hidden=!text;$('manualStatus').textContent=text;}
function goCreator(id,name){if(!CHANNEL_ID.test(id))return;creatorNames.set(id,name);closeSuggestions();const hash='#creator/'+id;if(location.hash===hash)route();else location.hash=hash;}
function followLabel(b,id,name){const followed=isFollowing(id);b.textContent=followed?'Following':'Follow';b.setAttribute('aria-pressed',String(followed));b.setAttribute('aria-label',(followed?'Unfollow ':'Follow ')+name);b.classList.toggle('followed',followed);}
function followButton(id,name){const b=button('Follow','follow-btn',()=>changeFollow(id,name));b.dataset.followId=id;b.dataset.followName=name;followLabel(b,id,name);return b;}
function changeFollow(id,name){
 if(!CHANNEL_ID.test(id))return;
 if(!isFollowing(id)&&state.subscriptions.length>=200){alert('You can follow up to 200 creators in this browser.');return;}
 const wasFollowing=isFollowing(id);
 state.subscriptions=toggleSubscription(state.subscriptions,id,name);
 if(!wasFollowing){const v=raw.find(v=>v.channelId===id)||((current?.video.channelId===id)?current.video:null);if(v)recordInterest(state.profile,v.topic,.18);}
 if(!wasFollowing&&isFollowing(id))state.profile.blockedChannels=state.profile.blockedChannels.filter(c=>c!==id);
 creatorNames.set(id,name);save();
 if(section==='subscriptions'){subscriptionGroup=Math.min(subscriptionGroup,Math.max(0,Math.ceil(state.subscriptions.length/SUBSCRIPTION_BATCH)-1));renderSubscriptions();begin();}
 else{
  for(const b of document.querySelectorAll('[data-follow-id]'))if(b.dataset.followId===id)followLabel(b,id,b.dataset.followName);
  syncCreatorFollow();
 }
}
const isSaved=id=>state.library.includes(id);
function saveLabel(b,id){const saved=isSaved(id);b.textContent=saved?'Saved':'Save';b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',(saved?'Remove from':'Save to')+' library');b.classList.toggle('saved',saved);}
function saveButton(v){const b=button('Save','save-btn',()=>changeSaved(v.id));b.dataset.saveId=v.id;saveLabel(b,v.id);return b;}
function updateLibraryPanel(){
 $('libraryCount').textContent=state.library.length+' saved';
 $('libraryEmpty').hidden=state.library.length>0;
 $('libraryUnavailable').hidden=!unavailableSaved.size;
 $('libraryUnavailableText').textContent=unavailableSaved.size+' saved video'+(unavailableSaved.size===1?' is':'s are')+' unavailable or no longer meet the learning filter.';
}
function changeSaved(id){
 if(!isSaved(id)&&state.library.length>=200){alert('You can save up to 200 videos in this browser.');return;}
 const wasSaved=isSaved(id);state.library=toggleLibrary(state.library,id);if(!wasSaved){const v=raw.find(v=>v.id===id)||((current?.video.id===id&&!current.manual)?current.video:null);if(v)recordInterest(state.profile,v.topic,.15);}save();
 for(const b of document.querySelectorAll('[data-save-id]'))if(b.dataset.saveId===id)saveLabel(b,id);
 if(current&&!current.manual&&current.video.id===id)saveLabel($('watchSave'),id);
 if(section==='library'){
  raw=raw.filter(v=>isSaved(v.id));libraryQueue=libraryQueue.filter(v=>isSaved(v));unavailableSaved.delete(id);nextCursor=libraryQueue.length?'library-next':null;updateLibraryPanel();render();
 }
}
function channelLink(id,name){const b=button(name,'channel-link',()=>goCreator(id,name));if(!CHANNEL_ID.test(id))b.disabled=true;return b;}
function renderSubscriptions(){
 const entries=state.subscriptions,groups=Math.ceil(entries.length/SUBSCRIPTION_BATCH),start=subscriptionGroup*SUBSCRIPTION_BATCH;
 $('followCount').textContent=entries.length+' followed';
 $('noSubscriptions').hidden=entries.length>0;
 $('subscriptionList').replaceChildren(...entries.map(c=>{const row=el('div','subscription-item');const mark=el('span','creator-initial',c.name.trim().charAt(0).toUpperCase());mark.setAttribute('aria-hidden','true');row.append(mark,channelLink(c.id,c.name),followButton(c.id,c.name));return row;}));
 $('subscriptionPaging').hidden=groups<=1;$('previousCreators').disabled=subscriptionGroup===0;$('nextCreators').disabled=subscriptionGroup>=groups-1;
 $('creatorGroup').textContent=entries.length?'Showing uploads from creators '+(start+1)+'–'+Math.min(start+SUBSCRIPTION_BATCH,entries.length)+' of '+entries.length:'';
}
function chips(){
 const options=section==='kodesh'?Object.entries(KODESH_TOPICS).map(([k,v])=>[k,v.name+' · '+v.heName]):[['all','All subjects'],...Object.entries(TOPICS).filter(([k])=>k!=='torah').map(([k,v])=>[k,v.name])];
 $('subjects').hidden=!['discover','kodesh'].includes(section);
 $('subjects').replaceChildren(...options.map(([k,name])=>{const b=button(name,'chip',()=>{activeTopic=k;activeQuery='';$('query').value='';closeSuggestions();begin();});b.setAttribute('aria-pressed',String(!activeQuery&&k===activeTopic));return b;}));
}
function syncCreatorFollow(){
 const b=$('creatorFollow');b.hidden=section!=='creator'||!creatorName;
 if(section==='creator'&&creatorName)followLabel(b,creatorId,creatorName);
}
function heading(){
 const searching=!!activeQuery;
 $('browse-title').textContent=section==='kodesh'?'Kodesh · קודש':section==='subscriptions'?'Following':section==='library'?'Library':section==='creator'?(creatorName||'Creator'):'Discover';
 $('pageDescription').textContent=section==='kodesh'?'Torah learning in Hebrew and English, from across the Jewish learning world.':section==='subscriptions'?'Educational uploads from the creators you follow.':section==='library'?'A collection of videos you’ve chosen to keep.':section==='creator'?'Explore this creator’s educational uploads.':'Feed your curiosity, not the algorithm.';
 $('catalogueTitle').textContent=section==='creator'?'Educational uploads':section==='subscriptions'?'Latest educational uploads':section==='library'?'Saved videos':searching?'Search results':section==='kodesh'?(activeTopic==='all'?'Learn Torah':KODESH_TOPICS[activeTopic]?.name||'Learn Torah'):activeTopic==='all'?'Recommended learning':TOPICS[activeTopic]?.name||'Discover';
 $('catalogueSubtitle').textContent=searching?'Educational matches for “'+activeQuery+'”':section==='kodesh'?'Shiurim and Jewish learning · שיעורים ולימוד':section==='creator'?'Newest eligible videos first.':section==='subscriptions'?'Newest eligible videos in the selected group.':section==='library'?'Rechecked for educational eligibility.':activeTopic==='all'?'Find something worth learning.':'';
 $('searchForm').hidden=!['discover','kodesh'].includes(section);
 $('query').placeholder=section==='kodesh'?'Search Torah, shiurim, rabbis… / חיפוש שיעורים':'Search a subject, concept or creator…';
 $('torahResources').hidden=section!=='kodesh'&&!(searching&&topicOf(activeQuery,'')==='torah');
 $('subscriptionsPanel').hidden=section!=='subscriptions';$('libraryPanel').hidden=section!=='library';$('filters').hidden=section==='library';$('discoverHero').hidden=section!=='discover';$('pageIntro').hidden=section==='discover';syncCreatorFollow();chips();
}
function filtered(){
 if(section==='library')return raw.filter(v=>isSaved(v.id));
 const list=raw.filter(v=>visible(v,state.profile,{search:section!=='discover'||!!activeQuery||activeTopic!=='all',strict:state.filters.filter==='strict',maxMinutes:state.filters.maxMinutes}));
 return isRotating()?personalFeed(list,state.profile,feedSeed,recentlyShown,{subscriptions:state.subscriptions,saved:state.library,bilingual:section==='kodesh'&&state.filters.kodeshLanguage==='all'}):list;
}
function feedbackButtons(v,container){
 container.replaceChildren();const rated=state.feedback[v.id]?.kind;
 for(const [kind,txt] of [['more','More like this'],['learned','Learned'],['less','Less like this']]){
  const b=button(txt,rated===kind?'active':'',()=>{if(state.feedback[v.id])return;applyFeedback(state.profile,v,kind);state.feedback[v.id]={kind,at:Date.now()};state.feedback=Object.fromEntries(Object.entries(state.feedback).slice(-500));save();refreshFeedback(v.id,v);});
  b.disabled=!!rated;b.title=rated?'Feedback already saved':'Adjust future discovery preferences';container.append(b);
 }
 const block=button('Hide creator','block-btn',()=>{if(!confirm('Hide this creator from educational results'+(isFollowing(v.channelId)?' and unfollow them':'')+'?'))return;applyFeedback(state.profile,v,'block');state.subscriptions=state.subscriptions.filter(c=>c.id!==v.channelId);save();if(current?.video.id===v.id)closeWatch();if(section==='subscriptions'){subscriptionGroup=Math.min(subscriptionGroup,Math.max(0,Math.ceil(state.subscriptions.length/SUBSCRIPTION_BATCH)-1));renderSubscriptions();begin();}else{syncCreatorFollow();render();}});container.append(block);
}
function refreshFeedback(id,v){for(const f of document.querySelectorAll('[data-feedback]'))if(f.dataset.feedback===id)feedbackButtons(v,f);}
function card(v){
 const node=el('article','video-card'),open=button('','video-open',()=>showWatch(v,false));
 const th=el('div','thumbnail'),fallback=el('span','thumbnail-fallback','▶');fallback.setAttribute('aria-hidden','true');th.append(fallback);
 if(v.thumbnail){const img=el('img');img.src=v.thumbnail;img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='strict-origin-when-cross-origin';img.addEventListener('error',()=>img.remove());th.prepend(img);}
 const title=el('h3','card-title',v.title);title.dir='auto';th.append(el('span','duration',formatDuration(v)));open.append(th,title);open.setAttribute('aria-label','Play '+v.title);
 const meta=el('div','creator-row');meta.append(channelLink(v.channelId,v.channel));if(CHANNEL_ID.test(v.channelId))meta.append(followButton(v.channelId,v.channel));
 const date=publicationLabel(v.published),info=el('div','publication');if(date){const t=el('time','',date);t.dateTime=v.published;t.title='Original YouTube publication date';info.append(t);}
 const category=el('span','category-tag',(TOPICS[v.topic]?.name||'General education')+(v.format==='comedy'?' · Full-length comedy':''));
 const detailsRow=el('div','card-details');detailsRow.append(category,saveButton(v));node.append(open,meta,info,detailsRow);
 const f=el('div','feedback');f.dataset.feedback=v.id;feedbackButtons(v,f);node.append(f);return node;
}
function skeleton(){const div=el('div','skeleton');div.setAttribute('aria-hidden','true');div.append(el('div','thumbnail'),el('div','skeleton-line'),el('div','skeleton-line short'));return div;}
function render(){
 const pool=filtered(),count=Math.min(shown,pool.length);$('grid').setAttribute('aria-busy',String(loading));
 $('grid').replaceChildren(...pool.slice(0,count).map(card));
 if(loading&&!raw.length)$('grid').append(...Array.from({length:8},skeleton));
 const more=count<pool.length||!!nextCursor;
 $('loadMore').hidden=!(more||loading&&raw.length>0);$('loadMore').disabled=loading||liveBusy;$('loadMore').textContent=loading?'Finding more videos…':'Load more videos';
 $('refreshBtn').disabled=loading||(section==='subscriptions'&&!state.subscriptions.length)||(section==='library'&&!state.library.length);
 $('resultStatus').textContent=loading?'Finding educational videos…':count?('Showing '+count+' of '+pool.length+' loaded educational videos'+(nextCursor?' · more available':'')):lastError||(section==='subscriptions'&&!state.subscriptions.length)||(section==='library'&&!state.library.length)?'':'No videos passed the selected filters.';
 if(lastError)notice(lastError,true);else if(liveWarning)notice(liveWarning,true);else if(warming&&!pool.length)notice('MindKind is preparing the shared educational catalogue. Try refreshing in a moment.');else if(partial)notice('Some sources could not load. Available results are shown.');else if(!loading&&!pool.length&&!(section==='subscriptions'&&!state.subscriptions.length)&&section!=='library')notice(nextCursor?'No qualifying videos in this batch. Load more to check additional results.':'No matching videos in this batch. Try different words or filters.');else notice('');
 const searchable=['discover','kodesh'].includes(section)&&!!activeQuery;
 $('catalogueInfo').hidden=!catalogueInfo&&!searchable;
 $('catalogueInfoText').textContent=catalogueInfo+(liveStarted?' · Includes live YouTube results':'');
 const liveBtn=$('liveSearchBtn');liveBtn.hidden=!searchable||liveExhausted;liveBtn.disabled=loading||liveBusy;liveBtn.textContent=liveBusy?'Searching YouTube…':liveStarted?'Search more on YouTube':'Search more on YouTube';
}
async function request(mode,params={},signal){
 const url=new URL('/api/videos',location.origin);url.searchParams.set('mode',mode);url.searchParams.set('v','7');for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=='')url.searchParams.set(k,String(v));
 let r;try{r=await fetch(url,{signal});}catch(e){if(e.name==='AbortError')throw e;throw Error('Could not connect to the video service. Check your internet connection.');}
 let data;try{data=await r.json();}catch{throw Error(r.status===429?'Too many requests. Please wait a moment and try again.':'Video service unavailable. Deploy the full Netlify project, including its function.');}
 if(!r.ok){const err=Error(data.error||'The video service is unavailable.');err.code=data.code;err.resetAt=data.resetAt;throw err;}return data;
}
async function fetchPage(append){
 if(!isCatalogue())return;
 const id=++requestId;controller?.abort();controller=new AbortController();loading=true;lastError='';render();
 try{
  const language=section==='kodesh'?state.filters.kodeshLanguage:state.filters.language;
  let params={language,filter:state.filters.filter,...(append&&nextCursor?{cursor:nextCursor}:{})};
  let mode,libraryBatch=[];
  if(section==='library'){mode='library';libraryBatch=libraryQueue.slice(0,50);params={id:libraryBatch.join(',')};if(!libraryBatch.length){loading=false;render();return;}}
  else if(section==='creator'){mode='creator';params.channel=creatorId;}
  else if(section==='subscriptions'){mode='subscriptions';params.channel=state.subscriptions.slice(subscriptionGroup*SUBSCRIPTION_BATCH,(subscriptionGroup+1)*SUBSCRIPTION_BATCH).map(c=>c.id).join(',');if(!params.channel){loading=false;render();return;}}
  else if(section==='kodesh'){mode='kodesh';params.topic=activeTopic;params.q=activeQuery;}
  else{mode=activeQuery?'search':'browse';params.topic=activeQuery?'all':activeTopic;params.q=activeQuery;}
  if(isRotating())params.edition=edition;
  const data=await request(mode,params,controller.signal);
  if(id!==requestId)return;
  if(!append)raw=[];
  for(const c of data.creators||[]){if(CHANNEL_ID.test(c.id)&&typeof c.name==='string')creatorNames.set(c.id,c.name);}
  if(section==='creator'&&creatorNames.has(creatorId)){creatorName=creatorNames.get(creatorId);heading();}
  const used=new Set(raw.map(v=>v.id));for(const v of data.videos||[])if(!used.has(v.id)&&(section!=='library'||isSaved(v.id))){raw.push(v);used.add(v.id);creatorNames.set(v.channelId,v.channel);}
  nextCursor=data.nextCursor||null;partial=!!data.partial;
  if(data.source==='catalogue'){catalogueInfo=data.channelCount+' educational creators in the shared catalogue'+(activeQuery?' · '+data.total+' matching videos':'');warming=!!data.warming;}
  // Show catalogue results immediately; one automatic broader lookup only if the
  // first result set is sparse. Explicit searches never mutate the trust filter.
  if(!append&&activeQuery&&data.source==='catalogue'&&filtered().length<12&&!liveStarted){
   loading=false;render();await fetchLive(true,id);if(id!==requestId)return;
  }
  if(section==='library'){
   const fetched=new Set(libraryBatch);libraryQueue=libraryQueue.filter(id=>!fetched.has(id));nextCursor=libraryQueue.length?'library-next':null;
   for(const id of data.unavailable||[])if(isSaved(id))unavailableSaved.add(id);updateLibraryPanel();
  }
  if(!append&&isRotating()){
   state.recentDiscovery[section]=rememberDiscovery(state.recentDiscovery[section],filtered().slice(0,PAGE).map(v=>v.id));save();
  }
  if(append)shown+=PAGE;
 }catch(e){if(id!==requestId||e.name==='AbortError')return;lastError=errorText(e);if(!append)nextCursor=null;}
 finally{if(id===requestId){loading=false;render();}}
}
function errorText(e){
 if(e.code==='YOUTUBE_SEARCH_QUOTA'||e.code==='YOUTUBE_DATA_QUOTA'){
  const date=new Date(e.resetAt||'');const reset=Number.isNaN(date.valueOf())?'midnight Pacific time':date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})+' in your local time (midnight Pacific)';
  return (e.code==='YOUTUBE_SEARCH_QUOTA'?'MindKind’s shared YouTube search quota is exhausted. Live searches are unavailable, but the educational catalogue, Discover and Kodesh remain available.':'MindKind’s shared YouTube data quota is exhausted. Previously loaded catalogue results remain available.')+' YouTube resets the daily quota at '+reset+'. Refresh or repeat your search after that time.';
 }
 return e.message;
}
async function fetchLive(automatic=false,expected=requestId){
 if(liveBusy||liveExhausted||!activeQuery||!['discover','kodesh'].includes(section)||expected!==requestId)return;
 const id=requestId;liveBusy=true;liveWarning='';render();
 try{
  const data=await request('live',{collection:section==='kodesh'?'kodesh':'general',q:activeQuery,topic:activeTopic,language:section==='kodesh'?state.filters.kodeshLanguage:state.filters.language,filter:state.filters.filter,...(liveCursor?{cursor:liveCursor}:{})},controller.signal);
  if(id!==requestId)return;const used=new Set(raw.map(v=>v.id));for(const v of data.videos||[])if(!used.has(v.id)){raw.push(v);used.add(v.id);creatorNames.set(v.channelId,v.channel);}
  liveStarted=true;liveCursor=data.nextCursor||null;liveExhausted=!liveCursor;if(!automatic)shown+=PAGE;
 }catch(e){if(id!==requestId||e.name==='AbortError')return;liveWarning=errorText(e);if(e.code==='YOUTUBE_SEARCH_QUOTA')liveExhausted=true;}
 finally{if(id===requestId){liveBusy=false;render();}}
}
function begin(){
 raw=[];shown=PAGE;nextCursor=null;partial=false;lastError='';catalogueInfo='';liveCursor=null;liveStarted=false;liveExhausted=false;liveBusy=false;liveWarning='';warming=false;
 if(isRotating()){
  edition=nextEdition(state.editions[section]);state.editions[section]=edition;feedSeed=Date.now().toString(36)+':'+Math.random().toString(36).slice(2);recentlyShown=state.recentDiscovery[section].slice();save();
 }
 if(section==='library'){libraryQueue=state.library.slice();unavailableSaved=new Set();updateLibraryPanel();}
 heading();
 if(section==='library'&&!state.library.length){controller?.abort();requestId++;loading=false;render();return;}
 if(section==='subscriptions'&&!state.subscriptions.length){controller?.abort();requestId++;loading=false;render();return;}
 fetchPage(false);
}
function route(){
 controller?.abort();requestId++;loading=false;if(manualController){manualController.abort();manualController=null;manualStatus('');}
 closeSuggestions();const hash=location.hash.slice(1),match=hash.match(/^creator\/(UC[A-Za-z0-9_-]{22})$/);
 section=match?'creator':['discover','kodesh','subscriptions','library','open','about'].includes(hash)?hash:'discover';
 creatorId=match?match[1]:'';creatorName=creatorNames.get(creatorId)||'';activeTopic='all';activeQuery='';subscriptionGroup=0;$('query').value='';
 $('browseView').hidden=!isCatalogue();$('manualView').hidden=section!=='open';$('aboutView').hidden=section!=='about';
 for(const a of document.querySelectorAll('[data-nav]')){const on=a.dataset.nav===section||(section==='creator'&&a.dataset.nav==='subscriptions');if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 $('languageFilter').options[0].textContent=section==='kodesh'?'Hebrew + English':'All languages';$('languageFilter').value=section==='kodesh'?state.filters.kodeshLanguage:state.filters.language;
 if(section==='subscriptions')renderSubscriptions();if(isCatalogue())begin();
 if(section==='open')updateManualDelay();
 document.title=(section==='kodesh'?'Kodesh':section==='subscriptions'?'Following':section==='library'?'Library':section==='creator'?'Creator':section==='open'?'Deliberate learning':section==='about'?'About':'Discover')+' · MindKind';
 window.scrollTo(0,0);
}
function search(q){
 q=q.normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,120);closeSuggestions();$('query').value=q;
 if(q.length===1){notice('Enter at least two characters to search.',true);return;}
 if(q){if(!state.recent.some(x=>x.toLowerCase()===q.toLowerCase()))recordInterest(state.profile,section==='kodesh'?'torah':topicOf(q,''),.12);state.recent=[q,...state.recent.filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,20);save();}
 activeQuery=q;activeTopic='all';begin();
}
function closeSuggestions(){suggestionItems=[];suggestionIndex=-1;$('suggestions').hidden=true;$('query').setAttribute('aria-expanded','false');$('query').removeAttribute('aria-activedescendant');}
function renderSuggestions(){
 const list=$('suggestions');list.replaceChildren(...suggestionItems.map((s,i)=>{const row=el('li','suggestion');row.id='suggestion-'+i;row.role='option';row.setAttribute('aria-selected',String(i===suggestionIndex));const mark=el('span','suggestion-icon',s.type==='creator'?'◉':'⌕');mark.setAttribute('aria-hidden','true');row.append(mark,el('span','suggestion-label',s.exact?'Search for “'+s.label+'”':s.label));if(s.type==='creator')row.append(el('span','suggestion-kind','Creator'));row.addEventListener('pointerdown',e=>e.preventDefault());row.addEventListener('click',()=>selectSuggestion(i));return row;}));
 list.hidden=!suggestionItems.length;$('query').setAttribute('aria-expanded',String(!!suggestionItems.length));if(suggestionIndex>=0)$('query').setAttribute('aria-activedescendant','suggestion-'+suggestionIndex);else $('query').removeAttribute('aria-activedescendant');
}
function showSuggestions(){suggestionItems=suggestionsFor($('query').value,{kodesh:section==='kodesh',subscriptions:state.subscriptions,recent:state.recent,videos:raw});suggestionIndex=-1;renderSuggestions();}
function selectSuggestion(i){const s=suggestionItems[i];if(!s)return;if(s.type==='creator'){goCreator(s.id,s.label);return;}search(s.label);}
$('query').addEventListener('input',showSuggestions);
$('query').addEventListener('focus',showSuggestions);
$('query').addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$('query'))closeSuggestions();},120));
$('query').addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeSuggestions();return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!suggestionItems.length)showSuggestions();if(!suggestionItems.length)return;e.preventDefault();suggestionIndex=e.key==='ArrowDown'?(suggestionIndex+1)%suggestionItems.length:(suggestionIndex<0?suggestionItems.length-1:(suggestionIndex-1+suggestionItems.length)%suggestionItems.length);renderSuggestions();}
 else if(e.key==='Enter'&&suggestionIndex>=0){e.preventDefault();selectSuggestion(suggestionIndex);}
});
$('searchForm').addEventListener('submit',e=>{e.preventDefault();search($('query').value);});
$('loadMore').addEventListener('click',()=>{if(loading||liveBusy)return;if(shown<filtered().length){shown+=PAGE;render();}else if(nextCursor)fetchPage(true);});
$('refreshBtn').addEventListener('click',begin);
$('liveSearchBtn').addEventListener('click',()=>fetchLive());
$('removeUnavailable').addEventListener('click',()=>{state.library=state.library.filter(id=>!unavailableSaved.has(id));unavailableSaved.clear();libraryQueue=libraryQueue.filter(id=>isSaved(id));save();updateLibraryPanel();render();});
$('watchSave').addEventListener('click',()=>{if(current&&!current.manual)changeSaved(current.video.id);});
$('creatorFollow').addEventListener('click',()=>{if(creatorName)changeFollow(creatorId,creatorName);});
$('previousCreators').addEventListener('click',()=>{if(subscriptionGroup>0){subscriptionGroup--;renderSubscriptions();begin();}});
$('nextCreators').addEventListener('click',()=>{if((subscriptionGroup+1)*SUBSCRIPTION_BATCH<state.subscriptions.length){subscriptionGroup++;renderSubscriptions();begin();}});
$('strictFilter').value=state.filters.filter;$('lengthFilter').value=String(state.filters.maxMinutes);
$('strictFilter').addEventListener('change',e=>{state.filters.filter=e.target.value;save();begin();});
$('languageFilter').addEventListener('change',e=>{state.filters[section==='kodesh'?'kodeshLanguage':'language']=e.target.value;save();begin();});
$('lengthFilter').addEventListener('change',e=>{state.filters.maxMinutes=Number(e.target.value);shown=PAGE;save();render();});
window.addEventListener('hashchange',route);
for(const a of document.querySelectorAll('[data-nav],.wordmark'))a.addEventListener('click',e=>{if(a.hash===location.hash){e.preventDefault();route();}});
const profileForm=$('profileForm');
function showSettings(){delayOptions(profileForm.elements.manualDelay,state.profile.manualDelay);delayOptions(profileForm.elements.educationDelay,state.profile.educationDelay);profileForm.elements.format.value=state.profile.format;profileForm.elements.depth.value=state.profile.depth;profileForm.elements.exploration.value=String(state.profile.exploration);profileForm.elements.exclude.value=state.profile.exclude;$('interestFields').replaceChildren(...Object.entries(TOPICS).map(([k,t])=>{const label=el('label','',t.name),s=el('select');s.name='interest_'+k;for(const [val,txt] of [[0,'Hide from Discover'],[1,'Occasional'],[2,'Interested'],[3,'Priority']]){const o=el('option','',txt);o.value=String(val);s.append(o);}s.value=String(state.profile.interests[k]??2);label.append(s);return label;}));$('settingsDialog').showModal();}
$('settingsBtn').addEventListener('click',showSettings);
profileForm.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(profileForm);state.profile.manualDelay=Number(fd.get('manualDelay'));state.profile.educationDelay=Number(fd.get('educationDelay'));state.profile.format=String(fd.get('format'));state.profile.depth=String(fd.get('depth'));state.profile.exploration=Number(fd.get('exploration'));state.profile.exclude=String(fd.get('exclude')).slice(0,300);for(const k of Object.keys(TOPICS))state.profile.interests[k]=Number(fd.get('interest_'+k));save();updateManualDelay();$('settingsDialog').close();shown=PAGE;render();});
$('resetFeedback').addEventListener('click',()=>{if(confirm('Reset all learned preferences and hidden creators?')){state.profile.learning={};state.profile.channelLearning={};state.profile.blockedChannels=[];state.feedback={};save();render();$('resetFeedback').textContent='Feedback reset';}});
$('clearData').addEventListener('click',()=>{if(confirm('Delete preferences, saved videos, followed creators and feedback stored in this browser?')){try{localStorage.removeItem(KEY);localStorage.removeItem(OLD);}catch{}location.reload();}});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.close;if(id==='watchDialog')closeWatch();else $(id).close();}));
function resetMini(){const d=$('watchDialog');d.classList.remove('mini-player');document.body.classList.remove('has-mini-player');$('restoreWatch').hidden=true;$('minimizeWatch').hidden=false;}
function cleanupWatch(){resetMini();watchId++;clearInterval(timer);timer=null;manualController?.abort();manualController=null;if(player){try{player.destroy();}catch{}player=null;}$('player').replaceChildren();$('watchFeedback').replaceChildren();$('timer').hidden=true;current=null;}
function closeWatch(){cleanupWatch();if($('watchDialog').open)$('watchDialog').close();}
let switchingWatchMode=false;
function setMini(mini){
 const d=$('watchDialog');if(!current||!d.open)return;
 // Keep the exact iframe mounted: changing modal state must not recreate the player
 // or restart the countdown. Opening immediately also prevents the close handler
 // from treating a mode switch as a user closing playback.
 switchingWatchMode=true;
 try{d.close();
  d.classList.toggle('mini-player',mini);document.body.classList.toggle('has-mini-player',mini);$('restoreWatch').hidden=!mini;$('minimizeWatch').hidden=mini;
  if(mini){d.show();$('restoreWatch').focus({preventScroll:true});}else{d.showModal();$('minimizeWatch').focus({preventScroll:true});}
 }finally{switchingWatchMode=false;}
}
$('minimizeWatch').addEventListener('click',()=>setMini(true));
$('restoreWatch').addEventListener('click',()=>setMini(false));
$('watchDialog').addEventListener('cancel',e=>{e.preventDefault();closeWatch();});
$('watchDialog').addEventListener('close',()=>{if(!switchingWatchMode&&!$('watchDialog').open&&current)cleanupWatch();});
function attachPlayer(v,token){
 if(token!==watchId||!current)return;
 $('timer').hidden=true;$('watchStatus').textContent='Press play when you are ready.';
 const iframe=el('iframe');iframe.id='videoFrame';iframe.title=v.title;iframe.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
 const params=new URLSearchParams({autoplay:'0',rel:'0',playsinline:'1',enablejsapi:'1',origin:location.origin});iframe.src='https://www.youtube-nocookie.com/embed/'+v.id+'?'+params;$('player').replaceChildren(iframe);
 // The API is used only to close the player when playback ends or report an error.
 // No watch durations, viewing history, or playback analytics are collected.
 const attach=()=>{if(token!==watchId||!window.YT?.Player||!document.getElementById('videoFrame'))return;try{player=new window.YT.Player('videoFrame',{events:{onStateChange:e=>{if(token===watchId&&e.data===0){try{player?.destroy();}catch{}player=null;$('player').replaceChildren();$('watchStatus').textContent='Video finished. Close the player when you are ready.';}},onError:()=>{if(token===watchId)$('watchStatus').textContent='YouTube could not play this video here. Embedding, regional, or account restrictions may apply.';}}});}catch{}};
 if(window.YT?.Player)attach();else{window.onYouTubeIframeAPIReady=attach;if(!$('ytApi')){const script=el('script');script.id='ytApi';script.src='https://www.youtube.com/iframe_api';script.onerror=()=>script.remove();document.head.append(script);}}
}
function startTimer(v,token,delay){
 if(token!==watchId)return;
 if(!delay){attachPlayer(v,token);return;}
 $('timer').hidden=false;$('watchStatus').textContent=current.manual?'Your pasted link is ready. Take a moment before opening it.':'Take a moment to decide what you want to learn.';
 const until=Date.now()+delay*1000;
 const tick=()=>{if(token!==watchId)return;const remaining=Math.max(0,until-Date.now()),n=Math.ceil(remaining/1000);$('countdown').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');$('progress').style.width=(remaining/(delay*1000)*100)+'%';if(n===0){clearInterval(timer);timer=null;attachPlayer(v,token);}};
 tick();timer=setInterval(tick,100);
}
function showWatch(v,manual){
 if(current){if(current.video.id===v.id&&current.manual===manual){if($('watchDialog').classList.contains('mini-player'))setMini(false);return;}if(!confirm('Replace the video currently open?'))return;closeWatch();}else if(!manual&&manualController){manualController.abort();manualController=null;manualStatus('');}
 current={video:v,manual};const token=watchId;$('watchTitle').textContent=v.title;$('watchPublished').textContent=publicationLabel(v.published)?'Published '+publicationLabel(v.published):'';$('watchMode').textContent=manual?'Pasted link · not educationally filtered':'Educational video';$('watchSave').hidden=manual;if(!manual)saveLabel($('watchSave'),v.id);$('watchFeedback').hidden=manual;$('watchFeedback').dataset.feedback=manual?'':v.id;if(!manual)feedbackButtons(v,$('watchFeedback'));
 $('watchStatus').textContent='';if(!$('watchDialog').open)$('watchDialog').showModal();
 const delay=manual?state.profile.manualDelay:state.profile.educationDelay;startTimer(v,token,delay);
}
$('manualForm').addEventListener('submit',async e=>{
 e.preventDefault();const id=parseLink($('manualLink').value);if(!id){manualStatus('Paste a valid YouTube video link, rather than a playlist or channel.');return;}
 manualController?.abort();const controller=new AbortController();manualController=controller;const b=e.target.querySelector('button');b.disabled=true;manualStatus('Checking whether this video allows embedded playback…');
 try{const data=await request('manual',{id},controller.signal);if(controller.signal.aborted)return;manualStatus('');manualController=null;showWatch({...data.video,id},true);}
 catch(err){if(err.name!=='AbortError')manualStatus(errorText(err));}
 finally{if(manualController===controller)manualController=null;b.disabled=false;}
});
$('copyLink').addEventListener('click',async()=>{if(!current)return;const link='https://www.youtube.com/watch?v='+current.video.id;try{await navigator.clipboard.writeText(link);$('copyLink').textContent='Copied';}catch{$('watchStatus').textContent=link;}finally{setTimeout(()=>{$('copyLink').textContent='Copy video link';},1600);}});
// Optional, browser-local onboarding; V6 users keep their existing preferences.
const survey=$('questionnaireForm');
function openQuestionnaire(){
 $('surveyTopics').replaceChildren(...Object.entries(TOPICS).map(([k,t])=>{const label=el('label'),input=el('input');input.type='checkbox';input.name='topic';input.value=k;input.checked=state.profile.interests[k]===3;label.append(input,el('span','',t.name));return label;}));
 survey.elements.depth.value=state.profile.depth;survey.elements.format.value=state.profile.format;survey.elements.language.value=state.filters.language;survey.elements.kodeshLanguage.value=state.filters.kodeshLanguage;
 if(![...survey.elements.exploration.options].some(o=>Number(o.value)===state.profile.exploration)){const o=el('option','',state.profile.exploration+'% · Current preference');o.value=String(state.profile.exploration);survey.elements.exploration.append(o);}
 survey.elements.exploration.value=String(state.profile.exploration);$('questionnaireDialog').showModal();
}
function finishSurvey(){state.onboarded=true;save();$('questionnaireDialog').close();}
$('skipQuestionnaire').addEventListener('click',finishSurvey);$('skipSurvey').addEventListener('click',finishSurvey);
$('questionnaireDialog').addEventListener('cancel',e=>{e.preventDefault();finishSurvey();});
$('openQuestionnaire').addEventListener('click',()=>{$('settingsDialog').close();openQuestionnaire();});
survey.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(survey),topics=fd.getAll('topic');for(const k of Object.keys(TOPICS)){if(topics.includes(k))state.profile.interests[k]=3;else if(state.profile.interests[k]===3)state.profile.interests[k]=2;}state.profile.depth=String(fd.get('depth'));state.profile.format=String(fd.get('format'));state.profile.exploration=Number(fd.get('exploration'));state.filters.language=String(fd.get('language'));state.filters.kodeshLanguage=String(fd.get('kodeshLanguage'));finishSurvey();$('languageFilter').value=section==='kodesh'?state.filters.kodeshLanguage:state.filters.language;if(isCatalogue())begin();});
$('suggestCreatorForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button'),status=$('suggestCreatorStatus');b.disabled=true;status.textContent='Sending suggestion…';try{const r=await fetch('/api/videos?v=7&mode=suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({creator:$('suggestCreator').value})});const data=await r.json();if(!r.ok)throw Error(data.error||'Could not send suggestion.');status.textContent=data.message;$('suggestCreator').value='';}catch(e){status.textContent=e.message;}finally{b.disabled=false;}});
updateManualDelay();save();route();if(!state.onboarded)openQuestionnaire();
