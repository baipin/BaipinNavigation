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
    if(cyclone){const no=cyclone[1],names={'1':'一','3':'三','8':'八','9':'九','10':'十'};return {artwork:'/img/road-sign/warning-triangle.svg',artworkAlt:'警告',english:['TYPHOON WARNING','SIGNAL NO.'+no,'DRIVE WITH CARE'],chinese:names[no]+(simple?'号台风警告：小心驾驶':'號颱風警告：小心駕駛')};}
    const other={WHOT:['VERY HOT WEATHER WARNING','酷熱天氣警告','酷热天气警告'],WMSGNL:['STRONG MONSOON SIGNAL','強烈季候風信號','强烈季候风信号'],WFROST:['FROST WARNING','霜凍警告','霜冻警告'],WFNTSA:['SPECIAL ANNOUNCEMENT ON FLOODING IN THE NORTHERN NEW TERRITORIES','新界北部水浸特別報告','新界北部水浸特别报告'],WL:['LANDSLIP WARNING','山泥傾瀉警告','山泥倾泻警告'],WTMW:['TSUNAMI WARNING','海嘯警告','海啸警告'],WTM:['TSUNAMI WARNING','海嘯警告','海啸警告'],WTS:['THUNDERSTORM WARNING','雷暴警告','雷暴警告']}[code];
    return {english:[other?.[0]||'WEATHER WARNING','IS NOW ISSUED'],chinese:(other?.[simple?2:1]||warning.name||code)+(simple?'经已发出':'經已發出')};
}
export function strongWindAdvisory(summary,simple=false,now=Date.now()){
    if(!activeSignWarnings(summary,now).some(warning=>warning.code==='WMSGNL'||warning.key==='WMSGNL'))return null;
    return {english:['STRONG WIND','SLOW DOWN'],chinese:simple?'强风，请慢驶':'強風，請慢駛',artwork:'/img/road-sign/warning-triangle.svg',artworkAlt:'警告',source:'wind'};
}
export function randomGeneralMessageIndex(previous=-1,random=Math.random){
    const eligible=generalMessages.map((row,index)=>({row,index})).filter(({row,index})=>!/^(?:SLIPPERY ROAD|TRAFFIC RESUMED NORMAL)/i.test(row[0])&&index!==previous);
    return eligible[Math.min(eligible.length-1,Math.floor(random()*eligible.length))].index;
}
export function rainfallAdvisory(data,simple=false){
    // Explicit local trigger, not an HKO warning threshold: at least 5 mm in
    // the official past-hour district readings. Never infer observed rain
    // from a future forecast or from a missing measurement.
    const readings=data?.rainfall?.data||[];
    const wet=readings.some(row=>row.unit==='mm'&&Number.isFinite(Number(row.max))&&Number(row.max)>=5);
    return wet?{english:['SLIPPERY ROAD','DRIVE CAREFULLY'],chinese:simple?'路面湿滑，小心驾驶':'路面濕滑，小心駕駛',symbol:'water_drop',source:'rain'}:null;
}
export function activeSignWarnings(summary,now=Date.now()){
    return Object.entries(summary||{}).filter(([,w])=>w&&w.actionCode!=='CANCEL'&&(!w.expireTime||Date.parse(w.expireTime)>now)).map(([key,w])=>({...w,key,icon:warningIcons[w.code]||warningIcons[key]}));
}
export function generalSignMessage(row,simple=false){
    return {english:[row[0]],chinese:row[simple?2:1],source:'general',...(row[3]==='speed80'?{artwork:'/img/road-sign/speed-80.svg'}:{})};
}
// Full general-message category from tollauto.github.io/fvms/.
export const generalMessages=[
  [
    "24 HRS SPEED CAMERAS",
    "24 小時車速偵察",
    "24 小时车速侦察",
    "directions_car"
  ],
  [
    "BEWARE! SPEED LIMIT\nCAN BE CHANGED\nNO SPEEDING",
    "留意可變車速限制切勿超速",
    "留意可变车速限制切勿超速",
    "directions_car"
  ],
  [
    "CHANGE LANE\nCAREFULLY",
    "切勿胡亂切線",
    "切勿胡乱切线",
    "directions_car"
  ],
  [
    "DO NOT USE\nHANDHELD PHONE\nWHILE DRIVING",
    "駕駛時勿用手提電話",
    "驾驶时勿用手提电话",
    "directions_car"
  ],
  [
    "DRIVE ATTENTIVELY\nNO MOBILE PHONE",
    "專注駕駛 勿用手機",
    "专注驾驶 勿用手机",
    "directions_car"
  ],
  [
    "DRIVE CAREFULLY &\nARRIVE SAFELY",
    "小心駕駛，安全抵達",
    "小心驾驶，安全抵达",
    "directions_car"
  ],
  [
    "DRIVE WITH CARE",
    "小心駕駛",
    "小心驾驶",
    "directions_car"
  ],
  [
    "GIVE WAY TO BUS",
    "請讓巴士",
    "请让巴士",
    "directions_car"
  ],
  [
    "IF YOU DRINK,\nDO NOT DRIVE",
    "切勿酒後駕駛",
    "切勿酒后驾驶",
    "directions_car"
  ],
  [
    "IF YOU DRINK, DON'T DRIVE!",
    "切勿酒後駕駛",
    "切勿酒后驾驶",
    "directions_car"
  ],
  [
    "KEEP LEFT ON\nEXPRESSWAY",
    "快速公路 需靠左駛",
    "快速公路 需靠左驶",
    "directions_car"
  ],
  [
    "KEEP YOUR DISTANCE",
    "請勿緊隨前車",
    "请勿紧随前车",
    "directions_car"
  ],
  [
    "OBEY LANE SIGNALS",
    "遵守行車線訊號",
    "遵守行车线讯号",
    "directions_car"
  ],
  [
    "OBSERVE SPEED LIMIT",
    "注意車速限制",
    "注意车速限制",
    "directions_car"
  ],
  [
    "OVERLOADING\nCAUSES ACCIDENTS",
    "超載易生意外",
    "超载易生意外",
    "directions_car"
  ],
  [
    "ROAD WORKS\nDRIVE CAREFULLY",
    "道路工程 小心駕駛",
    "道路工程 小心驾驶",
    "directions_car"
  ],
  [
    "SEAT BELTS\nSAVE LIVES",
    "安全帶可保障性命",
    "安全带可保障性命",
    "directions_car"
  ],
  [
    "SLIPPERY ROAD\nDRIVE CAREFULLY",
    "路面濕滑，小心駕駛",
    "路面湿滑，小心驾驶",
    "directions_car"
  ],
  [
    "SLIPPERY ROAD !\nDRIVE WITH CARE",
    "路面濕滑！小心駕駛",
    "路面湿滑！小心驾驶",
    "directions_car"
  ],
  [
    "TAIL LIFT MUST BE\nCLOSED PROPERLY",
    "尾板必須摺合妥當",
    "尾板必须折合妥当",
    "directions_car"
  ],
  [
    "TEST",
    "測試",
    "测试",
    "directions_car"
  ],
  [
    "TIREDNESS CAN KILL",
    "疲勞駕駛 易生意外",
    "疲劳驾驶 易生意外",
    "directions_car"
  ],
  [
    "TRAFFIC RESUMED NORMAL",
    "交通回復正常",
    "交通回复正常",
    "directions_car"
  ],
  [
    "TURN ON RADIO",
    "留意電台廣播",
    "留意电台广播",
    "directions_car"
  ],
  [
    "USE DIPPED HEADLIGHT",
    "請用低燈",
    "请用近光灯",
    "directions_car"
  ],
  [
    "USE HEADLAMPS\nIN POOR VISIBILITY",
    "能見度低時用大燈",
    "能见度低时用大灯",
    "directions_car"
  ],
  [
    "USE SEATBELTS",
    "繫安全帶",
    "系安全带",
    "directions_car"
  ],
  [
    "WATCH OUT PEDESTRIANS\nNO SPEEDING",
    "小心行人 切勿超速",
    "小心行人 切勿超速",
    "directions_car"
  ],
  [
    "ZERO ACCIDENTS\nON THE ROAD\nHONG KONG'S GOAL",
    "路上零意外 香港人人愛",
    "路上零意外 香港人人爱",
    "directions_car"
  ],
  [
    "NO SPEEDING",
    "切勿超速！",
    "切勿超速！",
    "directions_car"
  ],
  [
    "WAIT FOR HELP AT A SAFE\nPLACE WHEN BREAKDOWN",
    "壞車時在安全地方等候救援",
    "故障时在安全地方等候救援",
    "directions_car"
  ],
  [
    "WATCH OUT PEDESTRIANS\nNO SPEEDING",
    "小心行人 切勿超速",
    "小心行人 切勿超速",
    "directions_car"
  ],
  ["TO MA WAN\nAUTHORIZED VEHICLES ONLY","馬灣祇限獲授權車輛","马湾只限获授权车辆","speed80"]
];
