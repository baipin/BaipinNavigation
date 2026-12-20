import {journeyRows,stateLabels} from './journey-data.js?v=3';
// Supply the existing sign collectors with the same state markup as the home
// widgets. The LED, message selection, artwork and fullscreen implementation
// are all owned by road-sign.js, rather than duplicated on this page.
window.naviWidgets={enabled:()=>true};
await import('./road-sign.js?v=tunnel-speed-v35');
const add=(parent,tag,cls,value)=>{const node=document.createElement(tag);node.className=cls;node.textContent=value||'';parent.append(node);return node;};
let pending=false;
async function refresh(){
    if(pending||document.hidden)return;pending=true;
    try{
        const r=await fetch('/api/sync?content=road-sign-data&view=sign',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('data');const data=await r.json();
        const journeys=document.getElementById('city-journey-grid');journeys.replaceChildren();
        for(const item of journeyRows(data.journeys)){
            if(!['slow','amber','congested','closed'].includes(item.state))continue;
            const row=add(journeys,'div','city-journey-card '+item.state);row.dataset.journeyRoute=JSON.stringify(item);
            add(row,'div','city-journey-name',item.name);add(row,'div','city-journey-direction','往'+item.destination);add(row,'div','city-journey-status',stateLabels[item.state]);add(row,'div','city-journey-value',item.minutes===null?'':item.minutes+' 分鐘');
        }
        const tunnelHost=document.getElementById('city-tunnel-grid');tunnelHost.replaceChildren();
        for(const item of data.tunnels||[]){const row=add(tunnelHost,'div','',item.name+' '+item.direction);row.dataset.tunnelMessage=JSON.stringify(item);}
        const rails=document.getElementById('city-rails');rails.replaceChildren();
        const lineNames={AEL:'機場快綫',TCL:'東涌綫',TKL:'將軍澳綫',TML:'屯馬綫',TWL:'荃灣綫',KTL:'觀塘綫',ISL:'港島綫',EAL:'東鐵綫',SIL:'南港島綫',DRL:'迪士尼綫'};
        for(const [code,line] of Object.entries(data.mtr?.lines||{})){if(!['red','yellow','pink','typhoon'].includes(line.status))continue;const row=add(rails,'div','city-rail');add(row,'span','city-rail-name',lineNames[code]||code);const status=add(row,'span','city-rail-status warn',line.status==='red'?'服務受阻':'服務延誤或受阻');status.setAttribute('aria-label',status.textContent);add(row,'small','city-rail-detail',(line.messages||[]).map(m=>[m.title,m.cause].filter(Boolean).join('：')).join('；'));}
        const boundary=document.getElementById('city-boundary');boundary.replaceChildren();
        const points={HGP:'皇崗',HYW:'香園圍',HZM:'港珠澳大橋',LSC:'落馬洲支線',LWS:'羅湖',MKT:'文錦渡',SBC:'深圳灣',STK:'沙頭角'};
        for(const [code,name] of Object.entries(points)){const row=add(boundary,'div','city-boundary-row');add(row,'div','city-boundary-name',name);for(const [audience,label] of [['resident','居民'],['visitor','訪客']])for(const [key,direction] of [['arrQueue','入境'],['depQueue','出境']]){const value=Number(data[audience]?.[code]?.[key]);if(![0,1,2,4,99].includes(value))continue;add(row,'span','city-boundary-state '+(value===0?'normal':value===1?'busy':value===2?'very-busy':'maintenance'),label+direction+'：'+({0:'正常',1:'繁忙',2:'非常繁忙',4:'系統維護中',99:'非服務時間'})[value]);}}
        const holidays=document.getElementById('city-holidays');holidays.replaceChildren();
        for(const event of data.holidays?.vcalendar?.[0]?.vevent||[]){const raw=String(Array.isArray(event.dtstart)?event.dtstart[0]:event.dtstart).replace(/[^0-9]/g,'').slice(0,8);if(raw.length!==8)continue;const row=add(holidays,'div','city-mini-row');add(row,'strong','',event.summary);add(row,'span','city-chip',raw.slice(4,6)+'/'+raw.slice(6,8));}
    }catch{ /* Independent weather updates remain available during feed outages. */ }
    finally{pending=false;}
}
void refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
