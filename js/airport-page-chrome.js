function title(){const sc=document.documentElement.lang==='zh-CN';document.title=(sc?'香港机场航班 - 百品导航':'香港機場航班 - 百品導航');}
document.addEventListener('navi-legal-language',title);title();
document.getElementById('sign-footer-year').textContent=new Intl.DateTimeFormat('en',{timeZone:'Asia/Hong_Kong',year:'numeric'}).format(new Date());
