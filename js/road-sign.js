import {activeSignWarnings,generalMessages} from './road-sign-model.js';
const card=document.getElementById('road-sign-widget');
const board=card.querySelector('.road-sign-board'),message=board.querySelector('[data-sign-message]'),symbol=board.querySelector('[data-sign-symbol]'),meta=card.querySelector('[data-sign-status]');
const fullscreen=card.querySelector('[data-sign-fullscreen]');
const simple=()=>document.documentElement.lang==='zh-CN';
const t=(sc,tc)=>simple()?sc:tc;
let summary={},loaded=false,failed=false,updated='',index=0,general=Math.floor(Math.random()*generalMessages.length),busy=false,expanded=false;
function render(){
    card.querySelector('[data-sign-title]').textContent=t('道路信息牌','道路訊息牌');
    const warnings=activeSignWarnings(summary),warning=warnings[index%Math.max(1,warnings.length)];
    board.classList.toggle('has-warning',!!warning);symbol.replaceChildren();message.replaceChildren();
    const english=document.createElement('div'),chinese=document.createElement('div');english.className='road-sign-english';chinese.className='road-sign-chinese';
    if(warning){
        if(warning.icon){const img=document.createElement('img');img.src='/img/hko-warnings/'+warning.icon+'.gif';img.alt=warning.name||warning.code;symbol.append(img);}
        else {const icon=document.createElement('span');icon.className='material-icons';icon.textContent='warning_amber';symbol.append(icon);}
        english.textContent='WEATHER WARNING · '+(warning.code||warning.key);
        chinese.textContent=warning.name||warning.code;
        const advisory=document.createElement('div');advisory.className='road-sign-advisory';advisory.textContent=t('留意天气变化　小心驾驶','留意天氣變化　小心駕駛');message.append(english,chinese,advisory);
    }else if(loaded){
        const row=generalMessages[general],icon=document.createElement('span');icon.className='material-icons';icon.textContent=row[3];symbol.append(icon);english.textContent=row[0];chinese.textContent=row[simple()?2:1];message.append(english,chinese);
    }else {const progress=document.createElement('mdui-circular-progress');message.append(progress,document.createTextNode(failed?t('天气警告暂时无法读取','天氣警告暫時無法讀取'):t('正在读取天气警告…','正在讀取天氣警告…')));}
    meta.textContent=(failed?t('警告更新失败，请稍后重试','警告更新失敗，請稍後重試'):warning?t('香港天文台天气警告','香港天文台天氣警告'):loaded?t('一般道路安全提示','一般道路安全提示'):t('连接香港天文台','連接香港天文台'))+(updated?' · '+updated:'');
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
board.addEventListener('click',()=>{const warnings=activeSignWarnings(summary);if(warnings.length)window.naviOpenWeatherWarning?.(warnings[index%warnings.length]);});
setInterval(()=>{if(document.hidden||!window.naviWidgets?.enabled('roadsign'))return;index++;general=(general+1+Math.floor(Math.random()*(generalMessages.length-1)))%generalMessages.length;render();},10000);
setInterval(refresh,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
document.addEventListener('navi-widgets-change',e=>{if(e.detail?.id==='roadsign'&&e.detail.enabled)refresh();});
new MutationObserver(()=>{render();refresh();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
render();void refresh();
