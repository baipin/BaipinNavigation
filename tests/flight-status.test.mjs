import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const window={};vm.runInNewContext(readFileSync('js/flight-status.js','utf8'),{window});
for(const [raw,tc,sc,state] of [
    ['Final Call&#xA0; ','最後召集','最后召集','urgent'],
    ['Boarding Soon','即將登機','即将登机','info'],
    ['Boarding','正在登機','正在登机','good'],
    ['Landed 18:30','已著陸 18:30','已着陆 18:30','good'],
    ['Est at 19:30','預計 19:30','预计 19:30','info'],
    ['Cancelled','已取消','已取消','danger'],
    ['Gate Closed','閘口已關閉','闸口已关闭','warn']
]){assert.equal(window.naviFlightStatus(raw).text,tc);assert.equal(window.naviFlightStatus(raw,true).text,sc);assert.equal(window.naviFlightStatus(raw).state,state);}
console.log('PASS: flight status translations, NBSP handling and final call emphasis.');

for(const [status,departure,actual,time,date=''] of [
    ['Est at 11:09',false,false,'11:09'],
    ['Est at 13:00',true,false,'13:00'],
    ['Est&nbsp;at 00:05 (01/01/2027)',true,false,'00:05','2027-01-01'],
    ['Landed 09:41',false,true,'09:41'],
    ['At gate 04:09 (21/12/2026)',false,true,'04:09','2026-12-21'],
    ['Arrived 11:45',false,true,'11:45'],
    ['Dep 00:25',true,true,'00:25'],
    ['Boarding 10:00',true,false,''],
    ['Delayed',true,false,''],
    ['',true,false,'']
]){
    const result=window.naviFlightTiming(status,departure);
    assert.deepEqual([result.actual,result.time,result.date],[actual,time,date],status);
}
assert.equal(window.naviFlightTiming('Cancelled',false).cancelled,true);

const arrival={date:'2026-12-21',time:'10:00',gate:'N30'};
for(const [status,text,state] of [
    ['Est at 10:01','延誤 預計 10:01','danger'],
    ['Est at 10:00','預計 10:00','info'],
    ['Est at 09:59','預計 09:59','info'],
    ['Landed 10:02','延誤 已著陸 10:02','danger'],
    ['At gate 10:08','已抵達停機位 10:08','good'],
    ['Delayed','延誤','danger'],
    ['Cancelled','已取消','danger']
]){
    const report=window.naviFlightReport({...arrival,status});
    assert.equal(report.text,text);
    assert.equal(report.state,state);
}
assert.equal(window.naviFlightReport({...arrival,status:'At gate 10:08'},true).text,'已抵达停机位 10:08');
assert.equal(window.naviFlightReport({...arrival,status:'Est at 00:01 (22/12/2026)'}).state,'danger');
assert.equal(window.naviFlightReport({...arrival,departure:true,status:'Est at 10:01'}).state,'info');

const departure={departure:true,date:'2026-12-21',time:'10:20'};
const now=Date.parse('2026-12-21T10:00:00+08:00');
for(const status of ['','--','Scheduled','On time','Boarding Soon','Boarding','Final Call','Gate Closed','Gate Changed']){
    const report=window.naviFlightReport({...departure,status},false,now);
    assert.equal(report.useSchedule,true,status);
    assert.equal(report.timing.time,'');
}
for(const status of ['Est at 10:45','Delayed','Cancelled','Dep 10:25','Unknown']){
    assert.equal(window.naviFlightReport({...departure,status},false,now).useSchedule,false,status);
}
assert.equal(window.naviFlightReport({...departure,status:'--'},false,now+30*60000).useSchedule,false);
assert.equal(window.naviFlightReport({...departure,status:'Delayed'},false,now).pendingDelay,true);
assert.equal(window.naviFlightReport({...departure,status:'Est at 10:45'},false,now).timing.time,'10:45');
for(const status of ['','--','Scheduled','On time']){
    assert.equal(window.naviFlightReport({...departure,status},true,now).text,'');
    assert.equal(window.naviFlightReport({...departure,status},false,now).text,'');
}
assert.equal(window.naviFlightReport({...departure,status:'Boarding'},false,now).text,'正在登機');
assert.equal(window.naviFlightReport({...departure,departure:false,status:'--'},false,now).useSchedule,false);

for(const [status,tc,sc] of [
    ['Redirected','已改航','已改航'],
    ['Diverted to PEN','已轉降 PEN','已转降 PEN'],
    ['REDIRECTED TO SIN','已改航 SIN','已改航 SIN']
]){
    for(const simple of [true,false]){
        const report=window.naviFlightReport({...departure,status},simple,now);
        assert.equal(report.text,simple?sc:tc);
        assert.equal(report.diverted,true);
        assert.equal(report.state,'danger');
        assert.equal(report.useSchedule,false);
    }
}
assert.equal(window.naviFlightReport({...departure,status:'--'},false,now+30*60000).text,'狀態未更新');

const afterSchedule=now+30*60000;
assert.equal(window.naviFlightReport({...departure,status:'--'},false,afterSchedule).state,'stale');
assert.equal(window.naviFlightReport({...departure,status:'Gate Closed'},false,afterSchedule).awaitingDeparture,true);
assert.equal(window.naviFlightReport({...departure,status:'Gate Closed'},false,now).awaitingDeparture,false);
assert.equal(window.naviFlightReport({...departure,status:'Dep 10:20'},false,afterSchedule).timing.actual,true);
