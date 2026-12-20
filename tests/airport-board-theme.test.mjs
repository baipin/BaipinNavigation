import assert from 'node:assert/strict';import{readFileSync}from'node:fs';const css=readFileSync(new URL('../airport-flights.css',import.meta.url),'utf8');for(const rule of ['#city-flights { background:rgba(255,255,255,.86)','#city-flights.city-card { background-color:rgba(245,250,249,.985)!important;','.mdui-theme-dark #city-flights { background:rgba(9,22,24,.9)','.mdui-theme-dark #city-flights.city-card { background-color:rgba(9,22,24,.94)!important;'])assert.ok(css.includes(rule),rule);assert.doesNotMatch(css,/city-flight-dialog-card|#city-flights-dialog/);console.log('PASS: day/night board CSS restored while expanded mode CSS is absent.');

const home=readFileSync(new URL('../index.html',import.meta.url),'utf8'),page=readFileSync(new URL('../airport-flights.html',import.meta.url),'utf8');
for(const resource of ['airport-flights.css','js/airport-board.js']){
 const pattern=new RegExp('/'+resource.replaceAll('.','\\.')+'\\?v=[^"\\s]+');
 assert.equal(home.match(pattern)?.[0],page.match(pattern)?.[0],resource+' versions must match across both pages');
 assert.ok(home.match(pattern));
}
