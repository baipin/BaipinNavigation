(() => {
    const clean=value=>String(value||'').replace(/&(?:nbsp|#160|#x0*a0);?/gi,' ').replace(/\s+/g,' ').trim();
    window.naviFlightStatus=(value,simple=false)=>{
        const raw=clean(value);
        const rules=[
            [/^Final Call\b/i,'最後召集','最后召集','urgent'],
            [/^Boarding Soon\b/i,'即將登機','即将登机','info'],
            [/^Boarding\b/i,'正在登機','正在登机','good'],
            [/^Gate Closed\b/i,'閘口已關閉','闸口已关闭','warn'],
            [/^Gate Change(?:d)?\b/i,'登機閘口更改','登机闸口更改','warn'],
            [/^Cancell?ed\b/i,'已取消','已取消','danger'],
            [/^Delayed\b/i,'延誤','延误','warn'],
            [/^Landed\b/i,'已著陸','已着陆','good'],
            [/^At gate\b/i,'已抵達停機位','已抵达停机位','good'],
            [/^Dep(?:arted)?\b/i,'已離港','已离港','good'],
            [/^Est(?:imated)?(?: at)?\b/i,'預計','预计','info']
        ];
        for(const [pattern,tc,sc,state] of rules)if(pattern.test(raw))return {text:raw.replace(pattern,simple?sc:tc),state};
        return {text:raw||(simple?'按计划':'按計劃'),state:'normal'};
    };
})();
