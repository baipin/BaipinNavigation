import {journeySimplified} from './journey-translations.js';
import {journeyRows,stateLabels} from './journey-data.js?v=3';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sc=()=>document.documentElement.lang==='zh-CN';
const t=(a,b)=>sc()?a:b;
const simple=value=>sc()?(journeySimplified[value]||value):value;
const grid=document.getElementById('city-journey-grid');
const full=!!document.body.dataset.journeyPage;
let data=null,pending=false,mapController=null,currentRows=[];
let trafficEnabled=full;
try{if(full)trafficEnabled=localStorage.getItem('journey.map.traffic')!=='off';}catch{}
if(full){const workspace=document.createElement('div');workspace.className='journey-workspace';const list=document.createElement('div');list.className='journey-list-pane';list.setAttribute('aria-label',t('行车时间列表','行車時間列表'));const host=document.createElement('section');host.className='journey-map-section';grid.before(workspace);workspace.append(list,host);list.append(grid);
 let attempt=0;
 async function loadMap(){
  host.textContent=t('正在载入地图…','正在載入地圖…');
  try{
   const url='./journey-map.js?v=19'+(attempt++?'&retry='+attempt:'');
   const {installJourneyMap}=await import(url);
   host.replaceChildren();
   mapController=installJourneyMap(host,enabled=>{
    trafficEnabled=enabled;
    if(enabled&&!data?.roadStatus)void refresh();
   });
   mapController.update(currentRows,data?data.roadStatus||{}:null);
  }catch{
   const retry=document.createElement('button');
   retry.type='button';retry.textContent=t('地图加载失败，点击重试','地圖載入失敗，點擊重試');
   retry.onclick=loadMap;
   host.replaceChildren(retry);
  }
 }
 void loadMap();
}
const tunnels=document.createElement('section');tunnels.id='city-tunnel-grid';tunnels.className='journey-tunnels';grid.before(tunnels);
const featured=new Set(['H1-CH','H2-EH','H3-WH','H6-ABT','H7-WNCG','SJ1-LRT','SJ4-ATL','SJ1-TSCA']);
function card(row){const closed=row.state==='closed';return `<div class="city-journey-card ${esc(row.state)}" data-journey-state="${esc(row.state)}" data-journey-route="${esc(JSON.stringify(row))}"><div class="city-journey-top"><div><div class="city-journey-name">${esc(simple(row.name))}</div><div class="city-journey-direction">${esc('往'+simple(row.destination))}</div></div><span class="city-journey-status">${esc(simple(stateLabels[row.state]))}</span></div><div class="city-journey-value ${row.state==='slow'||closed?'slow':row.state==='amber'?'amber':''}">${row.minutes===null?'—':row.minutes}<small>${row.minutes===null?'':t(' 分钟',' 分鐘')}</small></div></div>`;}
function render(){
 if(!data)return;
 const rows=journeyRows(data.journeys);currentRows=rows;mapController?.update(rows,data.roadStatus||{});const allLocations=new Set(rows.map(r=>r.location));
 tunnels.innerHTML=`<h3>${t('过海隧道 · 双向通行','過海隧道 · 雙向通行')}</h3><div class="journey-tunnel-columns">${['WH','CH','EH'].map(id=>{const group=(data.tunnels||[]).filter(r=>r.id.startsWith(id+'-'));return `<article><h4>${esc(simple(group[0]?.name||({WH:'西區海底隧道',CH:'紅磡海底隧道',EH:'東區海底隧道'})[id]))}</h4>${group.map(r=>{const at=Number(r.at),fresh=Number.isFinite(at)&&Date.now()-at<15*60000&&at<=Date.now()+60000,state=fresh?r.state:'unavailable';return `<div class="journey-tunnel-direction ${state}" data-tunnel-message="${esc(JSON.stringify({...r,state}))}"><span>${esc(simple(r.direction))}</span><strong>${esc(simple(stateLabels[state]))}</strong><small>${state==='unavailable'?'—':esc(r.speed)+' km/h'}</small></div>`;}).join('')}</article>`;}).join('')}</div>`;
 const groups=[['H',t('香港岛','香港島')],['K',t('九龙','九龍')],['N',t('新界','新界')],['SJ',t('新界策略干线','新界策略幹線')]];
 if(full){
  grid.innerHTML=groups.map(([prefix,title])=>{const subset=rows.filter(r=>r.location.startsWith(prefix));const ids=[...new Set(subset.map(r=>r.location))];return `<section class="journey-region"><h2>${title}</h2><div class="journey-displays">${ids.map(id=>`<article class="journey-display" id="journey-display-${esc(id)}"><h3><span>${esc(id)}</span> ${esc(simple(subset.find(r=>r.location===id).name))}<button type="button" class="journey-map-locate material-icons" data-journey-map-select="${esc(id)}" aria-label="${t('在地图上查看','在地圖上查看')}">location_on</button></h3><div class="city-journey-grid">${subset.filter(r=>r.location===id).map(card).join('')}</div></article>`).join('')}</div></section>`;}).join('');
 }else{
  grid.innerHTML=rows.filter(r=>featured.has(r.id)).map(card).join('')+`<details class="journey-more"><summary>${t('其他显示器及方向','其他顯示器及方向')} (${rows.filter(r=>!featured.has(r.id)).length})</summary><div class="city-journey-grid">${rows.filter(r=>!featured.has(r.id)).map(card).join('')}</div></details>`;
 }
 const note=document.getElementById('city-journey-updated');if(note){const latest=Math.max(...rows.map(r=>r.at).filter(Number.isFinite));note.textContent=(t('来源更新 ','來源更新 '))+(Number.isFinite(latest)?new Date(latest).toLocaleTimeString(sc()?'zh-CN':'zh-HK',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hour12:false}):'—')+` · ${allLocations.size} ${t('个显示器','個顯示器')} / ${rows.length} ${t('个方向','個方向')}`;}
 document.dispatchEvent(new CustomEvent('navi-journeys-updated',{detail:{rows}}));
 document.dispatchEvent(new CustomEvent('city-feed-source-update',{detail:{kind:'traffic',success:true}}));
 const live=document.getElementById('city-traffic-live');if(live){live.className='city-live online';live.textContent=t('在线','在線');}
}
async function refresh(){if(pending||document.hidden||(!full&&window.naviWidgets&&!window.naviWidgets.enabled('journeys')))return;pending=true;
 const view=trafficEnabled?'map':'summary';
 try{const response=await fetch('/api/sync?content=road-sign-data&view='+view,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('traffic');data=await response.json();render();}catch{if(data)data.roadStatus={};mapController?.update(currentRows,{});grid.innerHTML=`<div class="city-card-caption">${t('行车资料暂不可用，请稍后刷新。','行車資料暫不可用，請稍後重新整理。')}</div>`;tunnels.replaceChildren();const live=document.getElementById('city-traffic-live');if(live){live.className='city-live offline';live.textContent=t('离线','離線');}}finally{pending=false;if(view==='summary'&&trafficEnabled)void refresh();}}
grid.addEventListener('click',event=>{const button=event.target.closest('[data-journey-map-select]');if(button)void mapController?.select(button.dataset.journeyMapSelect);});
window.naviJourneyMonitor={refresh};window.updateCityJourneys=refresh;
const open=document.createElement('mdui-button-icon');open.icon='open_in_new';open.href='/journey-time.html';open.target='_blank';open.rel='noopener noreferrer';open.title=t('开启完整行车时间监测','開啟完整行車時間監測');open.setAttribute('aria-label',open.title);open.className='journey-open-page';
const refreshButton=document.querySelector('[data-journey-refresh]')||document.createElement('mdui-button-icon');refreshButton.icon='refresh';refreshButton.setAttribute('data-journey-refresh','');refreshButton.setAttribute('aria-label',t('刷新行车时间','重新整理行車時間'));refreshButton.className='journey-refresh-button';
if(!full){const head=grid.closest('article')?.querySelector('.city-card-head');if(head){head.querySelectorAll('.city-refresh-btn').forEach(node=>node.remove());const actions=document.createElement('div');actions.className='journey-actions';actions.append(open,refreshButton);head.append(actions);}}
refreshButton.addEventListener('click',async()=>{if(pending)return;refreshButton.icon='progress_activity';refreshButton.setAttribute('aria-busy','true');refreshButton.disabled=true;refreshButton.classList.add('is-loading');try{await refresh();}finally{refreshButton.icon='refresh';refreshButton.removeAttribute('aria-busy');refreshButton.disabled=false;refreshButton.classList.remove('is-loading');}});
new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
void refresh();if(full)setInterval(refresh,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
