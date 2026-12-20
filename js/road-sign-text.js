import {Converter} from './vendor/opencc-cn2t.js';
// Convert live widget text and user-authored messages at the LED boundary.
// Interface language remains independent of the Traditional-only LED display.
const convert=Converter({from:'cn',to:'hk'});
const cache=new Map();
export function ledTraditional(value){
    const text=String(value||'');
    if(cache.has(text))return cache.get(text);
    const result=convert(text);if(cache.size>=128)cache.delete(cache.keys().next().value);
    cache.set(text,result);return result;
}
