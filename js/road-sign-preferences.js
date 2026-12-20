export const signPreferenceKey='navi_road_sign';
export const signCategories=['weather','wind','rain','traffic','mtr','boundary','holiday','general','calendar','custom'];
export function normalizeSignPreferences(value={}){
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error('訊息牌設定格式不正確');
    const enabled={};
    for(const key of signCategories){if(value.enabled?.[key]!==undefined&&typeof value.enabled[key]!=='boolean')throw Error('訊息牌類別格式不正確');enabled[key]=value.enabled?.[key]??key!=='calendar';}
    const custom=value.custom??[];
    if(!Array.isArray(custom)||custom.length>30||custom.some(row=>!row||typeof row.english!=='string'||typeof row.chinese!=='string'||row.english.length>160||row.chinese.length>120||(!row.english.trim()&&!row.chinese.trim())))throw Error('自訂訊息格式不正確');
    return {enabled,custom:custom.map(row=>({english:row.english.trim(),chinese:row.chinese.trim()}))};
}
export function loadSignPreferences(){try{return normalizeSignPreferences(JSON.parse(localStorage.getItem(signPreferenceKey)||'{}'));}catch{return normalizeSignPreferences();}}
