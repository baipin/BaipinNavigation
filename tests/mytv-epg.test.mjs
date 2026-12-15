import assert from 'node:assert/strict';
import {parseFreeChannels,myTvRows} from '../server/mytv-epg.js';

const channelList=[
    {channel_no:1,name_tc:'SUPER FREE (免費)',network_code:'CWIN',path:'superfree',channel_categories:[{name_en:'Free'}]},
    {channel_no:90,name_tc:'Paid channel',network_code:'PAID',channel_categories:[{name_en:'TVB'}]}
];
const channels=parseFreeChannels(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({props:{pageProps:{channelList}}})}</script>`);
assert.equal(channels.length,1);
assert.equal(channels[0].name,'SUPER FREE');
const data=[{network_code:'CWIN',item:[{date:'2026-12-15',epg:[
    {start_datetime:'2026-12-15 23:30:00',programme_title_tc:'跨午夜節目',episode_synopsis_tc:'節目簡介'},
    {start_datetime:'2026-12-16 01:00:00',programme_title_tc:'深夜節目'}
]},{date:'2026-12-16',epg:[
    {start_datetime:'2026-12-16 06:00:00',programme_title_tc:'早晨節目'},
    {start_datetime:'2026-12-16 07:00:00',programme_title_tc:'下一節目'}
]}]}];
const [row]=myTvRows(channels,data,'2026-12-16',30);
assert.equal(row.program,'跨午夜節目');
assert.equal(row.schedule[0].startMinute,-30);
assert.equal(row.schedule[0].endMinute,60);
assert.equal(row.schedule[0].startAt,'2026-12-15T15:30:00.000Z');
assert.equal(row.schedule[0].endAt,'2026-12-15T17:00:00.000Z');
assert.equal(row.schedule[0].description,'節目簡介');
assert.equal(row.liveUrl,'https://www.mytvsuper.com/tc/live/1/superfree/');
assert.equal(myTvRows(channels,[],'2026-12-16',30)[0].status,'unavailable');
console.log('PASS: official free-channel selection, overnight schedules, calendar timestamps and unavailable data.');
