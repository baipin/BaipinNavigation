import {journeySimplified} from './journey-translations.js';
import {journeyLocationInfo} from './journey-location-info.js';
import {stateLabels} from './journey-data.js';
let leaflet;
function loadLeaflet(){
 if(window.L)return Promise.resolve(window.L);
 if(!leaflet)leaflet=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='/js/vendor/leaflet/leaflet.css';document.head.append(css);
  const script=document.createElement('script');script.src='/js/vendor/leaflet/leaflet.js';script.onload=()=>resolve(window.L);script.onerror=()=>{leaflet=null;reject(Error('map'));};document.head.append(script);
 });return leaflet;
}
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
const levels=[
 ['good','#00dc26','≥40'],
 ['amber','#ffda00','20–<40'],
 ['congested','#f52222','<20']
];

// Only the geometry is static. Never colour a route using an old observation.
export function roadSegments(feed,roadPaths,now=Date.now()){
 const groups=new Map(levels.map(([level])=>[level,[]]));
 const at=feed?.at;
 if(!Number.isFinite(at)||at>now+60000||now-at>=900000)return {groups,captured:0};
 for(const [id,speed] of Object.entries(feed.speeds||{})){
  if(!Object.prototype.hasOwnProperty.call(roadPaths,id)||!Number.isFinite(speed)||speed<0)continue;
  groups.get(speed<20?'congested':speed<40?'amber':'good').push(...roadPaths[id]);
 }
 return {groups,captured:at};
}

export function installJourneyMap(host,onTrafficChange){
 const title=node('h2');const caption=node('p');const canvas=node('div');canvas.className='journey-map-canvas';canvas.setAttribute('aria-label','香港行車時間顯示器地圖');const status=node('p');status.className='journey-map-status';status.setAttribute('role','status');const controls=node('div');controls.className='journey-map-region-controls';const switches=node('div'),key=node('div');
 switches.className='journey-map-layers';
 key.className='journey-map-key';
 host.append(title,controls,switches,key,canvas,status,caption);
 let map=null,L,rows=[],pending=false,selected=null,markerLayer,trafficLayer,roads=null,captured=0;
 const markers=new Map();
 const sc=()=>document.documentElement.lang==='zh-CN';const t=(a,b)=>sc()?a:b;
 const names=s=>sc()?(journeySimplified[s]||s):s;
 function toggle(kind){
  const label=node('label'),input=node('input'),text=node('span');
  input.type='checkbox';input.setAttribute('role','switch');input.dataset.mapLayer=kind;
  const storageKey='journey.map.'+kind;
  input.checked=true;
  try{input.checked=localStorage.getItem(storageKey)!=='off';}catch{}
  input.onchange=()=>{
   try{localStorage.setItem(storageKey,input.checked?'on':'off');}catch{}
   if(kind==='traffic'){
    onTrafficChange(input.checked);
    if(map){
     if(input.checked&&!paths)void loadPaths();
     else drawTraffic();
    }
   }
   syncLayers();
  };
  label.append(input,text);switches.append(label);
  return {input,text};
 }
 const traffic=toggle('traffic'),displays=toggle('markers');
 function syncLayers(){
  traffic.text.textContent=t('道路路况条','道路路況條');
  displays.text.textContent=t('行车时间显示器标记','行車時間顯示器標記');
  caption.hidden=!displays.input.checked;
  key.hidden=!traffic.input.checked;
  if(!map)return;
  for(const [layer,enabled] of [[markerLayer,displays.input.checked],[trafficLayer,traffic.input.checked]]){
   if(enabled)layer.addTo(map);else layer.remove();
  }
  key.replaceChildren();
  if(pathsFailed){
   const retry=node('button',t('重新载入路况','重新載入路況'));
   retry.type='button';retry.onclick=loadPaths;key.append(retry);
  }else if(trafficLayer.getLayers().length){
   for(const [,color,range] of levels){
    const item=node('span'),line=node('i');line.style.background=color;
    item.append(line,range);key.append(item);
   }
   const time=new Date(captured).toLocaleTimeString('en-GB',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit'});
   key.append(node('span','km/h · '+time+' HKT'));
  }else key.append(node('span',roads===null||!paths?t('正在载入路况…','正在載入路況…'):t('路况资料暂不可用','路況資料暫不可用')));
  const source=node('a',t('运输署车速','運輸署車速'));
  source.href='https://data.gov.hk/'+(sc()?'sc':'tc')+'-datasets/dataset/hk-td-sm_4-traffic-data-strategic-major-roads';source.target='_blank';source.rel='noopener noreferrer';key.append(source);
 }
 // Road geometry is optional. A slow or failed download must not block Leaflet.
 let paths=null,loadingPaths=false,pathsFailed=false,attempt=0,expiry,userMoved=false;
 async function loadPaths(){
  if(loadingPaths||!traffic.input.checked)return;
  loadingPaths=true;
  pathsFailed=false;
  syncLayers();
  try{
   const url='./journey-road-paths.js'+(attempt++?'?retry='+attempt:'');
   paths=(await import(url)).roadPaths;
   drawTraffic();
   if(!userMoved&&traffic.input.checked)fitAll();
  }catch{
   pathsFailed=true;
  }finally{loadingPaths=false;}
  syncLayers();
 }
 function drawTraffic(){
  if(traffic.input.checked&&captured&&captured===roads?.at&&Date.now()-captured<900000)return;
  clearTimeout(expiry);
  captured=0;
  trafficLayer.clearLayers();
  if(!paths||!traffic.input.checked)return;
  const result=roadSegments(roads,paths);
  captured=result.captured;
  if(captured)expiry=setTimeout(()=>{drawTraffic();syncLayers();},Math.max(1,captured+900000-Date.now()));
  for(const [level,color] of levels){
   const paths=result.groups.get(level);
   if(paths.length)L.polyline(paths,{color,weight:3.5,interactive:false,smoothFactor:0.6}).addTo(trafficLayer);
  }
 }
 function fitAll(){
  const bounds=L.latLngBounds([...markers.values()].map(m=>m.getLatLng()));
  if(traffic.input.checked&&trafficLayer.getLayers().length)bounds.extend(trafficLayer.getBounds());
  if(bounds.isValid())map.fitBounds(bounds,{padding:[22,22],maxZoom:12,animate:false});
 }
 for(const [key,scLabel,tcLabel] of [['all','全部','全部'],['H','香港岛','香港島'],['K','九龙','九龍'],['N','新界','新界'],['SJ','策略干线','策略幹線']]){
  const button=node('button');button.type='button';button.dataset.mapRegion=key;button.dataset.labelSc=scLabel;button.dataset.labelTc=tcLabel;
  button.onclick=async()=>{await start();if(!map)return;if(key==='all')return fitAll();const visible=[...markers].filter(([id])=>key==='all'||id.startsWith(key)).map(([,marker])=>marker.getLatLng());if(visible.length)map.fitBounds(L.latLngBounds(visible),{padding:[35,35],maxZoom:14});};controls.append(button);
 }
 function popup(id){
  const group=rows.filter(r=>r.location===id),wrap=node('div');wrap.className='journey-map-popup';wrap.append(node('strong',id+' '+names(group[0]?.name||'')));
  for(const r of group){const line=node('p','往'+names(r.destination)+' · '+names(stateLabels[r.state])+(r.minutes!==null?' · '+r.minutes+' '+t('分钟','分鐘'):''));line.className=r.state;wrap.append(line);}
  const button=node('button',t('查看此显示器','查看此顯示器'));button.type='button';button.onclick=()=>{const card=document.getElementById('journey-display-'+id);card?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'center'});document.querySelectorAll('.journey-display.is-map-selected').forEach(e=>e.classList.remove('is-map-selected'));card?.classList.add('is-map-selected');};wrap.append(button);return wrap;
 }
 function paint(){
  title.textContent=t('路况与行车时间地图','路況與行車時間地圖');
  canvas.setAttribute('aria-label',title.textContent);
  caption.textContent=t('点选标记查看各方向行车时间。标记按最繁忙方向着色，灰色表示暂无资料。','點選標記查看各方向行車時間。標記按最繁忙方向着色，灰色表示暫無資料。');
  syncLayers();
  controls.querySelectorAll('button').forEach(button=>button.textContent=t(button.dataset.labelSc,button.dataset.labelTc));
  if(!map)return;
  const active=new Set([...Object.keys(journeyLocationInfo),...rows.map(r=>r.location)]);
  for(const [id,marker] of markers)if(!active.has(id)){markerLayer.removeLayer(marker);markers.delete(id);}
  for(const id of active){const info=journeyLocationInfo[id];if(!info)continue;const group=rows.filter(r=>r.location===id),state=group.some(r=>['slow','congested','closed'].includes(r.state))?'slow':group.some(r=>r.state==='amber')?'amber':group.some(r=>r.state==='good')?'good':'unavailable';
   const icon=L.divIcon({className:'journey-map-marker '+state,html:`<span>${id}</span>`,iconSize:[44,28],iconAnchor:[22,14]});
   if(markers.has(id)){markers.get(id).setIcon(icon);continue;}
   const marker=L.marker([info.lat,info.lon],{icon,title:id+' '+(group[0]?.name||info.english),keyboard:true});
   marker.addTo(markerLayer).bindPopup(()=>popup(id),{maxWidth:320});
   marker.on('click',()=>selected=id);
   markers.set(id,marker);
  }
  if(selected&&markers.get(selected)?.isPopupOpen())markers.get(selected).setPopupContent(popup(selected));
  status.textContent='';
 }
 async function start(){
  if(map||pending)return;
  pending=true;
  status.textContent=t('正在载入地图…','正在載入地圖…');
  try{
   L=await loadLeaflet();
   map=L.map(canvas,{scrollWheelZoom:true,preferCanvas:true,zoomSnap:0.25}).setView([22.36,114.15],11);
   markerLayer=L.layerGroup();
   trafficLayer=L.featureGroup();
   L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
   }).addTo(map);
   paint();
   fitAll();
   map.on('dragstart zoomstart',()=>{userMoved=true;});
   const resize=()=>requestAnimationFrame(()=>map?.invalidateSize({pan:false}));
   if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
   window.addEventListener('pageshow',resize);
   window.addEventListener('resize',resize);
   void loadPaths();
  }catch{
   map?.remove();map=null;
   status.textContent=t('地图暂时无法载入，请点击地图区域重试。','地圖暫時無法載入，請點擊地圖區域重試。');
   canvas.onclick=()=>{canvas.onclick=null;void start();};
  }finally{pending=false;}
 }
 void start();
 return {update(value,roadStatus){
  rows=value;
  const next=roadStatus??null;
  if(next!==roads){
   const initial=roads===null;
   roads=next;
   if(map){drawTraffic();if(initial&&paths&&traffic.input.checked&&!selected&&!userMoved)fitAll();}
  }
  paint();
 },async select(id){await start();selected=id;const marker=markers.get(id);if(marker){if(matchMedia('(max-width:999px)').matches)host.scrollIntoView({behavior:'smooth',block:'start'});map.setView(marker.getLatLng(),14);if(displays.input.checked)marker.openPopup();}}};
}
