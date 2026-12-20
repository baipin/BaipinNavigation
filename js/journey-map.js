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
 ['TRAFFIC GOOD','#00dc26','畅顺','暢順'],
 ['TRAFFIC AVERAGE','#ffda00','缓慢','緩慢'],
 ['TRAFFIC BAD','#f52222','挤塞','擠塞']
];

// Dashboard paths are independent [longitude, latitude] lines. Keep each
// path separate and batch by colour so Leaflet draws only three layers.
export function roadSegments(roads){
 const groups=new Map(levels.map(([level])=>[level,[]]));
 let captured=0;
 for(const road of roads){
  const group=groups.get(road?.road_saturation_level);
  if(!group)continue;
  let paths=road.paths;
  if(typeof paths==='string'){try{paths=JSON.parse(paths);}catch{continue;}}
  if(!Array.isArray(paths))continue;
  for(const path of paths){
   if(!Array.isArray(path)||path.length<2||!path.every(point=>Array.isArray(point)&&
    Number.isFinite(point[0])&&point[0]>113&&point[0]<115&&Number.isFinite(point[1])&&point[1]>22&&point[1]<23))continue;
   group.push(path.map(([lon,lat])=>[lat,lon]));
   captured=Math.max(captured,Date.parse(road.CAPTURE_DATE)||0);
  }
 }
 return {groups,captured};
}

export function installJourneyMap(host){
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
  if(trafficLayer.getLayers().length){
   for(const [,color,s,c] of levels){
    const item=node('span'),line=node('i');line.style.background=color;
    item.append(line,t(s,c));key.append(item);
   }
   const date=captured?new Date(captured).toLocaleString('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
   const stale=captured&&Date.now()-captured>15*60000;
   key.append(node(stale?'strong':'span',date?(stale?t('非实时 · ','非即時 · '):'')+date:t('采集时间未知','採集時間未知')));
  }else key.append(node('span',roads===null?t('正在载入路况…','正在載入路況…'):t('路况资料暂不可用','路況資料暫不可用')));
  const source=node('a',t('城市仪表板','城市儀表板'));
  source.href='https://data.gov.hk/'+(sc()?'sc':'tc')+'/city-dashboard';source.target='_blank';source.rel='noopener noreferrer';key.append(source);
 }
 function drawTraffic(){
  trafficLayer.clearLayers();
  const result=roadSegments(roads||[]);
  captured=result.captured;
  for(const [level,color] of levels){
   const paths=result.groups.get(level);
   if(paths.length)L.polyline(paths,{color,weight:3.5,interactive:false,smoothFactor:0.6}).addTo(trafficLayer);
  }
 }
 function fitAll(){
  const bounds=L.latLngBounds([...markers.values()].map(m=>m.getLatLng()));
  if(traffic.input.checked)bounds.extend(trafficLayer.getBounds());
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
 async function start(){if(map||pending)return;pending=true;status.textContent=t('正在载入地图…','正在載入地圖…');try{L=await loadLeaflet();map=L.map(canvas,{scrollWheelZoom:true,preferCanvas:true,zoomSnap:0.25}).setView([22.36,114.15],11);markerLayer=L.layerGroup();trafficLayer=L.featureGroup();drawTraffic();L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);paint();fitAll();new ResizeObserver(()=>map.invalidateSize()).observe(canvas);}catch{map=null;status.textContent=t('地图暂时无法载入，请点击地图区域重试。','地圖暫時無法載入，請點擊地圖區域重試。');canvas.onclick=()=>{canvas.onclick=null;void start();};}finally{pending=false;}}
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();void start();}},{rootMargin:'200px'});observer.observe(host);
 return {update(value,roadStatus){
  rows=value;
  const next=Array.isArray(roadStatus)?roadStatus:null;
  if(next!==roads){
   const initial=roads===null;
   roads=next;
   if(map){drawTraffic();if(initial&&traffic.input.checked&&!selected)fitAll();}
  }
  paint();
 },async select(id){await start();selected=id;const marker=markers.get(id);if(marker){if(matchMedia('(max-width:999px)').matches)host.scrollIntoView({behavior:'smooth',block:'start'});map.setView(marker.getLatLng(),14);if(displays.input.checked)marker.openPopup();}}};
}
