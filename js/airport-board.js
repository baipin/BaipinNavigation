/* One board renderer shared by home, dialog and the airport page. */
window.naviInstallAirportBoard = function({language,escapeHtml}){
    const cityCurrentLanguage=language,cityEsc=escapeHtml;
    let updateCityFlights,busy=false,cached=null,flightDetails=new Map(),flightDetailSequence=0;
    const flightDialog=document.createElement('mdui-dialog');flightDialog.id='airport-flight-detail-dialog';flightDialog.setAttribute('close-on-overlay-click','');flightDialog.setAttribute('close-on-esc','');flightDialog.innerHTML='<div class="airport-flight-detail-head" slot="headline"><span data-flight-detail-title>航班详情</span><mdui-button-icon icon="close" data-flight-detail-close aria-label="关闭"></mdui-button-icon></div><div class="airport-flight-detail-content" data-flight-detail-content></div>';document.body.append(flightDialog);
    const local=(sc,tc)=>cityCurrentLanguage()==='sc'?sc:tc;
    function showFlightDetail(id){
        const row=flightDetails.get(id);if(!row)return;const sc=cityCurrentLanguage()==='sc';
        flightDialog.querySelector('[data-flight-detail-title]').textContent=local('航班详情','航班詳情');
        flightDialog.querySelector('[data-flight-detail-close]').setAttribute('aria-label',local('关闭','關閉'));
        const label=(sc?['方向','航班号','日期','时间','目的地／出发地','最新状态','客运大楼','登机闸口／停机位','航空公司']:['方向','航班號','日期','時間','目的地／出發地','最新狀態','客運大樓','登機閘口／停機位','航空公司']);
        const values=[row.departure?(sc?'离港':'離港'):(sc?'抵达':'抵達'),row.no,row.date,row.time,row.place,row.status,row.terminal,row.gate||row.stand||row.hall||local('待定','待定'),row.type];
        const content=flightDialog.querySelector('[data-flight-detail-content]');content.replaceChildren();const hero=document.createElement('div');hero.className='airport-flight-detail-hero';const route=document.createElement('span');route.textContent=(row.departure?(sc?'離港':'離港'):(sc?'抵達':'抵達'))+'  ·  '+(row.no||'--');const time=document.createElement('strong');time.textContent=row.time||'--';hero.append(route,time);content.append(hero,...label.slice(1).map((name,i)=>{const item=document.createElement('div');item.className='airport-flight-detail-item';const key=document.createElement('span');key.textContent=label[i+1];const value=document.createElement('strong');value.textContent=values[i+1]||'--';item.append(key,value);return item;}));flightDialog.open=true;
    }
    flightDialog.addEventListener('click',event=>{if(event.target.closest('[data-flight-detail-close]'))flightDialog.open=false;});
    document.addEventListener('click',event=>{const row=event.target.closest('[data-flight-detail]');if(row)showFlightDetail(row.dataset.flightDetail);});document.addEventListener('keydown',event=>{const row=event.target.closest('[data-flight-detail]');if(row&&(event.key==='Enter'||event.key===' ')){event.preventDefault();showFlightDetail(row.dataset.flightDetail);}});
    const cityOfficialFlightsFetch=async()=>{
        if(cached&&Date.now()-cached.fetchedAt<20000)return cached;
        const response=await fetch('/api/sync?content=airport-flights&_='+Date.now(),{cache:'no-store'});
        if(!response.ok)throw Error('Airport API unavailable');cached=await response.json();return cached;
    };
        const cityAirportNames={
            NRT:['东京成田','東京成田'],HND:['东京羽田','東京羽田'],KIX:['大阪关西','大阪關西'],NGO:['名古屋','名古屋'],FUK:['福冈','福岡'],CTS:['札幌','札幌'],OKA:['冲绳','沖繩'],ICN:['首尔仁川','首爾仁川'],GMP:['首尔金浦','首爾金浦'],PUS:['釜山','釜山'],TPE:['台北桃园','台北桃園'],TSA:['台北松山','台北松山'],KHH:['高雄','高雄'],RMQ:['台中','台中'],PEK:['北京首都','北京首都'],PKX:['北京大兴','北京大興'],PVG:['上海浦东','上海浦東'],SHA:['上海虹桥','上海虹橋'],CAN:['广州','廣州'],SZX:['深圳','深圳'],CTU:['成都双流','成都雙流'],TFU:['成都天府','成都天府'],CKG:['重庆','重慶'],HGH:['杭州','杭州'],XMN:['厦门','廈門'],FOC:['福州','福州'],NKG:['南京','南京'],WUH:['武汉','武漢'],XIY:['西安','西安'],TAO:['青岛','青島'],KMG:['昆明','昆明'],HAK:['海口','海口'],SYX:['三亚','三亞'],TSN:['天津','天津'],DLC:['大连','大連'],SIN:['新加坡','新加坡'],BKK:['曼谷素万那普','曼谷素萬那普'],DMK:['曼谷廊曼','曼谷廊曼'],HKT:['布吉','布吉'],CNX:['清迈','清邁'],MNL:['马尼拉','馬尼拉'],CEB:['宿务','宿霧'],KUL:['吉隆坡','吉隆坡'],PEN:['槟城','檳城'],BKI:['亚庇','亞庇'],SGN:['胡志明市','胡志明市'],HAN:['河内','河內'],DAD:['岘港','峴港'],CGK:['雅加达','雅加達'],DPS:['巴厘岛','峇里島'],SUB:['泗水','泗水'],DEL:['德里','德里'],BOM:['孟买','孟買'],BLR:['班加罗尔','班加羅爾'],DAC:['达卡','達卡'],CMB:['科伦坡','科倫坡'],KTM:['加德满都','加德滿都'],DXB:['迪拜','杜拜'],DOH:['多哈','多哈'],AUH:['阿布扎比','阿布扎比'],IST:['伊斯坦布尔','伊斯坦堡'],ADD:['亚的斯亚贝巴','亞的斯亞貝巴'],JNB:['约翰内斯堡','約翰內斯堡'],LHR:['伦敦希思罗','倫敦希思羅'],LGW:['伦敦盖特威克','倫敦蓋特威克'],CDG:['巴黎戴高乐','巴黎戴高樂'],FRA:['法兰克福','法蘭克福'],AMS:['阿姆斯特丹','阿姆斯特丹'],ZRH:['苏黎世','蘇黎世'],MUC:['慕尼黑','慕尼黑'],FCO:['罗马','羅馬'],MAD:['马德里','馬德里'],HEL:['赫尔辛基','赫爾辛基'],JFK:['纽约肯尼迪','紐約甘迺迪'],EWR:['纽约纽瓦克','紐約紐瓦克'],LAX:['洛杉矶','洛杉磯'],SFO:['旧金山','三藩市'],ORD:['芝加哥','芝加哥'],BOS:['波士顿','波士頓'],DFW:['达拉斯','達拉斯'],SEA:['西雅图','西雅圖'],YVR:['温哥华','溫哥華'],YYZ:['多伦多','多倫多'],SYD:['悉尼','悉尼'],MEL:['墨尔本','墨爾本'],BNE:['布里斯班','布里斯本'],PER:['珀斯','珀斯'],AKL:['奥克兰','奧克蘭']
        };
        const cityAirportPlace=(code,sc)=>cityAirportNames[code]?cityAirportNames[code][sc?0:1]+' '+code:code;
        let cityFlightMeasureFrame=0;
        const cityFlightVisibleRows=new Set();
        const cityFlightRowObserver=new IntersectionObserver(entries=>{
            for(const entry of entries){entry.target.classList.toggle('flight-row-visible',entry.isIntersecting);if(entry.isIntersecting)cityFlightVisibleRows.add(entry.target);else cityFlightVisibleRows.delete(entry.target);}
            cityMeasureFlightMarquees();
        },{threshold:0,rootMargin:'24px'});
        const cityObserveFlightRows=()=>{
            cityFlightRowObserver.disconnect();cityFlightVisibleRows.clear();
            document.querySelectorAll('#city-flights [data-flight-time],#city-flights-dialog [data-flight-time]').forEach(row=>{row.classList.remove('flight-row-visible');cityFlightRowObserver.observe(row);});
        };
        const cityMeasureFlightMarquees=()=>{
            if(cityFlightMeasureFrame)return;
            cityFlightMeasureFrame=requestAnimationFrame(()=>{
                cityFlightMeasureFrame=0;
                const reads=[];
                for(const row of cityFlightVisibleRows){
                    if(!row.isConnected)continue;
                    if(cityFlightDialog.open&&cityFlightCard.contains(row))continue;
                    for(const cell of row.querySelectorAll('.city-flight-codes.is-marquee,.city-flight-scroll')){
                        const group=cell.querySelector('.city-flight-code-group');if(!group)continue;
                        reads.push({cell,width:group.getBoundingClientRect().width,available:cell.clientWidth});
                    }
                }
                for(const {cell,width,available} of reads){
                    if(cell.classList.contains('city-flight-scroll'))cell.classList.toggle('is-marquee',width-18>available);
                    const duration=(width/30)+'s';if(cell.style.getPropertyValue('--flight-code-duration')!==duration)cell.style.setProperty('--flight-code-duration',duration);
                }
            });
        };
        const cityFlightCard=document.getElementById('city-flights');
        const cityFlightExpand=document.getElementById('city-flights-expand');
        const cityFlightDialog=document.createElement('mdui-dialog');
        cityFlightDialog.id='city-flights-dialog';cityFlightDialog.setAttribute('close-on-overlay-click','');cityFlightDialog.setAttribute('close-on-esc','');
        const cityFlightDialogCard=document.createElement('article');cityFlightDialogCard.className='city-card city-flight-dialog-card';cityFlightDialog.append(cityFlightDialogCard);document.body.append(cityFlightDialog);
        function cityFlightExpandLabel(){
            const sc=cityCurrentLanguage()==='sc';
            cityFlightExpand.setAttribute('aria-expanded',String(cityFlightDialog.open));
            cityFlightDialog.setAttribute('aria-label',sc?'香港机场航班':'香港機場航班');
        }
        let cityFlightDataRevision=0,cityFlightDialogRevision=-1;
        function citySyncExpandedFlights(){
            if(!cityFlightDialog.open||cityFlightDialogRevision===cityFlightDataRevision)return;
            cityFlightDialogRevision=cityFlightDataRevision;
            const positions=[...cityFlightDialogCard.querySelectorAll('.city-flight-list')].map(list=>list.scrollTop);
            const fragment=document.createDocumentFragment();
            for(const child of cityFlightCard.children)fragment.append(child.cloneNode(true));
            cityFlightDialogCard.replaceChildren(fragment);
            cityFlightDialogCard.querySelectorAll('[id]').forEach(node=>{node.dataset.flightControl=node.id;node.removeAttribute('id');});
            const close=cityFlightDialogCard.querySelector('[data-flight-control="city-flights-expand"]');
            close.classList.add('city-flight-close');close.icon='close';close.setAttribute('aria-label',cityCurrentLanguage()==='sc'?'关闭航班表':'關閉航班表');close.title=close.getAttribute('aria-label');
            cityFlightDialogCard.querySelectorAll('.city-flight-list').forEach((list,i)=>{list.scrollTop=positions[i]??cityFlightCard.querySelectorAll('.city-flight-list')[i]?.scrollTop??0;});
            cityObserveFlightRows();
        }
        cityFlightExpand.addEventListener('click',()=>{cityFlightDialog.open=true;cityFlightCard.classList.add('flight-board-paused');citySyncExpandedFlights();cityFlightExpandLabel();});
        cityFlightDialogCard.addEventListener('click',event=>{
            const control=event.target.closest('[data-flight-control]');
            if(control?.dataset.flightControl==='city-flights-expand')cityFlightDialog.open=false;
            if(control?.dataset.flightControl==='city-flights-refresh')document.getElementById('city-flights-refresh').click();
        });
        cityFlightDialog.addEventListener('closed',()=>{cityFlightCard.classList.remove('flight-board-paused');cityFlightVisibleRows.forEach(row=>{if(cityFlightDialogCard.contains(row))cityFlightVisibleRows.delete(row);});cityFlightExpandLabel();cityFlightExpand.focus({preventScroll:true});cityObserveFlightRows();});
        cityFlightDialog.addEventListener('opened',()=>requestAnimationFrame(cityMeasureFlightMarquees));

        new MutationObserver(cityFlightExpandLabel).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
        cityFlightExpandLabel();
        const cityFlightMarqueeResize=new ResizeObserver(cityMeasureFlightMarquees);
        cityFlightMarqueeResize.observe(document.getElementById('city-flights'));
        const cityPrepareFlightColumns = () => {
            const oldList = document.getElementById('city-flight-list');
            if (!oldList || document.getElementById('city-flight-arrivals-list')) return;
            const columns = document.createElement('div');
            columns.className = 'city-flight-columns';
            columns.innerHTML = `
                <div class="city-flight-column">
                    <div class="city-flight-column-title">抵達 ARRIVALS</div>
                    <div class="city-flight-list" id="city-flight-arrivals-list"></div>
                </div>
                <div class="city-flight-column">
                    <div class="city-flight-column-title">出發 DEPARTURES</div>
                    <div class="city-flight-list" id="city-flight-departures-list"></div>
                </div>`;
            oldList.replaceWith(columns);
        };
        updateCityFlights = async function() {
            if(busy)return;busy=true;
            cityPrepareFlightColumns();
            const arrivalsList = document.getElementById('city-flight-arrivals-list');
            const departuresList = document.getElementById('city-flight-departures-list');
            if (!arrivalsList || !departuresList){busy=false;return;}
            try {
                const data = await cityOfficialFlightsFetch();
                const arrivals = data.arrivals || [];
                const departures = data.departures || [];
                const sc=cityCurrentLanguage()==='sc';
                const heading=departure=>`<div class="city-flight-row city-flight-table-head"><span>原定</span><span>航班</span><span>${departure?'目的地':sc?'出发地':'出發地'}</span><span>${sc?'最新状态':'最新狀態'}</span></div>`;
                const scrollText=(text,cls='')=>`<span class="city-flight-scroll ${cls}" title="${cityEsc(text)}"><span class="city-flight-code-track"><span class="city-flight-code-group">${cityEsc(text)}</span><span class="city-flight-code-group" aria-hidden="true">${cityEsc(text)}</span></span></span>`;
                const renderFlight = (row,departure=false) => {
                    const detailId=String(++flightDetailSequence);flightDetails.set(detailId,{...row,departure});
                    const codes=String(row.no||'--').split(/\s*\/\s*/);
                    const shared=codes.slice(1);
                    const codeGroup=shared.map(code=>`<b>${cityEsc(code)}</b>`).join('');
                    const location=String(row.place||'--').split(/\s*\/\s*/).map(code=>cityAirportPlace(code,sc)).join(' / ');
                    const {text:status,state}=window.naviFlightStatus(row.status,sc);
                    const latest=[status,row.terminal, row.gate?(departure?(sc?'登机闸口 ':'登機閘口 '):(sc?'停机位 ':'停機位 '))+row.gate:departure?(sc?'登机闸口待定':'登機閘口待定'):row.hall?(sc?'接机大堂 ':'接機大堂 ')+row.hall:''].filter(Boolean).join('  ');
                    const primary=`<span class="city-flight-codes" title="${cityEsc(codes[0])}"><b>${cityEsc(codes[0])}</b></span>`;
                    const codeshare=shared.length?`<span class="city-flight-codes city-flight-codeshare ${shared.length>1?'is-marquee':''}" aria-label="${cityEsc(shared.join(' / '))}" title="${cityEsc(shared.join(' / '))}"><span class="city-flight-code-track"><span class="city-flight-code-group">${codeGroup}</span>${shared.length>1?`<span class="city-flight-code-group" aria-hidden="true">${codeGroup}</span>`:''}</span></span>`:'';
                    return `<div tabindex="0" role="button" data-flight-detail="${detailId}" data-flight-time="${Number(row.effectiveAt)||0}" class="city-flight-row ${shared.length?'has-codeshare':''}" data-flight-state="${state}"><strong title="${sc?'原定时间':'原定時間'}">${Number(row.effectiveAt)>=Date.parse(data.date+'T00:00:00+08:00')+86400000?`<small class="city-flight-day">翌日</small>`:''}${cityEsc(row.time||'--')}</strong>${primary}${scrollText(location,'city-flight-place')}<span class="city-flight-latest">${scrollText(latest)}</span>${codeshare}</div>`;
                };
                const savedPositions=[arrivalsList,departuresList].map(list=>({initialized:list.dataset.flightInitialized==='true',top:list.scrollTop}));
                arrivalsList.innerHTML = heading(false)+(arrivals.length ? arrivals.map(row=>renderFlight(row)).join('') : '<div class="city-card-caption">暫無抵達航班</div>');
                departuresList.innerHTML = heading(true)+(departures.length ? departures.map(row=>renderFlight(row,true)).join('') : '<div class="city-card-caption">暫無出發航班</div>');
                [arrivalsList,departuresList].forEach((list,i)=>{
                    if(savedPositions[i].initialized)list.scrollTop=savedPositions[i].top;
                    else {
                        const near=[...list.querySelectorAll('[data-flight-time]')].find(row=>Number(row.dataset.flightTime)>=Date.now()-30*60000);
                        if(near){const header=list.querySelector('.city-flight-table-head');list.scrollTop=Math.max(0,near.getBoundingClientRect().top-list.getBoundingClientRect().top-(header?.offsetHeight||0));}
                        list.dataset.flightInitialized='true';
                    }
                });
                requestAnimationFrame(cityMeasureFlightMarquees);
                const stamp=new Date(data.updatedAt||data.fetchedAt).toLocaleString(sc?'zh-CN':'zh-HK',{timeZone:'Asia/Hong_Kong',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
                document.getElementById('city-flight-note').textContent = (sc?'香港国际机场 · 来源更新 ':'香港國際機場 · 來源更新 ')+stamp+(data.includesTomorrow?(data.tomorrowAvailable?(sc?' · 含翌日航班':' · 含翌日航班'):(sc?' · 翌日资料暂不可用':' · 翌日資料暫不可用')):'');
                cityFlightDataRevision++;citySyncExpandedFlights();cityObserveFlightRows();
            } catch (error) {
                arrivalsList.innerHTML = '<div class="city-card-caption">航班資料暫時不可用</div>';
                departuresList.innerHTML = '<div class="city-card-caption">航班資料暫時不可用</div>';
                document.getElementById('city-flight-note').textContent = '航班資料暫時不可用';
                cityFlightDataRevision++;citySyncExpandedFlights();cityObserveFlightRows();
            }finally{busy=false;}
        };

    document.getElementById('city-flights-refresh').addEventListener('click',()=>{cached=null;void updateCityFlights();});
    new MutationObserver(()=>{cityFlightDataRevision++;void updateCityFlights();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    return updateCityFlights;
};
