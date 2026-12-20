export const windSource='https://data.weather.gov.hk/weatherAPI/hko_data/regional-weather/latest_10min_wind_uc.csv';
export function parseWindCsv(csv){
 return String(csv).replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1).flatMap(line=>{
  const [stamp,station,,mean]=line.split(',').map(s=>s.trim());
  if(!/^\d{12}$/.test(stamp)||!station||!/^\d+(?:\.\d+)?$/.test(mean))return [];
  const at=Date.parse(`${stamp.slice(0,4)}-${stamp.slice(4,6)}-${stamp.slice(6,8)}T${stamp.slice(8,10)}:${stamp.slice(10,12)}:00+08:00`);
  return Number.isFinite(at)?[{station,mean:Number(mean),at}]:[];
 });
}
export function windAboveThreshold(readings,threshold=41,now=Date.now()){
 return Array.isArray(readings)&&readings.some(r=>typeof r.mean==='number'&&Number.isFinite(r.mean)&&r.mean>threshold&&Number.isFinite(r.at)&&r.at<=now+60000&&now-r.at<=30*60000);
}
