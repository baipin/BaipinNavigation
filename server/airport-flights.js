const base='https://www.hongkongairport.com/flightinfo-rest/rest/flights/past';
let cache=null;
const dateHK=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const normalize=(days,direction,now=Date.now())=>days.flatMap(day=>(day.list||[]).map(row=>({...row,date:day.date}))).map(row=>{
    const scheduled=Date.parse(`${row.date}T${row.time}:00+08:00`);
    const statusTime=String(row.status||'').match(/(\d{2}):(\d{2})(?:\s*\((\d{2})\/(\d{2})\/(\d{4})\))?/);
    const statusDate=statusTime?.[5]?`${statusTime[5]}-${statusTime[4]}-${statusTime[3]}`:row.date;
    const estimated=statusTime?Date.parse(`${statusDate}T${statusTime[1]}:${statusTime[2]}:00+08:00`):NaN;
    const effective=Number.isFinite(estimated)?estimated:scheduled;
    return {
    no:(row.flight||[]).map(item=>item.no).join(' / ')||'--',
    type:(row.flight||[]).map(item=>item.airline).join(' / '),
    place:((direction==='arrival'?row.origin:row.destination)||[]).join(' / ')||'--',
    time:row.time||'--',status:row.status||'--',
    gate:direction==='departure'?(row.gate||''):(row.stand||''),terminal:row.terminal||'',hall:row.hall||'',date:row.date,scheduledAt:scheduled,effectiveAt:effective
};}).filter(row=>{
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
    const start=Date.parse(today+'T00:00:00+08:00');
    const inDay=row.date===today||(row.effectiveAt>=start&&row.effectiveAt<start+86400000);
    if(!Number.isFinite(row.effectiveAt)||!inDay)return false;
    if(direction==='arrival')return row.effectiveAt>=now-2*60*60000;
    if(/^Dep(?:arted)?\b/i.test(row.status))return false;
    // Pending or delayed departures remain useful even after their scheduled
    // time; only completed departures are discarded based on actual status.
    return true;
}).sort((a,b)=>a.effectiveAt-b.effectiveAt);
export default async function airportFlights(req,res){
    try{
        res.setHeader('Cache-Control','no-store');
        if(cache&&Date.now()-cache.fetchedAt<20000)return res.status(200).json(cache);
        const date=dateHK(),url=direction=>'https://www.hongkongairport.com/flightinfo-rest/rest/flights/past?'+new URLSearchParams({date,lang:'en',cargo:'false',arrival:String(direction),_:String(Date.now())});
        const [arrival,departure]=await Promise.all([fetch(url(true),{cache:'no-store',signal:AbortSignal.timeout(10000)}),fetch(url(false),{cache:'no-store',signal:AbortSignal.timeout(10000)})]);
        if(!arrival.ok||!departure.ok)throw Error('Airport API unavailable');
        const a=await arrival.json(),d=await departure.json();
        const updates=[...a,...d].map(day=>day.lastUpdatedTime).filter(Boolean).sort();
        cache={schema:6,date,updatedAt:updates[0]||null,source:base,fetchedAt:Date.now(),arrivals:normalize(a,'arrival'),departures:normalize(d,'departure')};
        return res.status(200).json(cache);
    }catch{return res.status(502).json({error:'香港国际机场航班资料暂时不可用'});}
}
