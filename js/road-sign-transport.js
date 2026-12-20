// Read actual states rendered by the existing official-data widgets. Do not
// interpret unavailable data or MTR non-service hours as a service incident.
export function transportMessages(root=document){
    const text=node=>node?.textContent?.replace(/\s+/g,' ').trim()||'';
    const messages=[];
    for(const row of root.querySelectorAll('#city-journey-grid .city-journey-card.slow,#city-journey-grid .city-journey-card.amber')){
        messages.push({english:['TRAFFIC ADVISORY'],chinese:[text(row.querySelector('.city-journey-name')),text(row.querySelector('.city-journey-direction')),text(row.querySelector('.city-journey-status')),text(row.querySelector('.city-journey-value'))].filter(Boolean).join(' · '),symbol:'traffic',source:'traffic'});
    }
    for(const row of root.querySelectorAll('#city-rails .city-rail')){
        const status=row.querySelector('.city-rail-status');
        if(!status?.matches('.warn,.danger'))continue;
        const name=row.querySelector('.city-rail-name');
        const title=[...(name?.childNodes||[])].filter(node=>node.nodeType===3).map(node=>node.textContent).join('').trim();
        messages.push({english:['MTR SERVICE ALERT'],chinese:[title,status.getAttribute('aria-label')||text(status),text(row.querySelector('.city-rail-detail'))].filter(Boolean).join(' · '),symbol:'train',source:'mtr'});
    }
    for(const row of root.querySelectorAll('#city-boundary .city-boundary-row')){
        const states=[...row.querySelectorAll('.city-boundary-state')].filter(state=>!state.classList.contains('normal'));
        if(!states.length)continue;
        messages.push({english:['BOUNDARY CROSSING'],chinese:[text(row.querySelector('.city-boundary-name')),...states.map(text)].join(' · '),symbol:'directions_walk',source:'boundary'});
    }
    return messages;
}
