const source='https://www.hko.gov.hk/wxinfo/ts/text_readings_c.htm';
let cache=null;
export function parseWeatherExtremes(html){
    const time=html.match(/(\d{4})年(\d{1,2})月(\d{1,2})日(\d{1,2})時(\d{1,2})分錄得/);
    const row=html.match(/^天文台\s+[-\d.]+\s+(?:[\d.]+|N\/A)\s+([-\d.]+)\s*\/\s*([-\d.]+)/m);
    if(!time||!row)throw Error('Missing HKO daily extremes');
    const [,year,month,day,hour,minute]=time;
    const date=[year,month.padStart(2,'0'),day.padStart(2,'0')].join('-');
    const high=Number(row[1]),low=Number(row[2]);
    if(!Number.isFinite(high)||!Number.isFinite(low)||high<low)throw Error('Invalid HKO daily extremes');
    return {date,high,low,updatedAt:`${date}T${hour.padStart(2,'0')}:${minute.padStart(2,'0')}:00+08:00`,station:'香港天文台',source};
}
export default async function handler(req,res){
    try{
        if(!cache||Date.now()-cache.at>120000){
            const response=await fetch(source,{signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw Error('HKO unavailable');
            cache={at:Date.now(),data:parseWeatherExtremes(await response.text())};
        }
        res.setHeader('Cache-Control','public, max-age=60, s-maxage=120');
        return res.status(200).json(cache.data);
    }catch{return res.status(502).json({error:'HKO daily extremes unavailable'});}
}
