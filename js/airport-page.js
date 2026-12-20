(() => {
 const language=()=>document.documentElement.lang==='zh-CN'?'sc':'tc';
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const refresh=window.naviInstallAirportBoard({language,escapeHtml});
 function labels(){const sc=language()==='sc';document.querySelector('[data-city-i18n="airportTitle"]').textContent=sc?'香港机场航班':'香港機場航班';document.querySelector('[data-city-i18n="airportCaption"]').textContent=sc?'实时抵达与离港资料':'即時抵達與離港資料';}
 labels();document.addEventListener('navi-legal-language',labels);
 void refresh();setInterval(()=>{if(!document.hidden)void refresh();},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
})();
