import {XMLParser} from 'fast-xml-parser';
import mtrStatus from './mtr-status.js';
import {tunnelsFromSpeeds,segmentSpeeds,tunnelSource} from '../js/journey-data.js';
let cache=null,inFlight=null;
async function read(url,xml=false){const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('source');return xml?new XMLParser().parse(await r.text()):r.json();}
async function loadSnapshot(req){
    const results=await Promise.allSettled([
        read('https://resource.data.one.gov.hk/td/jss/Journeytimev2.xml',true),
        read('https://secure1.info.gov.hk/immd/mobileapps/2bb9ae17/data/CPQueueTimeR.json'),
        read('https://secure1.info.gov.hk/immd/mobileapps/2bb9ae17/data/CPQueueTimeV.json'),
        read('https://www.1823.gov.hk/common/ical/tc.json'),
        new Promise((resolve,reject)=>{mtrStatus(req,{setHeader(){},status(code){this.code=code;return this;},json(data){if(this.code>=400)reject(Error('MTR'));else resolve(data);}}).catch(reject);}),
        read(tunnelSource,true)
    ]);
    const data={};['journeys','resident','visitor','holidays','mtr'].forEach((key,i)=>{if(results[i].status==='fulfilled')data[key]=results[i].value;});
    const feed=results[5].status==='fulfilled'?results[5].value:null;
    data.roadStatus=segmentSpeeds(feed);
    data.tunnels=tunnelsFromSpeeds(data.roadStatus);
    if(!results.some(result=>result.status==='fulfilled'))return null;
    const {roadStatus,...sign}=data;
    const summary={journeys:data.journeys,tunnels:data.tunnels};
    cache={at:Date.now(),data,sign,summary,map:{...summary,roadStatus}};
    return cache;
}
export default async function handler(req,res){
    // All public views share one upstream refresh per warm server instance.
    let snapshot=cache;
    if(!snapshot||Date.now()-snapshot.at>=60000){
        if(!inFlight)inFlight=loadSnapshot(req).finally(()=>{inFlight=null;});
        snapshot=await inFlight;
    }
    if(!snapshot)return res.status(502).json({error:'Live data unavailable'});
    const view=new URL(req.url||'/','https://localhost').searchParams.get('view');
    const body=view==='summary'?snapshot.summary:view==='sign'?snapshot.sign:view==='map'?snapshot.map:snapshot.data;
    const ttl=Math.max(0,60-Math.ceil((Date.now()-snapshot.at)/1000));
    res.setHeader('Cache-Control',`public,max-age=${Math.min(ttl,30)},s-maxage=${ttl}`);
    return res.status(200).json(body);
}
