const BASE='https://www.googleapis.com/youtube/v3/';
export function nextPacificReset(now=Date.now()){
 const tz='America/Los_Angeles',fmt=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const parts=t=>Object.fromEntries(fmt.formatToParts(new Date(t)).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
 const p=parts(now),target=Date.UTC(p.year,p.month-1,p.day+1);let candidate=target+8*3600000;
 for(let i=0;i<3;i++){const d=parts(candidate);candidate+=target-Date.UTC(d.year,d.month-1,d.day,d.hour,d.minute,d.second);}
 return new Date(candidate).toISOString();
}
export async function youtube(path,params,fetcher=fetch){
 const u=new URL(path,BASE);for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=='')u.searchParams.set(k,String(v));
 u.searchParams.set('key',process.env.YOUTUBE_API_KEY);
 const r=await fetcher(u,{signal:AbortSignal.timeout(6500)});
 if(!r.ok){
  const b=await r.json().catch(()=>({})),reasons=b.error?.errors?.map(x=>x.reason)||[];
  const daily=reasons.some(x=>/^(quotaExceeded|dailyLimitExceeded|dailyLimitExceededUnreg)$/i.test(x));
  const rate=r.status===429||reasons.some(x=>/rateLimit/i.test(x));
  const e=new Error(daily?(path==='search'?'The shared YouTube search quota for MindKind has been reached. Catalogue browsing is still available.':'The shared YouTube data quota has been reached. Cached catalogue videos remain available.'):(rate?'YouTube is temporarily rate-limiting requests. Please try again shortly.':r.status===403?'YouTube API access was denied. Check the project’s API key and API restrictions.':'YouTube is temporarily unavailable. Please try again.'));
  e.upstreamStatus=r.status;e.status=daily||rate?429:502;e.code=daily?(path==='search'?'YOUTUBE_SEARCH_QUOTA':'YOUTUBE_DATA_QUOTA'):rate?'YOUTUBE_RATE_LIMIT':'YOUTUBE_UNAVAILABLE';if(daily)e.resetAt=nextPacificReset();throw e;
 }return r.json();
}
