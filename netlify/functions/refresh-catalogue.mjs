import {blobStore,refreshCatalogue} from '../../lib/catalogue.mjs';
export default async function handler(){
 if(!process.env.YOUTUBE_API_KEY)return new Response('YOUTUBE_API_KEY missing',{status:503});
 try{const store=await blobStore(),cat=await refreshCatalogue(store,{limit:12});return Response.json({channels:Object.keys(cat.channels).length,seedOffset:cat.seedOffset,updatedAt:cat.updatedAt});}
 catch(e){console.error('Catalogue refresh:',e.code||e.message);return new Response('Catalogue refresh could not complete',{status:502});}
}
export const config={schedule:'*/30 * * * *'};
