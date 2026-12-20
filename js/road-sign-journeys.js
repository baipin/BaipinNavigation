import {journeyLocationInfo} from './journey-location-info.js';
// Transport Department Journey Time Indicators (2nd Generation) data specification:
// https://static.data.gov.hk/td/journey-time-indicators-v2/dataspec/dataspec_jtis_en.pdf
const destinationLabels={
 CH:['紅磡海底隧道','CROSS-HARBOUR TUNNEL'],EH:['東區海底隧道','EASTERN HARBOUR CROSSING'],WH:['西區海底隧道','WESTERN HARBOUR CROSSING'],
 ABT:['灣仔（經香港仔隧道）','WAN CHAI VIA ABERDEEN TUNNEL'],WNCG:['灣仔（經黃泥涌峽道）','WAN CHAI VIA WONG NAI CHUNG GAP ROAD'],PFL:['中環（經薄扶林道）','CENTRAL VIA POK FU LAM ROAD'],
 ACTT:['機場（經三號幹線）','AIRPORT VIA ROUTE 3'],TMCLK:['機場（經屯門赤鱲角隧道）','AIRPORT VIA TUEN MUN-CHEK LAP KOK TUNNEL'],ATL:['機場（經大欖隧道）','AIRPORT VIA TAI LAM TUNNEL'],
 LRT:['九龍中（經獅子山隧道）','KOWLOON CENTRAL VIA LION ROCK TUNNEL'],SMT:['荃灣（經城門隧道）','TSUEN WAN VIA SHING MUN TUNNEL'],TCT:['九龍東（經大老山隧道）',"KOWLOON EAST VIA TATE'S CAIRN TUNNEL"],
 ATSCA:['機場（經八號幹線）','AIRPORT VIA ROUTE 8'],SSCPR:['上水（經青山公路）','SHEUNG SHUI VIA CASTLE PEAK ROAD'],SSYLH:['上水（經九號幹線）','SHEUNG SHUI VIA ROUTE 9'],TLH:['沙田（經吐露港公路）','SHA TIN VIA TOLO HIGHWAY'],TPR:['沙田（經大埔公路）','SHA TIN VIA TAI PO ROAD'],KTPR:['九龍（經大埔公路）','KOWLOON VIA TAI PO ROAD'],TWCP:['荃灣西（經青山公路）','TSUEN WAN WEST VIA CASTLE PEAK ROAD'],TWTM:['荃灣西（經屯門公路）','TSUEN WAN WEST VIA TUEN MUN ROAD'],CWBR:['九龍（經清水灣道）','KOWLOON VIA CLEAR WATER BAY ROAD'],MOS:['九龍（經二號幹線）','KOWLOON VIA ROUTE 2'],TKOLTT:['九龍（經將軍澳藍田隧道）','KOWLOON VIA TSEUNG KWAN O-LAM TIN TUNNEL'],TKOT:['九龍（經將軍澳隧道）','KOWLOON VIA TSEUNG KWAN O TUNNEL'],
 TKTL:['汀九（經大欖隧道）','TING KAU VIA TAI LAM TUNNEL'],TKTM:['汀九（經屯門公路）','TING KAU VIA TUEN MUN ROAD'],TSCA:['九龍西（經八號幹線）','KOWLOON WEST VIA ROUTE 8']
};
export function journeyDestination(code){return destinationLabels[code]?.[0]||null;}
export function journeyDestinationEnglish(code){return destinationLabels[code]?.[1]||null;}
const roads=[
    [/黃泥涌道|黄泥涌道/,'WONG NAI CHUNG ROAD'],[/興發街|兴发街/,'HING FAT STREET'],[/鴨脷洲橋道|鸭脷洲桥道/,'AP LEI CHAU BRIDGE ROAD'],[/渡船街/,'FERRY STREET'],[/加士居道/,'GASCOIGNE ROAD'],[/窩打老道|窝打老道/,'WATERLOO ROAD'],[/公主道/,'PRINCESS MARGARET ROAD'],[/啓福道|启福道/,'KAI FUK ROAD'],[/漆咸道北/,'CHATHAM ROAD NORTH'],[/西九龍公路|西九龙公路/,'WEST KOWLOON HIGHWAY'],[/啓祥道|启祥道/,'KAI CHEUNG ROAD'],[/洪天路/,'HUNG TIN ROAD'],[/朗天路/,'LONG TIN ROAD'],[/元朗公路/,'YUEN LONG HIGHWAY'],[/青沙公路/,'TSING SHA HIGHWAY'],[/福民路/,'FUK MAN ROAD'],[/寶順路|宝顺路/,'PO SHUN ROAD'],[/環保大道|环保大道/,'WAN PO ROAD'],[/寶康路|宝康路/,'PO HONG ROAD'],[/寶邑路|宝邑路/,'PO YAP ROAD'],[/翠嶺路|翠岭路/,'CHUI LING ROAD'],[/大老山隧道公路/,"TATE'S CAIRN HIGHWAY"],[/吐露港公路/,'TOLO HIGHWAY'],[/屯門公路|屯门公路/,'TUEN MUN ROAD'],
    [/告士打道/,'GLOUCESTER ROAD'],[/堅拿道|坚拿道/,'CANAL ROAD FLYOVER'],[/東區走廊|东区走廊/,'ISLAND EASTERN CORRIDOR'],[/淺水灣道|浅水湾道/,'REPULSE BAY ROAD'],[/黃竹坑道|黄竹坑道/,'WONG CHUK HANG ROAD'],[/大埔公路/,'TAI PO ROAD'],[/新田公路/,'SAN TIN HIGHWAY']
];
const destinations=[
    [/紅磡海底隧道|红磡海底隧道/,'CROSS-HARBOUR TUNNEL'],[/東區海底隧道|东区海底隧道/,'EASTERN HARBOUR CROSSING'],[/西區海底隧道|西区海底隧道/,'WESTERN HARBOUR CROSSING'],[/獅子山隧道|狮子山隧道/,'LION ROCK TUNNEL'],[/香港仔隧道/,'ABERDEEN TUNNEL'],[/機場|机场/,'AIRPORT'],[/灣仔|湾仔/,'WAN CHAI'],[/九龍|九龙/,'KOWLOON']
];
export function journeyMessage({name,direction,status,time,locationCode,destinationCode}){
    const rawCode=String(direction||'').match(/^往\s*([A-Z0-9]+)$/)?.[1];
    if(rawCode)direction=journeyDestination(rawCode)?'往'+journeyDestination(rawCode):'';
    // The journey feed reports slow traffic, not incident causes or severity.
    const congested=/擠塞|挤塞/.test(status),closed=/封閉|封闭/.test(status);
    const road=journeyLocationInfo[locationCode]?.english||roads.find(([pattern])=>pattern.test(name))?.[1];
    const destination=journeyDestinationEnglish(destinationCode)||Object.values(destinationLabels).find(([chinese])=>direction.includes(chinese))?.[1]||destinations.find(([pattern])=>pattern.test(direction))?.[1];
    const shortName=name.replace(/[（(].*?[）)]/g,'').trim();
    const duration=String(time||'').replace(/分鐘|分钟/g,'MINS').replace(/\s+/g,' ').trim();
    const traffic=(closed?'CLOSED':congested?'CONGESTED':'SLOW TRAFFIC')+(duration?': '+duration:'');
    const english=[road||'ROAD TRAFFIC',...(destination?['TO '+destination]:[]),traffic];
    const label=closed?'封閉':congested?'交通擠塞':'車多慢駛';
    return {english,chinese:[shortName,direction,label,time].filter(Boolean).join(' '),artwork:'/img/road-sign/traffic-queue.svg',artworkAlt:'車龍',artworkSingle:true,source:'traffic'};
}
