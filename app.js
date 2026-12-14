'use strict';
const $ = id => document.getElementById(id);
let raw, report;
function render() {
  $('error').textContent = '';
  $('results').hidden = $('save').disabled = true;
  try {
    report = analyze(raw, $('rate').valueAsNumber, $('min').valueAsNumber);
    const {valid,errors,rejected,rows} = report;
    const alerts = rows.filter(b => b.state === 'Alert').length;
    $('summary').replaceChildren();
    for (const [label,value] of [['Valid requests',valid],['5xx responses',errors],['Alert windows',alerts],['Rejected lines',rejected.length]]) {
      const card=document.createElement('div');
      for (const [tag,text] of [['small',label],['b',value]]) {
        const el=document.createElement(tag);el.textContent=text;card.append(el);
      }
      $('summary').append(card);
    }
    $('rows').replaceChildren();
    for (const b of rows.slice(0,500)) {
      const tr=$('rows').insertRow();
      for(const value of [b.minute.replace('T',' '), b.service, b.count, b.failures, b.rate.toFixed(2)+'%', b.p95+' ms'])
        tr.insertCell().textContent=value;
      const tag=document.createElement('span');
      tag.textContent=b.state;
      tag.className='status '+(b.state==='Alert'?'alert':b.state==='Low volume'?'low':'');
      tr.insertCell().append(tag);
    }
    $('note').textContent=(rows.length>500?'Showing 500 windows. Export for all results. ':'')+
      (rejected.length?'Skipped input lines '+rejected.slice(0,15).join(', ')+(rejected.length>15?' …':'')+'.':'All lines accepted.');
    $('results').hidden = $('save').disabled = false;
  } catch(e) { $('error').textContent=e.message; }
}
function reset() {
  raw=exampleLog;
  $('source').textContent='requests.jsonl  /  sample';
  $('rate').value=10; $('min').value=10; render();
}
$('reset').onclick=reset;
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0]; if (!file) return;
  e.target.value='';
  try {
    if(file.size>5*1024*1024) throw Error('Select a file up to 5 MiB.');
    raw=await file.text(); $('source').textContent=file.name; render();
  } catch(err) { $('error').textContent=err.message; }
};
$('min').oninput=$('rate').oninput=render;
$('save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  link.download='windows.json'; link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
reset();
