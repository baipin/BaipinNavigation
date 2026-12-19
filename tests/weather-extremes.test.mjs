import assert from 'node:assert/strict';
import {parseWeatherExtremes} from '../server/weather-extremes.js';
const sample=`2026年12月20日03時30分錄得的天氣資料
赤鱲角 9.9 82 12.3 / 9.9 -7.5
天文台 11.7 74 13.3 / 11.7 -8.1
香港公園 12.1 76 13.2 / 12.1 -7.7`;
const result=parseWeatherExtremes(sample);
assert.equal(result.high,13.3);
assert.equal(result.low,11.7);
assert.equal(result.date,'2026-12-20');
assert.equal(result.updatedAt,'2026-12-20T03:30:00+08:00');
assert.throws(()=>parseWeatherExtremes(sample.replace('天文台','其他站')));
assert.throws(()=>parseWeatherExtremes(sample.replace('13.3 / 11.7','10.0 / 11.7')));
console.log('PASS: HKO observed daily extremes use the Observatory station and source timestamp.');
