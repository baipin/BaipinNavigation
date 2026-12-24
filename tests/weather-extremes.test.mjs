import assert from 'node:assert/strict';
import {parseWeatherExtremes} from '../server/weather-extremes.js';

const today='2026-12-20';
const hko={BulletinTime:'202612202350',HomeMinTemperature:'20',HomeMaxTemperature:'24'};
const tomorrow={forecastDate:'20261221',forecastMaxtemp:{value:15},forecastMintemp:{value:10}};
const data={hko,weatherForecast:[tomorrow]};
const result=parseWeatherExtremes(data,today);
assert.equal(result.high,24);
assert.equal(result.low,20);
assert.equal(result.date,today);
assert.equal(result.updatedAt,'2026-12-20T23:50:00+08:00');
assert.throws(()=>parseWeatherExtremes(data,'2026-12-21'));
assert.throws(()=>parseWeatherExtremes(data,'2026-12-19'));
assert.throws(()=>parseWeatherExtremes({weatherForecast:[tomorrow]},today));
for(const value of [null,undefined,'','NIL',' ',19]){
    assert.throws(()=>parseWeatherExtremes({hko:{...hko,HomeMaxTemperature:value}},today));
}
console.log('PASS: HKO homepage temperatures, Hong Kong midnight and missing data');
