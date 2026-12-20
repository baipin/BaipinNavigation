import {activeSignWarnings,generalMessages,warningMessage} from './road-sign-model.js?v=3';
import {transportMessages} from './road-sign-transport.js?v=2';
const card=document.getElementById('road-sign-widget');
const board=card.querySelector('.road-sign-board'),message=board.querySelector('[data-sign-message]'),symbol=board.querySelector('[data-sign-symbol]'),meta=card.querySelector('[data-sign-status]');
const fullscreen=card.querySelector('[data-sign-fullscreen]');
const simple=()=>document.documentElement.lang==='zh-CN';
const t=(sc,tc)=>simple()?sc:tc;
let summary={},loaded=false,failed=false,updated='',index=0,general=Math.floor(Math.random()*generalMessages.length),busy=false,expanded=false;
let currentWarning=null,currentSource=null;
function render(){
    card.querySelector('[data-sign-title]').textContent=t('道路信息牌','道路訊息牌');
    const warnings=activeSignWarnings(summary).map(w=>({warning:w,...warningMessage(w,simple()),source:'weather'}));
    const generalRow=generalMessages[general];
    const queue=[...warnings,...transportMessages(),...(loaded?[{english:[generalRow[0]],chinese:generalRow[simple()?2:1],symbol:generalRow[3],source:'general'}]:[])],current=queue[index%Math.max(1,queue.length)],warning=current?.warning;
    currentWarning=warning||null;
    currentSource=current?.source||null;
    board.classList.toggle('has-warning',!!current&&current.source!=='general');symbol.replaceChildren();message.replaceChildren();
    const english=document.createElement('div'),chinese=document.createElement('div');english.className='road-sign-english';chinese.className='road-sign-chinese';
    if(current){
        if(warning?.icon){const img=document.createElement('img');img.src='/img/hko-warnings/'+warning.icon+'.gif';img.alt=warning.name||warning.code;symbol.append(img);}
        else {const icon=document.createElement('span');icon.className='material-icons';icon.textContent=current.symbol||'warning_amber';symbol.append(icon);}
        english.textContent=current.english.join('\n');chinese.textContent=current.chinese;message.append(english,chinese);
    }else if(loaded){
        const row=generalMessages[general],icon=document.createElement('span');icon.className='material-icons';icon.textContent=row[3];symbol.append(icon);english.textContent=row[0];chinese.textContent=row[simple()?2:1];message.append(english,chinese);
    }else {const progress=document.createElement('mdui-circular-progress');message.append(progress,document.createTextNode(failed?t('天气警告暂时无法读取','天氣警告暫時無法讀取'):t('正在读取天气警告…','正在讀取天氣警告…')));}
    const sourceLabel={general:t('一般道路安全提示','一般道路安全提示'),weather:t('香港天文台天气警告','香港天文台天氣警告'),traffic:t('香港行车时间监测','香港行車時間監測'),mtr:t('港铁服务信息','港鐵服務資訊'),boundary:t('陆路口岸轮候时间','陸路口岸輪候時間')};
    meta.textContent=(current?sourceLabel[current.source]:loaded?t('一般道路安全提示','一般道路安全提示'):t('连接香港天文台','連接香港天文台'))+(queue.length?' · '+(index%queue.length+1)+' / '+queue.length:'')+(updated?' · '+updated:'')+(failed?' · '+t('天气警告更新失败','天氣警告更新失敗'):'');
    fullscreen.icon=expanded?'fullscreen_exit':'fullscreen';fullscreen.title=t(expanded?'退出全屏':'全屏显示',expanded?'退出全屏':'全螢幕顯示');fullscreen.setAttribute('aria-label',fullscreen.title);
    card.querySelector('[data-sign-refresh]').setAttribute('aria-label',t('刷新信息牌','重新整理訊息牌'));
}
async function refresh(){
    if(busy||document.hidden||!window.naviWidgets?.enabled('roadsign'))return;
    busy=true;card.setAttribute('aria-busy','true');
    try{const r=await fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang='+(simple()?'sc':'tc'),{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('weather');summary=await r.json();loaded=true;failed=false;updated=new Date().toLocaleTimeString(simple()?'zh-CN':'zh-HK',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hour12:false});}
    catch{failed=true;}finally{busy=false;card.removeAttribute('aria-busy');render();}
}
const dialog=document.createElement('mdui-dialog');dialog.className='road-sign-fullscreen';dialog.setAttribute('close-on-overlay-click','');document.body.append(dialog);
const anchor=document.createComment('road sign home');card.before(anchor);
fullscreen.addEventListener('click',()=>{if(expanded){dialog.open=false;return;}expanded=true;dialog.append(card);dialog.open=true;render();});
dialog.addEventListener('closed',()=>{expanded=false;anchor.after(card);render();});
card.querySelector('[data-sign-refresh]').addEventListener('click',refresh);
board.addEventListener('click',()=>{if(currentWarning)window.naviOpenWeatherWarning?.(currentWarning);});
setInterval(()=>{if(document.hidden||!window.naviWidgets?.enabled('roadsign'))return;index++;if(currentSource==='general')general=(general+1+Math.floor(Math.random()*(generalMessages.length-1)))%generalMessages.length;render();},7000);
let transportFrame=0;
const transportObserver=new MutationObserver(()=>{if(!transportFrame)transportFrame=requestAnimationFrame(()=>{transportFrame=0;render();});});
for(const id of ['city-journey-grid','city-rails','city-boundary']){const target=document.getElementById(id);if(target)transportObserver.observe(target,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-label']});}
setInterval(refresh,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
document.addEventListener('navi-widgets-change',e=>{if(e.detail?.id==='roadsign'&&e.detail.enabled)refresh();});
new MutationObserver(()=>{render();refresh();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
render();void refresh();
