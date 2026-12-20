import assert from 'node:assert/strict';
import {roadSegments} from '../js/journey-map.js';

const a=[114.15,22.3],b=[114.16,22.31],c=[114.18,22.4],d=[114.19,22.41];
const stamp='2026-06-11T07:33:00.000Z';
const road=(level,paths)=>({road_saturation_level:'TRAFFIC '+level,paths,CAPTURE_DATE:stamp});
const {groups,captured}=roadSegments([
 road('GOOD',JSON.stringify([[a,b],[c,d]])),
 road('AVERAGE',[[b,c]]),
 road('BAD',[[d,c]]),
 road('GOOD','invalid'),
 road('GOOD',[[a,null,b],[a],[a,[0,0]]]),
 road('UNKNOWN',[[a,b]]),null
]);
assert.equal(groups.size,3);
assert.deepEqual(groups.get('TRAFFIC GOOD'),[
 [[22.3,114.15],[22.31,114.16]],[[22.4,114.18],[22.41,114.19]]
]);
assert.deepEqual(groups.get('TRAFFIC AVERAGE'),[[[22.31,114.16],[22.4,114.18]]]);
assert.deepEqual(groups.get('TRAFFIC BAD'),[[[22.41,114.19],[22.4,114.18]]]);
assert.equal(captured,Date.parse(stamp));
assert.equal(roadSegments([]).captured,0);
