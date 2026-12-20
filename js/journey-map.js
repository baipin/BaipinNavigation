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
export function installJourneyMap(host){
 const title=node('h2');const caption=node('p');const canvas=node('div');canvas.className='journey-map-canvas';canvas.setAttribute('aria-label','香港行車時間顯示器地圖');const status=node('p');status.className='journey-map-status';status.setAttribute('role','status');const controls=node('div');controls.className='journey-map-region-controls';const switches=node('div');switches.className='journey-map-layer-switches';const legend=node('div');legend.className='journey-map-traffic-legend';legend.innerHTML='<span><i class="good"></i>暢順</span><span><i class="amber"></i>稍慢</span><span><i class="slow"></i>擠塞／封閉</span><span><i class="unavailable"></i>暫時無法取得</span>';host.append(title,caption,controls,canvas,switches,legend,status);
 let map=null,L,rows=[],officialRoadStatus=[],pending=false,selected=null,showMarkers=true,showTraffic=true;const markers=new Map(),trafficLines=new Map();
 const sc=()=>document.documentElement.lang==='zh-CN';const t=(a,b)=>sc()?a:b;
 const names=s=>sc()?(journeySimplified[s]||s):s;
 for(const [key,scLabel,tcLabel] of [['all','全部','全部'],['H','香港岛','香港島'],['K','九龙','九龍'],['N','新界','新界'],['SJ','策略干线','策略幹線']]){
  const button=node('button');button.type='button';button.dataset.mapRegion=key;button.dataset.labelSc=scLabel;button.dataset.labelTc=tcLabel;
  button.onclick=async()=>{await start();if(!map)return;const visible=[...markers].filter(([id])=>key==='all'||id.startsWith(key)).map(([,marker])=>marker.getLatLng());if(visible.length)map.fitBounds(L.latLngBounds(visible),{padding:[35,35],maxZoom:14});};controls.append(button);
 }
 for(const [kind,label,icon] of [['markers','時間顯示器標記','location_on'],['traffic','路況條','traffic']]){const button=node('button');button.type='button';button.className='journey-map-toggle is-on';button.innerHTML=`<span class="material-icons" aria-hidden="true">${icon}</span>`;button.title=label;button.setAttribute('aria-label',label);button.dataset.mapToggle=kind;button.dataset.labelSc=kind==='markers'?'时间显示器标记':'路况条';button.dataset.labelTc=label;button.setAttribute('aria-pressed','true');button.onclick=()=>{if(kind==='markers')showMarkers=!showMarkers;else showTraffic=!showTraffic;button.classList.toggle('is-on',kind==='markers'?showMarkers:showTraffic);button.setAttribute('aria-pressed',String(kind==='markers'?showMarkers:showTraffic));paint();};switches.append(button);}
 function popup(id){
  const group=rows.filter(r=>r.location===id),wrap=node('div');wrap.className='journey-map-popup';wrap.append(node('strong',id+' '+names(group[0]?.name||'')));
  for(const r of group){const line=node('p','往'+names(r.destination)+' · '+names(stateLabels[r.state])+(r.minutes!==null?' · '+r.minutes+' '+t('分钟','分鐘'):''));line.className=r.state;wrap.append(line);}
  const button=node('button',t('查看此显示器','查看此顯示器'));button.type='button';button.onclick=()=>{const card=document.getElementById('journey-display-'+id);card?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'center'});document.querySelectorAll('.journey-display.is-map-selected').forEach(e=>e.classList.remove('is-map-selected'));card?.classList.add('is-map-selected');};wrap.append(button);return wrap;
 }
 function paint(){
  title.textContent=t('显示器地图','顯示器地圖');caption.textContent=t('点选标记查看该显示器的全部方向。绿：畅顺；黄：稍慢；红：较慢／挤塞／封闭；灰：资料不可用。每个标记按该显示器最繁忙的方向着色。','點選標記查看該顯示器的全部方向。綠：暢順；黃：稍慢；紅：較慢／擠塞／封閉；灰：資料不可用。每個標記按該顯示器最繁忙的方向着色。');
  controls.querySelectorAll('button').forEach(button=>button.textContent=t(button.dataset.labelSc,button.dataset.labelTc));switches.querySelectorAll('button').forEach(button=>{const label=t(button.dataset.labelSc,button.dataset.labelTc);button.title=label;button.setAttribute('aria-label',label);});
  if(!map)return;
  const active=new Set([...Object.keys(journeyLocationInfo),...rows.map(r=>r.location)]);
  for(const [id,marker] of markers)if(!active.has(id)){marker.remove();markers.delete(id);}
  for(const [id,line] of trafficLines)if(!id.startsWith('official-')){line.remove();trafficLines.delete(id);}
  for(const id of active){const info=journeyLocationInfo[id];if(!info)continue;const group=rows.filter(r=>r.location===id),state=group.some(r=>['slow','congested','closed'].includes(r.state))?'slow':group.some(r=>r.state==='amber')?'amber':group.some(r=>r.state==='good')?'good':'unavailable';
   let marker=markers.get(id);if(!marker){marker=L.marker([info.lat,info.lon],{title:id+' '+(group[0]?.name||info.english),keyboard:true});marker.addTo(map);marker.bindPopup(()=>popup(id),{maxWidth:320});marker.on('click',()=>selected=id);markers.set(id,marker);}
   marker.setIcon(L.divIcon({className:'journey-map-marker '+state,html:`<span>${id}</span>`,iconSize:[44,28],iconAnchor:[22,14]}));marker.setOpacity(showMarkers?1:0);
  }
  for(const [id,line] of trafficLines)if(id.startsWith('official-')){line.remove();trafficLines.delete(id);}
  officialRoadStatus.forEach((road,index)=>{let paths;try{paths=JSON.parse(road.paths);}catch{return;}if(!Array.isArray(paths)||!paths.length)return;const segments=paths.flatMap(segment=>Array.isArray(segment?.[0])?segment:[segment]);const coordinates=segments.filter(point=>Array.isArray(point)&&point.length>=2).map(point=>[Number(point[1]),Number(point[0])]).filter(point=>point.every(Number.isFinite));if(coordinates.length<2)return;const level=String(road.road_saturation_level||'').trim().toUpperCase();const color=level==='TRAFFIC GOOD'?'#00e51b':level==='TRAFFIC AVERAGE'?'#ffe500':level==='TRAFFIC BAD'?'#f01818':'#3b82f6';const id='official-'+index;const line=L.polyline(coordinates,{weight:5,opacity:showTraffic?1:0,lineCap:'round',lineJoin:'round',interactive:false,pane:'overlayPane'}).addTo(map);trafficLines.set(id,line);line.bringToFront();});
  if(selected&&markers.get(selected)?.isPopupOpen())markers.get(selected).setPopupContent(popup(selected));
  status.textContent='';
 }
 async function start(){if(map||pending)return;pending=true;status.textContent=t('正在载入地图…','正在載入地圖…');try{L=await loadLeaflet();map=L.map(canvas,{scrollWheelZoom:true}).setView([22.36,114.15],11);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);const layerControl=L.control({position:'topleft'});layerControl.onAdd=()=>switches;layerControl.addTo(map);paint();if(markers.size)map.fitBounds(L.latLngBounds([...markers.values()].map(m=>m.getLatLng())),{padding:[24,24],maxZoom:12});status.textContent=officialRoadStatus.length?t('官方路况资料已载入','官方路況資料已載入'):t('官方路况资料暂时无法取得','官方路況資料暫時無法取得');new ResizeObserver(()=>map.invalidateSize()).observe(canvas);}catch{map=null;status.textContent=t('地图暂时无法载入，请点击地图区域重试。','地圖暫時無法載入，請點擊地圖區域重試。');canvas.onclick=()=>{canvas.onclick=null;void start();};}finally{pending=false;}}
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();void start();}},{rootMargin:'200px'});observer.observe(host);
 return {update(value,roadStatus=[]){rows=value;officialRoadStatus=Array.isArray(roadStatus)?roadStatus:[];paint();},async select(id){await start();selected=id;const marker=markers.get(id);if(marker){if(matchMedia('(max-width:999px)').matches)host.scrollIntoView({behavior:'smooth',block:'start'});map.setView(marker.getLatLng(),14);marker.openPopup();}}};
}
