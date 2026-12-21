import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8'),css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
test('all static app element IDs exist and are unique',()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1])||m[1]==='ytApi','missing element: '+m[1]);
});
test('public light-only pages, separated manual window, delays only within settings, dates and thumbnail grid',()=>{
 assert.match(html,/id="manualView"[^>]*hidden/);assert.match(html,/id="aboutView"[^>]*hidden/);
 assert.match(html,/href="#kodesh"/);assert.match(html,/href="#subscriptions"/);assert.match(html,/href="#open"/);
 assert.doesNotMatch(html,/id="manualDelay"|id="educationDelay"/);assert.match(html,/name="manualDelay"/);assert.match(html,/name="educationDelay"/);
 assert.match(app,/manual\?state\.profile\.manualDelay:state\.profile\.educationDelay/);
 assert.match(app,/PAGE=24/);assert.match(app,/request\(mode,params,controller.signal\)/);
 assert.match(app,/img\.src=v\.thumbnail/);assert.match(css,/color-scheme:light/);
 assert.doesNotMatch(css,/prefers-color-scheme:\s*dark/);assert.doesNotMatch(html,/id="password"|id="accessForm"/);
 assert.match(app,/autoplay:'0'/);assert.match(app,/request\('manual',\{id\}/);
 assert.match(html,/role="combobox"/);assert.match(html,/role="listbox"/);
 assert.match(app,/publicationLabel\(v.published\)/);assert.match(app,/goCreator\(id,name\)/);
});
test('exact mission text is visible in the mission dialog and documented; broadened discovery and format choices are exposed',async()=>{
 const {MISSION_STATEMENT,TOPICS,DEFAULT_TOPICS}=await import('./core.mjs');
 assert.ok(html.includes(MISSION_STATEMENT));assert.ok(html.includes('id="missionBtn"'));
 assert.ok(readFileSync(new URL('../README.md',import.meta.url),'utf8').includes(MISSION_STATEMENT));
 assert.equal(DEFAULT_TOPICS.length,6);assert.ok(DEFAULT_TOPICS.includes('culture'));assert.ok(TOPICS.torah);
 assert.match(html,/value="essay"/);assert.match(html,/value="documentary"/);
});
