const source='https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=tc';
let cache=null;
export function parseWeatherExtremes(data,date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())){
    const row=data.weatherForecast?.find(item=>item.forecastDate===date.replaceAll('-',''));
    if(row?.forecastMaxtemp?.value==null||row?.forecastMintemp?.value==null)throw Error('Missing HKO forecast for today');
    const high=Number(row.forecastMaxtemp.value),low=Number(row.forecastMintemp.value);
    if(!Number.isFinite(high)||!Number.isFinite(low)||high<low)throw Error('Invalid HKO daily extremes');
    return {date,high,low,updatedAt:data.updateTime,kind:'forecast',source};
}
export default async function handler(req,res){
    try{
        if(!cache||Date.now()-cache.at>120000){
            const response=await fetch(source,{signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw Error('HKO unavailable');
            cache={at:Date.now(),data:parseWeatherExtremes(await response.json())};
        }
        res.setHeader('Cache-Control','public, max-age=60, s-maxage=120');
        return res.status(200).json(cache.data);
    }catch{return res.status(502).json({error:'HKO daily extremes unavailable'});}
}
