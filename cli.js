#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const {parseArgs} = require('node:util');
const {analyze} = require('./engine');

function handoff(report) {
  const alerts = report.rows.filter(r => r.state === 'Alert');
  const low = report.rows.filter(r => r.state === 'Low volume').length;
  const lines = [
    '# Service incident handoff', '',
    report.valid + ' valid requests • ' + report.errors + ' server errors • ' +
    alerts.length + ' alert windows • ' + low + ' low-volume windows', '',
    'Rule: at least ' + report.threshold + '% HTTP 5xx and at least ' +
    report.minimum + ' requests per service per UTC minute.', ''
  ];
  if (alerts.length) {
    lines.push('| UTC minute | Service | 5xx / requests | Rate | p95 |',
               '|---|---|---:|---:|---:|');
    for (const r of alerts) {
      lines.push('| ' + r.minute.replace('T',' ') + ' | ' + r.service + ' | ' +
        r.failures + ' / ' + r.count + ' | ' + r.rate.toFixed(2) + '% | ' + r.p95 + ' ms |');
    }
    const peak = alerts[0];
    lines.push('', 'Start with ' + peak.service + ' at ' + peak.minute.replace('T',' ') +
      ' UTC. Compare its traces and deployment history with the adjacent minutes.');
  } else {
    lines.push('No eligible window reached the limit.');
  }
  if (report.rejected.length) lines.push('', 'Skipped input lines: ' + report.rejected.join(', ') + '.');
  return lines.join('\n');
}

async function main() {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{
    threshold:{type:'string',default:'10'}, minimum:{type:'string',default:'10'},
    json:{type:'boolean'},check:{type:'boolean'},help:{type:'boolean',short:'h'}
  }});
  const usage='node cli.js FILE|- [--threshold 10] [--minimum 10] [--json] [--check]';
  if (values.help) { console.log(usage); return; }
  if (positionals.length !== 1) throw Error(usage);
  const stream=positionals[0]==='-' ? process.stdin : fs.createReadStream(positionals[0]);
  const chunks=[];
  let size=0;
  for await (const chunk of stream) {
    size+=chunk.length;
    if(size>5*1024*1024) throw Error('Input exceeds 5 MiB. Filter the log first.');
    chunks.push(chunk);
  }
  const r=analyze(Buffer.concat(chunks).toString('utf8'), Number(values.threshold), Number(values.minimum));
  console.log(values.json ? JSON.stringify(r,null,2) : handoff(r));
  if (values.check && r.rows.some(w=>w.state==='Alert')) process.exitCode=1;
}
main().catch(err=>{console.error(err.message);process.exitCode=2;});
