import {XMLParser} from 'fast-xml-parser';
import mtrStatus from './mtr-status.js';
import {tunnelRows} from '../js/journey-data.js';
let cache=null;
async function read(url,xml=false){const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('source');return xml?new XMLParser().parse(await r.text()):r.json();}
async function postJson(url){const r=await fetch(url,{method:'POST',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('source');return r.json();}
export default async function handler(req,res){
    if(cache&&Date.now()-cache.at<60000)return res.status(200).json(cache.data);
    const results=await Promise.allSettled([
        read('https://resource.data.one.gov.hk/td/jss/Journeytimev2.xml',true),
        read('https://secure1.info.gov.hk/immd/mobileapps/2bb9ae17/data/CPQueueTimeR.json'),
        read('https://secure1.info.gov.hk/immd/mobileapps/2bb9ae17/data/CPQueueTimeV.json'),
        read('https://www.1823.gov.hk/common/ical/tc.json'),
        new Promise((resolve,reject)=>{mtrStatus(req,{setHeader(){},status(code){this.code=code;return this;},json(data){if(this.code>=400)reject(Error('MTR'));else resolve(data);}}).catch(reject);}),
        read('https://resource.data.one.gov.hk/td/traffic-detectors/irnAvgSpeed-all.xml',true),
        postJson('https://dashboard.data.gov.hk/dashboard/smart_mobility/data/map?clang=tc')
    ]);
    const data={};['journeys','resident','visitor','holidays','mtr'].forEach((key,i)=>{if(results[i].status==='fulfilled')data[key]=results[i].value;});
    if(results[6].status==='fulfilled')data.roadStatus=results[6].value?.data?.road_status||[];
    data.tunnels=tunnelRows(results[5].status==='fulfilled'?results[5].value:null);
    if(!results.some(result=>result.status==='fulfilled'))return res.status(502).json({error:'Live data unavailable'});
    cache={at:Date.now(),data};res.setHeader('Cache-Control','public,max-age=30,s-maxage=60');return res.status(200).json(data);
}
