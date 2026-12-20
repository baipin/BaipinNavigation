function title(){const sc=document.documentElement.lang==='zh-CN';document.title=(sc?'香港道路可变信息提示牌模拟器 - 百品导航':'香港道路可變資訊提示牌模擬器 - 百品導航');}
document.addEventListener('navi-legal-language',title);title();
document.getElementById('sign-footer-year').textContent=new Intl.DateTimeFormat('en',{timeZone:'Asia/Hong_Kong',year:'numeric'}).format(new Date());
