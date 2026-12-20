import {parseWindCsv,windSource} from '../js/road-sign-wind.js';
import {XMLParser} from 'fast-xml-parser';
export const advisorySources={traffic:'https://resource.data.one.gov.hk/td/tc/specialtrafficnews.xml',radio:'https://programme.rthk.hk/channel/radio/trafficnews/index.php',racing:'https://racing.hkjc.com/racing/information/Chinese/Racing/Fixture.aspx'};
const strip=value=>String(value||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
export function hkClock(now=Date.now()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
 return {date:`${p.year}-${p.month}-${p.day}`,year:Number(p.year),month:Number(p.month),day:Number(p.day),hour:Number(p.hour)};
}
export function trafficTimestamp(raw){
 const m=String(raw||'').match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})\s*(?:HKT)?\s*(上午|下午)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/);
 if(!m)return NaN;let hour=Number(m[5]);if(m[4])hour=hour%12+(m[4]==='下午'?12:0);
 return Date.parse(`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}T${String(hour).padStart(2,'0')}:${m[6]}:${m[7]||'00'}+08:00`);
}
export function parseTransportXml(xml){
 const data=new XMLParser().parse(xml),rows=data?.body?.message||[];
 return (Array.isArray(rows)?rows:[rows]).map(row=>({text:strip(row.ChinText||row.ChinShort),at:trafficTimestamp(row.ReferenceDate),ended:Number(row.CurrentStatus)===2,provider:'td'}));
}
export function parseRadioTraffic(html){
 const rows=[];
 for(const m of html.matchAll(/<li\b[^>]*class=["'][^"']*\binner\b[^"']*["'][^>]*>([\s\S]*?)<\/li>/gi)){
  const stamp=m[1].match(/\d{4}-\d{2}-\d{2}\s+HKT\s+\d{2}:\d{2}/);if(!stamp)continue;
  rows.push({text:strip(m[1].replace(stamp[0],'')),at:trafficTimestamp(stamp[0]),provider:'rthk'});
 }
 return rows;
}
export function happyValleyNight(html,now=Date.now()){
 const day=hkClock(now),digits='〇一二三四五六七八九';
 const normalized=html.replace(/[〇零一二三四五六七八九]/g,c=>c==='零'?'0':String(digits.indexOf(c)));
 const month=['','1','2','3','4','5','6','7','8','9','十','十1','十2'][day.month];
 // Validate the displayed month, not navigation links or previous/next month's cells.
 if(!normalized.includes(`${day.year}年${month}月`))return false;
 for(const m of html.matchAll(/<td\b[^>]*class=["'][^"']*\bcalendar\b[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi)){
  const cell=m[1],date=cell.match(/<span\b[^>]*class=["'][^"']*\bf_fl\b[^"']*["'][^>]*>\s*(\d+)\s*<\/span>/);
  if(Number(date?.[1])===day.day&&/alt=["']HV["']/i.test(cell)&&/alt=["']N["']/i.test(cell)&&!/取消|改期|cancel|postpon/i.test(cell))return true;
 }
 return false;
}
const artwork='/img/road-sign/warning-triangle.svg';
const templates={
 hklr:{english:['HIGH WIND','MANAGEMENT ON','HKZB-HKLR'],chinese:'港珠澳大橋實施強風管制',artwork,artworkAlt:'警告'},
 lantauClosed:{english:['LANTAU LINK CLOSED','DIVERSION AHEAD'],chinese:'青嶼幹線封閉 請改道',artwork,artworkAlt:'警告'},
 lantau:{english:['LANTAU LINK BOTH UPPER','& LOWER DECK OPEN'],chinese:'青嶼幹線上下層行車',artwork,artworkAlt:'警告'},
 stonecutters:{english:['STONECUTTERS','BRIDGE','CLOSED'],chinese:'昂船洲大橋 封閉',artwork,artworkAlt:'警告'},
 racing:{english:['NIGHT HORSERACE','AT HAPPY VALLEY TONIGHT'],chinese:'跑馬地今晚有夜馬賽事',textOnly:true}
};
// Read the imposed speed, not the previous speed in “由80降低至50”.
export function imposedSpeed(text){
 const matches=[...text.matchAll(/(?:降(?:低)?至|減至|限速|(?:車速|速度)限制(?:為|至)?)[^。；;]{0,12}?(?:每小時)?\s*(30|40|50|60|70|80|90|100|110)\s*(?:公里|KM\/?H)/gi)];
 return matches.length?Number(matches.at(-1)[1]):null;
}
function speedAdvisories(records,now){
 const state=new Map(),roads=/(青葵公路|青馬大橋|青馬橋|汀九橋|汀九大橋|港珠澳大橋|青嶼幹線|昂船洲大橋)/;
 for(const row of [...records].sort((a,b)=>a.at-b.at)){
  if(!Number.isFinite(row.at)||row.at>now+60000||now-row.at>6*3600000)continue;
  const scoped=row.text.replace(/(青馬(?:大)?橋)(?:及|和|與|、)(汀九(?:大)?橋)([^。；;]*)/g,(_,ma,kau,detail)=>`${ma}${detail}。${kau}${detail}`);
  const pieces=scoped.split(roads),blocks=[];
  const roadId=name=>/青葵/.test(name)?'tsingKwai':/青馬|青嶼幹線/.test(name)?'tsingMa':/汀九/.test(name)?'tingKau':null;
  // Official bulletins repeat the road name in the heading, cause and limit.
  // Keep those adjacent mentions together; stop at a different named road.
  for(let i=1;i<pieces.length;i+=2){
   const id=roadId(pieces[i]),last=blocks.at(-1);
   if(last&&last.id===id&&id)last.text+=' '+(pieces[i+1]||'');
   else blocks.push({id,text:pieces[i+1]||''});
  }
  for(const {id,text} of blocks){
   if(!id)continue;
   if(/將於|將會|稍後|明日|明晚|明早/.test(text)&&!/現已|現正|已實施/.test(text))continue;
   if(row.ended||/恢復正常|回復正常|解除|取消|不再實施|毋須|無需|封閉/.test(text)){state.delete(id);continue;}
   const speed=imposedSpeed(text);
   if(id==='tsingKwai'){
    // K/B means Kowloon bound. Do not silently apply the opposite direction.
    if(/往九龍|九龍方向|九龍行|KOWLOON[ -]?BOUND|K\/B/i.test(text)){
     if(speed===50)state.set(id,{speed});else if(speed)state.delete(id);
    }
   }else if(/強風|大風|HIGH WIND|STRONG WIND/i.test(text)){
    if(speed)state.set(id,{speed});else state.delete(id);
   }
  }
 }
 const out=[],art=speed=>`/img/road-sign/speed-${speed}.svg`;
 if(state.has('tsingKwai'))out.push({id:'tsingKwaiSpeed',english:['TSING KWAI HIGHWAY K/B','SPEED LIMIT 50KM/H'],chinese:'青葵公路限速五十',artwork:art(50),artworkAlt:'限速 50 公里每小時',source:'traffic'});
 const ma=state.get('tsingMa'),kau=state.get('tingKau');
 if(ma&&kau)out.push({id:'bridgeWindSpeed',english:['STRONG WIND ON TSING MA BRIDGE','AND TING KAU BRIDGE','DRIVE CAREFULLY'],chinese:'青馬橋及汀九橋強風小心駕駛',artwork:art(ma.speed),artworkAlt:`青馬橋限速 ${ma.speed} 公里每小時`,artworkRight:art(kau.speed),artworkRightAlt:`汀九橋限速 ${kau.speed} 公里每小時`,source:'traffic'});
 return out;
}
export function actualAdvisories(records,{now=Date.now(),nightRace=false}={}){
 const latest=new Map();
 for(const row of [...records].sort((a,b)=>a.at-b.at)){
  if(!Number.isFinite(row.at)||row.at>now+60000||now-row.at>6*3600000)continue;
  // Separate paragraphs avoid borrowing a closure at another bridge in a bulletin.
  for(const text of row.text.split(/(?<=[。；;])/)){
   const future=/將於|將會|稍後|明日|明晚|明早|由\s*\d{1,2}[:時]/.test(text)&&!/現已|現正|已實施/.test(text);
   const cleared=row.ended||/恢復正常|回復正常|恢復通車|重新開放|已重開|解除|取消|不再實施|毋須|無需/.test(text);
   if(/港珠澳大橋(?:香港連接路)?/.test(text)&&/強風|大風/.test(text)){
    if(cleared)latest.set('hklr',false);
    else if(!future&&/管制|已實施|現正實施|車速限制.*(?:降|降低)/.test(text))latest.set('hklr',true);
   }
   if(/青嶼幹線/.test(text)&&!future){
    const bothDecks=/(?:上下層|上層及下層|上層和下層)/.test(text);
    const closure=/封閉/.test(text)&&!/並非封閉|並未封閉|不會封閉|不封閉|無須封閉|毋須封閉/.test(text);
    const partial=/部分|部份|行車線|慢線|快線|支路|入口|出口|通往|附近|往青嶼幹線|方向/.test(text)||(/上層|下層/.test(text)&&!bothDecks);
    if(cleared){latest.set('lantauClosed',false);}
    else if(closure&&!partial){latest.set('lantauClosed',true);latest.set('lantau',false);}
    if(bothDecks&&/(?:行車|開放|通車)/.test(text)&&!/不開放|未開放|暫停|封閉/.test(text)&&!row.ended){latest.set('lantau',true);latest.set('lantauClosed',false);}
    else if(/上層|下層/.test(text)&&/封閉|改行|只開放|僅開放/.test(text)){
     latest.set('lantau',false);
     // A newer explicit partial reopening supersedes an earlier total closure.
     if(/只開放|僅開放|改行/.test(text))latest.set('lantauClosed',false);
    }
   }
   if(/昂船洲大橋/.test(text)){
    if(cleared)latest.set('stonecutters',false);
    else if(!future&&/封閉/.test(text)&&!/部分|部份|行車線|慢線|快線|支路|入口|出口|通往|附近|往昂船洲大橋|方向|並非封閉|並未封閉|不會封閉|不封閉/.test(text))latest.set('stonecutters',true);
   }
   if(/跑馬地/.test(text)&&/夜馬|夜賽|賽事/.test(text)&&/取消|改期|結束|完畢/.test(text))latest.set('racing',false);
  }
 }
 if(nightRace&&hkClock(now).hour>=12&&!latest.has('racing'))latest.set('racing',true);
 return [...latest].filter(([,active])=>active).map(([id])=>({id,...templates[id],source:'traffic'})).concat(speedAdvisories(records,now));
}
let cache=null;
async function getText(url){const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0'},signal:AbortSignal.timeout(8000),cache:'no-store'});if(!r.ok)throw Error('advisory source');return r.text();}
export async function loadRoadAdvisories(now=Date.now()){
 const date=hkClock(now);if(cache&&now-cache.at<60000&&cache.date===date.date)return cache.value;
 const fixture=advisorySources.racing+`?CalYear=${date.year}&CalMonth=${String(date.month).padStart(2,'0')}`;
 const results=await Promise.allSettled([getText(advisorySources.traffic),getText(advisorySources.radio),getText(fixture),getText(windSource)]);
 const records=[];
 if(results[0].status==='fulfilled'){try{records.push(...parseTransportXml(results[0].value));}catch{results[0]={status:'rejected'};}}
 if(results[1].status==='fulfilled')records.push(...parseRadioTraffic(results[1].value));
 const messages=actualAdvisories(records,{now,nightRace:results[2].status==='fulfilled'&&happyValleyNight(results[2].value,now)});
 const value={messages,wind:results[3].status==='fulfilled'?parseWindCsv(results[3].value):[],checkedAt:new Date(now).toISOString(),expiresAt:new Date(now+90000).toISOString(),sources:results.map((r,i)=>({url:[advisorySources.traffic,advisorySources.radio,fixture,windSource][i],available:r.status==='fulfilled'}))};
 cache={at:now,date:date.date,value};return value;
}
export default async function handler(req,res){const data=await loadRoadAdvisories();res.setHeader('Cache-Control','no-store');return res.status(200).json(data);}
