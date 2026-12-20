import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseWindCsv,windAboveThreshold} from '../js/road-sign-wind.js';
import {strongWindAdvisory} from '../js/road-sign-model.js';
import {normalizeSignPreferences} from '../js/road-sign-preferences.js';
import {sanitizePreset} from '../js/preset-schema.js';
const now=Date.parse('2026-12-16T18:00:00+08:00');
const csv='日期時間,自動氣象站,十分鐘平均風向（方位點）,十分鐘平均風速（公里/小時）,十分鐘最高陣風風速（公里/小時）\n202612161750,長洲,東北,42,68\n202612161750,沙田,北,12,85\n202612161750,無數據,北,N/A,90';
const data=parseWindCsv(csv);assert.equal(data.length,2);assert.equal(data[0].mean,42);assert.equal(data[0].at,now-600000);
assert.ok(windAboveThreshold(data,41,now));assert.equal(windAboveThreshold(data,42,now),false);assert.equal(windAboveThreshold(data,41,now+31*60000),false);
assert.equal(windAboveThreshold([{mean:80,at:now+120000}],41,now),false);
assert.equal(strongWindAdvisory({},now,data,41).chinese,'強風，請慢駛');assert.equal(strongWindAdvisory({},now,data,42),null);
assert.equal(strongWindAdvisory({},now,[data[1]],41),null); // Gust 85 is not mean wind.
assert.ok(strongWindAdvisory({WMSGNL:{code:'WMSGNL'}},now,[],100));
assert.equal(normalizeSignPreferences().windThreshold,41);
for(const v of [0,201,NaN,41.5,'41'])assert.throws(()=>normalizeSignPreferences({windThreshold:v}));
const preset=sanitizePreset({localStorage:{navi_road_sign:JSON.stringify({windThreshold:55})}});assert.equal(JSON.parse(preset.localStorage.navi_road_sign).windThreshold,55);
const guide=readFileSync(new URL('../js/road-sign-guide.js',import.meta.url),'utf8');assert.match(guide,/generalMessages/);assert.match(guide,/navi-legal-language/);
console.log('PASS: official wind CSV, strict mean-speed threshold, gust exclusion, freshness, monsoon fallback, preference validation and backup.');
