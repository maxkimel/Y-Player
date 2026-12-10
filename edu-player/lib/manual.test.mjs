import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLink} from '../public/manual.mjs';
import {readFileSync} from 'node:fs';
const id='dQw4w9WgXcQ';
test('manual player accepts normal, Shorts, live, embed and short URLs',()=>{
 for(const url of [`https://www.youtube.com/watch?v=${id}&t=90`,`https://youtu.be/${id}?si=x`,`https://youtube.com/shorts/${id}`,`https://youtube.com/live/${id}`,`https://www.youtube-nocookie.com/embed/${id}`,`youtube.com/watch?v=${id}`,`https://music.youtube.com/watch?v=${id}`])assert.equal(parseLink(url),id,url);
});
test('manual player rejects non-video and deceptive URLs',()=>{
 for(const url of ['','https://youtube.com','https://youtube.com/playlist?list=123','https://youtube.com.evil.example/watch?v='+id,'https://evil.example/?v='+id,'javascript:alert(1)','https://youtube.com/watch?v=123','https://youtube.com@evil.example/watch?v='+id])assert.equal(parseLink(url),null,url);
});
test('manual player is visible first and does not call the API or record feedback',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8');
 assert.match(html,/<section id="manual">/);
 for(const section of ['setup','home','requests','access'])assert.ok(html.indexOf('id="manual"')<html.indexOf(`id="${section}"`));
 const handler=app.slice(app.indexOf("$('linkForm').onsubmit="),app.indexOf("$('lock').onclick"));
 assert.doesNotMatch(handler,/\b(api|record|save|feedback)\(/);assert.match(handler,/manual:true/);
 assert.match(app,/if\(!v.manual\)drawFeedback/);
});
