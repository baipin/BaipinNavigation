(() => {
    let data=null,pending=null,lastFetch=0,lastDate="";
    const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    function render(){
        const sc=document.documentElement.lang==='zh-CN';
        const valid=data?.date===today()&&Number.isFinite(data.high)&&Number.isFinite(data.low);
        for(const container of document.querySelectorAll('[data-weather-extremes]')){
            container.replaceChildren();
            for(const [key,icon,label] of [['low','arrow_downward','最低'],['high','arrow_upward','最高']]){
                const item=document.createElement('span');item.className='weather-extreme weather-extreme-'+key;
                const symbol=document.createElement('span');symbol.className='material-icons';symbol.setAttribute('aria-hidden','true');symbol.textContent=icon;
                const value=document.createElement('span');value.textContent=(valid?data[key]:'--')+'°C';item.setAttribute('aria-label',label+' '+value.textContent);item.append(symbol,value);container.append(item);
            }
            container.title=valid?(sc?'香港天文台 · 更新 ':'香港天文台 · 更新 ')+(data.updatedAt?.slice(11,16)||'--')+' UTC+8':(sc?'香港天文台今日气温暂不可用':'香港天文台今日氣溫暫不可用');
        }
    }
    async function refresh(){
        const date=today();
        if(date!==lastDate)render();
        if(pending)return pending;
        if(date===lastDate&&Date.now()-lastFetch<120000){render();return;}
        lastDate=date;lastFetch=Date.now();
        pending=(async()=>{
            try{const response=await fetch('/api/sync?content=weather-extremes&date='+date,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('weather');data=await response.json();}
            catch{if(data?.date!==today())data=null;}
            finally{pending=null;render();}
        })();return pending;
    }
    window.naviWeatherExtremes={mount(container){container.setAttribute('data-weather-extremes','');container.classList.add('weather-extremes');render();void refresh();}};
    render();void refresh();
    setInterval(()=>{if(!document.hidden&&(lastDate!==today()||Date.now()-lastFetch>=300000))void refresh();},30000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
    new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
