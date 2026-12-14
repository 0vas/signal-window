'use strict';
const {readFileSync}=require('node:fs');
const {analyze}=require('./engine');
const raw=readFileSync(__dirname+'/sample/requests.jsonl','utf8');
const report=analyze(raw);
const values=Array.from({length:20},(_,i)=>i+1);
console.log(JSON.stringify({
  report,
  alertsAt20Percent:analyze(raw,20).rows.filter(r=>r.state==='Alert').length,
  percentileCheck:{
    input:'1 to 20 milliseconds',
    zeroBasedFloorIndexValue:values[Math.floor(.95*values.length)],
    nearestRankValue:values[Math.ceil(.95*values.length)-1]
  }
},null,2));
