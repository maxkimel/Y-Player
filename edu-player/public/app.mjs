import {TOPICS,DELAYS,newProfile,applyFeedback,visible,orderFeed,topicOf} from './core.mjs';
import {parseLink} from './manual.mjs';
const $=id=>document.getElementById(id),KEY='deliberate-learning-v3',OLD='deliberate-learning-v1',PAGE=24;
function loadState(){try{const saved=JSON.parse(localStorage.getItem(KEY)||'null'),legacy=!saved?JSON.parse(localStorage.getItem(OLD)||'null'):null;const raw=saved||legacy||{};return {profile:newProfile(raw.profile||{}),feedback:Object.fromEntries(Object.entries(raw.feedback||{}).filter(([,v])=>v?.at>Date.now()-30*86400000).slice(-500)),filters:{language:['en','he'].includes(raw.filters?.language)?raw.filters.language:'all',filter:raw.filters?.filter==='strict'?'strict':'broad',maxMinutes:[0,15,30,60,120].includes(Number(raw.filters?.maxMinutes))?Number(raw.filters.maxMinutes):0}};}catch{return {profile:newProfile(),feedback:{},filters:{language:'all',filter:'broad',maxMinutes:0}};}}
let state=loadState();function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}
let activeTopic='all',activeQuery='',raw=[],shown=PAGE,nextCursor=null,loading=false,controller=null,requestId=0,partial=false,lastError='',current=null,timer=null,watchId=0,manualController=null,player=null;
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const button=(txt,cls,fn)=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
function labelDelay(n){if(!n)return 'No delay';return n<60?n+' sec':n%60===0?(n/60)+' min':Math.floor(n/60)+' min '+(n%60)+' sec';}
function delayOptions(select,value){select.replaceChildren(...DELAYS.map(n=>{const o=el('option','',labelDelay(n));o.value=String(n);return o;}));select.value=String(value);}
function syncDelays(){delayOptions($('manualDelay'),state.profile.manualDelay);delayOptions($('educationDelay'),state.profile.educationDelay);}
function formatDuration(v){let n=v.seconds,m=Math.floor(n/60),s=n%60;return m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');}
function notice(text,error=false){$('notice').hidden=!text;$('notice').textContent=text;$('notice').classList.toggle('error',error);}
function manualStatus(text){$('manualStatus').hidden=!text;$('manualStatus').textContent=text;}
function changeDelay(key,value){state.profile[key]=DELAYS.includes(Number(value))?Number(value):state.profile[key];save();syncDelays();}
function chips(){const options=[['all','All subjects'],...Object.entries(TOPICS).map(([k,v])=>[k,v.name])];$('subjects').replaceChildren(...options.map(([k,name])=>{const b=button(name,'chip',()=>{activeTopic=k;activeQuery='';$('query').value='';begin();});b.setAttribute('aria-pressed',String(!activeQuery&&k===activeTopic));return b;}));}
const torahQueries=[['Gemara & Talmud','Gemara shiur','שיעור גמרא'],['Parasha','Parsha shiur','פרשת השבוע שיעור'],['Halacha','Halacha shiur','שיעור הלכה'],['Jewish thought','Jewish philosophy shiur','מחשבת ישראל שיעור'],['Daf Yomi','Daf Yomi shiur','דף יומי שיעור'],['Tanakh','Tanakh shiur','שיעור תנ״ך']];
$('torahTopics').append(...torahQueries.map(([label,en,he])=>button(label,'chip',()=>{const q=state.filters.language==='he'?he:en;$('query').value=q;activeQuery=q;activeTopic='all';begin();})));
function heading(){const searching=!!activeQuery;$('catalogueTitle').textContent=searching?'Search results':activeTopic==='all'?'Discover':TOPICS[activeTopic].name;$('catalogueSubtitle').textContent=searching?'Educational matches for “'+activeQuery+'”':activeTopic==='all'?'Explore essays, documentaries, explanations, skills and independent creators.':'Explore educational videos in '+TOPICS[activeTopic].name+'.';$('torahResources').hidden=!(activeTopic==='torah'||(searching&&topicOf(activeQuery,'')==='torah'));chips();}
function filtered(){const v=raw.filter(v=>visible(v,state.profile,{search:!!activeQuery||activeTopic!=='all',strict:state.filters.filter==='strict',maxMinutes:state.filters.maxMinutes}));return activeQuery||activeTopic!=='all'?v:orderFeed(v,state.profile,new Date().toISOString().slice(0,10));}
function feedbackButtons(v,container){container.replaceChildren();const rated=state.feedback[v.id]?.kind;
 for(const [kind,txt] of [['more','More like this'],['learned','Learned'],['less','Less like this']]){
  const b=button(txt,rated===kind?'active':'',()=>{if(state.feedback[v.id])return;applyFeedback(state.profile,v,kind);state.feedback[v.id]={kind,at:Date.now()};state.feedback=Object.fromEntries(Object.entries(state.feedback).slice(-500));save();refreshFeedback(v.id,v);});b.disabled=!!rated;b.title=rated?'Feedback already saved':'Adjust future discovery preferences';container.append(b);
 }
 const block=button('Hide creator','block-btn',()=>{if(!confirm('Hide this creator from future educational results?'))return;applyFeedback(state.profile,v,'block');save();if(current?.video.id===v.id)closeWatch();render();});container.append(block);
}
function refreshFeedback(id,v){for(const f of document.querySelectorAll('[data-feedback]'))if(f.dataset.feedback===id)feedbackButtons(v,f);}
function card(v){
 const node=el('article','video-card'),open=button('','video-open',()=>showWatch(v,false));
 const th=el('div','thumbnail');const fallback=el('span','thumbnail-fallback','▶');fallback.setAttribute('aria-hidden','true');th.append(fallback);
 if(v.thumbnail){const img=el('img');img.src=v.thumbnail;img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='strict-origin-when-cross-origin';img.addEventListener('error',()=>img.remove());th.prepend(img);}
 th.append(el('span','duration',formatDuration(v)));open.append(th,el('h3','card-title',v.title));open.setAttribute('aria-label','Play '+v.title);node.append(open,el('div','video-meta channel',v.channel),el('span','category-tag',(TOPICS[v.topic]?.name||'General education')+(v.known?' · Known educational source':'')));
 const f=el('div','feedback');f.dataset.feedback=v.id;feedbackButtons(v,f);node.append(f);return node;
}
function skeleton(){const div=el('div','skeleton');div.setAttribute('aria-hidden','true');div.append(el('div','thumbnail'),el('div','skeleton-line'),el('div','skeleton-line short'));return div;}
function render(){
 const pool=filtered(),count=Math.min(shown,pool.length);$('grid').setAttribute('aria-busy',String(loading));
 $('grid').replaceChildren(...pool.slice(0,count).map(card));
 if(loading&&!raw.length)$('grid').append(...Array.from({length:8},skeleton));
 const more=count<pool.length||!!nextCursor;
 $('loadMore').hidden=!(more||loading&&raw.length>0);$('loadMore').disabled=loading;$('loadMore').textContent=loading?'Finding more videos…':'Load more videos';
 $('refreshBtn').disabled=loading;
 $('resultStatus').textContent=loading?'Fetching videos from YouTube…':count?('Showing '+count+' of '+pool.length+' loaded educational videos'+(nextCursor?' · more available':'')):lastError?'':'No videos passed the selected filters.';
 if(lastError)notice(lastError,true);else if(partial)notice('Some discovery sources could not load. Available results are shown.');else if(!loading&&!pool.length)notice('No matching videos in this batch. Try different words, the meaningful-learning filter, a different language, or load more if available.');else notice('');
}
async function request(mode,params={},signal){
 const url=new URL('/api/videos',location.origin);url.searchParams.set('mode',mode);for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=='')url.searchParams.set(k,String(v));
 let r;try{r=await fetch(url,{signal});}catch(e){if(e.name==='AbortError')throw e;throw Error('Could not connect to the video service. Check your internet connection.');}
 let data;try{data=await r.json();}catch{throw Error(r.status===429?'Too many requests. Please wait a moment and try again.':'Video service unavailable. Deploy the full Netlify project, including its function.');}
 if(!r.ok)throw Error(data.error||'The video service is unavailable.');return data;
}
async function fetchPage(append){
 const id=++requestId;controller?.abort();controller=new AbortController();loading=true;lastError='';render();
 try{
  const params={topic:activeQuery?'all':activeTopic,q:activeQuery,language:state.filters.language,filter:state.filters.filter,...(append&&nextCursor?{cursor:nextCursor}:{})};
  const data=await request(activeQuery?'search':'browse',params,controller.signal);
  if(id!==requestId)return;
  if(!append)raw=[];
  const used=new Set(raw.map(v=>v.id));for(const v of data.videos||[])if(!used.has(v.id)){raw.push(v);used.add(v.id);}
  nextCursor=data.nextCursor||null;partial=!!data.partial;
  if(append)shown=Math.max(shown+PAGE,Math.min(PAGE,filtered().length));
 }catch(e){if(id!==requestId||e.name==='AbortError')return;lastError=e.message;if(!append)nextCursor=null;}
 finally{if(id===requestId){loading=false;render();}}
}
function begin(){raw=[];shown=PAGE;nextCursor=null;partial=false;lastError='';heading();fetchPage(false);}
$('searchForm').addEventListener('submit',e=>{e.preventDefault();const q=$('query').value.normalize('NFKC').trim().replace(/\s+/g,' ');if(!q){activeQuery='';activeTopic='all';begin();return;}if(q.length<2){notice('Enter at least two characters to search.',true);return;}activeQuery=q;activeTopic='all';begin();});
$('loadMore').addEventListener('click',()=>{if(loading)return;if(shown<filtered().length){shown+=PAGE;render();}else if(nextCursor)fetchPage(true);});
$('refreshBtn').addEventListener('click',begin);
$('strictFilter').value=state.filters.filter;$('languageFilter').value=state.filters.language;$('lengthFilter').value=String(state.filters.maxMinutes);
$('strictFilter').addEventListener('change',e=>{state.filters.filter=e.target.value;save();begin();});
$('languageFilter').addEventListener('change',e=>{state.filters.language=e.target.value;save();begin();});
$('lengthFilter').addEventListener('change',e=>{state.filters.maxMinutes=Number(e.target.value);shown=PAGE;save();render();});
$('manualDelay').addEventListener('change',e=>changeDelay('manualDelay',e.target.value));
$('educationDelay').addEventListener('change',e=>changeDelay('educationDelay',e.target.value));
const profileForm=$('profileForm');
function showSettings(){delayOptions(profileForm.elements.manualDelay,state.profile.manualDelay);delayOptions(profileForm.elements.educationDelay,state.profile.educationDelay);profileForm.elements.format.value=state.profile.format;profileForm.elements.exclude.value=state.profile.exclude;$('interestFields').replaceChildren(...Object.entries(TOPICS).map(([k,t])=>{const label=el('label','',t.name),s=el('select');s.name='interest_'+k;for(const [val,txt] of [[0,'Hide from Discover'],[1,'Occasional'],[2,'Interested'],[3,'Priority']]){const o=el('option','',txt);o.value=String(val);s.append(o);}s.value=String(state.profile.interests[k]??2);label.append(s);return label;}));$('settingsDialog').showModal();}
$('settingsBtn').addEventListener('click',showSettings);
profileForm.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(profileForm);state.profile.manualDelay=Number(fd.get('manualDelay'));state.profile.educationDelay=Number(fd.get('educationDelay'));state.profile.format=String(fd.get('format'));state.profile.exclude=String(fd.get('exclude')).slice(0,300);for(const k of Object.keys(TOPICS))state.profile.interests[k]=Number(fd.get('interest_'+k));save();syncDelays();$('settingsDialog').close();shown=PAGE;render();});
$('resetFeedback').addEventListener('click',()=>{if(confirm('Reset all learned preferences and hidden creators?')){state.profile.learning={};state.profile.channelLearning={};state.profile.blockedChannels=[];state.feedback={};save();render();$('resetFeedback').textContent='Feedback reset';}});
$('missionBtn').addEventListener('click',()=>$('aboutDialog').showModal());
$('aboutBtn').addEventListener('click',()=>$('aboutDialog').showModal());
$('clearData').addEventListener('click',()=>{if(confirm('Delete preferences and feedback stored in this browser?')){try{localStorage.removeItem(KEY);localStorage.removeItem(OLD);}catch{}location.reload();}});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.close;if(id==='watchDialog')closeWatch();else $(id).close();}));
function cleanupWatch(){watchId++;clearInterval(timer);timer=null;manualController?.abort();manualController=null;if(player){try{player.destroy();}catch{}player=null;}$('player').replaceChildren();$('watchFeedback').replaceChildren();$('timer').hidden=true;current=null;}
function closeWatch(){cleanupWatch();if($('watchDialog').open)$('watchDialog').close();}
$('watchDialog').addEventListener('cancel',e=>{e.preventDefault();closeWatch();});
$('watchDialog').addEventListener('close',()=>{if(!$('watchDialog').open&&current)cleanupWatch();});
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
 if(current)cleanupWatch();else if(!manual&&manualController){manualController.abort();manualController=null;manualStatus('');}
 current={video:v,manual};const token=watchId;$('watchTitle').textContent=v.title;$('watchMode').textContent=manual?'Pasted link · not educationally filtered':'Educational video';$('watchFeedback').hidden=manual;$('watchFeedback').dataset.feedback=manual?'':v.id;if(!manual)feedbackButtons(v,$('watchFeedback'));
 $('watchStatus').textContent='';if(!$('watchDialog').open)$('watchDialog').showModal();
 const delay=manual?state.profile.manualDelay:state.profile.educationDelay;startTimer(v,token,delay);
}
$('manualForm').addEventListener('submit',async e=>{
 e.preventDefault();const id=parseLink($('manualLink').value);if(!id){manualStatus('Paste a valid YouTube video link, rather than a playlist or channel.');return;}
 manualController?.abort();const controller=new AbortController();manualController=controller;const b=e.target.querySelector('button');b.disabled=true;manualStatus('Checking whether this video allows embedded playback…');
 try{const data=await request('manual',{id},controller.signal);if(controller.signal.aborted)return;manualStatus('');manualController=null;showWatch({...data.video,id},true);}
 catch(err){if(err.name!=='AbortError')manualStatus(err.message);}
 finally{if(manualController===controller)manualController=null;b.disabled=false;}
});
$('copyLink').addEventListener('click',async()=>{if(!current)return;const link='https://www.youtube.com/watch?v='+current.video.id;try{await navigator.clipboard.writeText(link);$('copyLink').textContent='Copied';}catch{$('watchStatus').textContent=link;}finally{setTimeout(()=>{$('copyLink').textContent='Copy video link';},1600);}});
syncDelays();save();begin();
