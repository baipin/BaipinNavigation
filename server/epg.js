const TV_GUIDE='https://epg.wwwsta.com/category/hongkong/';
const RADIO_HOME='https://radio.baipon.com/';
const RADIO_SOURCES={
    rthk:'https://programme.rthk.hk/channel/radio/player_live_txt.php',
    metro:'https://mobilecms.metroradio.com.hk/api/Programs/WeeklySchedule'
};
const TV_CHANNELS=[
    {id:'翡翠台',name:'翡翠台',number:'81',group:'TVB',liveUrl:'https://www.mytvsuper.com/tc/live/81/翡翠台/'},
    {id:'明珠台',name:'明珠台',number:'84',group:'TVB',liveUrl:'https://www.mytvsuper.com/tc/live/84/明珠台/'},
    {id:'TVB Plus',name:'TVB Plus',number:'82',group:'TVB',liveUrl:'https://www.mytvsuper.com/tc/live/82/TVB-Plus/'},
    {id:'無綫新聞台',name:'無綫新聞台',aliases:['无线新闻台'],number:'83',group:'TVB',liveUrl:'https://www.mytvsuper.com/tc/live/83/無綫新聞台/'},
    {id:'HOY資訊台',name:'HOY76',aliases:['HOY資訊台','HOY资讯台'],number:'76',group:'HOY',liveUrl:'https://hoy.tv/live?channel_no=76'},
    {id:'HOY TV',name:'HOY77',number:'77',group:'HOY',liveUrl:'https://hoy.tv/live?channel_no=77'},
    {id:'HOY國際財經台',name:'HOY78',aliases:['HOY國際財經台','HOY国际财经台','HOY 國際財經台','HOY 国际财经台'],number:'78',group:'HOY',liveUrl:'https://hoy.tv/live?channel_no=78'},
    {id:'ViuTV',name:'ViuTV',number:'099',group:'ViuTV',liveUrl:'https://viu.tv/ch/99'},
    {id:'ViuTVsix',name:'ViuTV6',aliases:['ViuTVsix'],number:'096',group:'ViuTV',liveUrl:'https://viu.tv/ch/96'},
    {id:'Now新聞台',name:'now新聞台',aliases:['Now新聞台','Now新闻台'],number:'332',group:'Now',liveUrl:'https://news.now.com/home/live'},
    {id:'港台電視31',name:'RTHK 31',aliases:['港台電視31','港台电视31'],number:'31',group:'RTHK',liveUrl:'https://www.rthk.hk/tv/dtt31'},
    {id:'港台電視32',name:'RTHK 32',aliases:['港台電視32','港台电视32'],number:'32',group:'RTHK',liveUrl:'https://www.rthk.hk/tv/dtt32'}
];
const RADIO_CHANNELS=[
    {id:'rthk1',name:'香港電台第一台',nameSc:'香港电台第一台',number:'港台一台',group:'香港電台',groupSc:'香港电台',provider:'rthk',sourceId:'radio1'},
    {id:'rthk2',name:'香港電台第二台',nameSc:'香港电台第二台',number:'港台二台',group:'香港電台',groupSc:'香港电台',provider:'rthk',sourceId:'radio2'},
    {id:'rthk3',name:'香港電台第三台',nameSc:'香港电台第三台',number:'港台三台',group:'香港電台',groupSc:'香港电台',provider:'rthk',sourceId:'radio3'},
    {id:'rthk4',name:'香港電台第四台',nameSc:'香港电台第四台',number:'港台四台',group:'香港電台',groupSc:'香港电台',provider:'rthk',sourceId:'radio4'},
    {id:'rthk5',name:'香港電台第五台',nameSc:'香港电台第五台',number:'港台五台',group:'香港電台',groupSc:'香港电台',provider:'rthk',sourceId:'radio5'},
    {id:'rthkpth',name:'香港電台普通話台',nameSc:'香港电台普通话台',number:'普通話台',group:'香港電台',groupSc:'香港电台',provider:'rthk',sourceId:'pth'},
    {id:'metro997',name:'新城知訊台 FM 99.7',nameSc:'新城知讯台 FM 99.7',number:'FM 99.7',group:'新城',groupSc:'新城',provider:'metro',sourceId:'997'},
    {id:'metromf',name:'新城財經台',nameSc:'新城财经台',number:'新城財經',group:'新城',groupSc:'新城',provider:'metro',sourceId:'MF'},
    {id:'metro1044',name:'新城采訊台 AM 1044',nameSc:'新城采讯台 AM 1044',number:'AM 1044',group:'新城',groupSc:'新城',provider:'metro',sourceId:'1044'},
    {id:'cr881',name:'商業電台 雷霆881',nameSc:'商业电台 雷霆881',number:'FM 88.1',group:'商業電台',groupSc:'商业电台'},
    {id:'cr903',name:'商業電台 叱咤903',nameSc:'商业电台 叱咤903',number:'FM 90.3',group:'商業電台',groupSc:'商业电台'}
];

function decodeHtml(value=''){
    return String(value).replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/\s+/g,' ').trim();
}
const normalizeChannel=value=>String(value||'').normalize('NFKC').replace(/[\s\u3000_-]/g,'').toLowerCase();
function currentHK(){
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
    const get=type=>parts.find(part=>part.type===type)?.value;
    return {date:`${get('year')}-${get('month')}-${get('day')}`,minute:Number(get('hour'))*60+Number(get('minute')),now:new Date().toISOString()};
}
function timeRange(value){
    const match=String(value||'').match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/);
    if(!match)return null;
    return {start:Number(match[1])*60+Number(match[2]),end:Number(match[3])*60+Number(match[4]),label:`${match[1].padStart(2,'0')}:${match[2]}–${match[3].padStart(2,'0')}:${match[4]}`};
}
function activeAt(start,end,minute){
    if(end<=start)return minute>=start||minute<end;
    return minute>=start&&minute<end;
}
function stripCard(block){
    const field=className=>decodeHtml(block.match(new RegExp(`<[^>]*class="${className}"[^>]*>([\\s\\S]*?)<\\/[^>]+>`,'i'))?.[1]||'');
    return {channel:decodeHtml(block.match(/class="oc-ch"[^>]*>([\s\S]*?)<\/span>/i)?.[1]||''),title:field('oc-title'),time:field('oc-time'),next:field('oc-next'),href:block.match(/<a class="onair-card" href="([^"]+)"/i)?.[1]||'',logo:block.match(/<img[^>]+src="([^"]+)"/i)?.[1]||''};
}
function parseScheduleTable(html,minute){
    const programs=[];
    for(const match of html.matchAll(/<tr[^>]*>\s*<td[^>]*class="t"[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi)){
        const range=timeRange(decodeHtml(match[1]));
        if(!range)continue;
        const start=range.start,end=range.end<=range.start?range.end+1440:range.end;
        const title=decodeHtml(match[2].replace(/<span[^>]*class="badge"[^>]*>[\s\S]*?<\/span>/gi,'').replace(/<span[^>]*class="fav-btn"[^>]*>[\s\S]*?<\/span>/gi,''));
        if(!title)continue;
        programs.push({start:range.label.slice(0,5),end:range.label.slice(6),startMinute:start,endMinute:end,title});
    }
    return programs;
}
async function tvRows(){
    const response=await fetch(TV_GUIDE,{headers:{'User-Agent':'Mozilla/5.0 (compatible; BaipinEPG/1.0)'},signal:AbortSignal.timeout(6500)});
    if(!response.ok)throw Error('TV programme guide unavailable');
    const html=await response.text(),{minute}=currentHK();
    const cards=[...html.matchAll(/<a class="onair-card"[^>]*>[\s\S]*?<\/a>/gi)].map(match=>stripCard(match[0]));
    return Promise.all(TV_CHANNELS.map(async channel=>{
        const aliases=(channel.aliases||[channel.id]).map(normalizeChannel);
        const item=cards.find(row=>aliases.includes(normalizeChannel(row.channel)));
        if(!item)return {...channel,start:'',end:'',program:'暫無可用節目資料',next:'',status:'unavailable',href:TV_GUIDE};
        const range=timeRange(item.time);
        if(!range)return {...channel,start:'',end:'',program:'節目時段暫不可用',next:item.next,status:'unavailable',href:item.href?new URL(item.href,TV_GUIDE).href:TV_GUIDE};
        const href=item.href?new URL(item.href,TV_GUIDE).href:TV_GUIDE;
        let schedule=[];
        try{
            const response=await fetch(href,{headers:{'User-Agent':'Mozilla/5.0 (compatible; BaipinEPG/1.0)'},signal:AbortSignal.timeout(5000)});
            if(response.ok)schedule=parseScheduleTable(await response.text(),minute);
        }catch{}
        if(!schedule.length)schedule=[{start:item.time.split(/\s*[-–]\s*/)[0],end:item.time.split(/\s*[-–]\s*/)[1],startMinute:range.start,endMinute:range.end<=range.start?range.end+1440:range.end,title:item.title}];
        const current=schedule.find(row=>activeAt(row.startMinute,row.endMinute,minute))||schedule[0];
        return {...channel,start:current.start,end:current.end,program:current.title||item.title||'節目名稱未提供',next:item.next.replace(/^接下來\s*[^：:]+[：:]\s*/,''),schedule,logo:item.logo?new URL(item.logo,TV_GUIDE).href:'',status:activeAt(range.start,range.end,minute)?'live':'schedule',href};
    }));
}
function pickCurrentRadio(title,showtime,minute,href=''){
    const range=timeRange(showtime);
    if(!range)return null;
    return {program:title,start:range.label.split('–')[0],end:range.label.split('–')[1],startMinute:range.start,endMinute:range.end<=range.start?range.end+1440:range.end,href};
}
async function rthkRows(minute){
    const response=await fetch(RADIO_SOURCES.rthk,{headers:{'User-Agent':'Mozilla/5.0'},signal:AbortSignal.timeout(5500)});
    if(!response.ok)throw Error('RTHK schedule unavailable');
    const html=await response.text();
    const schedules={};
    for(const match of html.matchAll(/hlsStreamUrl\[(\d+)\]\s*=[^;]+;\s*channelProgramme\[\1\]\s*=\s*'([^']+)'/g)){
        const id=html.match(new RegExp(`channelShortName\\[${match[1]}\\]='([^']+)'`))?.[1];
        if(id)schedules[id]=match[2];
    }
    return Promise.all(RADIO_CHANNELS.filter(item=>item.provider==='rthk').map(async station=>{
        const path=schedules[station.sourceId];
        let schedule=[],current=null;
        if(path){
            try{
                const xmlResponse=await fetch(new URL(path,'https://programme.rthk.hk'),{headers:{'User-Agent':'Mozilla/5.0'},signal:AbortSignal.timeout(4000)});
                if(!xmlResponse.ok)throw Error('RTHK XML schedule unavailable');
                const xml=await xmlResponse.text();
                for(const block of xml.matchAll(/<program>([\s\S]*?)<\/program>/gi)){
                    const title=decodeHtml(block[1].match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/i)?.[1]||block[1].match(/<title>([\s\S]*?)<\/title>/i)?.[1]||'');
                    const showtime=decodeHtml(block[1].match(/<showtime>([\s\S]*?)<\/showtime>/i)?.[1]||'');
                    const href=decodeHtml(block[1].match(/<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>|<link>([\s\S]*?)<\/link>/i)?.[1]||'');
                    const entry=pickCurrentRadio(title,showtime,minute,href);if(entry)schedule.push({...entry,title});
                }
                current=schedule.find(entry=>activeAt(entry.startMinute,entry.endMinute,minute))||null;
            }catch{}
        }
        return {...station,...(current||{program:'當前節目資料暫不可用',start:'',end:'',href:''}),schedule,status:current?'live':'unavailable',url:RADIO_HOME};
    }));
}
async function metroRows(date,minute){
    const stations=RADIO_CHANNELS.filter(item=>item.provider==='metro');
    return Promise.all(stations.map(async station=>{
        try{
            const url=RADIO_SOURCES.metro+'?channel='+encodeURIComponent(station.sourceId);
            const response=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0','Referer':'https://metroradio.com.hk/'},signal:AbortSignal.timeout(5000)});
            if(!response.ok)throw Error('schedule unavailable');
            const payload=await response.json(),day=payload.result?.days?.find(item=>item.date===date);
            const schedule=(day?.programs||[]).flatMap(item=>{
                const start=Number(item.timeFromStr?.slice(0,2))*60+Number(item.timeFromStr?.slice(2,4));
                const end=Number(item.timeToStr?.slice(0,2))*60+Number(item.timeToStr?.slice(2,4));
                if(!Number.isFinite(start)||!Number.isFinite(end))return [];
                const endMinute=end<=start?end+1440:end;
                return [{...item,startMinute:start,endMinute,title:item.programTitle,start:item.timeFromStr?.slice(0,2)+':'+item.timeFromStr?.slice(2,4),end:item.timeToStr?.slice(0,2)+':'+item.timeToStr?.slice(2,4)}];
            });
            const program=schedule.find(item=>activeAt(item.startMinute,item.endMinute,minute));
            return {...station,program:program?.programTitle||'當前節目資料暫不可用',start:program?.start||'',end:program?.end||'',schedule,status:program?'live':'unavailable',href:program?.name?.match(/href="([^"]+)"/)?.[1]||'',url:RADIO_HOME};
        }catch{return {...station,program:'當前節目資料暫不可用',start:'',end:'',status:'unavailable',href:'',url:RADIO_HOME};}
    }));
}

export default async function handler(req,res){
    if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
    try{
        const clock=currentHK();
        const [tv,radioRthk]=await Promise.allSettled([tvRows(),rthkRows(clock.minute)]);
        const radioMetro=await metroRows(clock.date,clock.minute);
        const radio=radioRthk.status==='fulfilled'?radioRthk.value:RADIO_CHANNELS.filter(item=>item.provider==='rthk').map(item=>({...item,program:'當前節目資料暫不可用',start:'',end:'',status:'unavailable',url:RADIO_HOME}));
        for(const station of RADIO_CHANNELS.filter(item=>!item.provider))radio.push({...station,program:'電台未提供可讀取的即時節目表',start:'',end:'',status:'unavailable',url:RADIO_HOME});
        res.setHeader('Cache-Control','public, max-age=30, s-maxage=60, stale-while-revalidate=120');
        return res.status(200).json({updatedAt:clock.now,localTime:clock.date+' '+String(Math.floor(clock.minute/60)).padStart(2,'0')+':'+String(clock.minute%60).padStart(2,'0'),television:tv.status==='fulfilled'?tv.value:[],radio:[...radio,...radioMetro],sources:{television:TV_GUIDE,rthk:RADIO_SOURCES.rthk,metro:RADIO_SOURCES.metro},errors:{television:tv.status==='rejected',radio:radioRthk.status==='rejected'}});
    }catch{return res.status(502).json({error:'節目表暫時無法讀取'});}
}
