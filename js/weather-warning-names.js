(() => {
    const names={WCOLD:['寒冷天气警告','寒冷天氣警告'],WHOT:['酷热天气警告','酷熱天氣警告'],WMSGNL:['强烈季候风信号','強烈季候風信號'],WFROST:['霜冻警告','霜凍警告'],WFNTSA:['新界北部水浸特别报告','新界北部水浸特別報告'],WL:['山泥倾泻警告','山泥傾瀉警告'],WTMW:['海啸警告','海嘯警告'],WTM:['海啸警告','海嘯警告'],WFIRE:['火灾危险警告','火災危險警告'],WFIREY:['黄色火灾危险警告','黃色火災危險警告'],WFIRER:['红色火灾危险警告','紅色火災危險警告'],WRAIN:['暴雨警告信号','暴雨警告信號'],WRAINA:['黄色暴雨警告信号','黃色暴雨警告信號'],WRAINR:['红色暴雨警告信号','紅色暴雨警告信號'],WRAINB:['黑色暴雨警告信号','黑色暴雨警告信號'],WTS:['雷暴警告','雷暴警告'],WTCSGNL:['热带气旋警告信号','熱帶氣旋警告信號'],TC1:['一号戒备信号','一號戒備信號'],TC3:['三号强风信号','三號強風信號'],TC8NE:['八号东北烈风或暴风信号','八號東北烈風或暴風信號'],TC8NW:['八号西北烈风或暴风信号','八號西北烈風或暴風信號'],TC8SE:['八号东南烈风或暴风信号','八號東南烈風或暴風信號'],TC8SW:['八号西南烈风或暴风信号','八號西南烈風或暴風信號'],TC9:['九号烈风或暴风风力增强信号','九號烈風或暴風風力增強信號'],TC10:['十号飓风信号','十號颶風信號']};
    const clean=value=>String(value||'').replace(/&(?:nbsp|#160|#x0*a0);?/gi,' ').replace(/\s+/g,' ').trim();
    const aliases=[[/frost/i,'WFROST'],[/cold weather/i,'WCOLD'],[/very hot/i,'WHOT'],[/strong monsoon/i,'WMSGNL'],[/thunderstorm/i,'WTS'],[/landslip|landslide/i,'WL'],[/tsunami/i,'WTMW'],[/flooding.*northern/i,'WFNTSA'],[/yellow fire/i,'WFIREY'],[/red fire/i,'WFIRER'],[/fire danger/i,'WFIRE'],[/amber rainstorm/i,'WRAINA'],[/red rainstorm/i,'WRAINR'],[/black rainstorm/i,'WRAINB']];
    window.naviWarningName=warning=>{
        const simple=document.documentElement.lang==='zh-CN',raw=clean(warning?.name||warning?.title||warning?.type);
        const code=[warning?.subtype,warning?.code,warning?.warningStatementCode,warning?.key].find(value=>names[value])||aliases.find(([pattern])=>pattern.test(raw))?.[1];
        return code?names[code][simple?0:1]:raw||'天氣警告';
    };
})();
