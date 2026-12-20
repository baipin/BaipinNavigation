const roads=[
    [/告士打道/,'GLOUCESTER ROAD'],[/堅拿道|坚拿道/,'CANAL ROAD FLYOVER'],[/東區走廊|东区走廊/,'ISLAND EASTERN CORRIDOR'],[/淺水灣道|浅水湾道/,'REPULSE BAY ROAD'],[/黃竹坑道|黄竹坑道/,'WONG CHUK HANG ROAD'],[/大埔公路/,'TAI PO ROAD'],[/新田公路/,'SAN TIN HIGHWAY']
];
const destinations=[
    [/紅磡海底隧道|红磡海底隧道/,'CROSS-HARBOUR TUNNEL'],[/東區海底隧道|东区海底隧道/,'EASTERN HARBOUR CROSSING'],[/西區海底隧道|西区海底隧道/,'WESTERN HARBOUR CROSSING'],[/獅子山隧道|狮子山隧道/,'LION ROCK TUNNEL'],[/香港仔隧道/,'ABERDEEN TUNNEL'],[/機場|机场/,'AIRPORT'],[/灣仔|湾仔/,'WAN CHAI'],[/九龍|九龙/,'KOWLOON']
];
export function journeyMessage({name,direction,status,time},simple=false){
    // The journey feed reports slow traffic, not incident causes or severity.
    const congested=/擠塞|挤塞/.test(status);
    const road=roads.find(([pattern])=>pattern.test(name))?.[1];
    const destination=destinations.find(([pattern])=>pattern.test(direction))?.[1];
    const shortName=name.replace(/[（(].*?[）)]/g,'').trim();
    const duration=String(time||'').replace(/分鐘|分钟/g,'MINS').replace(/\s+/g,' ').trim();
    const traffic=(congested?'CONGESTED':'SLOW TRAFFIC')+(duration?': '+duration:'');
    const english=[road||'ROAD TRAFFIC',...(destination?['TO '+destination]:[]),traffic];
    const label=congested?(simple?'交通挤塞':'交通擠塞'):(simple?'车多慢驶':'車多慢駛');
    return {english,chinese:[shortName,direction,label,time].filter(Boolean).join(' '),artwork:'/img/road-sign/traffic-queue.svg',artworkAlt:'車龍',artworkSingle:true,source:'traffic'};
}
