// Intentional direct links are independent of the educational recommendation system.
export function parseLink(value) {
  let input=String(value??'').trim();
  if (!input) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(input)) input='https://'+input;
  let u;try{u=new URL(input);}catch{return null;}
  if (!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port) return null;
  const h=u.hostname.toLowerCase();
  if (!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtu.be','www.youtube-nocookie.com','youtube-nocookie.com'].includes(h)) return null;
  const id=['youtu.be','www.youtu.be'].includes(h)?u.pathname.match(/^\/([\w-]{11})\/?$/)?.[1]:/^\/watch\/?$/.test(u.pathname)?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})\/?$/i)?.[1];
  return /^[\w-]{11}$/.test(id||'')?id:null;
}
