import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('        let cityTickerRevision = 0;'),html.indexOf('        function cityUpdatePulse()'));
let language='tc',requested=[],output=[],release;
const storage={rss:false,rateTicker:false,weatherTicker:false,trafficNews:true};
const context=vm.createContext({localStorage:{getItem:()=>JSON.stringify(storage)},customRSS:[],cityCurrentLanguage:()=>language,cityReadHkoTicker:()=>'',cityReadRss:()=>[],cityXml:async url=>{requested.push(url);return {getElementsByTagName:()=>[{value:language==='sc'?'强风管制':'強風管制'}]};},cityText:node=>node.value,window:{cityFeedSetHeadlines:entries=>output.push(entries)},document:{},console});
vm.runInContext(code,context);
await context.updateCityTicker();assert.match(requested.at(-1),/\/tc\/specialtrafficnews\.xml$/);assert.equal(output.at(-1)[0],'強風管制');
language='sc';await context.updateCityTicker();assert.match(requested.at(-1),/\/sc\/specialtrafficnews\.xml$/);assert.equal(output.at(-1)[0],'强风管制');
// A request started in Simplified must not overwrite Traditional after switching.
context.cityXml=()=>new Promise(resolve=>{release=resolve;});const old=context.updateCityTicker();language='tc';const count=output.length;release({getElementsByTagName:()=>[{value:'简体旧消息'}]});await old;assert.equal(output.length,count);
storage.trafficNews=false;await context.updateCityTicker();assert.equal(output.at(-1)[0],'未選擇跑馬燈內容，可在 CITY FEED 設定中調整。');
assert.match(html,/void updateCityTicker\(\);\s*cityRefreshLocalizedHko\(\)/);
console.log('PASS: CITY FEED uses selected traffic language, rejects stale language responses, translates fallback and reloads on language switch.');
