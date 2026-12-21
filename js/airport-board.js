/* One board renderer shared by home, dialog and the airport page. */
window.naviInstallAirportBoard = function({language,escapeHtml}){
    const cityCurrentLanguage=language,cityEsc=escapeHtml;
    let updateCityFlights,busy=false,cached=null,flightDetails=new Map(),flightDetailSequence=0,autoScrollReady=false;
    const flightDialog=document.createElement('mdui-dialog');flightDialog.id='airport-flight-detail-dialog';flightDialog.setAttribute('close-on-overlay-click','');flightDialog.setAttribute('close-on-esc','');flightDialog.innerHTML='<div class="airport-flight-detail-head" slot="headline"><span data-flight-detail-title>航班详情</span><mdui-button-icon icon="close" data-flight-detail-close aria-label="关闭"></mdui-button-icon></div><div class="airport-flight-detail-content" data-flight-detail-content></div>';document.body.append(flightDialog);
    const local=(sc,tc)=>cityCurrentLanguage()==='sc'?sc:tc;
    function showFlightDetail(id){
        const row=flightDetails.get(id);if(!row)return;const sc=cityCurrentLanguage()==='sc';
        flightDialog.querySelector('[data-flight-detail-title]').textContent=local('航班詳情','航班詳情');
        flightDialog.querySelector('[data-flight-detail-close]').setAttribute('aria-label',local('關閉','關閉'));
        const content=flightDialog.querySelector('[data-flight-detail-content]');content.replaceChildren();
        const airportCodes=String(row.place||'').split(/\s*\/\s*/).filter(Boolean);
        const airportName=code=>code==='HKG'?local('香港','香港'):cityAirportNames[code]?cityAirportNames[code][sc?0:1]:(code==='YIH'?'宜昌':code||'--');
        const origin=row.departure?'HKG':airportCodes[0]||'--',destination=row.departure?airportCodes[0]||'--':'HKG';
        const route=document.createElement('section');route.className='airport-flight-detail-route';
        const point=(code,label,align)=>{const box=document.createElement('div');box.className='airport-flight-route-point '+align;const airport=document.createElement('strong');airport.textContent=code;const place=document.createElement('span');place.textContent=label;box.append(airport,place);return box;};
        const from=point(origin,airportName(origin),'is-origin'),to=point(destination,airportName(destination),'is-destination');
        const path=document.createElement('div');path.className='airport-flight-route-path';const icon=document.createElement('span');icon.className='material-icons';icon.textContent='flight';path.append(icon);
        const routeMeta=document.createElement('small');
        // Allow line breaks between codeshares, keeping each airline and number together.
        const codes=String(row.no||'--').split(/\s*\/\s*/);
        codes.forEach((code,index)=>{
            const part=document.createElement('span');
            part.textContent=code+(index<codes.length-1?' /':'');
            routeMeta.append(part);
        });
        const flightDate=document.createElement('span');
        flightDate.textContent='· '+(row.date||'--');
        routeMeta.append(flightDate);
        route.append(from,path,to,routeMeta);content.append(route);
        const statusInfo=window.naviFlightReport(row,sc);
        const {timing:{actual,cancelled,time,date},useSchedule,pendingDelay}=statusInfo;
        const delayed=!row.departure&&statusInfo.delayed;
        route.classList.toggle('is-delayed',delayed);path.classList.toggle('is-delayed',delayed);routeMeta.classList.toggle('is-delayed',delayed);route.classList.add('airport-flight-state-'+statusInfo.state);
        const timing=document.createElement('section');timing.className='airport-flight-detail-timing';
        const addTime=(label,value,kind,day,note)=>{
            const card=document.createElement('div');
            card.className='airport-flight-time-card '+kind;
            const name=document.createElement('span');name.textContent=label;
            const clock=document.createElement('strong');clock.textContent=value;
            card.append(name,clock);
            if(note){
                const hint=document.createElement('span');hint.textContent=note;card.append(hint);
            }
            if(day&&day!==row.date){
                const stamp=document.createElement('span');stamp.textContent=day;card.append(stamp);
            }
            timing.append(card);
        };
        addTime(row.departure?local('计划起飞时间','計劃起飛時間'):local('计划到达时间','計劃到達時間'),row.time||'--','is-scheduled');
        if(!cancelled&&!statusInfo.diverted){
            const label=actual
                ?(row.departure?local('实际起飞时间','實際起飛時間'):local('实际抵达时间','實際抵達時間'))
                :(row.departure?local('预计起飞时间','預計起飛時間'):local('预计抵达时间','預計抵達時間'));
            if(useSchedule){
                addTime(label,row.time,'is-scheduled',null,local('按计划','按計劃'));
            }else{
                const missing=actual?'--':row.departure&&!pendingDelay?'未公布':'待定';
                addTime(label,time||missing,(actual?'is-actual':'is-estimated')+(delayed?' is-delayed':''),date);
            }
        }
        content.append(timing);
        const details=[local('最新状态','最新狀態'),local('客运大楼','客運大樓'),row.departure?local('登机闸口','登機閘口'):local('停机位','停機位'),local('航空公司','航空公司')];
        const values=[statusInfo.text,row.terminal,row.gate||row.stand||'待定',row.type];
        if(!row.departure){
            details.push(local('行李转盘','行李轉盤'),local('接机大堂','接機大堂'));
            values.push(row.baggage||'待定',row.hall||'待定');
        }
        content.append(...details.map((name,i)=>{const item=document.createElement('div');item.className='airport-flight-detail-item'+(i===0?' airport-flight-status-item airport-flight-state-'+statusInfo.state:'');const key=document.createElement('span');key.textContent=name;const value=document.createElement('strong');value.textContent=values[i]||'--';item.append(key,value);return item;}));
        // HKIA lists the operating flight before its codeshares. FlightAware
        // uses the ICAO airline code and omits leading zeroes from the number.
        const primary=codes[0].replace(/\s+/g,'').toUpperCase();
        const number=primary.match(/^[A-Z0-9]{2}(\d{1,4}[A-Z]?)$/);
        if(number){
            const airline=String(row.type||'').split('/')[0].trim().toUpperCase();
            const ident=/^[A-Z]{3}$/.test(airline)?airline+number[1].replace(/^0+(?=\d)/,''):primary;
            const links=document.createElement('div');
            links.className='airport-flight-links';
            const addLink=(url,label,src)=>{
                const link=document.createElement('a');
                link.href=url;link.target='_blank';link.rel='noopener noreferrer';
                link.title=label;link.setAttribute('aria-label',label);
                const image=document.createElement('img');
                image.src=src;image.alt='';image.width=24;image.height=24;
                link.append(image);links.append(link);
            };
            addLink('https://www.flightaware.com/live/flight/'+ident,
                local('在 FlightAware 追踪 ','在 FlightAware 追蹤 ')+primary,'/img/flight-tracker.svg');
            addLink('https://www.google.com/search?q='+encodeURIComponent(primary),
                local('在 Google 搜索 ','在 Google 搜尋 ')+primary,'/img/login-google.svg');
            content.append(links);
        }
        flightDialog.open=true;
    }
    flightDialog.addEventListener('click',event=>{if(event.target.closest('[data-flight-detail-close]'))flightDialog.open=false;});
    document.addEventListener('click',event=>{const row=event.target.closest('[data-flight-detail]');if(row)showFlightDetail(row.dataset.flightDetail);});document.addEventListener('keydown',event=>{const row=event.target.closest('[data-flight-detail]');if(row&&(event.key==='Enter'||event.key===' ')){event.preventDefault();showFlightDetail(row.dataset.flightDetail);}});
    const cityOfficialFlightsFetch=async()=>{
        if(cached&&Date.now()-cached.fetchedAt<20000)return cached;
        const response=await fetch('/api/sync?content=airport-flights&_='+Date.now(),{cache:'no-store'});
        if(!response.ok)throw Error('Airport API unavailable');cached=await response.json();return cached;
    };
        const cityAirportNames={
            NRT:['东京成田','東京成田'],HND:['东京羽田','東京羽田'],KIX:['大阪关西','大阪關西'],NGO:['名古屋','名古屋'],FUK:['福冈','福岡'],CTS:['札幌','札幌'],OKA:['冲绳','沖繩'],ICN:['首尔仁川','首爾仁川'],GMP:['首尔金浦','首爾金浦'],PUS:['釜山','釜山'],TPE:['台北桃园','台北桃園'],TSA:['台北松山','台北松山'],KHH:['高雄','高雄'],RMQ:['台中','台中'],PEK:['北京首都','北京首都'],PKX:['北京大兴','北京大興'],PVG:['上海浦东','上海浦東'],SHA:['上海虹桥','上海虹橋'],CAN:['广州','廣州'],SZX:['深圳','深圳'],CTU:['成都双流','成都雙流'],TFU:['成都天府','成都天府'],CKG:['重庆','重慶'],HGH:['杭州','杭州'],XMN:['厦门','廈門'],FOC:['福州','福州'],NKG:['南京','南京'],WUH:['武汉','武漢'],XIY:['西安','西安'],TAO:['青岛','青島'],KMG:['昆明','昆明'],HAK:['海口','海口'],SYX:['三亚','三亞'],TSN:['天津','天津'],DLC:['大连','大連'],SIN:['新加坡','新加坡'],BKK:['曼谷素万那普','曼谷素萬那普'],DMK:['曼谷廊曼','曼谷廊曼'],HKT:['布吉','布吉'],CNX:['清迈','清邁'],MNL:['马尼拉','馬尼拉'],CEB:['宿务','宿霧'],KUL:['吉隆坡','吉隆坡'],PEN:['槟城','檳城'],BKI:['亚庇','亞庇'],SGN:['胡志明市','胡志明市'],HAN:['河内','河內'],DAD:['岘港','峴港'],CGK:['雅加达','雅加達'],DPS:['巴厘岛','峇里島'],SUB:['泗水','泗水'],DEL:['德里','德里'],BOM:['孟买','孟買'],BLR:['班加罗尔','班加羅爾'],DAC:['达卡','達卡'],CMB:['科伦坡','科倫坡'],KTM:['加德满都','加德滿都'],DXB:['迪拜','杜拜'],DOH:['多哈','多哈'],AUH:['阿布扎比','阿布扎比'],IST:['伊斯坦布尔','伊斯坦堡'],ADD:['亚的斯亚贝巴','亞的斯亞貝巴'],JNB:['约翰内斯堡','約翰內斯堡'],LHR:['伦敦希思罗','倫敦希思羅'],LGW:['伦敦盖特威克','倫敦蓋特威克'],CDG:['巴黎戴高乐','巴黎戴高樂'],FRA:['法兰克福','法蘭克福'],AMS:['阿姆斯特丹','阿姆斯特丹'],ZRH:['苏黎世','蘇黎世'],MUC:['慕尼黑','慕尼黑'],FCO:['罗马','羅馬'],MAD:['马德里','馬德里'],HEL:['赫尔辛基','赫爾辛基'],JFK:['纽约肯尼迪','紐約甘迺迪'],EWR:['纽约纽瓦克','紐約紐瓦克'],LAX:['洛杉矶','洛杉磯'],SFO:['旧金山','三藩市'],ORD:['芝加哥','芝加哥'],BOS:['波士顿','波士頓'],DFW:['达拉斯','達拉斯'],SEA:['西雅图','西雅圖'],YVR:['温哥华','溫哥華'],YYZ:['多伦多','多倫多'],SYD:['悉尼','悉尼'],MEL:['墨尔本','墨爾本'],BNE:['布里斯班','布里斯本'],PER:['珀斯','珀斯'],ADL:['阿德莱德','阿德萊德'],BWN:['斯里巴加湾','斯里巴加灣'],CGO:['郑州','鄭州'],CHC:['基督城','基督城'],CJU:['济州','濟州'],CRK:['克拉克','克拉克'],CSX:['长沙','長沙'],CZX:['常州','常州'],DVO:['达沃','達沃'],HET:['呼和浩特','呼和浩特'],HFE:['合肥','合肥'],HIJ:['广岛','廣島'],HYD:['海得拉巴','海得拉巴'],ILO:['伊洛伊洛','伊洛伊洛'],KTI:['克拉地','克拉地'],LJG:['丽江','麗江'],MAA:['钦奈','欽奈'],MAN:['曼彻斯特','曼徹斯特'],MXP:['米兰','米蘭'],NGB:['宁波','寧波'],POM:['莫尔兹比港','莫爾茲比港'],PQC:['富国岛','富國島'],SDJ:['仙台','仙台'],SVO:['莫斯科谢列梅捷沃','莫斯科謝列梅捷沃'],SZB:['梳邦','梳邦'],TAE:['大邱','大邱'],TAK:['高松','高松'],TNA:['济南','濟南'],UBN:['乌兰巴托','烏蘭巴托'],URC:['乌鲁木齐','烏魯木齊'],USM:['苏梅岛','蘇梅島'],WNZ:['温州','溫州'],WUX:['无锡','無錫'],YIW:['义乌','義烏'],YIH:['宜昌','宜昌'],AKL:['奥克兰','奧克蘭']
        };
        const cityAirportPlace=(code,sc)=>cityAirportNames[code]?cityAirportNames[code][sc?0:1]+' '+code:code;
        // The sticky header occupies the first child. Find the row at a page
        // boundary without measuring every flight in the day's schedule.
        const flightPageAt=(list,top,height)=>{
            const rows=list.children,header=rows[0].offsetHeight;
            let first=1,end=rows.length;
            while(first<end){
                const mid=(first+end)>>1;
                if(rows[mid].offsetTop+rows[mid].offsetHeight<=top+header)first=mid+1;
                else end=mid;
            }
            const visible=[];
            for(let i=first;i<rows.length&&rows[i].offsetTop<top+header+height;i++)visible.push(rows[i]);
            return visible;
        };
        const pageTurns=new Map();
        const cancelFlightPaging=()=>pageTurns.forEach(turn=>turn.cancel());
        const turnFlightPage=list=>{
            const header=list.firstElementChild?.offsetHeight;
            const height=list.clientHeight-header,max=list.scrollHeight-list.clientHeight;
            if(!header||height<=0||max<=1||pageTurns.has(list))return;
            const top=list.scrollTop,current=flightPageAt(list,top,height);
            if(!current.length)return;
            // Carry a clipped last row over to the start of the next page.
            const last=current.at(-1);
            const step=last.offsetTop+last.offsetHeight>top+header+height&&current.length>1
                ?last.offsetTop-header:top+height;
            const next=top>=max-1?0:Math.min(step,max);
            if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!list.animate){
                list.scrollTop=next;
                return;
            }

            // Preview the actual destination rows, including a partially visible
            // first row when the final page is clamped to the bottom.
            const incoming=flightPageAt(list,next,height);
            const layer=document.createElement('div');
            layer.className='flight-next-page';
            layer.inert=true;
            layer.setAttribute('aria-hidden','true');
            layer.style.top=(top+header)+'px';
            layer.style.height=height+'px';
            const offset=incoming[0].offsetTop-next-header;
            // Offscreen rows may never have been measured by the observer.
            measureFlightRows(incoming);
            for(const row of incoming){
                row.classList.add('flight-turning-in');
                const copy=row.cloneNode(true);
                copy.removeAttribute('data-flight-detail');
                copy.removeAttribute('data-flight-time');
                copy.removeAttribute('tabindex');
                layer.append(copy);
            }
            layer.firstElementChild.style.marginTop=offset+'px';
            current.forEach(row=>row.classList.add('flight-turning-out'));
            list.append(layer);
            // cloneNode copies markup but not the marquee's playback position.
            // Run both tracks together so removing the preview keeps the same frame.
            const tracks=row=>row.querySelectorAll('.is-marquee .city-flight-code-track');
            const playback=[];
            incoming.forEach((row,i)=>{
                const copies=tracks(layer.children[i]);
                tracks(row).forEach((track,j)=>{
                    const original=track.getAnimations()[0];
                    const preview=copies[j].getAnimations()[0];
                    if(original&&preview)playback.push([preview,original.currentTime]);
                });
            });
            for(const [preview,time] of playback)preview.currentTime=time;
            // Move corresponding rows towards a common hinge when one side
            // has a second line. Keep the horizontal tracks independent.
            const previews=Array.from(layer.children);
            const shifts=previews.map((row,i)=>{
                if(!current[i])return 0;
                const from=current[i].firstElementChild.getBoundingClientRect();
                const to=row.firstElementChild.getBoundingClientRect();
                return Math.max(-24,Math.min(24,to.top-from.top));
            });
            const flips=[];
            const flip=(rows,entering)=>rows.forEach((row,i)=>{
                Array.from(row.children).forEach((cell,j)=>{
                    const column=cell.classList.contains('city-flight-codeshare')?1:j;
                    const delay=Math.min(i,16)*10+column*36;
                    const dy=(shifts[i]||0)*(entering?-0.5:0.5);
                    const flat={transform:'translateY(0px) perspective(320px) rotateX(0deg)',opacity:1};
                    const edge={transform:'translateY('+dy+'px) perspective(320px) rotateX('+(entering?90:-90)+'deg)',opacity:0};
                    flips.push(cell.animate(entering?[edge,flat]:[flat,edge],{
                        delay:delay+(entering?265:0),duration:260,fill:'both',
                        easing:entering?'ease-out':'ease-in'
                    }));
                });
            });
            flip(current,false);
            flip(previews,true);
            const releaseRows=()=>incoming.forEach(row=>row.classList.remove('flight-turning-in'));
            const cleanup=(completed=false)=>{
                flips.forEach(animation=>animation.cancel());
                current.forEach(row=>row.classList.remove('flight-turning-out'));
                layer.remove();
                if(completed){
                    list.scrollTop=next;
                    // Keep playback running until IntersectionObserver takes over.
                    requestAnimationFrame(()=>requestAnimationFrame(releaseRows));
                }else releaseRows();
                pageTurns.delete(list);
            };
            const finished=Promise.all(flips.map(animation=>animation.finished)).then(()=>{
                if(pageTurns.get(list)?.cancel===cleanup)cleanup(true);
            },()=>{if(pageTurns.get(list)?.cancel===cleanup)cleanup();});
            pageTurns.set(list,{cancel:cleanup,finished});
        };
        const installFlightAutoScroll=()=>{
            if(autoScrollReady)return;
            const toggle=document.getElementById('city-flight-auto-scroll');
            if(!toggle)return;
            const lists=['arrivals','departures'].map(type=>document.getElementById('city-flight-'+type+'-list'));
            autoScrollReady=true;toggle.checked=true;
            const pause=()=>{toggle.checked=false;cancelFlightPaging();};
            lists.forEach(list=>['wheel','touchstart','pointerdown','keydown'].forEach(type=>list.addEventListener(type,pause,{passive:true})));
            toggle.addEventListener('change',()=>{
                cancelFlightPaging();
                if(toggle.checked)lists.forEach(list=>list.scrollTop=0);
            });
            window.addEventListener('resize',cancelFlightPaging);
            const board=document.getElementById('city-flights');
            let timer=null,resumeFrame=0;
            const suspend=()=>{
                clearInterval(timer);
                timer=null;
                cancelAnimationFrame(resumeFrame);
                resumeFrame=0;
                cancelFlightPaging();
                board.classList.add('flight-board-paused');
                // Commit the paused CSS state before the browser freezes the tab.
                void board.offsetWidth;
            };
            const resume=()=>{
                if(document.hidden||timer!==null||resumeFrame)return;
                resumeFrame=requestAnimationFrame(()=>{
                    resumeFrame=0;
                    if(document.hidden)return;
                    measureFlightRows(cityFlightVisibleRows);
                    board.classList.remove('flight-board-paused');
                    timer=setInterval(()=>{
                        if(toggle.checked&&!document.hidden)lists.forEach(turnFlightPage);
                    },7000);
                });
            };
            window.addEventListener('blur',suspend);
            window.addEventListener('focus',resume);
            window.addEventListener('pagehide',suspend);
            window.addEventListener('pageshow',resume);
            document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
            if(document.hidden)suspend();else resume();
        };
        let cityFlightMeasureFrame=0;
        const cityFlightVisibleRows=new Set();
        const cityFlightRowObserver=new IntersectionObserver(entries=>{
            for(const entry of entries){entry.target.classList.toggle('flight-row-visible',entry.isIntersecting);if(entry.isIntersecting)cityFlightVisibleRows.add(entry.target);else cityFlightVisibleRows.delete(entry.target);}
            cityMeasureFlightMarquees();
        },{threshold:0,rootMargin:'24px'});
        const measureFlightRows=rows=>{
            const reads=[];
            for(const row of rows){
                if(!row.isConnected||!row.offsetWidth)continue;
                for(const cell of row.querySelectorAll('.city-flight-codes.is-marquee,.city-flight-scroll')){
                    const group=cell.querySelector('.city-flight-code-group');if(!group)continue;
                    reads.push({cell,width:group.offsetWidth,available:cell.clientWidth});
                }
            }
            for(const {cell,width,available} of reads){
                if(cell.classList.contains('city-flight-scroll'))cell.classList.toggle('is-marquee',width-18>available);
                const duration=(width/30)+'s';if(cell.style.getPropertyValue('--flight-code-duration')!==duration)cell.style.setProperty('--flight-code-duration',duration);
            }
        };
        const cityMeasureFlightMarquees=()=>{
            if(cityFlightMeasureFrame)return;
            cityFlightMeasureFrame=requestAnimationFrame(()=>{
                cityFlightMeasureFrame=0;
                measureFlightRows(cityFlightVisibleRows);
            });
        };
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
        const flightLists=new WeakMap();
        function patchFlights(list,items,heading,empty,render,languageKey,details){
            let records=flightLists.get(list);
            const initial=!records;
            if(initial){
                records=new Map();
                list.innerHTML=heading;
            }else if(list.dataset.flightLanguage!==languageKey){
                list.firstElementChild.outerHTML=heading;
            }
            list.dataset.flightLanguage=languageKey;
            const top=list.scrollTop,header=list.firstElementChild.offsetHeight;
            const visible=records.size?flightPageAt(list,top,list.clientHeight-header):[];
            const before=new Map(visible.map(row=>[row,{
                top:row.offsetTop-top,height:row.offsetHeight,shared:row.classList.contains('has-codeshare')
            }]));
            const counts=new Map(),next=new Map(),template=document.createElement('template');
            for(const item of items){
                const key=JSON.stringify([item.date,item.time,item.place,String(item.no).split('/')[0].trim()]);
                const count=counts.get(key)||0;
                counts.set(key,count+1);
                const id=key+count;
                const previous=records.get(id);
                const detailId=previous?.detailId||String(++flightDetailSequence);
                details.set(detailId,item);
                // An empty departure status changes meaning once the scheduled time passes.
                const overdue=item.departure&&item.status==='--'&&item.scheduledAt<Date.now();
                const signature=languageKey+JSON.stringify(item)+(overdue?'overdue':'');
                if(previous?.signature===signature){next.set(id,previous);continue;}
                template.innerHTML=render(item,detailId);
                const fresh=template.content.firstElementChild;
                const row=previous?.row||fresh;
                if(previous){
                    // Preserve scrolling tracks when only a gate or status changed.
                    row.dataset.flightTime=fresh.dataset.flightTime;
                    row.dataset.flightState=fresh.dataset.flightState;
                    row.classList.toggle('has-codeshare',fresh.classList.contains('has-codeshare'));
                    Array.from(fresh.children).forEach((cell,i)=>{
                        const old=row.children[i];
                        if(!old)row.append(cell);
                        else if(cell.classList.contains('city-flight-latest')){
                            if(old.firstElementChild.title!==cell.firstElementChild.title)old.replaceWith(cell);
                        }else if(cell.tagName==='STRONG'?old.outerHTML!==cell.outerHTML:old.title!==cell.title){
                            old.replaceWith(cell);
                        }
                    });
                    if(!fresh.classList.contains('has-codeshare'))row.querySelector('.city-flight-codeshare')?.remove();
                }
                next.set(id,{row,signature,detailId});
            }
            for(const [id,{row}] of records)if(!next.has(id)){
                cityFlightRowObserver.unobserve(row);
                cityFlightVisibleRows.delete(row);
                row.remove();
            }
            list.querySelector('.city-card-caption')?.remove();
            // insertBefore restarts CSS animations on reparented rows in WebKit.
            // Batch playback reads before the moves and restore only moved tracks.
            const playback=new Map();
            const previousOrder=records.keys();
            const orderChanged=records.size!==next.size||[...next.keys()].some(id=>previousOrder.next().value!==id);
            if(orderChanged&&!list.moveBefore){
                for(const row of visible){
                    for(const track of row.querySelectorAll('.is-marquee .city-flight-code-track')){
                        const time=track.getAnimations?.()[0]?.currentTime;
                        if(time!=null)playback.set(track,time);
                    }
                }
            }
            let cursor=list.firstElementChild.nextElementSibling;
            const moved=[];
            if(orderChanged)for(const {row} of next.values()){
                if(row===cursor){cursor=cursor.nextElementSibling;continue;}
                if(row.parentNode===list&&list.moveBefore)list.moveBefore(row,cursor);
                else{
                    if(before.has(row))moved.push(row);
                    list.insertBefore(row,cursor);
                }
            }
            for(const row of moved){
                for(const track of row.querySelectorAll('.is-marquee .city-flight-code-track')){
                    const time=playback.get(track);
                    if(time==null)continue;
                    const animation=track.getAnimations()[0];
                    if(animation)animation.currentTime=time;
                }
            }
            for(const [id,{row}] of next)if(!records.has(id))cityFlightRowObserver.observe(row);
            flightLists.set(list,next);
            if(!items.length){list.insertAdjacentHTML('beforeend',empty);return;}
            if(!records.size){
                const near=[...next.values()].find(({row})=>Number(row.dataset.flightTime)>=Date.now()-30*60000);
                if(near)list.scrollTop=Math.max(0,near.row.offsetTop-header);
                return;
            }
            // Anchor the first surviving flight, then ease neighbouring rows into
            // their new positions if a codeshare line appeared or disappeared.
            const anchor=visible.find(row=>row.isConnected);
            if(anchor&&top>0)list.scrollTop=anchor.offsetTop-before.get(anchor).top;
            if(!list.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
            const moves=visible.filter(row=>row.isConnected).map(row=>{
                const old=before.get(row);
                return {row,dy:old.top-(row.offsetTop-list.scrollTop),delta:old.height-row.offsetHeight,shared:old.shared};
            });
            const ease={duration:300,easing:'cubic-bezier(.2,.7,.25,1)'};
            for(const {row,dy,delta,shared} of moves){
                if(dy&&Math.abs(dy)<80)row.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],ease);
                if(shared===row.classList.contains('has-codeshare'))continue;
                for(const cell of row.children){
                    if(cell.classList.contains('city-flight-codeshare')){
                        cell.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],ease);
                    }else cell.animate([{transform:'translateY('+delta/2+'px)'},{transform:'translateY(0)'}],ease);
                }
            }
        }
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
                const heading=departure=>`<div class="city-flight-row city-flight-table-head"><span>${sc?'计划':'計劃'}</span><span>航班</span><span>${departure?'目的地':sc?'出发地':'出發地'}</span><span>${sc?'最新状态':'最新狀態'}</span></div>`;
                const scrollText=(text,cls='')=>`<span class="city-flight-scroll ${cls}" title="${cityEsc(text)}"><span class="city-flight-code-track"><span class="city-flight-code-group">${cityEsc(text)}</span><span class="city-flight-code-group" aria-hidden="true">${cityEsc(text)}</span></span></span>`;
                const tomorrow=new Date(Date.parse(data.date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
                const renderFlight = (row,detailId) => {
                    const departure=row.departure;
                    const codes=String(row.no||'--').split(/\s*\/\s*/);
                    const shared=codes.slice(1);
                    const codeGroup=shared.map(code=>`<b>${cityEsc(code)}</b>`).join('');
                    const location=String(row.place||'--').split(/\s*\/\s*/).map(code=>cityAirportPlace(code,sc)).join(' / ');
                    const {text,state,timing}=window.naviFlightReport(row,sc);
                    const status=timing.date===tomorrow&&row.date===data.date
                        ?text.replace(/\s*\(\d{2}\/\d{2}\/\d{4}\)/,'').replace(timing.time,timing.time+'（翌日）')
                        :text;
                    const gate=departure
                        ?(row.gate?(sc?'登机闸口 ':'登機閘口 ')+row.gate:(sc?'登机闸口待定':'登機閘口待定'))
                        :(row.gate?(sc?'停机位 ':'停機位 ')+row.gate:'');
                    const hall=!departure&&row.hall?(sc?'接机大堂 ':'接機大堂 ')+row.hall:'';
                    const belt=!departure&&row.baggage?(sc?'行李转盘 ':'行李轉盤 ')+row.baggage:'';
                    const latest=[status,row.terminal,gate,hall,belt].filter(Boolean).join('  ');
                    const primary=`<span class="city-flight-codes" title="${cityEsc(codes[0])}"><b>${cityEsc(codes[0])}</b></span>`;
                    const codeshare=shared.length?`<span class="city-flight-codes city-flight-codeshare ${shared.length>1?'is-marquee':''}" aria-label="${cityEsc(shared.join(' / '))}" title="${cityEsc(shared.join(' / '))}"><span class="city-flight-code-track"><span class="city-flight-code-group">${codeGroup}</span>${shared.length>1?`<span class="city-flight-code-group" aria-hidden="true">${codeGroup}</span>`:''}</span></span>`:'';
                    return `<div tabindex="0" role="button" data-flight-detail="${detailId}" data-flight-time="${Number(row.effectiveAt)||0}" class="city-flight-row ${shared.length?'has-codeshare':''}" data-flight-state="${state}"><strong title="${sc?'计划时间':'計劃時間'}">${row.date===tomorrow?`<small class="city-flight-day">翌日</small>`:''}${cityEsc(row.time||'--')}</strong>${primary}${scrollText(location,'city-flight-place')}<span class="city-flight-latest">${scrollText(latest)}</span>${codeshare}</div>`;
                };
                // A data response may arrive mid-turn. Finish that turn before
                // touching either list so the preview always lands on its target.
                if(pageTurns.size)await Promise.all([...pageTurns.values()].map(turn=>turn.finished));
                const details=new Map();
                const languageKey=(sc?'sc':'tc')+data.date;
                patchFlights(arrivalsList,arrivals,heading(false),'<div class="city-card-caption">暫無抵達航班</div>',renderFlight,languageKey,details);
                patchFlights(departuresList,departures.map(row=>({...row,departure:true})),heading(true),'<div class="city-card-caption">暫無出發航班</div>',renderFlight,languageKey,details);
                flightDetails=details;
                requestAnimationFrame(cityMeasureFlightMarquees);
                const stamp=new Date(data.updatedAt||data.fetchedAt).toLocaleString(sc?'zh-CN':'zh-HK',{timeZone:'Asia/Hong_Kong',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
                document.getElementById('city-flight-note').textContent = (sc?'香港国际机场 · 来源更新 ':'香港國際機場 · 來源更新 ')+stamp+(data.includesTomorrow?(data.tomorrowAvailable?(sc?' · 含翌日航班':' · 含翌日航班'):(sc?' · 翌日资料暂不可用':' · 翌日資料暫不可用')):'');
                installFlightAutoScroll();
            } catch (error) {
                if(!flightLists.has(arrivalsList)){
                    arrivalsList.innerHTML=departuresList.innerHTML='<div class="city-card-caption">航班資料暫時不可用</div>';
                }
                document.getElementById('city-flight-note').textContent=cityCurrentLanguage()==='sc'?'航班资料更新失败':'航班資料更新失敗';
            }finally{busy=false;}
        };

    document.getElementById('city-flights-refresh').addEventListener('click',()=>{cached=null;void updateCityFlights();});
    new MutationObserver(()=>{void updateCityFlights();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    return updateCityFlights;
};
