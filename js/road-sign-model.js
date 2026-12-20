export const warningIcons={WCOLD:'cold',WHOT:'vhot',WMSGNL:'msn',WFROST:'frost',WFNTSA:'ntfl',WL:'landslip',WTMW:'tsunami-warn',WTM:'tsunami-warn',WFIREY:'firey',WFIRER:'firer',WRAINA:'raina',WRAINR:'rainr',WRAINB:'rainb',WTS:'ts',TC1:'tc1',TC3:'tc3',TC8NE:'tc8ne',TC8NW:'tc8nw',TC8SE:'tc8se',TC8SW:'tc8sw',TC9:'tc9',TC10:'tc10'};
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
