import {journeyLocations} from './journey-locations.js';
import {journeyDestination,journeyMessage} from './road-sign-journeys.js';
export const journeySource='https://resource.data.one.gov.hk/td/jss/Journeytimev2.xml';
export const tunnelSource='https://resource.data.one.gov.hk/td/traffic-detectors/irnAvgSpeed-all.xml';
export function observationTime(raw){const value=String(raw||'');return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/.test(value)?value:value+'+08:00');}
export function journeyRows(data,now=Date.now()){
 const raw=data?.jtis_journey_list?.jtis_journey_time||[];
 return (Array.isArray(raw)?raw:[raw]).flatMap(r=>{
  const at=observationTime(r.CAPTURE_DATE),name=journeyLocations[r.LOCATION_ID],destination=journeyDestination(r.DESTINATION_ID);
  if(!name||!destination)return [];
  const fresh=Number.isFinite(at)&&at<=now+5*60000&&now-at<30*60000;
  const type=Number(r.JOURNEY_TYPE),value=Number(r.JOURNEY_DATA),colour=Number(r.COLOUR_ID);
  const state=!fresh?'unavailable':type===2?(value===1?'congested':value===3?'closed':'unavailable'):type===1&&value>=0?({1:'slow',2:'amber',3:'good'}[colour]||'unavailable'):'unavailable';
  return [{id:r.LOCATION_ID+'-'+r.DESTINATION_ID,location:r.LOCATION_ID,destinationCode:r.DESTINATION_ID,name,destination,state,minutes:fresh&&type===1&&state!=='unavailable'?value:null,at}];
 });
}
// Official road-centreline ROUTE_ID and coordinate order identify each bore.
// Source: https://static.data.gov.hk/td/road-network-v2/CENTERLINE.kmz
const tunnels=[['WH','西區海底隧道','Western Harbour Crossing','106785','106784'],['CH','紅磡海底隧道','Cross-Harbour Tunnel','105057','2905'],['EH','東區海底隧道','Eastern Harbour Crossing','101734','101735']];
export function segmentSpeeds(data,now=Date.now()){
 const feed=data?.segment_speed_list,at=observationTime(feed?.date+'T'+feed?.time);
 if(!Number.isFinite(at)||at>now+60000||now-at>=15*60000)return {at:null,speeds:{}};
 const raw=feed?.segments?.segment||[],speeds={};
 for(const row of Array.isArray(raw)?raw:[raw]){
  const speed=Number(row?.speed);
  if(row?.valid==='Y'&&/^\d+$/.test(row.segment_id)&&String(row.speed??'').trim()&&Number.isFinite(speed)&&speed>=0)speeds[row.segment_id]=speed;
 }
 return {at,speeds};
}
export function tunnelRows(data,now=Date.now()){
 return tunnelsFromSpeeds(segmentSpeeds(data,now));
}
export function tunnelsFromSpeeds({at,speeds}){
 return tunnels.flatMap(([id,name,english,north,south])=>[['kowloon',north,'往九龍','TO KOWLOON'],['hongkong',south,'往香港','TO HONG KONG ISLAND']].map(([direction,segment,directionName,directionEnglish])=>{
  const speed=speeds[segment]??null;
  // Site-derived categories, not the retired dashboard saturation field.
  return {id:id+'-'+direction,name,english,direction:directionName,directionEnglish,speed,state:speed===null?'unavailable':speed<20?'congested':speed<40?'amber':'good',at:Number.isFinite(at)?at:null,segment};
 }));
}
export const stateLabels={good:'暢順',slow:'較慢',amber:'稍慢',congested:'擠塞',closed:'封閉',unavailable:'資料暫不可用'};
export function tunnelMessage(row){const status=row.state==='congested'?'CONGESTED':'SLOW TRAFFIC';return {english:[row.english.toUpperCase(),row.directionEnglish,`${status}: ${row.speed}KM/H`],chinese:[row.name,row.direction,row.state==='congested'?'交通擠塞':'慢車'].join(' '),artwork:'/img/road-sign/traffic-queue.svg',artworkSingle:true,artworkAlt:'車龍',source:'traffic'};}

export function journeySignMessages(rows,now=Date.now()){
 return rows.filter(row=>['slow','amber','congested','closed'].includes(row.state)&&Number.isFinite(row.at)&&row.at<=now+60000&&now-row.at<30*60000).map(row=>journeyMessage({name:row.name,direction:'往'+row.destination,status:stateLabels[row.state],time:row.minutes===null?'':row.minutes+' 分鐘',locationCode:row.location,destinationCode:row.destinationCode}));
}
