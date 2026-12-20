import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler,{flightDates,normalize} from '../server/airport-flights.js';
assert.deepEqual(flightDates(Date.parse('2026-12-31T19:59:59+08:00')),['2026-12-31']);
assert.deepEqual(flightDates(Date.parse('2026-12-31T20:00:00+08:00')),['2026-12-31','2027-01-01']);
const days=[{date:'2026-12-31',list:[{time:'21:00',flight:[{no:'TODAY'}]}]},{date:'2027-01-01',list:[{time:'01:00',flight:[{no:'TOMORROW'}]},{time:'04:00',status:'Dep 04:01',flight:[{no:'DONE'}]}]}];
assert.deepEqual(normalize(days,'departure',Date.parse('2026-12-31T19:59:00+08:00')).map(r=>r.no),['TODAY']);
assert.deepEqual(normalize(days,'departure',Date.parse('2026-12-31T20:00:00+08:00')).map(r=>r.no),['TODAY','TOMORROW']);
const originalFetch=globalThis.fetch,originalNow=Date.now;let now=Date.parse('2026-12-31T20:05:00+08:00'),failTomorrow=false,urls=[];
try{
 Date.now=()=>now;
 globalThis.fetch=async raw=>{const url=new URL(raw),date=url.searchParams.get('date');urls.push(url);if(failTomorrow&&date==='2027-01-01')return new Response('{}',{status:503});return new Response(JSON.stringify([{date,lastUpdatedTime:'2026-12-31T20:03:00+08:00',list:[{time:date==='2027-01-01'?'01:00':'21:00',flight:[{no:date}]}]}]));};
 const run=async()=>{const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};await handler({},res);return res;};
 let result=await run();assert.equal(result.code,200);assert.equal(urls.length,4);assert.equal(result.body.schema,7);assert.equal(result.body.tomorrowAvailable,true);assert.equal(result.body.departures.length,2);assert.ok(urls.every(u=>u.searchParams.has('_')));
 now+=21000;failTomorrow=true;result=await run();assert.equal(result.code,200);assert.equal(result.body.tomorrowAvailable,false);assert.equal(result.body.departures.length,1);
}finally{globalThis.fetch=originalFetch;Date.now=originalNow;}
const main=readFileSync(new URL('../index.html',import.meta.url),'utf8'),page=readFileSync(new URL('../airport-flights.html',import.meta.url),'utf8');
for(const html of [main,page]){assert.match(html,/airport-board\.js/);assert.match(html,/airport-flights\.css/);}
assert.match(main,/href="\/airport-flights\.html"/);assert.match(page,/airport-page\.js/);
const shared=readFileSync(new URL('../js/airport-board.js',import.meta.url),'utf8');assert.match(shared,/city-flight-day/);assert.doesNotMatch(shared,/city-flight-close/);assert.match(shared,/finally\{busy=false;\}/);
console.log('PASS: 20:00 HK boundary, year rollover, tomorrow departures, four upstream calls, partial tomorrow failure and shared page/dialog assets.');
