const source='https://www.hko.gov.hk/wxinfo/json/one_json_uc.xml';
const hkDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'});
const today=()=>hkDate.format(new Date());
let cache=null;

// The Observatory homepage reads these fields directly, independently of F9D.
export function parseWeatherExtremes({hko},date=today()){
    const stamp=hko?.BulletinTime;
    if(!/^\d{8}([01]\d|2[0-3])[0-5]\d$/.test(stamp)||stamp.slice(0,8)!==date.replaceAll('-','')){
        throw Error('Missing HKO bulletin for today');
    }
    const values=[hko.HomeMinTemperature,hko.HomeMaxTemperature];
    if(!values.every(value=>/^-?\d+(\.\d+)?$/.test(value)))throw Error('Missing HKO homepage temperatures');
    const [low,high]=values.map(Number);
    if(!Number.isFinite(high)||!Number.isFinite(low)||high<low)throw Error('Invalid HKO daily extremes');
    const updatedAt=date+'T'+stamp.slice(8,10)+':'+stamp.slice(10)+':00+08:00';
    return {date,high,low,updatedAt,kind:'homepage',source};
}
export default async function handler(req,res){
    try{
        if(!cache||cache.data.date!==today()||Date.now()-cache.at>120000){
            const response=await fetch(source,{signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw Error('HKO unavailable');
            cache={at:Date.now(),data:parseWeatherExtremes(await response.json())};
        }
        const ttl=Math.min(120,Math.max(0,Math.floor((Date.parse(cache.data.date+'T00:00:00+08:00')+86400000-Date.now())/1000)));
        res.setHeader('Cache-Control','public, max-age='+Math.min(60,ttl)+', s-maxage='+ttl);
        return res.status(200).json(cache.data);
    }catch{return res.status(502).json({error:'HKO daily extremes unavailable'});}
}
