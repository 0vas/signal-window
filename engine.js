'use strict';
// The UI and the Node tests use the same pure function.
function analyze(raw, threshold = 10, minimum = 10) {
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 100 ||
      !Number.isSafeInteger(minimum) || minimum < 1) throw Error('Check the limits.');
  const buckets = new Map(), rejected = [];
  let valid = 0, errors = 0;
  for (const [index, line] of raw.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    try {
      const {time, service, status, ms} = JSON.parse(line);
      if (typeof time !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(time) ||
          !Number.isFinite(Date.parse(time)) || new Date(time).toISOString().replace('.000', '') !== time)
        throw Error('Invalid UTC timestamp');
      if (typeof service !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(service) ||
          !Number.isInteger(status) || status < 100 || status > 599 ||
          !Number.isFinite(ms) || ms < 0 || ms > 86400000) throw Error('Invalid request fields');
      const minute = time.slice(0, 16), key = minute + '/' + service;
      if (!buckets.has(key)) buckets.set(key, {minute, service, failures:0, times:[]});
      const b = buckets.get(key);
      b.times.push(ms);
      valid++;
      if (status >= 500) { b.failures++; errors++; }
    } catch { rejected.push(index + 1); }
  }
  if (!valid) throw Error('No valid requests. Check the JSON Lines format and UTC times.');
  const rows = Array.from(buckets.values(), ({minute, service, failures, times}) => {
    times.sort((a, b) => a - b);
    const count = times.length;
    const rate = failures * 100 / count;
    const p95 = times[Math.ceil(count * .95) - 1];
    const state = count < minimum ? 'Low volume' : rate >= threshold ? 'Alert' : 'Below limit';
    return {minute, service, count, failures, rate, p95, state};
  }).sort((a,b) => b.rate-a.rate || a.minute.localeCompare(b.minute) || a.service.localeCompare(b.service));
  return {valid, errors, rejected, threshold, minimum, rows};
}
if (typeof module !== 'undefined') module.exports = { analyze };
