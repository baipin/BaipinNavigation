function title(){const sc=document.documentElement.lang==='zh-CN';document.title=(sc?'香港行车时间监测 - 百品导航':'香港行車時間監測 - 百品導航');}
document.addEventListener('navi-legal-language',title);title();
document.getElementById('sign-footer-year').textContent=new Intl.DateTimeFormat('en',{timeZone:'Asia/Hong_Kong',year:'numeric'}).format(new Date());
