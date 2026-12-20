import assert from 'node:assert/strict';
import {parseWeatherExtremes} from '../server/weather-extremes.js';
const data={updateTime:'2026-12-20T02:00:00+08:00',weatherForecast:[
 {forecastDate:'20261219',forecastMaxtemp:{value:18},forecastMintemp:{value:12}},
 {forecastDate:'20261220',forecastMaxtemp:{value:15},forecastMintemp:{value:10}}
]};
const result=parseWeatherExtremes(data,'2026-12-20');
assert.equal(result.high,15);
assert.equal(result.low,10);
assert.equal(result.kind,'forecast');
assert.equal(result.date,'2026-12-20');
assert.equal(result.updatedAt,data.updateTime);
assert.equal(parseWeatherExtremes(data,'2026-12-21').date,'2026-12-19');
assert.throws(()=>parseWeatherExtremes({weatherForecast:[{forecastDate:'20261220',forecastMaxtemp:{value:8},forecastMintemp:{value:10}}]},'2026-12-20'));
console.log("PASS: today's HKO forecast is selected by Hong Kong date, with no fallback to other days.");
