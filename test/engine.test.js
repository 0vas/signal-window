const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {analyze} = require('../engine');
const row = (ms, status=200, service='api',time='2026-12-13T09:00:30Z') =>
  JSON.stringify({time,service,status,ms});
const run = (rows,...limits) => analyze(rows.join('\n'),...limits);
test('p95 uses numeric nearest rank for twenty unordered durations', () => {
  const r = run(Array.from({length:20}, (_,i) => row(20-i)));
  assert.equal(r.rows[0].p95,19);
});
test('a boundary breach counts and a 404 is not a server failure', () => {
  const r=run([row(20,500),row(4,404),...Array(8).fill(row(1))]);
  assert.equal(r.errors,1);
  assert.equal(r.rows[0].state,'Alert');
});
test('a single failure cannot trigger a ten-request rule', () => {
  assert.equal(run([row(10,503)]).rows[0].state,'Low volume');
});
test('same clock minute across dates or services stays separate', () => {
  assert.equal(run([row(1),row(2,200,'web'),row(9,200,'api','2026-12-14T09:00:30Z')]).rows.length,3);
});
test('invalid dates, malformed lines and negative latency are reported', () => {
  assert.deepEqual(run([row(0),row(-1),'bad',row(2,200,'web','2026-02-30T09:00:00Z')]).rejected,[2,3,4]);
  assert.throws(()=>analyze('bad'),/No valid/);
});
test('invalid limits are rejected', () => {
  assert.throws(()=>analyze(row(1),0,1));assert.throws(()=>analyze(row(1),10,1.1));
});
test('the bundled incident has two threshold breaches', () => {
  const r=analyze(readFileSync(__dirname+'/../sample/requests.jsonl','utf8'));
  assert.equal(r.valid,240); assert.equal(r.errors,17); assert.equal(r.rejected.length,2);
  assert.deepEqual(r.rows.filter(b=>b.state==='Alert').map(b=>b.failures),[9,5]);
  assert.equal(analyze(readFileSync(__dirname+'/../sample/requests.jsonl','utf8'),20).rows.filter(b=>b.state==='Alert').length,1);
});
