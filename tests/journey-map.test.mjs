import assert from 'node:assert/strict';
import {roadSegments} from '../js/journey-map.js';
import {segmentSpeeds} from '../js/journey-data.js';
import {roadPaths} from '../js/journey-road-paths.js';

const at=Date.parse('2026-12-21T03:27:00+08:00');
const ids=Object.keys(roadPaths);
assert.ok(ids.length>4000);
for(const lines of Object.values(roadPaths))for(const line of lines){
 assert.ok(line.length>=2);
 for(const [lat,lon] of line)assert.ok(lat>22&&lat<23&&lon>113&&lon<115);
}
const segment=[0,19.9,20,39.9,40,80,-1,'',null,17].map((speed,i)=>({
 segment_id:ids[i],speed,valid:i===9?'N':'Y'
}));
const data={segment_speed_list:{date:'2026-12-21',time:'03:27:00',segments:{segment}}};
const feed=segmentSpeeds(data,at+180000);
assert.equal(feed.at,at);
assert.equal(Object.keys(feed.speeds).length,6);
const {groups}=roadSegments(feed,roadPaths,at+180000);
for(const [index,level] of ['congested','amber','good'].entries()){
 assert.deepEqual(groups.get(level),[...roadPaths[ids[index*2]],...roadPaths[ids[index*2+1]]]);
}
assert.equal(segmentSpeeds(data,at+900000).at,null);
assert.equal(segmentSpeeds(data,at-120000).at,null);
assert.equal(roadSegments(feed,roadPaths,at+900000).captured,0);
assert.equal(roadSegments([{road_saturation_level:'TRAFFIC GOOD'}],roadPaths,at).captured,0);
