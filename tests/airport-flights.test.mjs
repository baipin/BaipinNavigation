import assert from 'node:assert/strict';
import {normalize} from '../server/airport-flights.js';
const now=Date.parse('2026-12-20T17:00:00+08:00');
const days=[{date:'2026-12-19',list:[{time:'19:05',status:'Dep 01:52 (20/12/2026)',flight:[{no:'OLD'}]}]},
{date:'2026-12-20',list:[{time:'00:05',status:'Dep 00:04',flight:[{no:'OLD2'}]},
{time:'16:55',status:'',flight:[{no:'NEAR'}],terminal:'T1',gate:'66'},
{time:'10:00',status:'Est at 17:20',flight:[{no:'DELAYED'}]},
{time:'18:00',status:'',flight:[{no:'NEXT'}]}]}];
const rows=normalize(days,'departure',now);
assert.deepEqual(rows.map(row=>row.no),['NEAR','DELAYED','NEXT']);
assert.equal(rows[0].terminal,'T1');assert.equal(rows[0].gate,'66');
assert.equal(rows[1].date,'2026-12-20');
console.log('PASS: prior-day and old completed flights excluded, delayed flights sorted by effective time, gates retained.');
