import assert from 'node:assert/strict';
import {journeyMessage,journeyDestination} from '../js/road-sign-journeys.js';
const slow=journeyMessage({name:'告士打道（近稅務大樓）',direction:'往紅磡海底隧道',status:'較慢',time:'15 分鐘'});
assert.deepEqual(slow.english,['GLOUCESTER ROAD','TO CROSS-HARBOUR TUNNEL','SLOW TRAFFIC: 15 MINS']);
assert.ok(slow.chinese.includes('慢車'));
assert.equal(slow.chinese,'告士打道 往紅磡海底隧道 慢車 15 分鐘');
assert.ok(!slow.chinese.includes('近稅務大樓'));
assert.equal(slow.artwork,'/img/road-sign/traffic-queue.svg');
assert.equal(slow.artworkSingle,true);
const congestion=journeyMessage({name:'大埔公路',direction:'往九龙（经狮子山隧道）',status:'挤塞',time:'20 分钟'},true);
assert.ok(congestion.english.includes('TO LION ROCK TUNNEL'));
assert.ok(congestion.english.includes('CONGESTED: 20 MINS'));
assert.equal(journeyMessage({name:'新田公路',direction:'往機場',status:'較慢',time:'12 分鐘'}).english.at(-1),'SLOW TRAFFIC: 12 MINS');
assert.equal(journeyMessage({name:'新田公路',direction:'往機場',status:'較慢'}).english.at(-1),'SLOW TRAFFIC');
assert.ok(congestion.chinese.includes('交通擠塞'));
assert.ok(!congestion.english.join(' ').includes('INCIDENT'));
console.log('PASS: bilingual route-specific traffic wording preserves reported slow/congested states.');

assert.equal(journeyDestination('TSCA'),'九龍西（經八號幹線）');
assert.equal(journeyDestination('UNKNOWN'),null);
for(const direction of ['往TSCA','往九龍西（經八號幹線）']){
 const msg=journeyMessage({name:'大埔公路',direction,status:'較慢',time:'12 分鐘'});
 assert.ok(msg.english.includes('TO KOWLOON WEST VIA ROUTE 8'));assert.ok(msg.chinese.includes('往九龍西（經八號幹線）'));assert.ok(!msg.chinese.includes('TSCA'));
}
assert.ok(!journeyMessage({name:'大埔公路',direction:'往UNKNOWN',status:'較慢',time:'12 分鐘'}).chinese.includes('UNKNOWN'));
for(const code of ['CH','EH','WH','ABT','WNCG','PFL','LRT','SMT','TSCA','ATL','TMCLK','TKTM','TKTL'])assert.ok(journeyDestination(code));

const {readFile} = await import('node:fs/promises');
const script=await readFile(new URL('../js/road-sign-transport.js',import.meta.url),'utf8');
assert.match(script,/journey-data\.js\?v=3/);

for(const file of ['../index.html','../js/road-sign-page.js']){
 const text=await readFile(new URL(file,import.meta.url),'utf8');
assert.match(text,/road-sign\.js\?v=tunnel-speed-v35/);
}
assert.match(await readFile(new URL('../road-sign.html',import.meta.url),'utf8'),/road-sign-page\.js\?v=tunnel-speed-v29/);
