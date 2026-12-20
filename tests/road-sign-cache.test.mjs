import assert from 'node:assert/strict';
import handler from '../server/road-sign-data.js';
import {tunnelSource} from '../js/journey-data.js';

const calls=[];
const original=globalThis.fetch;
const time=Date.now;
const now=Date.parse('2026-12-21T03:29:00+08:00');
const request=async view=>{
 const res={
  setHeader(name,value){this[name]=value;},
  status(code){this.code=code;return this;},
  json(body){this.body=body;}
 };
 await handler({method:'GET',url:'/api/sync?content=road-sign-data&view='+view},res);
 assert.equal(res.code,200);
 return res;
};
try{
 Date.now=()=>now;
 globalThis.fetch=async url=>{
  calls.push(url);
  if(url===tunnelSource)return new Response('<segment_speed_list><date>2026-12-21</date><time>03:27:00</time><segments><segment><segment_id>105057</segment_id><speed>38</speed><valid>Y</valid></segment></segments></segment_speed_list>');
  if(url.includes('Journeytimev2'))return new Response('<root>ok</root>');
  return new Response('{}');
 };
 const [summary,map,sign,all]=await Promise.all(['summary','map','sign','all'].map(request));
 assert.equal(calls.filter(url=>url===tunnelSource).length,1);
 assert.deepEqual(Object.keys(summary.body).sort(),['journeys','tunnels']);
 assert.equal(sign.body.roadStatus,undefined);
 assert.ok(sign.body.holidays);
 assert.equal(map.body.holidays,undefined);
 assert.equal(map.body.roadStatus.speeds[105057],38);
 assert.equal(summary.body.tunnels.find(row=>row.segment==='105057').speed,38);
 assert.deepEqual(all.body.roadStatus,map.body.roadStatus);
 Date.now=()=>now+45000;
 assert.match((await request('map'))['Cache-Control'],/s-maxage=15$/);
 Date.now=()=>now+61000;
 await Promise.all([request('summary'),request('map')]);
 assert.equal(calls.filter(url=>url===tunnelSource).length,2);
}finally{
 globalThis.fetch=original;
 Date.now=time;
}
