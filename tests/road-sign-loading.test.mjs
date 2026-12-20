import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mountRoadSign,roadSignLoadingMarkup} from '../js/road-sign-template.js';
for(const page of ['index.html','road-sign.html']){const html=readFileSync(new URL('../'+page,import.meta.url),'utf8');assert.ok(html.includes(roadSignLoadingMarkup),page+' must show the full loading board without JavaScript');}
const card={innerHTML:''};mountRoadSign(card);assert.ok(card.innerHTML.includes(roadSignLoadingMarkup));assert.equal((card.innerHTML.match(/class="road-sign-lamp"/g)||[]).length,4);
assert.match(roadSignLoadingMarkup,/LOADING DATA/);assert.match(roadSignLoadingMarkup,/載入及整合數據中/);assert.match(roadSignLoadingMarkup,/road-sign-text-only is-loading/);
const css=readFileSync(new URL('../road-sign.css',import.meta.url),'utf8');assert.match(css,/\.is-loading \.road-sign-lamp:nth-of-type\(2\),\.is-loading \.road-sign-lamp:nth-of-type\(3\).*animation-delay:-\.3s/);assert.match(css,/road-sign-loading-flash \.6s/);
console.log('PASS: initial no-JS loading board matches shared template, full message and four diagonal flashing lamps.');
