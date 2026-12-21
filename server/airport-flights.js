const base='https://www.hongkongairport.com/flightinfo-rest/rest/flights/past';
let cache=null;
export function flightDates(now=Date.now()){
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
    const today=`${parts.year}-${parts.month}-${parts.day}`;
    return Number(parts.hour)>=20?[today,new Date(Date.parse(today+'T12:00:00+08:00')+86400000).toISOString().slice(0,10)]:[today];
}
export const normalize=(days,direction,now=Date.now(),recentDepartures)=>days.flatMap(day=>(day.list||[]).map(row=>({...row,date:day.date}))).map(row=>{
    const raw=String(row.status||'').trim();
    const diversion=/^(?:Redirected|Diverted)\b/i;
    const code=String(row.statusCode||'').trim();
    const status=diversion.test(code)&&!diversion.test(raw)
        ?[code,raw==='--'?'':raw].filter(Boolean).join(' '):raw||'--';
    const scheduled=Date.parse(`${row.date}T${row.time}:00+08:00`);
    const statusTime=String(row.status||'').match(/(\d{2}):(\d{2})(?:\s*\((\d{2})\/(\d{2})\/(\d{4})\))?/);
    const statusDate=statusTime?.[5]?`${statusTime[5]}-${statusTime[4]}-${statusTime[3]}`:row.date;
    const estimated=statusTime?Date.parse(`${statusDate}T${statusTime[1]}:${statusTime[2]}:00+08:00`):NaN;
    const effective=Number.isFinite(estimated)?estimated:scheduled;
    return {
    no:(row.flight||[]).map(item=>item.no).join(' / ')||'--',
    type:(row.flight||[]).map(item=>item.airline).join(' / '),
    place:((direction==='arrival'?row.origin:row.destination)||[]).join(' / ')||'--',
    time:row.time||'--',status,
    baggage:direction==='arrival'?String(row.baggage??'').trim():'',
    gate:direction==='departure'?(row.gate||''):(row.stand||''),terminal:row.terminal||'',hall:row.hall||'',date:row.date,scheduledAt:scheduled,effectiveAt:effective
};}).filter(row=>{
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
    const start=Date.parse(today+'T00:00:00+08:00');
    const dates=flightDates(now);
    const inDay=dates.includes(row.date)||(row.effectiveAt>=start&&row.effectiveAt<start+dates.length*86400000);
    if(!Number.isFinite(row.effectiveAt)||!inDay)return false;
    if(direction==='arrival')return row.effectiveAt>=now-2*60*60000;
    if(/^Dep(?:arted)?\b/i.test(row.status)){
        // An open dialog can outlive its list row. Share only the final status.
        if(recentDepartures&&row.effectiveAt>=now-2*60*60000){
            recentDepartures[row.scheduledAt+'|'+row.no.split(' / ')[0]]=row.status;
        }
        return false;
    }
    // Pending or delayed departures remain useful even after their scheduled
    // time; only completed departures are discarded based on actual status.
    return true;
}).sort((a,b)=>a.effectiveAt-b.effectiveAt);
export default async function airportFlights(req,res){
    try{
        res.setHeader('Cache-Control','no-store');
        if(cache&&Date.now()-cache.fetchedAt<20000)return res.status(200).json(cache);
        const now=Date.now(),dates=flightDates(now),date=dates[0];
        const requests=dates.flatMap(date=>[true,false].map(async arrival=>{
            const url=base+'?'+new URLSearchParams({date,lang:'en',cargo:'false',arrival:String(arrival),_:String(now)});
            const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw Error('Airport API unavailable');
            const days=await response.json();if(!Array.isArray(days))throw Error('Invalid airport data');return days;
        }));
        const results=await Promise.allSettled(requests);
        if(results[0].status!=='fulfilled'||results[1].status!=='fulfilled')throw Error('Airport API unavailable');
        const arrivals=[],departures=[];
        results.forEach((result,i)=>{if(result.status==='fulfilled')(i%2?departures:arrivals).push(...result.value);});
        const updates=[...arrivals,...departures].map(day=>day.lastUpdatedTime).filter(Boolean).sort();
        const unique=rows=>[...new Map(rows.map(row=>[[row.date,row.time,row.no,row.place].join('|'),row])).values()];
        const recentDepartures={};
        cache={schema:7,date,dates,includesTomorrow:dates.length>1,tomorrowAvailable:dates.length>1&&results.slice(2).every(r=>r.status==='fulfilled'),updatedAt:updates[0]||null,source:base,fetchedAt:now,arrivals:unique(normalize(arrivals,'arrival',now)),departures:unique(normalize(departures,'departure',now,recentDepartures)),recentDepartures};
        return res.status(200).json(cache);
    }catch{return res.status(502).json({error:'香港国际机场航班资料暂时不可用'});}
}
