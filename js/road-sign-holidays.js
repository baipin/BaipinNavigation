export function holidayGreeting(name){
    if(!name||/星期日|Sunday/i.test(name))return null;
    const greetings=[
        [/平安夜|Christmas Eve/i,'HAPPY CHRISTMAS EVE','平安夜快樂'],
        [/聖誕|圣诞|Christmas/i,'MERRY CHRISTMAS','聖誕快樂'],
        [/農曆|农历|Lunar New Year/i,'HAPPY LUNAR NEW YEAR','新春快樂　恭喜發財'],
        [/一月一日|元旦|New Year/i,'HAPPY NEW YEAR','新年快樂'],
        [/中秋|Mid-Autumn/i,'HAPPY MID-AUTUMN FESTIVAL','中秋快樂'],
        [/端午|Tuen Ng/i,'HAPPY DRAGON BOAT FESTIVAL','端午安康'],
        [/復活|复活|Easter/i,'HAPPY EASTER','復活節快樂'],
        [/勞動|劳动|Labour/i,'HAPPY LABOUR DAY','勞動節快樂'],
        [/國慶|国庆|National Day/i,'HAPPY NATIONAL DAY','國慶快樂'],
        [/重陽|重阳|Chung Yeung/i,'CHUNG YEUNG FESTIVAL','重陽安康'],
        [/清明|Ching Ming/i,'CHING MING FESTIVAL','清明平安'],
        [/佛誕|佛诞|Buddha/i,"BUDDHA'S BIRTHDAY",'佛誕吉祥'],
        [/特別行政區成立|特别行政区成立|Establishment/i,'HAPPY HKSAR ESTABLISHMENT DAY','香港特別行政區成立紀念日快樂']
    ];
    const row=greetings.find(row=>row[0].test(name));
    return row?{english:[row[1]],chinese:row[2],symbol:'celebration',source:'holiday'}:null;
}
export function holidayMessages(root=document,now=new Date()){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',month:'2-digit',day:'2-digit'}).formatToParts(now);
    const date=parts.find(p=>p.type==='month').value+'/'+parts.find(p=>p.type==='day').value;
    // Christmas Eve is not a public holiday. Keep both greetings available offline.
    const fixed={'12/24':'平安夜','12/25':'聖誕節'}[date];
    const messages=fixed?[holidayGreeting(fixed)]:[];
    for(const row of root.querySelectorAll('#city-holidays .city-mini-row')){
        if(row.querySelector('.city-chip')?.textContent.trim()!==date)continue;
        const greeting=holidayGreeting(row.querySelector('strong')?.textContent.trim());
        if(greeting&&!messages.some(item=>item.chinese===greeting.chinese))messages.push(greeting);
    }
    return messages;
}
