import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const source=readFileSync(new URL('../js/mobile-viewport.js',import.meta.url),'utf8');
function run({width=402,height=874,angle=0,touch=5,userAgent='iPhone',type='portrait-primary'}={}){
 const meta={content:'width=device-width, initial-scale=1'},events={};const window={orientation:angle,addEventListener:(k,fn)=>events[k]=fn};const screen={width,height,orientation:{type,addEventListener:(k,fn)=>events['screen-'+k]=fn}};
 vm.runInNewContext(source,{navigator:{maxTouchPoints:touch,userAgent},window,screen,document:{querySelector:()=>meta},requestAnimationFrame:fn=>fn()});return{meta,events,screen,window};
}
const phone=run();assert.match(phone.meta.content,/width=402,/);assert.doesNotMatch(phone.meta.content,/maximum-scale|user-scalable/);
phone.meta.content+='';assert.equal(phone.events.resize,undefined);assert.equal(phone.events.scroll,undefined);
phone.window.orientation=90;phone.events.orientationchange();assert.match(phone.meta.content,/width=874,/);
assert.match(run({userAgent:'Macintosh'}).meta.content,/width=402,/); // iPhone desktop UA still reports touch/screen dimensions.
assert.match(run({width:1440,height:900,touch:0,userAgent:'Windows'}).meta.content,/width=device-width/);
const board=readFileSync(new URL('../js/airport-board.js',import.meta.url),'utf8');assert.match(board,/class="city-flight-day">翌日<\/small>/);assert.doesNotMatch(board,/row\.date\.slice\(5\)/);
console.log('PASS: explicit phone viewport, desktop-UA iPhone fallback, orientation changes, untouched desktop/pinch/keyboard and short tomorrow label.');
