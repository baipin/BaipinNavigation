(() => {
    let data=null,pending=null,lastFetch=0;
    const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    function render(){
        const sc=document.documentElement.lang==='zh-CN';
        const valid=data?.date===today();
        for(const container of document.querySelectorAll('[data-weather-extremes]')){
            container.replaceChildren();
            const caption=document.createElement('span');caption.className='weather-extremes-caption';caption.textContent=sc?'今日气温预测':'今日氣溫預測';container.append(caption);
            for(const [key,icon,label] of [['low','arrow_downward','最低'],['high','arrow_upward','最高']]){
                const item=document.createElement('span');item.className='weather-extreme weather-extreme-'+key;
                const symbol=document.createElement('span');symbol.className='material-icons';symbol.setAttribute('aria-hidden','true');symbol.textContent=icon;
                const value=document.createElement('span');value.textContent=label+' '+(valid?data[key]:'--')+'°C';item.append(symbol,value);container.append(item);
            }
            container.title=valid?(sc?'香港天文台预测 · 更新 ':'香港天文台預測 · 更新 ')+(data.updatedAt?.slice(11,16)||'--')+' UTC+8':(sc?'香港天文台今日预测暂不可用':'香港天文台今日預測暫不可用');
        }
    }
    async function refresh(){
        if(pending)return pending;
        if(Date.now()-lastFetch<120000){render();return;}
        lastFetch=Date.now();
        pending=(async()=>{
            try{const response=await fetch('/api/sync?content=weather-extremes',{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('weather');data=await response.json();}
            catch{data=null;}
            finally{pending=null;render();}
        })();return pending;
    }
    window.naviWeatherExtremes={mount(container){container.setAttribute('data-weather-extremes','');container.classList.add('weather-extremes');render();void refresh();}};
    render();void refresh();
    setInterval(()=>{if(!document.hidden)void refresh();},300000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
    new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
