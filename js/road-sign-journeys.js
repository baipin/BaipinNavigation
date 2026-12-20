// Transport Department Journey Time Indicators (2nd Generation) data specification:
// https://static.data.gov.hk/td/journey-time-indicators-v2/dataspec/dataspec_jtis_en.pdf
const destinationLabels={
 CH:['紅磡海底隧道','CROSS-HARBOUR TUNNEL'],EH:['東區海底隧道','EASTERN HARBOUR CROSSING'],WH:['西區海底隧道','WESTERN HARBOUR CROSSING'],
 ABT:['灣仔（經香港仔隧道）','WAN CHAI VIA ABERDEEN TUNNEL'],WNCG:['灣仔（經黃泥涌峽道）','WAN CHAI VIA WONG NAI CHUNG GAP ROAD'],PFL:['中環（經薄扶林道）','CENTRAL VIA POK FU LAM ROAD'],
 ACTT:['機場（經三號幹線）','AIRPORT VIA ROUTE 3'],TMCLK:['機場（經屯門赤鱲角隧道）','AIRPORT VIA TUEN MUN-CHEK LAP KOK TUNNEL'],ATL:['機場（經大欖隧道）','AIRPORT VIA TAI LAM TUNNEL'],
 LRT:['九龍中（經獅子山隧道）','KOWLOON CENTRAL VIA LION ROCK TUNNEL'],SMT:['荃灣（經城門隧道）','TSUEN WAN VIA SHING MUN TUNNEL'],TCT:['九龍東（經大老山隧道）',"KOWLOON EAST VIA TATE'S CAIRN TUNNEL"],
 TKTL:['汀九（經大欖隧道）','TING KAU VIA TAI LAM TUNNEL'],TKTM:['汀九（經屯門公路）','TING KAU VIA TUEN MUN ROAD'],TSCA:['九龍西（經八號幹線）','KOWLOON WEST VIA ROUTE 8']
};
export function journeyDestination(code){return destinationLabels[code]?.[0]||null;}
const roads=[
    [/告士打道/,'GLOUCESTER ROAD'],[/堅拿道|坚拿道/,'CANAL ROAD FLYOVER'],[/東區走廊|东区走廊/,'ISLAND EASTERN CORRIDOR'],[/淺水灣道|浅水湾道/,'REPULSE BAY ROAD'],[/黃竹坑道|黄竹坑道/,'WONG CHUK HANG ROAD'],[/大埔公路/,'TAI PO ROAD'],[/新田公路/,'SAN TIN HIGHWAY']
];
const destinations=[
    [/紅磡海底隧道|红磡海底隧道/,'CROSS-HARBOUR TUNNEL'],[/東區海底隧道|东区海底隧道/,'EASTERN HARBOUR CROSSING'],[/西區海底隧道|西区海底隧道/,'WESTERN HARBOUR CROSSING'],[/獅子山隧道|狮子山隧道/,'LION ROCK TUNNEL'],[/香港仔隧道/,'ABERDEEN TUNNEL'],[/機場|机场/,'AIRPORT'],[/灣仔|湾仔/,'WAN CHAI'],[/九龍|九龙/,'KOWLOON']
];
export function journeyMessage({name,direction,status,time}){
    const rawCode=String(direction||'').match(/^往\s*([A-Z0-9]+)$/)?.[1];
    if(rawCode)direction=journeyDestination(rawCode)?'往'+journeyDestination(rawCode):'';
    // The journey feed reports slow traffic, not incident causes or severity.
    const congested=/擠塞|挤塞/.test(status);
    const road=roads.find(([pattern])=>pattern.test(name))?.[1];
    const destination=Object.values(destinationLabels).find(([chinese])=>direction.includes(chinese))?.[1]||destinations.find(([pattern])=>pattern.test(direction))?.[1];
    const shortName=name.replace(/[（(].*?[）)]/g,'').trim();
    const duration=String(time||'').replace(/分鐘|分钟/g,'MINS').replace(/\s+/g,' ').trim();
    const traffic=(congested?'CONGESTED':'SLOW TRAFFIC')+(duration?': '+duration:'');
    const english=[road||'ROAD TRAFFIC',...(destination?['TO '+destination]:[]),traffic];
    const label=congested?'交通擠塞':'車多慢駛';
    return {english,chinese:[shortName,direction,label,time].filter(Boolean).join(' '),artwork:'/img/road-sign/traffic-queue.svg',artworkAlt:'車龍',artworkSingle:true,source:'traffic'};
}
