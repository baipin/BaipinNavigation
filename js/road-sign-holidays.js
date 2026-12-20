export function holidayGreeting(name,simple=false){
    if(!name||/星期日|Sunday/i.test(name))return null;
    const greetings=[
        [/聖誕|圣诞|Christmas/i,'MERRY CHRISTMAS','聖誕快樂','圣诞快乐'],
        [/農曆|农历|Lunar New Year/i,'HAPPY LUNAR NEW YEAR','新春快樂　恭喜發財','新春快乐　恭喜发财'],
        [/一月一日|元旦|New Year/i,'HAPPY NEW YEAR','新年快樂','新年快乐'],
        [/中秋|Mid-Autumn/i,'HAPPY MID-AUTUMN FESTIVAL','中秋快樂','中秋快乐'],
        [/端午|Tuen Ng/i,'HAPPY DRAGON BOAT FESTIVAL','端午安康','端午安康'],
        [/復活|复活|Easter/i,'HAPPY EASTER','復活節快樂','复活节快乐'],
        [/勞動|劳动|Labour/i,'HAPPY LABOUR DAY','勞動節快樂','劳动节快乐'],
        [/國慶|国庆|National Day/i,'HAPPY NATIONAL DAY','國慶快樂','国庆快乐'],
        [/重陽|重阳|Chung Yeung/i,'CHUNG YEUNG FESTIVAL','重陽安康','重阳安康'],
        [/清明|Ching Ming/i,'CHING MING FESTIVAL','清明平安','清明平安'],
        [/佛誕|佛诞|Buddha/i,"BUDDHA'S BIRTHDAY",'佛誕吉祥','佛诞吉祥'],
        [/特別行政區成立|特别行政区成立|Establishment/i,'HAPPY HKSAR ESTABLISHMENT DAY','香港特別行政區成立紀念日快樂','香港特别行政区成立纪念日快乐']
    ];
    const row=greetings.find(row=>row[0].test(name));
    return row?{english:[row[1]],chinese:row[simple?3:2],symbol:'celebration',source:'holiday'}:null;
}
export function holidayMessages(root=document,simple=false,now=new Date()){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',month:'2-digit',day:'2-digit'}).formatToParts(now);
    const date=parts.find(p=>p.type==='month').value+'/'+parts.find(p=>p.type==='day').value;
    const messages=[];
    for(const row of root.querySelectorAll('#city-holidays .city-mini-row')){
        if(row.querySelector('.city-chip')?.textContent.trim()!==date)continue;
        const greeting=holidayGreeting(row.querySelector('strong')?.textContent.trim(),simple);
        if(greeting&&!messages.some(item=>item.chinese===greeting.chinese))messages.push(greeting);
    }
    return messages;
}
