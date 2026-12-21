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
assert.equal(normalize([{date:'2026-12-19',list:[{time:'12:00',flight:[{no:'YESTERDAY'}]}]}],'departure',now).length,0);
const many=Array.from({length:100},(_,i)=>({time:'18:00',flight:[{no:'CX '+i}]}));
assert.equal(normalize([{date:'2026-12-20',list:many}],'departure',now).length,100);
assert.deepEqual(normalize(days,'arrival',now).map(row=>row.no),['NEAR','DELAYED','NEXT']);
assert.equal(normalize([{date:'2026-12-20',list:[{time:'16:00',status:'At gate 16:05',flight:[{no:'RECENT'}]}]}],'arrival',now)[0].no,'RECENT');
assert.equal(normalize([{date:'2026-12-20',list:[{time:'15:00',status:'Boarding',flight:[{no:'BOARDING'}]}]}],'departure',now)[0].no,'BOARDING');
console.log('PASS: arrivals retain two-hour history, departures exclude completed flights and retain pending flights without count limits.');

const belts=normalize([{date:'2026-12-20',list:[
    {time:'16:00',status:'Est at 16:30',baggage:' 14 ',stand:'N30',hall:'B'},
    {time:'17:00',status:'',baggage:null}
]}],'arrival',now);
assert.deepEqual(belts.map(row=>row.baggage),['14','']);
assert.equal(belts[0].gate,'N30');
assert.equal(belts[0].hall,'B');

const changed=normalize([{date:'2026-12-20',list:[
    {time:'08:45',status:'',statusCode:null},
    {time:'09:00',status:'',statusCode:'Redirected'},
    {time:'09:10',status:'Diverted to PEN',statusCode:'DIVERTED'},
    {time:'09:20',status:'Dep 09:35',statusCode:'Redirected'}
]}],'departure',now);
assert.deepEqual(changed.map(r=>r.status),['--','Redirected','Diverted to PEN','Redirected Dep 09:35']);

const recent={};
const active=normalize([{date:'2026-12-20',list:[
    {time:'16:55',flight:[{no:'SQ 899'},{no:'SHARED'}],status:'Dep 16:55'},
    {time:'12:00',flight:[{no:'OLD'}],status:'Dep 12:01'},
    {time:'16:50',flight:[{no:'NEXT'}],status:'Gate Closed'}
]}],'departure',now,recent);
assert.deepEqual(active.map(row=>row.no),['NEXT']);
assert.deepEqual(recent,{[Date.parse('2026-12-20T16:55:00+08:00')+'|SQ 899']:'Dep 16:55'});
