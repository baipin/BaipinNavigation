import {customSignIcons} from './road-sign-custom.js';
import {signCategories,signPreferenceKey,loadSignPreferences,normalizeSignPreferences} from './road-sign-preferences.js?v=2';
const labels={weather:['天气警告','天氣警告'],wind:['强风提示','強風提示'],rain:['降雨／湿滑提示','降雨／濕滑提示'],traffic:['交通／道路管制／夜马提示','交通／道路管制／夜馬提示'],mtr:['港铁服务异常','港鐵服務異常'],boundary:['口岸繁忙／非常繁忙','口岸繁忙／非常繁忙'],holiday:['节日祝福','節日祝福'],general:['随机一般提示','隨機一般提示'],calendar:['今天及明天的日历日程（默认关闭）','今天及明天的日曆日程（預設關閉）'],custom:['自订内容','自訂內容']};
export function installSignSettings(card,onChange){
    const dialog=document.createElement('mdui-dialog');dialog.className='road-sign-settings';dialog.setAttribute('close-on-overlay-click','');document.body.append(dialog);
    const t=(sc,tc)=>document.documentElement.lang==='zh-CN'?sc:tc;
    const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
    let draft;
    function open(){
        draft=loadSignPreferences();dialog.replaceChildren();
        const title=node('div',t('信息牌轮播设置','訊息牌輪播設定'));title.slot='headline';dialog.append(title);
        const choices=node('div');choices.className='road-sign-settings-options';
        for(const key of signCategories){const input=node('mdui-checkbox',labels[key][document.documentElement.lang==='zh-CN'?0:1]);input.checked=draft.enabled[key];input.addEventListener('change',()=>{draft.enabled[key]=input.checked;});choices.append(input);}dialog.append(choices);
        const wind=node('mdui-text-field');wind.type='number';wind.min='1';wind.max='200';wind.step='1';draft.windThreshold=draft.windThreshold??41;wind.setAttribute('value',String(draft.windThreshold));wind.value=String(draft.windThreshold);wind.label=t('十分钟平均风速触发门槛（km/h）','十分鐘平均風速觸發門檻（km/h）');wind.addEventListener('input',()=>{draft.windThreshold=Number(wind.value);});dialog.append(wind);
        dialog.append(node('p',t('任何有效测站平均风速超过门槛，或强烈季候风信号生效，均可触发强风慢驶提示。只读取最近30分钟的平均风速，不采用阵风。此为本站显示条件，并非道路限速或官方警告标准。','任何有效測站平均風速超過門檻，或強烈季候風信號生效，均可觸發強風慢駛提示。只讀取最近30分鐘的平均風速，不採用陣風。此為本站顯示條件，並非道路限速或官方警告標準。')));
        const hint=node('p',t('日历仅显示已授权账号的今天及明天日程，可能包含私人信息；请谨慎在公共屏幕开启。日程内容不会加入信息牌预设备份。','日曆僅顯示已授權帳戶的今天及明天日程，可能包含私人資訊；請謹慎在公共螢幕開啟。日程內容不會加入訊息牌預設備份。'));dialog.append(hint);
        const list=node('div');list.className='road-sign-custom-list';dialog.append(list);
        function draw(){
            list.replaceChildren();
            draft.custom.forEach((item,i)=>{
                const row=node('div');row.className='road-sign-custom-row';
                const english=node('mdui-text-field');english.label=t('英文（自动大写）','英文（自動大寫）');english.value=item.english;english.maxLength=160;english.addEventListener('input',()=>{item.english=english.value;});
                const chinese=node('mdui-text-field');chinese.label=t('中文','中文');chinese.value=item.chinese;chinese.maxLength=120;chinese.addEventListener('input',()=>{item.chinese=chinese.value;});
                const remove=node('mdui-button-icon');remove.icon='delete_outline';remove.className='road-sign-custom-remove';remove.setAttribute('aria-label',t('删除','刪除'));remove.onclick=()=>{draft.custom.splice(i,1);draw();};
                const tools=node('div');tools.className='road-sign-custom-tools';
                const label=node('label',t('图示','圖示')),select=node('select');select.setAttribute('aria-label',t('自订内容图示','自訂內容圖示'));
                for(const [key,sc,tc] of customSignIcons){const option=node('option',t(sc,tc));option.value=key;select.append(option);}select.value=item.icon||'none';label.append(select);
                const preview=node('img');preview.className='road-sign-custom-preview';preview.alt='';
                function updatePreview(){const src=customSignIcons.find(icon=>icon[0]===select.value)?.[3];preview.hidden=!src;if(src)preview.src=src;else preview.removeAttribute('src');}
                select.addEventListener('change',()=>{item.icon=select.value;updatePreview();});updatePreview();
                const flash=node('mdui-checkbox',t('闪灯','閃燈'));flash.checked=item.flash===true;flash.addEventListener('change',()=>{item.flash=flash.checked;});
                tools.append(label,preview,flash);row.append(english,chinese,remove,tools);list.append(row);
            });
        }
        draw();const add=node('mdui-button',t('添加轮播内容','新增輪播內容'));add.variant='text';add.icon='add';add.onclick=()=>{if(draft.custom.length<30){draft.custom.push({english:'',chinese:'',icon:'none',flash:false});draw();}};dialog.append(add);
        const cancel=node('mdui-button',t('取消','取消'));cancel.slot='action';cancel.variant='text';cancel.onclick=()=>dialog.open=false;
        const save=node('mdui-button',t('保存','儲存'));save.slot='action';save.variant='filled';save.onclick=()=>{if(!Number.isInteger(draft.windThreshold)||draft.windThreshold<1||draft.windThreshold>200){wind.setCustomValidity(t('请输入1至200的整数','請輸入1至200的整數'));wind.reportValidity();return;}wind.setCustomValidity('');draft.custom=draft.custom.filter(row=>row.english.trim()||row.chinese.trim());localStorage.setItem(signPreferenceKey,JSON.stringify(normalizeSignPreferences(draft)));dialog.open=false;onChange();document.dispatchEvent(new Event('navi-road-sign-preferences'));};dialog.append(cancel,save);dialog.open=true;
    }
    card.querySelector('[data-sign-settings]').addEventListener('click',open);
    return dialog;
}
