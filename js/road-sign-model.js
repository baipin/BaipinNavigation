export const warningIcons={WCOLD:'cold',WHOT:'vhot',WMSGNL:'msn',WFROST:'frost',WFNTSA:'ntfl',WL:'landslip',WTMW:'tsunami-warn',WTM:'tsunami-warn',WFIREY:'firey',WFIRER:'firer',WRAINA:'raina',WRAINR:'rainr',WRAINB:'rainb',WTS:'ts',TC1:'tc1',TC3:'tc3',TC8NE:'tc8ne',TC8NW:'tc8nw',TC8SE:'tc8se',TC8SW:'tc8sw',TC9:'tc9',TC10:'tc10'};
// Weather category wording from tollauto.github.io/fvms/. Only use the
// strong-wind advisory: a weather warning alone does not imply lane closures.
export function warningMessage(warning,simple=false){
    const code=warning.code||warning.key;
    if(code==='WCOLD')return {english:['Cold Weather Warning','is now issued'],chinese:simple?'寒冷天气警告经已发出':'寒冷天氣警告經已發出'};
    if(code==='WFIREY'||code==='WFIRER'){
        const red=code==='WFIRER';
        return {english:[(red?'Red':'Yellow')+' Fire Danger Warning','is now issued'],chinese:(red?(simple?'红色':'紅色'):(simple?'黄色':'黃色'))+(simple?'火灾危险警告经已发出':'火災危險警告經已發出')};
    }
    const rain={WRAINA:['AMBER','黃色','黄色'],WRAINR:['RED','紅色','红色'],WRAINB:['BLACK','黑色','黑色']}[code];
    if(rain)return {english:[rain[0]+' RAINSTORM','WARNING','DRIVE CAREFULLY'],chinese:rain[simple?2:1]+(simple?'暴雨警告：小心驾驶':'暴雨警告：小心駕駛')};
    const cyclone=String(code).match(/^TC(10|9|8|3|1)/);
    if(cyclone){const no=cyclone[1],names={'1':'一','3':'三','8':'八','9':'九','10':'十'};return {english:['TYPHOON WARNING','SIGNAL NO.'+no,'DRIVE WITH CARE'],chinese:names[no]+(simple?'号台风警告：小心驾驶':'號颱風警告：小心駕駛')};}
    if(code==='WMSGNL')return {english:['STRONG WIND','SLOW DOWN'],chinese:simple?'强风，请慢驶':'強風，請慢駛'};
    return {english:['WEATHER WARNING',code],chinese:warning.name||code};
}
export function activeSignWarnings(summary,now=Date.now()){
    return Object.entries(summary||{}).filter(([,w])=>w&&w.actionCode!=='CANCEL'&&(!w.expireTime||Date.parse(w.expireTime)>now)).map(([key,w])=>({...w,key,icon:warningIcons[w.code]||warningIcons[key]}));
}
export const generalMessages=[
    ['KEEP YOUR DISTANCE','保持安全車距','保持安全车距','social_distance'],
    ['DRIVE WITH CARE','小心駕駛　安全抵達','小心驾驶　安全抵达','directions_car'],
    ['NO MOBILE PHONE','專注駕駛　勿用手機','专注驾驶　勿用手机','phonelink_off'],
    ['USE SEAT BELTS','繫好安全帶','系好安全带','airline_seat_recline_normal'],
    ['IF YOU DRINK, DO NOT DRIVE','切勿酒後駕駛','切勿酒后驾驶','no_drinks'],
    ['OBSERVE SPEED LIMIT','遵守車速限制','遵守车速限制','speed']
];
