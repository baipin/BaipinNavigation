import {calendarRequest} from './calendar-request.js';
import {upcomingDays,upcomingEvents} from './calendar-model.js';
const endpoints={google:'/api/sync',microsoft:'/api/microsoft',icloud:'/api/icloud',canvas:'/api/canvas',feishu:'/api/feishu'};
let events=[],pending=null,last=0,generation=0;
export function clearSignCalendar(){events=[];last=0;generation++;}
export async function refreshSignCalendar(){
    if(pending)return pending;if(Date.now()-last<300000)return;last=Date.now();const revision=generation;
    pending=(async()=>{
        let preferences={};try{preferences=JSON.parse(localStorage.getItem('navi_calendar_preferences')||'{}');}catch{}
        const near=upcomingDays();const loaded=[];
        for(const [provider,endpoint] of Object.entries(endpoints)){
            if(revision!==generation)return;
            try{const api=(action,params)=>calendarRequest(endpoint,provider,action,null,params);const state=await api('status');if(!state.authenticated||!state.calendarAuthorized)continue;const calendars=(await api('calendar-list')).calendars||[];const account=state.user?.id||state.user?.email||'';
                for(const source of calendars){if(revision!==generation)return;const selected=preferences[provider];if(!selected||selected.account!==account||!selected.calendars.includes(source.id))continue;const data=await api('calendar-events',{calendar:source.id,start:near.start,end:near.end});loaded.push(...(data.events||[]).map(event=>({...event,provider,calendar:source.id,account})));}
            }catch{}
        }
        if(revision===generation)events=upcomingEvents(loaded);
    })().finally(()=>{pending=null;});return pending;
}
export function calendarEventMessages(input,now=new Date()){
    return upcomingEvents(input,now).map(event=>{
        const date=event.allDay?event.start.slice(0,10):new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(event.start));
        const [year,month,day]=date.split('-');
        return {english:[day+'/'+month+'/'+year,'CALENDAR EVENTS:'],chinese:event.title,symbol:'event',source:'calendar'};
    });
}
export function signCalendarMessages(){return calendarEventMessages(events);}
