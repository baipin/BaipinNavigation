(() => {
    const section=document.getElementById('epg-section');
    if(!section)return;
    const strings={
        sc:{title:'节目表',caption:'香港频道 · 香港时间',today:'今天',tv:'香港电视节目',radio:'香港电台节目',nowFree:'now免费频道',myTvFree:'MyTV SUPER 免费频道',all:'全部',source:'电视节目取自公开节目表；港台及新城节目取自官方时刻表。广播频道名称链接至百品电台。',unavailable:'暂未接入可读取的节目表',empty:'这段时间没有节目资料',loading:'正在载入节目表…',failed:'暂时无法读取节目表',retry:'重试',updated:'更新',rthkTv:'港台电视',rthkRadio:'香港电台',cr:'商业电台',watch:'观看直播',addCalendar:'加入日历',currentProgram:'正在播放',scheduledProgram:'节目时段'},
        tc:{title:'節目表',caption:'香港頻道 · 香港時間',today:'今天',tv:'香港電視節目',radio:'香港電台節目',nowFree:'now免費頻道',myTvFree:'MyTV SUPER 免費頻道',all:'全部',source:'電視節目取自公開節目表；港台及新城節目取自官方時刻表。廣播頻道名稱連結至百品電台。',unavailable:'暫未接入可讀取的節目表',empty:'這段時間沒有節目資料',loading:'正在載入節目表…',failed:'暫時無法讀取節目表',retry:'重試',updated:'更新',rthkTv:'港台電視',rthkRadio:'香港電台',cr:'商業電台',watch:'觀看直播',addCalendar:'加入日曆',currentProgram:'正在播放',scheduledProgram:'節目時段'}
    };
    const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const language=()=>document.documentElement.lang==='zh-CN'?'sc':'tc';
    const hkMinute=()=>{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());return Number(parts.find(item=>item.type==='hour')?.value)*60+Number(parts.find(item=>item.type==='minute')?.value);};
    const localTime=value=>{try{return new Intl.DateTimeFormat(language()==='sc'?'zh-CN':'zh-HK',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value));}catch{return '--:--';}};
    const fmtAxis=minute=>{const absolute=((minute%1440)+1440)%1440,hour=Math.floor(absolute/60),min=absolute%60,ampm=hour<12?'AM':'PM',display=(hour%12)||12;return `${display}:${String(min).padStart(2,'0')} ${ampm}`;};
    const fmtProgramTime=value=>{const match=String(value||'').match(/^(\d{2}):(\d{2})$/);if(!match)return value||'';const hour=Number(match[1]),minute=Number(match[2]);return `${String(hour%12||12).padStart(2,'0')}:${String(minute).padStart(2,'0')}${hour<12?'AM':'PM'}`;};
    const nowStart=()=>Math.floor(hkMinute()/30)*30;
    let payload=null,loading=false,lastError=false,sectionVisible=false;
    const groups={
        '香港電台':['香港電台','香港电台'],
        '新城':['新城'],
        '商業電台':['商業電台','商业电台']
    };
    function matchesFilter(row,value){
        if(value==='all')return true;
        if(row.group==='now免費'||row.group==='now免费')return value==='Now';
        if(row.group==='MyTV SUPER')return value==='TVB';
        if(groups[value])return groups[value].includes(row.group)||groups[value].includes(row.groupSc);
        return row.group===value;
    }
    function timeRange(label){
        const match=String(label||'').match(/^(\d{2}):(\d{2})$/);
        return match?Number(match[1])*60+Number(match[2]):NaN;
    }
    function timelineMarkup(kind,rows,startMinute){
        const text=strings[language()],start=Math.floor(startMinute/30)*30,periods=Array.from({length:12},(_,index)=>start+index*30);
        const axis=`<div class="epg-time-head"><div class="epg-time-label">${esc(text.today)}</div><div class="epg-time-axis">${periods.map((minute,index)=>`<span class="epg-time-slot ${index===0?'is-current':''}">${esc(fmtAxis(minute))}</span>`).join('')}</div></div>`;
        const rowMarkup=rows.map(row=>{
            const name=language()==='sc'?(row.nameSc||row.name):row.name;
            const number=language()==='sc'?(row.numberSc||row.number):row.number;
            const programList=(row.schedule||[]).map(item=>{
                let from=Number.isFinite(item.startMinute)?item.startMinute:timeRange(item.start),to=Number.isFinite(item.endMinute)?item.endMinute:timeRange(item.end);
                if(!Number.isFinite(from)||!Number.isFinite(to))return '';
                if(to<=from)to+=1440;
                const windowEnd=start+360;
                const visibleFrom=Math.max(start,from),visibleTo=Math.min(windowEnd,to);
                if(visibleTo<=visibleFrom)return '';
                const left=(visibleFrom-start)/360*100,width=(visibleTo-visibleFrom)/360*100;
                const current=hkMinute()>=from&&hkMinute()<to;
                const title=language()==='sc'?(item.titleSc||item.title||item.program):(item.title||item.program);
                const href=kind==='radio'?'https://radio.baipon.com/':(row.liveUrl||row.href||'#');
                const time=`${fmtProgramTime(item.start)}–${fmtProgramTime(item.end)}`;
                const baseDate=payload?.localTime?.slice(0,10)||new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Hong_Kong'});
                const endDate=Number.isFinite(item.endMinute)&&item.endMinute>=1440?new Date(new Date(`${baseDate}T12:00:00+08:00`).getTime()+86400000).toISOString().slice(0,10):baseDate;
                const program={channel:name,channelNumber:number,title,description:language()==='sc'?(item.descriptionSc||item.description):item.description,time,current,watchUrl:href,calendarEvent:{title:`${name} · ${title}`,description:`${name} · ${time}`,start:item.startAt||new Date(`${baseDate}T${item.start}:00+08:00`).toISOString(),end:item.endAt||new Date(`${endDate}T${item.end}:00+08:00`).toISOString()}};
                return `<button type="button" class="epg-program-block ${current?'is-current':'epg-program-upcoming'}" data-epg-program="${esc(JSON.stringify(program))}" style="left:${left.toFixed(4)}%;width:${width.toFixed(4)}%" title="${esc(title)} · ${esc(time)}"><span class="epg-program-title">${esc(title)}</span><span class="epg-program-time">${esc(time)}</span></button>`;
            }).join('');
            const fallback=!programList?`<div class="epg-program-block is-unavailable" style="left:0;width:100%"><span class="epg-program-title">${esc(row.program||text.unavailable)}</span></div>`:'';
            const logo=row.logo?`<img class="epg-channel-logo" src="${esc(row.logo)}" alt="" loading="lazy">`:'';
            const channelHref=kind==='radio'?'https://radio.baipon.com/':(row.liveUrl||row.href||'#');
            const category=kind==='nowfree'?text.nowFree:kind==='mytvfree'?'免費':kind==='tv'?'免費':(row.group==='新城'?'新城':row.group==='商業電台'?text.cr:text.rthkRadio);
            return `<div class="epg-channel-row" data-epg-group="${esc(row.group||'')}" data-epg-group-sc="${esc(row.groupSc||'')}"><div class="epg-channel-cell"><span class="epg-channel-number">${esc(number||'')}</span><a class="epg-channel-link" href="${esc(channelHref)}" target="_blank" rel="noopener noreferrer">${logo}<span class="epg-channel-name">${esc(name)}</span><span aria-hidden="true">›</span></a><span class="epg-free-tag">${esc(category)}</span></div><div class="epg-track">${programList||fallback}</div></div>`;
        }).join('');
        return `<div class="epg-timeline-inner">${axis}<div class="epg-time-body">${rowMarkup||`<div class="epg-status">${esc(text.empty)}</div>`}</div></div>`;
    }
    function applyFilter(){
        const filter=section.querySelector('[data-epg-filter]')?.value||'all';
        section.querySelectorAll('.epg-channel-row').forEach(row=>{const match=matchesFilter({group:row.dataset.epgGroup,groupSc:row.dataset.epgGroupSc},filter);row.hidden=!match;});
        section.querySelectorAll('[data-epg-panel]').forEach(panel=>panel.hidden=!panel.querySelector('.epg-channel-row:not([hidden])'));
        for(const [kind,group] of [['nowfree','Now'],['mytvfree','TVB']]){const details=section.querySelector(`[data-epg-timeline="${kind}"]`).closest('details');details.hidden=filter!=='all'&&filter!==group;if(!details.hidden&&filter!=='all')details.open=true;}
    }
    function updateCurrentLines(){
        const start=nowStart(),now=hkMinute(),offset=(now-start)/360*100;
        section.querySelectorAll('.epg-track,.epg-time-axis').forEach(track=>track.style.setProperty('--epg-now-offset',`${offset}%`));
    }
    function render(){
        const text=strings[language()];
        section.querySelector('[data-epg-main-title]').textContent=text.title;
        section.querySelector('[data-epg-main-caption]').textContent=text.caption;
        section.querySelector('[data-epg-today]').textContent=text.today;
        section.querySelector('[data-epg-title="tv"]').textContent=text.tv;
        section.querySelector('[data-epg-title="radio"]').textContent=text.radio;
        section.querySelector('[data-epg-now-free-title]').textContent=text.nowFree;
        section.querySelector('[data-epg-mytv-free-title]').textContent=text.myTvFree;
        const filter=section.querySelector('[data-epg-filter]');
        if(filter)for(const option of filter.options){const labels={all:text.all,RTHK:text.rthkTv,'香港電台':text.rthkRadio,'新城':'新城','商業電台':text.cr};if(labels[option.value])option.textContent=labels[option.value];}
        section.querySelector('[data-epg-source]').innerHTML=`${esc(text.source)} · <a href="https://epg.wwwsta.com/category/hongkong/" target="_blank" rel="noopener noreferrer">EPG</a> · <a href="https://www.mytvsuper.com/tc/epg/" target="_blank" rel="noopener noreferrer">MyTV SUPER</a> · <a href="https://radio.baipon.com/" target="_blank" rel="noopener noreferrer">radio.baipon.com</a>`;
        if(!payload){
            const status=lastError
                ?`<span class="material-icons" aria-hidden="true">cloud_off</span><span>${esc(text.failed)}</span><mdui-button variant="tonal" data-epg-retry>${esc(text.retry)}</mdui-button>`
                :`<mdui-circular-progress aria-label="${esc(text.loading)}"></mdui-circular-progress><span>${esc(text.loading)}</span>`;
            for(const kind of ['tv','nowfree','mytvfree','radio']){const container=section.querySelector(`[data-epg-timeline="${kind}"]`);container.classList.add('is-status');container.innerHTML=`<div class="epg-status-panel" role="status">${status}</div>`;}
            if(lastError)section.setAttribute('aria-busy','false');
            return;
        }
        const start=nowStart();
        const nowFreeRows=payload.televisionMore||[],myTvRows=payload.televisionMyTv||[];section.querySelector('[data-epg-now-free-count]').textContent=nowFreeRows.length?`(${nowFreeRows.length})`:'';section.querySelector('[data-epg-mytv-free-count]').textContent=myTvRows.length?`(${myTvRows.length})`:'';
        for(const [kind,rows] of [['tv',payload.television||[]],['nowfree',nowFreeRows],['mytvfree',myTvRows],['radio',payload.radio||[]]]){
            const container=section.querySelector(`[data-epg-timeline="${kind}"]`);
            container.classList.remove('is-status');
            const scrollArea=section.querySelector(`[data-epg-scroll-area="${kind}"]`),scrollLeft=scrollArea.scrollLeft;
            container.innerHTML=timelineMarkup(kind,rows,start);
            if(kind==='tv'||kind==='radio'){const panel=section.querySelector(`[data-epg-panel="${kind}"]`);const stamp=panel.querySelector('[data-epg-updated]');stamp.textContent=`${text.updated} ${localTime(payload.updatedAt)}`;panel.hidden=false;}
            scrollArea.scrollLeft=scrollLeft;
        }
        section.setAttribute('aria-busy','false');
        applyFilter();updateCurrentLines();
    }
    async function refresh(){
        if(loading||document.hidden||!sectionVisible||!window.naviWidgets?.enabled('epg'))return;
        loading=true;section.setAttribute('aria-busy','true');
        if(!payload&&lastError){lastError=false;render();}
        try{const response=await fetch('/api/epg',{cache:'no-store'}),result=await response.json();if(!response.ok)throw Error(result.error||'EPG unavailable');payload=result;lastError=false;}
        catch{lastError=true;}
        finally{loading=false;render();}
    }
    render();
    section.querySelector('[data-epg-filter]').addEventListener('change',applyFilter);
        const programDialog=document.getElementById('epg-program-dialog');let activeProgram=null;
        programDialog.querySelector('[data-epg-dialog-close]').addEventListener('click',()=>{programDialog.open=false;});
        const programDialogLabels=()=>{programDialog.querySelector('[data-epg-dialog-watch]').textContent=strings[language()].watch;programDialog.querySelector('[data-epg-dialog-calendar]').textContent=strings[language()].addCalendar;};
        programDialogLabels();
        programDialog.querySelector('[data-epg-dialog-watch]').addEventListener('click',()=>{if(activeProgram?.watchUrl){const link=document.createElement('a');link.href=activeProgram.watchUrl;link.target='_blank';link.rel='noopener noreferrer';link.click();}programDialog.open=false;});
        programDialog.querySelector('[data-epg-dialog-calendar]').addEventListener('click',()=>{if(activeProgram?.calendarEvent)window.naviAddCalendarEvent?.(activeProgram.calendarEvent);programDialog.open=false;});
        section.addEventListener('click',event=>{const control=event.target.closest('[data-epg-program]');if(!control)return;try{activeProgram=JSON.parse(control.dataset.epgProgram);programDialog.querySelector('[data-epg-dialog-title]').textContent=activeProgram.title;programDialog.querySelector('[data-epg-dialog-channel]').textContent=[activeProgram.channelNumber,activeProgram.channel].filter(Boolean).join(' · ');programDialog.querySelector('[data-epg-dialog-time]').textContent=activeProgram.time;programDialog.querySelector('[data-epg-dialog-description]').textContent=activeProgram.description||(activeProgram.current?strings[language()].currentProgram:strings[language()].scheduledProgram);programDialogLabels();programDialog.open=true;}catch{}});
    section.querySelectorAll('[data-epg-scroll]').forEach(button=>button.addEventListener('click',()=>{
        const direction=button.dataset.epgScroll==='right'?1:-1;
        section.querySelectorAll('[data-epg-scroll-area]').forEach(area=>area.scrollBy({left:direction*520,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
    }));
    const reloadTimer=setInterval(refresh,5*60*1000);
    let lastClockStart=nowStart();
    const clockTimer=setInterval(()=>{if(!payload||document.hidden||!sectionVisible)return;const start=nowStart();if(start!==lastClockStart){lastClockStart=start;render();}else updateCurrentLines();},60*1000);
    const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries){sectionVisible=entry.isIntersecting;if(sectionVisible)refresh();}},{rootMargin:'180px 0px'}):null;
    if(observer)observer.observe(section);else{sectionVisible=true;refresh();}
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sectionVisible)refresh();});
    new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    document.addEventListener('navi-widgets-change',event=>{if(event.detail?.id==='epg'&&event.detail.enabled&&sectionVisible)refresh();});
    section.addEventListener('click',event=>{if(event.target.closest('[data-epg-retry]'))refresh();});
    window.addEventListener('pagehide',()=>{clearInterval(reloadTimer);clearInterval(clockTimer);observer?.disconnect();},{once:true});
})();
