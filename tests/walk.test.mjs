import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
const w = await import('../public/walk.js'), s = await import('../public/store.js'), today = '2026-12-25';
const zip = files => {
  const parts = [], dir = []; let at = 0;
  for (const [name, text, packed = true] of files) {
    const n = Buffer.from(name), raw = Buffer.from(text), body = packed ? deflateRawSync(raw) : raw, head = Buffer.alloc(30), c = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(packed ? 8 : 0, 8); head.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(packed ? 8 : 0, 10); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(head, n, body); dir.push(c, n); at += 30 + n.length + body.length;
  }
  const d = Buffer.concat(dir), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(d.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, d, end]);
};
const file = (body, name) => new File([body], name);
const rec = (kind, source, day, value, unit) => `<Record type="HKQuantityTypeIdentifier${kind}" sourceName="${source}" unit="${unit}" creationDate="${day} 09:00:00 +0530" startDate="${day} 08:00:00 +0530" endDate="${day} 08:10:00 +0530" value="${value}"/>\n`;
const apple = '<?xml version="1.0"?><!DOCTYPE HealthData [<!ELEMENT HealthData ANY>]><HealthData>' + rec('StepCount', 'iPhone', '2026-12-24', 3000, 'count') + rec('StepCount', 'iPhone', '2026-12-24', 1000, 'count') + rec('StepCount', 'Watch &amp; Co', '2026-12-24', 5200, 'count') + rec('DistanceWalkingRunning', 'iPhone', '2026-12-24', 3.1, 'km') + rec('HeartRate', 'Watch', '2026-12-24', 90, 'count/min') + rec('DistanceWalkingRunning', 'iPhone', '2026-12-23', 1, 'mi') + rec('StepCount', 'iPhone', '2030-01-01', 9, 'count') + '</HealthData>';

test('one number is enough for a walk', () => {
  assert.deepEqual(w.measure(4000, 'steps'), { steps: 4000, meters: 3000 });
  assert.deepEqual(w.measure(3, 'km'), { steps: 4000, meters: 3000 });
  assert.deepEqual(w.measure(20, 'minutes'), { steps: 2000, meters: 1500 });
});
test('typed walks add up and are never counted on top of the device', () => {
  const d = s.fresh(), add = (id, steps, source = 'manual') => d.walks.push({ id, date: today, steps, meters: steps, source });
  add('a', 1000); add('b', 500); assert.equal(w.walked(d, today).steps, 1500);
  w.putDevice(d, [{ date: today, steps: 6000, meters: 4000 }]); assert.equal(w.walked(d, today).steps, 6000);
  w.putDevice(d, [{ date: today, steps: 7000, meters: 5000 }]); assert.equal(d.walks.length, 3); assert.equal(w.walkedIn(d, [today, '2026-12-24']).steps, 7000);
  assert.deepEqual(s.validate(JSON.parse(JSON.stringify(d))).walks, d.walks);
});
test('Apple Health is read from xml and zip, without counting phone and watch twice', async () => {
  const expected = [{ date: '2026-12-23', steps: 2145, meters: 1609 }, { date: '2026-12-24', steps: 5200, meters: 3100 }];
  assert.deepEqual(await w.readExport(file(apple, 'export.xml'), today), expected);
  assert.deepEqual(await w.readExport(file(zip([['apple_health_export/export_cda.xml', '<x/>'], ['apple_health_export/export.xml', apple]]), 'export.zip'), today), expected);
  for (const size of [1, 7, 300]) assert.deepEqual(await w.readApple((async function* () { for (let i = 0; i < apple.length; i += size) yield apple.slice(i, i + size); })(), today), expected);
});
test('Samsung, Google Fit and Fitbit tables are read', async () => {
  const day = Date.parse('2026-12-24T00:00:00Z');
  assert.deepEqual(w.readTable(`com.samsung.shealth.tracker.pedometer_day_summary,6230001,4\nstep_count,distance,calorie,day_time\n4000,2900.5,120,${day},\n6100,4300.2,180,${day},\n`, today), [{ date: '2026-12-24', steps: 6100, meters: 4300 }]);
  const fit = 'Date,Move Minutes count,Distance (m),Step count\n2026-12-23,30,2000.4,2700\n2026-12-24,,,\n';
  assert.deepEqual(await w.readExport(file(zip([['Takeout/Fit/Daily activity metrics/2026-12-23.csv', 'Start time,End time,Step count\n00:00:00.000+05:30,00:15:00.000+05:30,12\n'], ['Takeout/Fit/Daily activity metrics/Daily activity metrics.csv', fit, false]]), 'takeout.zip'), today), [{ date: '2026-12-23', steps: 2700, meters: 2000 }]);
  assert.deepEqual(w.readTable('Activities\nDate,Calories Burned,Steps,Distance\n"24-12-2026","2,100","8,123","6.1"\n', today), [{ date: '2026-12-24', steps: 8123, meters: 6100 }]);
  assert.deepEqual(w.readTable('Date;Steps\n2026-12-24 08:00;100\n2026-12-24 09:00;250\n', today), [{ date: '2026-12-24', steps: 350, meters: 263 }]);
});
test('unclear and unrelated files are refused with a reason', async () => {
  assert.throws(() => w.readTable('Date,Steps\n05/06/2026,100\n', today), /day first or month first/);
  await assert.rejects(w.readExport(file('Name,Age\nA,3\n', 'x.csv'), today), /No steps/);
  await assert.rejects(w.readExport(file('PK\u0003\u0004 broken', 'x.zip'), today), /could not be opened/);
});
test('older saves without walks still open, and bad walks are refused', () => {
  const old = JSON.parse(JSON.stringify(s.fresh())); delete old.walks; delete old.settings.stepGoal;
  assert.deepEqual([s.validate(old).walks, s.validate(old).settings.stepGoal], [[], 8000]);
  assert.throws(() => s.validate({ ...s.fresh(), walks: [{ id: 'a', date: today, steps: -1, meters: 0, source: 'manual' }] }));
});
