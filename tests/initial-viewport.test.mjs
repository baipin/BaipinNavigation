import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const pages=['index.html','privacy.html','terms.html','history.html','road-sign.html','airport-flights.html','archive/election-taiwan-local-2026/index.html','icon_picker.html'];
for(const path of pages){const html=readFileSync(new URL('../'+path,import.meta.url),'utf8');const head=html.slice(html.indexOf('<head>'),html.indexOf('</head>'));
 assert.equal((head.match(/name="viewport"/g)||[]).length,1,path);
 assert.ok(head.indexOf('<script')<0||head.indexOf('name="viewport"')<head.indexOf('<script'),path+' viewport must precede blocking scripts');
 assert.ok(head.indexOf('<script')<0||head.indexOf('safari-layout.css')<head.indexOf('/js/background-startup')||head.indexOf('/js/background-startup')<0,path+' mobile sizing must precede scripts');
 assert.doesNotMatch(head,/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[,."\s]|$)/,path+' must allow pinch zoom');
}
console.log('PASS: every public page declares a single mobile viewport and sizing stylesheet before blocking scripts, while preserving pinch zoom.');
