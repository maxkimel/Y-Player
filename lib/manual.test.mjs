import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLink} from '../public/manual.mjs';
const id='dQw4w9WgXcQ';
test('normal, Shorts, live, embed, Music and shortened direct YouTube links',()=>{
 for(const url of [`https://www.youtube.com/watch?v=${id}&t=90`,`https://youtu.be/${id}?si=x`,`https://youtube.com/shorts/${id}`,`https://youtube.com/live/${id}`,`https://www.youtube-nocookie.com/embed/${id}`,`youtube.com/watch?v=${id}`,`https://music.youtube.com/watch?v=${id}`])assert.equal(parseLink(url),id,url);
});
test('non-video and malicious links rejected',()=>{
 for(const url of ['','https://youtube.com','https://youtube.com/playlist?list=123','https://youtube.com.evil.example/watch?v='+id,'https://evil.example/?v='+id,'javascript:alert(1)','https://youtube.com/watch?v=123','https://youtube.com@evil.example/watch?v='+id])assert.equal(parseLink(url),null,url);
});
