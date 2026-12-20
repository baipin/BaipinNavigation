import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {actualAdvisories,happyValleyNight,parseTransportXml,parseRadioTraffic,trafficTimestamp,loadRoadAdvisories} from '../server/road-sign-advisories.js';
import siteContent from '../server/site-content.js';
import {generalMessages} from '../js/road-sign-model.js';
const now=Date.parse('2026-12-16T18:00:00+08:00');
const row=(text,age=0,extra={})=>({text,at:now-age,...extra});
const ids=records=>actualAdvisories(records,{now}).map(m=>m.id);
assert.ok(generalMessages.some(r=>r[0]==='NO OVER-HEIGHT\nAND OVERLOAD'&&r[1]==='切勿超高超載'));
assert.ok(generalMessages.some(r=>r[0]==='PAY ATTENTION TO TRAFFIC\nROAD CONDITION\nDRIVE WITH CARE & PATIENCE'));
const wind='由於強風，港珠澳大橋香港連接路已實施以下特別交通及運輸安排：港珠澳大橋香港連接路的最高車速限制由每小時100 公里降低至每小時50 公里。';
assert.deepEqual(ids([row(wind)]),['hklr']);
assert.deepEqual(ids([row('青嶼幹線上下層開放行車。')]),['lantau']);
assert.deepEqual(ids([row('昂船洲大橋現已封閉。')]),['stonecutters']);
for(const text of ['青嶼幹線現已封閉，請改道。','青嶼幹線上下層封閉。']){
 const closed=actualAdvisories([row(text)],{now});assert.equal(closed[0]?.id,'lantauClosed');
 assert.deepEqual(closed[0].english,['LANTAU LINK CLOSED','DIVERSION AHEAD']);assert.equal(closed[0].chinese,'青嶼幹線封閉 請改道');
 assert.equal(closed[0].artwork,'/img/road-sign/warning-triangle.svg');assert.notEqual(closed[0].artworkSingle,true);
}
for(const text of ['青嶼幹線上層封閉。','青嶼幹線部分行車線封閉。','青嶼幹線往機場方向封閉。','青嶼幹線將於明日封閉。','青嶼幹線並未封閉。','通往青嶼幹線的支路封閉。'])assert.deepEqual(ids([row(text)]),[],text);
assert.deepEqual(ids([row('青嶼幹線上下層開放行車。',2000),row('青嶼幹線封閉。')]),['lantauClosed']);
assert.deepEqual(ids([row('青嶼幹線封閉。',2000),row('青嶼幹線已重新開放。')]),[]);
assert.deepEqual(ids([row('青嶼幹線封閉。',2000),row('青嶼幹線上下層開放行車。')]),['lantau']);
assert.deepEqual(ids([row('青嶼幹線封閉。',2000),row('青嶼幹線只開放下層行車。')]),[]);
assert.deepEqual(ids([row('青嶼幹線封閉。',0,{ended:true})]),[]);
assert.deepEqual(ids([row('青嶼幹線封閉。',7*3600000)]),[]);

for(const text of ['昂船洲大橋部分行車線封閉。','昂船洲大橋往九龍方向封閉。','通往昂船洲大橋的支路封閉。','昂船洲大橋並未封閉。','昂船洲大橋將於明日封閉。','港珠澳大橋將於明日實施強風管制。','青嶼幹線車速限制降至每小時50公里。','港珠澳大橋毋須實施強風管制。'])assert.deepEqual(ids([row(text)]),[],text);
assert.deepEqual(ids([row(wind,7*3600000)]),[]);
assert.deepEqual(ids([row(wind,-120000)]),[]);
assert.deepEqual(ids([row(wind,0,{ended:true})]),[]);
assert.deepEqual(ids([row(wind,2000),row('港珠澳大橋已解除強風管制。')]),[]);
assert.deepEqual(ids([row('昂船洲大橋封閉。',2000),row('昂船洲大橋已重新開放。')]),[]);
assert.deepEqual(ids([row('青嶼幹線上下層開放行車。',2000),row('青嶼幹線上層封閉。')]),[]);
assert.deepEqual(ids([row('青嶼幹線上下層開放行車。昂船洲大橋部分行車線封閉。')]),['lantau']);
const messages=actualAdvisories([row(wind),row('昂船洲大橋封閉。'),row('青嶼幹線上下層行車。')],{now});
assert.equal(messages.length,3);assert.ok(messages.every(m=>m.artwork==='/img/road-sign/warning-triangle.svg'&&!m.artworkSingle));
const fixture='<td colspan="7">二0二六年十二月</td><td class="calendar"><span class="f_fl f_fs14">16</span><img alt="HV"><img alt="N"></td>';
assert.equal(happyValleyNight(fixture,now),true);
for(const bad of [fixture.replace('HV','ST'),fixture.replace('alt="N"','alt="D"'),fixture.replace('>16<','>17<'),fixture.replace('十二月','十一月'),fixture.replace('</td>','取消</td>').replace('alt="N">','alt="N">取消')])assert.equal(happyValleyNight(bad,now),false);
assert.equal(actualAdvisories([],{now,nightRace:true})[0].id,'racing');
assert.equal(actualAdvisories([],{now:now-8*3600000,nightRace:true}).length,0);
assert.equal(actualAdvisories([row('跑馬地今晚夜馬賽事取消。')],{now,nightRace:true}).length,0);
const xml=`<body><message><CurrentStatus>3</CurrentStatus><ChinText>${wind}</ChinText><ReferenceDate>2026/12/16 下午 06:00:00</ReferenceDate></message></body>`;
assert.equal(parseTransportXml(xml)[0].at,now);assert.deepEqual(ids(parseTransportXml(xml)),['hklr']);
const radio='<li class="inner">昂船洲大橋現已封閉。<div class="date">2026-12-16 HKT 18:00</div></li>';
assert.deepEqual(ids(parseRadioTraffic(radio)),['stonecutters']);
assert.equal(trafficTimestamp('2026/12/16 上午 12:05:00'),Date.parse('2026-12-16T00:05:00+08:00'));
const original=globalThis.fetch;let calls=0;
try{
 globalThis.fetch=async url=>{calls++;return new Response(String(url).includes('Fixture')?fixture:String(url).includes('specialtraffic')?xml:radio);};
 const live=await loadRoadAdvisories(now);assert.equal(live.messages.length,3);assert.ok(Date.parse(live.expiresAt)>now);assert.equal(calls,3);await loadRoadAdvisories(now+1000);assert.equal(calls,3);
 globalThis.fetch=async()=>{throw Error('offline');};const offline=await loadRoadAdvisories(now+120000);assert.equal(offline.messages.length,0);assert.ok(offline.sources.every(s=>!s.available));
 const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
 await siteContent({method:'GET',url:'/api/sync?content=road-sign-advisories'},res);assert.equal(res.code,200);assert.equal(res.headers['Cache-Control'],'no-store');assert.ok(Array.isArray(res.body.messages));
}finally{globalThis.fetch=original;}
const script=readFileSync(new URL('../js/road-sign.js',import.meta.url),'utf8');assert.match(script,/Date\.now\(\)<advisoriesExpire/);assert.match(script,/current\?\.textOnly/);
console.log('PASS: two general messages, official transport/radio/fixture parsing, confirmed states, paired artwork, expiry, cancellations, partial closures, cache and outages.');
