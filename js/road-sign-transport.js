import {tunnelMessage,journeySignMessages} from './journey-data.js?v=3';
// Read actual states rendered by the existing official-data widgets. Do not
// interpret unavailable data or MTR non-service hours as a service incident.
import {journeyMessage} from './road-sign-journeys.js?v=8';
export function transportMessages(root=document){
    const text=node=>(node?.dataset?.signText||node?.textContent)?.replace(/\s+/g,' ').trim()||'';
    const messages=[];
    const stored=[...root.querySelectorAll('[data-journey-route]')];
    const rows=stored.flatMap(node=>{try{return [JSON.parse(node.dataset.journeyRoute)];}catch{return [];}});
    messages.push(...journeySignMessages(rows));
    if(!stored.length)
    for(const row of root.querySelectorAll('#city-journey-grid .city-journey-card.slow,#city-journey-grid .city-journey-card.amber,#city-journey-grid .city-journey-card.congested,#city-journey-grid .city-journey-card.closed')){
        messages.push(journeyMessage({name:text(row.querySelector('.city-journey-name')),direction:text(row.querySelector('.city-journey-direction')),status:text(row.querySelector('.city-journey-status')),time:text(row.querySelector('.city-journey-value'))}));
    }
    for(const node of root.querySelectorAll('[data-tunnel-message]')){try{const row=JSON.parse(node.dataset.tunnelMessage);if(['amber','congested'].includes(row.state)&&Date.now()-row.at<15*60000)messages.push(tunnelMessage(row));}catch{}}
    for(const row of root.querySelectorAll('#city-rails .city-rail')){
        const status=row.querySelector('.city-rail-status');
        if(!status?.matches('.warn,.danger'))continue;
        const name=row.querySelector('.city-rail-name');
        const title=[...(name?.childNodes||[])].filter(node=>node.nodeType===3).map(node=>node.textContent).join('').trim();
        messages.push({english:['MTR SERVICE ALERT'],chinese:[title,status.getAttribute('aria-label')||text(status),text(row.querySelector('.city-rail-detail'))].filter(Boolean).join(' · '),symbol:'train',source:'mtr'});
    }
    const englishNames={'沙頭角':'Sha Tau Kok','沙头角':'Sha Tau Kok','皇崗':'Lok Ma Chau','皇岗':'Lok Ma Chau','香園圍':'Heung Yuen Wai','香园围':'Heung Yuen Wai','港珠澳大橋':'Hong Kong-Zhuhai-Macao Bridge','港珠澳大桥':'Hong Kong-Zhuhai-Macao Bridge','落馬洲支線':'Lok Ma Chau Spur Line','落马洲支线':'Lok Ma Chau Spur Line','羅湖':'Lo Wu','罗湖':'Lo Wu','文錦渡':'Man Kam To','文锦渡':'Man Kam To','深圳灣':'Shenzhen Bay','深圳湾':'Shenzhen Bay'};
    for(const row of root.querySelectorAll('#city-boundary .city-boundary-row')){
        const allStates=[...row.querySelectorAll('.city-boundary-state')];
        const name=text(row.querySelector('.city-boundary-name'));
        const states=[...row.querySelectorAll('.city-boundary-state')].filter(state=>state.classList.contains('busy')||state.classList.contains('very-busy'));
        if(!states.length)continue;
        for(const state of states){
            const value=text(state),english=/非服務時間|非服务时间/.test(value)?'OUTSIDE SERVICE HOURS':/維護|维护/.test(value)?'SYSTEM MAINTENANCE':/非常繁忙/.test(value)?'VERY BUSY':'BUSY';
            messages.push({english:[englishNames[name]||name,english],chinese:[name,...new Set([value])].join('口岸 · '),symbol:'directions_walk',source:'boundary'});
        }
    }
    return messages;
}
