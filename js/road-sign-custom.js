// Shared allowlist: stored presets contain a short key, never arbitrary image URLs.
export const customSignIcons=[
 ['none','无图示（文字居中）','無圖示（文字居中）',null],
 ['warning','警告','警告','/img/road-sign/warning-triangle.svg'],
 ['queue','挤塞','擠塞','/img/road-sign/traffic-queue.svg'],
 ['slippery','路面湿滑','路面濕滑','/img/road-sign/slippery-road.svg'],
 ...[30,40,50,60,70,80,90,100,110].map(n=>['speed'+n,'限速 '+n,'限速 '+n,`/img/road-sign/speed-${n}.svg`]),
 ...[['cold','寒冷','寒冷'],['vhot','酷热','酷熱'],['msn','强烈季候风','強烈季候風'],['ts','雷暴','雷暴'],['raina','黄色暴雨','黃色暴雨'],['rainr','红色暴雨','紅色暴雨'],['rainb','黑色暴雨','黑色暴雨'],['tc1','一号风球','一號風球'],['tc3','三号风球','三號風球'],['tc8ne','八号风球','八號風球'],['tc9','九号风球','九號風球'],['tc10','十号风球','十號風球']].map(([id,sc,tc])=>[id,sc,tc,`/img/hko-warnings/${id}.gif`])
];
export function customSignMessage(row){
 const selected=customSignIcons.find(icon=>icon[0]===row.icon),artwork=selected?.[3];
 return {english:row.english?[row.english]:[],chinese:row.chinese,source:'custom',flash:row.flash===true,textOnly:!artwork,...(artwork?{artwork,artworkAlt:selected[2]}:{})};
}
