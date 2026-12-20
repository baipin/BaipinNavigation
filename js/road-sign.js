import {activeSignWarnings,generalMessages,warningMessage,rainfallAdvisory,strongWindAdvisory} from './road-sign-model.js?v=7';
import {transportMessages} from './road-sign-transport.js?v=2';
import {holidayMessages} from './road-sign-holidays.js?v=1';
import {mountRoadSign} from './road-sign-template.js?v=1';
const card=document.getElementById('road-sign-widget');
mountRoadSign(card);
const board=card.querySelector('.road-sign-board'),message=board.querySelector('[data-sign-message]'),symbol=board.querySelector('[data-sign-symbol]'),meta=card.querySelector('[data-sign-status]');
const fullscreen=card.querySelector('[data-sign-fullscreen]');
const simple=()=>document.documentElement.lang==='zh-CN';
const t=(sc,tc)=>simple()?sc:tc;
let summary={},loaded=false,failed=false,updated='',index=0,general=Math.floor(Math.random()*generalMessages.length),busy=false,expanded=false;
let currentWarning=null,currentSource=null;
let rainfall=null;
function render(){
    card.querySelector('[data-sign-title]').textContent=t('道路信息牌','道路訊息牌');
    const open=card.querySelector('[data-sign-open]');open.hidden=!!document.body.dataset.roadSignPage;open.setAttribute('aria-label',t('在新分页开启','在新分頁開啟'));open.href='/road-sign.html?lang='+(simple()?'sc':'tc');
    const warnings=activeSignWarnings(summary).map(w=>({warning:w,...warningMessage(w,simple()),source:'weather'}));
    const generalRow=generalMessages[general];
    const rain=rainfallAdvisory(rainfall,simple());
    const wind=strongWindAdvisory(summary,simple());
    const queue=[...warnings,...(wind?[wind]:[]),...(rain?[rain]:[]),...transportMessages(),...holidayMessages(document,simple()),...(loaded?[{english:[generalRow[0]],chinese:generalRow[simple()?2:1],symbol:generalRow[3],source:'general'}]:[])],current=queue[index%Math.max(1,queue.length)],warning=current?.warning;
    currentWarning=warning||null;
    currentSource=current?.source||null;
    board.classList.toggle('has-warning',!!current&&!['general','holiday'].includes(current.source));symbol.replaceChildren();message.replaceChildren();
    const english=document.createElement('div'),chinese=document.createElement('div');english.className='road-sign-english';chinese.className='road-sign-chinese';
    if(current){
        if(warning?.icon){const img=document.createElement('img');img.src='/img/hko-warnings/'+warning.icon+'.gif';img.alt=warning.name||warning.code;symbol.append(img);}
        else {const icon=document.createElement('span');icon.className='material-icons';icon.textContent=current.symbol||'warning_amber';symbol.append(icon);}
        english.textContent=current.english.join('\n');chinese.textContent=current.chinese;message.append(english,chinese);
    }else if(loaded){
        const row=generalMessages[general],icon=document.createElement('span');icon.className='material-icons';icon.textContent=row[3];symbol.append(icon);english.textContent=row[0];chinese.textContent=row[simple()?2:1];message.append(english,chinese);
    }else {const progress=document.createElement('mdui-circular-progress');message.append(progress,document.createTextNode(failed?t('天气警告暂时无法读取','天氣警告暫時無法讀取'):t('正在读取天气警告…','正在讀取天氣警告…')));}
    meta.textContent=failed?t('天气警告更新失败，请稍后重试','天氣警告更新失敗，請稍後重試'):'';
    meta.hidden=!failed;
    fullscreen.icon=expanded?'fullscreen_exit':'fullscreen';fullscreen.title=t(expanded?'退出全屏':'全屏显示',expanded?'退出全屏':'全螢幕顯示');fullscreen.setAttribute('aria-label',fullscreen.title);
    card.querySelector('[data-sign-refresh]').setAttribute('aria-label',t('刷新信息牌','重新整理訊息牌'));
}
async function refresh(){
    if(busy||document.hidden||!window.naviWidgets?.enabled('roadsign'))return;
    busy=true;card.setAttribute('aria-busy','true');
    const rainRequest=fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc',{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error('rain');return r.json();}).then(data=>{rainfall=data;}).catch(()=>{rainfall=null;});
    try{const r=await fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang='+(simple()?'sc':'tc'),{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('weather');summary=await r.json();loaded=true;failed=false;updated=new Date().toLocaleTimeString(simple()?'zh-CN':'zh-HK',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hour12:false});}
    catch{failed=true;}finally{await rainRequest;busy=false;card.removeAttribute('aria-busy');render();}
}
const dialog=document.createElement('dialog');dialog.className='road-sign-fullscreen';document.body.append(dialog);
const anchor=document.createComment('road sign home');card.before(anchor);
function restore(){
    expanded=false;anchor.after(card);render();
}
async function closeFullscreen(){
    if(document.fullscreenElement===dialog)await document.exitFullscreen().catch(()=>{});
    if(dialog.open)dialog.close();
}
fullscreen.addEventListener('click',async()=>{
    if(expanded){await closeFullscreen();return;}
    expanded=true;dialog.append(card);dialog.showModal();render();
    try{if(dialog.requestFullscreen)await dialog.requestFullscreen();}
    catch{ /* Keep a viewport-filling dialog when fullscreen is unavailable. */ }
});
dialog.addEventListener('close',restore);
dialog.addEventListener('cancel',event=>{event.preventDefault();void closeFullscreen();});
document.addEventListener('fullscreenchange',()=>{if(expanded&&!document.fullscreenElement&&dialog.open)dialog.close();});
card.querySelector('[data-sign-refresh]').addEventListener('click',refresh);
board.addEventListener('click',()=>{if(currentWarning)window.naviOpenWeatherWarning?.(currentWarning);});
setInterval(()=>{if(document.hidden||!window.naviWidgets?.enabled('roadsign'))return;index++;if(currentSource==='general')general=(general+1+Math.floor(Math.random()*(generalMessages.length-1)))%generalMessages.length;render();},7000);
let transportFrame=0;
const transportObserver=new MutationObserver(()=>{if(!transportFrame)transportFrame=requestAnimationFrame(()=>{transportFrame=0;render();});});
for(const id of ['city-journey-grid','city-rails','city-boundary','city-holidays']){const target=document.getElementById(id);if(target)transportObserver.observe(target,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-label']});}
setInterval(refresh,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
document.addEventListener('navi-widgets-change',e=>{if(e.detail?.id==='roadsign'&&e.detail.enabled)refresh();});
new MutationObserver(()=>{render();refresh();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
render();void refresh();
