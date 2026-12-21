import {TOPICS,KODESH_TOPICS,KNOWN,CHANNEL_ID} from './core.mjs';
const GENERAL=[
 'quantum physics explained','quantum mechanics','astronomy documentary','black holes','history of Rome','ancient Greece','World War II history','archaeology documentary','history of Israel','philosophy of mind','ethics and morality','Stoicism','Nietzsche philosophy','Plato philosophy','Jewish philosophy','cognitive science','psychology of learning','neuroscience','how memory works','economics explained','behavioral economics','value investing','artificial intelligence explained','machine learning','programming tutorial','mathematics','calculus','linear algebra','probability and statistics','logic','biology explained','anatomy and physiology','chemistry','organic chemistry','climate science','evolution','world geography','political theory','geopolitics analysis','cultural commentary','film analysis','literature analysis','music theory','architecture','basketball tactics analysis','sports science','cooking techniques','woodworking tutorial','French lessons','Hebrew lessons','linguistics','סוגיות בפילוסופיה','היסטוריה של ישראל','מדע ופיזיקה','פסיכולוגיה','כלכלה','למידת שפות'
];
const KODESH=['Daf Yomi','Gemara Bava Metzia','Talmud study','Parashat HaShavua','Rambam Mishneh Torah','Rashi commentary','Rav Kook teachings','Rabbi Joseph Soloveitchik','Rabbi Jonathan Sacks','Halacha shiur','Jewish thought','Tanakh study','Mussar','Chassidut','TorahAnytime','YUTorah','Aleph Beta','דף יומי','מסכת בבא מציעא','שיעור גמרא','פרשת השבוע','שיעור הלכה','מחשבת ישראל','הרב קוק','הרמב״ם','הרב סולובייצ׳יק','הרב שג״ר','שיעור תנ״ך','חסידות','מוסר'];
const normalize=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
export function suggestionsFor(query,{kodesh=false,subscriptions=[],recent=[],videos=[]}={}){
 const text=String(query||'').normalize('NFKC').trim().slice(0,120),q=normalize(text);
 if(!q)return [];
 const items=[];
 const add=(label,type='search',id='',bonus=0)=>{
  const n=normalize(label);if(!n||label.length>120||!n.includes(q)&&!q.split(' ').every(w=>n.includes(w)))return;
  const score=(n===q?12:n.startsWith(q)?8:n.split(' ').some(x=>x.startsWith(q))?5:2)+bonus;
  if(type==='creator'&&!CHANNEL_ID.test(id))return;
  if(n===q&&type==='search')return;
  items.push({label,type,id,score});
 };
 for(const r of recent)add(r,'search','',4);
 for(const s of subscriptions)if(!kodesh)add(s.name,'creator',s.id,5);
 for(const v of videos){if(kodesh&&v.topic!=='torah')continue;add(v.channel,'creator',v.channelId,3);add(v.title,'search','',1);}
 if(!kodesh){for(const [id,label] of Object.entries(KNOWN))add(label,'creator',id,2);for(const t of Object.values(TOPICS))add(t.name);}
 else for(const t of Object.values(KODESH_TOPICS)){add(t.name);add(t.heName);}
 for(const s of kodesh?KODESH:GENERAL)add(s);
 const seen=new Set([normalize(text)+'|search']);
 const matches=items.sort((a,b)=>b.score-a.score||a.label.length-b.label.length).filter(s=>{const key=normalize(s.label)+'|'+s.type;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,7);
 return [...matches,{label:text,type:'search',id:'',exact:true}];
}
