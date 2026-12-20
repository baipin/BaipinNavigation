import {customSignMessage} from './road-sign-custom.js';
import {activeSignWarnings,generalMessages,warningMessage,rainfallAdvisory,strongWindAdvisory,randomGeneralMessageIndex,generalSignMessage} from './road-sign-model.js?v=16';
import {transportMessages} from './road-sign-transport.js?v=14';
import {holidayMessages} from './road-sign-holidays.js?v=2';
import {ledTraditional} from './road-sign-text.js';
import {mountRoadSign} from './road-sign-template.js?v=3';
import {loadSignPreferences,signPreferenceKey} from './road-sign-preferences.js?v=2';
import {installSignSettings} from './road-sign-settings.js?v=4';
import {clearSignCalendar,refreshSignCalendar,signCalendarMessages} from './road-sign-calendar.js';
const card=document.getElementById('road-sign-widget');
mountRoadSign(card);
const board=card.querySelector('.road-sign-board'),message=board.querySelector('[data-sign-message]'),symbol=board.querySelector('[data-sign-symbol]'),meta=card.querySelector('[data-sign-status]');
const rightSymbol=document.createElement('div');rightSymbol.className='road-sign-symbol road-sign-symbol-right';rightSymbol.setAttribute('aria-hidden','true');board.append(rightSymbol);
const fullscreen=card.querySelector('[data-sign-fullscreen]');
const simple=()=>document.documentElement.lang==='zh-CN';
const t=(sc,tc)=>simple()?sc:tc;
let summary={},loaded=false,failed=false,index=0,general=randomGeneralMessageIndex(),busy=false,expanded=false;
let currentWarning=null,currentSource=null;
let rainfall=null,windReadings=[];
let advisories=[],advisoriesExpire=0;
let preferences=loadSignPreferences(),fitFrame=0;
function normalizeTrafficText(value){
    return String(value??'').replace(/車多慢駛|车多慢驶/g,'慢車');
}
function fitMessage(){
    if(fitFrame)return;fitFrame=requestAnimationFrame(()=>{
        fitFrame=0;message.style.removeProperty('--sign-fit');
        const available=board.clientHeight-40;
        let scale=1;
        for(let pass=0;pass<3&&message.scrollHeight>available;pass++){
            scale*=Math.min(.95,available/Math.max(message.scrollHeight,1));
            message.style.setProperty('--sign-fit',String(scale));
        }
    });
}
new ResizeObserver(fitMessage).observe(board);
const settings=installSignSettings(card,()=>{preferences=loadSignPreferences();index=0;render();void refreshCalendar();});
async function refreshCalendar(){if(preferences.enabled.calendar){await refreshSignCalendar();render();}else clearSignCalendar();}
card.querySelector('[data-sign-settings]').addEventListener('click',async()=>{if(document.fullscreenElement)await document.exitFullscreen();if(dialog.open)dialog.close();});
function render(){
    card.querySelector('[data-sign-title]').textContent=t('道路信息牌','道路訊息牌');
    const open=card.querySelector('[data-sign-open]');open.hidden=!!document.body.dataset.roadSignPage;open.setAttribute('aria-label',t('在新分页开启','在新分頁開啟'));open.href='/road-sign.html?lang='+(simple()?'sc':'tc');
    const warnings=activeSignWarnings(summary).map(w=>({warning:w,...warningMessage(w),source:'weather'}));
    const generalRow=generalMessages[general];
    const rain=rainfallAdvisory(rainfall);
    const wind=strongWindAdvisory(summary,Date.now(),windReadings,preferences.windThreshold);
    const custom=preferences.custom.map(customSignMessage);
    const queue=[...warnings,...(wind?[wind]:[]),...(rain?[rain]:[]),...transportMessages(),...(Date.now()<advisoriesExpire?advisories:[]),...holidayMessages(),...signCalendarMessages(),...custom,...(loaded?[generalSignMessage(generalRow)]:[])].filter(item=>preferences.enabled[item.source]),current=queue[index%Math.max(1,queue.length)],warning=current?.warning;
    board.classList.toggle('is-loading',!current&&!loaded&&!failed);
    currentWarning=warning||null;
    currentSource=current?.source||null;
    board.classList.toggle('road-sign-text-only',!current||current?.textOnly||(currentSource==='general'&&!current.artwork));
    board.classList.toggle('road-sign-paired-symbols',!!current?.artwork&&!current.artworkSingle);
    board.classList.toggle('has-warning',!!current&&(current.source==='custom'?current.flash:!['general','holiday','calendar'].includes(current.source)));symbol.replaceChildren();rightSymbol.replaceChildren();message.replaceChildren();
    const english=document.createElement('div'),chinese=document.createElement('div');english.className='road-sign-english';chinese.className='road-sign-chinese';
    if(current){
        if(current.artwork){const img=document.createElement('img');img.src=current.artwork;img.alt=current.artworkAlt||'80';symbol.append(img);if(!current.artworkSingle){const right=img.cloneNode(true);right.src=current.artworkRight||current.artwork;right.alt=current.artworkRightAlt||img.alt;rightSymbol.append(right);}}
        else if(warning?.icon){const img=document.createElement('img');img.src='/img/hko-warnings/'+warning.icon+'.gif';img.alt=warning.name||warning.code;symbol.append(img);}
        else {const icon=document.createElement('span');icon.className='material-icons';icon.textContent=current.symbol||'warning_amber';symbol.append(icon);}
        english.textContent=ledTraditional(current.english.join('\n'));chinese.textContent=normalizeTrafficText(ledTraditional(current.chinese));chinese.lang='zh-HK';message.append(english,chinese);
    }else if(loaded){
        chinese.textContent='暫無已選擇的輪播內容';message.append(chinese);
    }else {
        english.textContent=failed?'DATA UNAVAILABLE':'LOADING DATA';
        chinese.textContent=failed?'天氣警告暫時無法讀取':'載入及整合數據中';chinese.lang='zh-HK';
        message.append(english,chinese);
    }
    meta.textContent=failed?t('天气警告更新失败，请稍后重试','天氣警告更新失敗，請稍後重試'):'';
    meta.hidden=!failed;
    fullscreen.icon=expanded?'fullscreen_exit':'fullscreen';fullscreen.title=t(expanded?'退出全屏':'全屏显示',expanded?'退出全屏':'全螢幕顯示');fullscreen.setAttribute('aria-label',fullscreen.title);
    card.querySelector('[data-sign-refresh]').setAttribute('aria-label',t('刷新信息牌','重新整理訊息牌'));
    card.querySelector('[data-sign-settings]').setAttribute('aria-label',t('轮播设置','輪播設定'));
    fitMessage();
}
async function refresh(){
    if(busy||document.hidden||!window.naviWidgets?.enabled('roadsign'))return;
    busy=true;card.setAttribute('aria-busy','true');
    const advisoryRequest=fetch('/api/sync?content=road-sign-advisories',{cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('advisories');return r.json();}).then(data=>{windReadings=Array.isArray(data.wind)?data.wind:[];advisories=Array.isArray(data.messages)?data.messages:[];advisoriesExpire=Date.parse(data.expiresAt)||0;}).catch(()=>{advisories=[];advisoriesExpire=0;windReadings=[];});
    const rainRequest=fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc',{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error('rain');return r.json();}).then(data=>{rainfall=data;}).catch(()=>{rainfall=null;});
    try{const r=await fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=tc',{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('weather');summary=await r.json();loaded=true;failed=false;}
    catch{failed=true;}finally{await Promise.all([rainRequest,advisoryRequest]);busy=false;card.removeAttribute('aria-busy');render();}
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
setInterval(()=>{if(document.hidden||!window.naviWidgets?.enabled('roadsign'))return;index++;if(currentSource==='general')general=randomGeneralMessageIndex(general);render();},7000);
let transportFrame=0;
const transportObserver=new MutationObserver(()=>{if(!transportFrame)transportFrame=requestAnimationFrame(()=>{transportFrame=0;render();});});
for(const id of ['city-journey-grid','city-tunnel-grid','city-rails','city-boundary','city-holidays']){const target=document.getElementById(id);if(target)transportObserver.observe(target,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-label','data-tunnel-message']});}
setInterval(refresh,60000);
setInterval(()=>{if(!document.hidden&&window.naviWidgets?.enabled('roadsign'))void refreshCalendar();},300000);
window.addEventListener('storage',event=>{if(event.key===signPreferenceKey||event.key===null){preferences=loadSignPreferences();render();void refreshCalendar();}});
document.addEventListener('navi-journeys-updated',render);
document.addEventListener('navi-calendar-updated',()=>{clearSignCalendar();void refreshCalendar();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
document.addEventListener('navi-widgets-change',e=>{if(e.detail?.id==='roadsign'&&e.detail.enabled)refresh();});
new MutationObserver(()=>{render();refresh();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
render();void refresh();void refreshCalendar();
