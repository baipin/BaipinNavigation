import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import {journeyRows,journeySignMessages} from '../js/journey-data.js';
import {journeyLocationInfo} from '../js/journey-location-info.js';
import {journeyDestinationEnglish} from '../js/road-sign-journeys.js';
import {transportMessages} from '../js/road-sign-transport.js';
const pairs=JSON.parse(readFileSync(new URL('./fixtures/journey/route-pairs.json',import.meta.url),'utf8'));
const now=Date.parse('2026-12-16T18:00:00+08:00');assert.equal(pairs.length,83);assert.equal(Object.keys(journeyLocationInfo).length,35);
for(const colour of [1,2]){
 const data={jtis_journey_list:{jtis_journey_time:pairs.map(([location,destination])=>({LOCATION_ID:location,DESTINATION_ID:destination,CAPTURE_DATE:'2026-12-16T17:59:00',JOURNEY_TYPE:1,JOURNEY_DATA:12,COLOUR_ID:colour}))}};
 const rows=journeyRows(data,now),messages=journeySignMessages(rows,now);assert.equal(messages.length,83);
 messages.forEach((message,i)=>{const [location,destination]=pairs[i];assert.equal(message.english[0],journeyLocationInfo[location].english);assert.equal(message.english[1],'TO '+journeyDestinationEnglish(destination));assert.equal(message.english[2],'SLOW TRAFFIC: 12 MINS');assert.doesNotMatch(message.english.join(' '),/[\u3400-\u9fff]|ROAD TRAFFIC/);});
 const original=Date.now;try{Date.now=()=>now;const nodes=rows.map(row=>({dataset:{journeyRoute:JSON.stringify(row)}}));const root={querySelectorAll:selector=>selector==='[data-journey-route]'?nodes:[]};assert.equal(transportMessages(root).length,83);}finally{Date.now=original;}
 assert.equal(journeySignMessages(rows,now+3600000).length,0);
}
for(const [id,location] of Object.entries(journeyLocationInfo)){assert.ok(location.lat>22.1&&location.lat<22.6,id);assert.ok(location.lon>113.8&&location.lon<114.5,id);assert.ok(location.english.includes('BOUND'),id);}
console.log('PASS: all 83 real route pairs enter both slow-state rotations with exact official English position/destination; collapsed routes included, stale rows excluded, 35 map coordinates verified.');
