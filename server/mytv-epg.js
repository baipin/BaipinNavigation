import fallbackChannels from './mytv-free-channels.js';

const CATALOGUE='https://www.mytvsuper.com/tc/epg/81/翡翠台/';
const API='https://content-api.mytvsuper.com/v1/epg';
let catalogueCache=null,scheduleCache=null;
export function parseFreeChannels(html){
    const data=JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1]||'{}');
    return (data.props?.pageProps?.channelList||[])
        .filter(c=>c.channel_categories?.some(category=>category.name_en==='Free'))
        .map(c=>({number:String(c.channel_no),name:c.name_tc.replace(/\s*\(免費\)$/,''),code:c.network_code,path:c.path,logo:c.resized_landscape?.landscape_poster_324x182||c.landscape_poster}));
}
async function catalogue(){
    if(catalogueCache&&Date.now()-catalogueCache.at<6*60*60*1000)return catalogueCache.channels;
    try{
        const response=await fetch(CATALOGUE,{signal:AbortSignal.timeout(6500)});
        if(!response.ok)throw Error('MyTV catalogue unavailable');
        const channels=parseFreeChannels(await response.text());
        if(!channels.length)throw Error('Empty MyTV catalogue');
        catalogueCache={at:Date.now(),channels};return channels;
    }catch{return catalogueCache?.channels||fallbackChannels;}
}
export function myTvRows(channels,data,date,minute){
    const midnight=Date.parse(date+'T00:00:00+08:00');
    const timestamp=value=>Date.parse(String(value).replace(' ','T')+'+08:00');
    return channels.map(channel=>{
        const entries=(data.find(row=>row.network_code===channel.code)?.item||[]).flatMap(day=>day.epg||[]);
        const unique=[...new Map(entries.map(item=>[item.start_datetime,item])).values()].sort((a,b)=>timestamp(a.start_datetime)-timestamp(b.start_datetime));
        const schedule=unique.slice(0,-1).map((item,index)=>{
            const startAt=timestamp(item.start_datetime),endAt=timestamp(unique[index+1].start_datetime);
            return {start:item.start_datetime.slice(11,16),end:unique[index+1].start_datetime.slice(11,16),startMinute:(startAt-midnight)/60000,endMinute:(endAt-midnight)/60000,startAt:new Date(startAt).toISOString(),endAt:new Date(endAt).toISOString(),title:item.programme_title_tc||item.programme_title_en,titleSc:item.programme_title_sc,description:item.episode_synopsis_tc||'',descriptionSc:item.episode_synopsis_sc||''};
        }).filter(item=>item.title&&item.endMinute>0&&item.startMinute<1800&&item.endMinute>item.startMinute);
        const current=schedule.find(item=>item.startMinute<=minute&&item.endMinute>minute);
        return {id:'mytv-'+channel.code,name:channel.name,number:channel.number,group:'MyTV SUPER',logo:channel.logo,liveUrl:`https://www.mytvsuper.com/tc/live/${channel.number}/${channel.path}/`,href:CATALOGUE,schedule,program:current?.title||'暫無可用節目資料',start:current?.start||'',end:current?.end||'',status:current?'live':schedule.length?'schedule':'unavailable'};
    });
}
export async function myTvFreeRows(clock){
    if(scheduleCache&&scheduleCache.date===clock.date&&Date.now()-scheduleCache.at<5*60*1000)return myTvRows(scheduleCache.channels,scheduleCache.data,clock.date,clock.minute);
    const previous=new Date(Date.parse(clock.date+'T12:00:00+08:00')-86400000).toISOString().slice(0,10);
    const params=new URLSearchParams({platform:'web',network_code:'ALL',from:previous.replaceAll('-',''),to:clock.date.replaceAll('-',''),country_code:'HK'});
    const [channels,response]=await Promise.all([catalogue(),fetch(API+'?'+params,{signal:AbortSignal.timeout(10000)})]);
    if(!response.ok)throw Error('MyTV programme guide unavailable');
    const data=await response.json();if(!Array.isArray(data))throw Error('Invalid MyTV programme guide');
    scheduleCache={at:Date.now(),date:clock.date,channels,data:data.filter(row=>channels.some(channel=>channel.code===row.network_code))};
    return myTvRows(channels,scheduleCache.data,clock.date,clock.minute);
}
export const myTvSource=CATALOGUE;
