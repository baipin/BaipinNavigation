(() => {
    const clean=value=>String(value||'').replace(/&(?:nbsp|#160|#x0*a0);?/gi,' ').replace(/\s+/g,' ').trim();
    // HKIA uses "Est at" for both directions. Only completed events
    // provide actual times, even when the schedule has already passed.
    const diversion=/^(Redirected|Diverted)\b(?:\s+to\b)?/i;
    window.naviFlightTiming=(value,departure)=>{
        const raw=clean(value);
        const completed=departure?/^Dep(?:arted)?\b/i:/^(?:At gate|Landed|Arr(?:ived)?)\b/i;
        const actual=completed.test(raw);
        const cancelled=/^Cancell?ed\b/i.test(raw);
        const prefix=actual?completed:/^(?:Est(?:imated)?(?: at)?|Delayed(?: until)?)\b/i;
        const match=prefix.test(raw)&&raw.replace(prefix,'').match(/^\s*([01]\d:[0-5]\d|2[0-3]:[0-5]\d)(?:\s*\((\d{2})\/(\d{2})\/(\d{4})\))?/);
        return {actual,cancelled,time:match?.[1]||'',date:match?.[4]?`${match[4]}-${match[3]}-${match[2]}`:''};
    };
    window.naviFlightStatus=(value,simple=false)=>{
        const raw=clean(value);
        const change=raw.match(diversion);
        if(change){
            const redirected=change[1].toLowerCase()==='redirected';
            const label=redirected?'已改航':(simple?'已转降':'已轉降');
            const detail=raw.slice(change[0].length).trim();
            return {text:detail?label+' '+detail:label,state:'danger'};
        }
        const rules=[
            [/^Final Call\b/i,'最後召集','最后召集','urgent'],
            [/^Boarding Soon\b/i,'即將登機','即将登机','info'],
            [/^Boarding\b/i,'正在登機','正在登机','good'],
            [/^Gate Closed\b/i,'閘口已關閉','闸口已关闭','warn'],
            [/^Gate Change(?:d)?\b/i,'登機閘口更改','登机闸口更改','warn'],
            [/^Cancell?ed\b/i,'已取消','已取消','danger'],
            [/^Delayed\b/i,'延誤','延误','warn'],
            [/^Arr(?:ived)?\b/i,'已抵達','已抵达','good'],
            [/^Landed\b/i,'已著陸','已着陆','good'],
            [/^At gate\b/i,'已抵達停機位','已抵达停机位','good'],
            [/^Dep(?:arted)?\b/i,'已離港','已离港','good'],
            [/^Est(?:imated)?(?: at)?\b/i,'預計','预计','info']
        ];
        for(const [pattern,tc,sc,state] of rules)if(pattern.test(raw))return {text:raw.replace(pattern,simple?sc:tc),state};
        return {text:raw||(simple?'按计划':'按計劃'),state:'normal'};
    };

    window.naviFlightReport=(row,simple=false,now=Date.now())=>{
        const raw=clean(row.status);
        const timing=window.naviFlightTiming(raw,row.departure);
        const {time,date}=timing;
        const scheduled=row.scheduledAt??Date.parse(row.date+'T'+row.time+':00+08:00');
        const delayed=!!time&&Date.parse((date||row.date)+'T'+time+':00+08:00')>scheduled;
        const atGate=!row.departure&&/^At gate\b/i.test(raw);
        let {text,state}=window.naviFlightStatus(raw,simple);
        if(!atGate&&!row.departure&&!timing.cancelled&&(delayed||/^Delayed\b/i.test(raw))){
            // Touchdown alone does not mean the aircraft has reached its stand.
            if(!/^Delayed\b/i.test(raw))text=(simple?'延误':'延誤')+' '+text;
            state='danger';
        }
        // Keep the airport's estimate separate from a schedule-based fallback.
        const routine=/^(?:--|Scheduled|On time|Boarding(?: Soon)?|Final Call|Gate (?:Closed|Changed?))?$/i.test(raw);
        const useSchedule=!!row.departure&&routine&&!!row.time&&scheduled>=now;
        if(row.departure&&(!raw||/^(?:--|Scheduled|On time)$/i.test(raw)))text='';
        if(row.departure&&(!raw||raw==='--')&&scheduled<now){
            text=simple?'状态未更新':'狀態未更新';
            state='stale';
        }
        const awaitingDeparture=!!row.departure&&/^Gate Closed$/i.test(raw)&&scheduled<now;
        const diverted=diversion.test(raw);
        const pendingDelay=/^Delayed\b/i.test(raw);
        return {text,state,delayed,timing,useSchedule,pendingDelay,diverted,awaitingDeparture};
    };
})();
