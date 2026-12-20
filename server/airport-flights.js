const base='https://www.hongkongairport.com/flightinfo-rest/rest/flights/past';
let cache=null;
const dateHK=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const normalize=(days,direction)=>days.flatMap(day=>day.list||[]).map(row=>({
    no:(row.flight||[]).map(item=>item.no).join(' / ')||'--',
    type:(row.flight||[]).map(item=>item.airline).join(' / '),
    place:(direction==='arrival'?row.origin:row.destination||[]).join(' / ')||'--',
    time:row.time||'--',status:row.status||'--',
    gate:direction==='departure'?(row.gate||''):(row.stand||''),terminal:row.terminal||'',hall:row.hall||''
})).slice(0,18);
export default async function airportFlights(req,res){
    try{
        if(cache&&Date.now()-cache.fetchedAt<60000)return res.status(200).json(cache);
        const date=dateHK(),url=direction=>'https://www.hongkongairport.com/flightinfo-rest/rest/flights/past?'+new URLSearchParams({date,lang:'en',cargo:'false',arrival:String(direction)});
        const [arrival,departure]=await Promise.all([fetch(url(true),{signal:AbortSignal.timeout(10000)}),fetch(url(false),{signal:AbortSignal.timeout(10000)})]);
        if(!arrival.ok||!departure.ok)throw Error('Airport API unavailable');
        cache={schema:2,source:base,fetchedAt:Date.now(),arrivals:normalize(await arrival.json(),'arrival'),departures:normalize(await departure.json(),'departure')};
        res.setHeader('Cache-Control','public, max-age=30, s-maxage=60');return res.status(200).json(cache);
    }catch{return res.status(502).json({error:'香港国际机场航班资料暂时不可用'});}
}
