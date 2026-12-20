const source='https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=tc';
let cache=null;
export function parseWeatherExtremes(data,date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())){
    // HKO removes the current day's row after its daily forecast rollover. In
    // that case the first forecast row is the value shown in the Observatory's
    // current weather panel for the next forecast period.
    const row=data.weatherForecast?.find(item=>item.forecastDate===date.replaceAll('-','')) || data.weatherForecast?.[0];
    if(row?.forecastMaxtemp?.value==null||row?.forecastMintemp?.value==null)throw Error('Missing HKO forecast for today');
    const high=Number(row.forecastMaxtemp.value),low=Number(row.forecastMintemp.value);
    if(!Number.isFinite(high)||!Number.isFinite(low)||high<low)throw Error('Invalid HKO daily extremes');
    return {date:row.forecastDate.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3'),high,low,updatedAt:data.updateTime,kind:'forecast',source};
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
