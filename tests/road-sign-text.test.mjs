import assert from 'node:assert/strict';
import {ledTraditional} from '../js/road-sign-text.js';
import {generalMessages,generalSignMessage} from '../js/road-sign-model.js';
assert.equal(ledTraditional('驾驶时勿用手机'),'駕駛時勿用手機');
assert.equal(ledTraditional('日历 测试'),'日曆 測試');
for(const english of ['NO OVER-HEIGHT CRANE','LITTERING FROM\nVEHICLE MAY BE\nPROSECUTED']){
    const row=generalMessages.find(row=>row[0]===english);assert.ok(row);assert.equal(generalSignMessage(row).artwork,undefined);
}
assert.ok(generalMessages.every(row=>row.length<=3));
console.log('PASS: Traditional-only LED text and both new icon-free general messages.');
