const {spawnSync}=require('node:child_process');
const {join}=require('node:path');
const {readFileSync}=require('node:fs');
const test=require('node:test');
const assert=require('node:assert/strict');
const run=(args,input='')=>spawnSync(process.execPath,[join(__dirname,'../cli.js'),...args],{input,encoding:'utf8'});
const sample=join(__dirname,'../sample/requests.jsonl');
test('markdown isolates the two alerts and preserves rejected line numbers',()=>{
  const r=run([sample]);
  assert.equal(r.status,0);
  assert.match(r.stdout,/9 \/ 30 .*30.00% .*1001 ms/);
  assert.match(r.stdout,/13, 204/);
  assert.doesNotMatch(r.stdout,/catalog/);
});
test('a gate distinguishes a breach from clean and invalid inputs',()=>{
  assert.equal(run([sample,'--check']).status,1);
  assert.equal(run([sample,'--threshold','31','--check']).status,0);
  assert.equal(run(['-','--check'],'invalid').status,2);
});
test('piped input produces the same result as the dashboard engine',()=>{
  const raw=readFileSync(sample,'utf8');
  const r=run(['-','--json','--threshold','20'],raw);
  assert.deepEqual(JSON.parse(r.stdout),require('../engine').analyze(raw,20));
});
test('reporting an empty or oversized file cannot pass a gate',()=>{
  for(const input of ['', 'x'.repeat(5*1024*1024+1)]) {
    const r=run(['-','--check'],input);
    assert.equal(r.status,2);assert.equal(r.stdout,'');
  }
});
