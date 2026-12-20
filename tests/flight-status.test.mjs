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
