import test from 'node:test';
import assert from 'node:assert/strict';
import * as s from '../public/store.js';
import { sample } from '../public/sample.js';
import { answer, findDate } from '../public/assistant.js';
import { ics } from '../public/views.js';
const day = '2026-12-24';
const port = (init = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); } }; };
const v1 = JSON.stringify({ version: 1, tasks: [{ id: 'a', title: 'Old', date: day, done: false }] });

test('sample and fresh workspaces are valid', () => { assert.deepEqual(s.validate(s.fresh()), s.fresh()); const x = sample(day); assert.deepEqual(s.validate(x), x); sample('2027-01-01'); });
test('v0.1 data migrates and the original is kept', () => { const p = port({ [s.LEGACY_KEY]: v1 }), r = new s.Repository(p); assert.equal(r.migrated, true); assert.equal(r.data.tasks[0].title, 'Old'); r.save(d => { d.tasks[0].done = true; }); assert.equal(p.m.get(s.LEGACY_KEY), v1); assert.equal(new s.Repository(p).data.tasks[0].done, true); });
test('unreadable data blocks saving and is not overwritten', () => { const p = port({ [s.KEY]: '{bad' }), r = new s.Repository(p); assert.ok(r.blocked); assert.throws(() => r.save(() => {})); assert.equal(p.m.get(s.KEY), '{bad'); });
test('stale tabs cannot overwrite newer data', () => { const p = port(), a = new s.Repository(p), b = new s.Repository(p); a.save(d => { d.settings.name = 'A'; }); assert.throws(() => b.save(d => { d.settings.name = 'B'; }), /Another tab/); assert.equal(new s.Repository(p).data.settings.name, 'A'); });
test('failed changes leave data alone', () => { const r = new s.Repository(port()); assert.throws(() => r.save(d => { d.tasks.push({ ...s.task({ title: 'x', date: day }), minutes: -1 }); })); assert.equal(r.data.tasks.length, 0); });
test('import keeps a previous copy and rejects bad files', () => { const p = port(), r = new s.Repository(p); r.save(d => { d.settings.name = 'Before'; }); assert.throws(() => r.import('{"version":9}')); assert.equal(r.data.settings.name, 'Before'); r.import(v1); assert.match(p.m.get(s.BACKUP_KEY), /Before/); r.import(p.m.get(s.BACKUP_KEY)); assert.equal(r.data.settings.name, 'Before'); });
test('only local image data is accepted', () => { const x = s.fresh(); x.visions = [{ id: 'v', title: 'V', detail: '', color: 'green', image: 'https://example.com/a.png' }]; assert.throws(() => s.validate(x)); });
test('repeating tasks create one next task', () => { const d = s.fresh(); d.tasks = [s.task({ id: 't', title: 'R', date: '2026-12-31', recurrence: 'daily' })]; s.toggleTask(d, 't'); s.toggleTask(d, 't'); s.toggleTask(d, 't'); assert.deepEqual(d.tasks.map(t => t.date), ['2026-12-31', '2027-01-01']); });
test('streaks, repeating events and overlaps', () => { assert.equal(s.streak({ days: ['2026-12-23', '2026-12-22'] }, day), 2); const d = s.fresh(); d.events = [{ id: 'e', title: 'E', date: '2026-12-17', time: '10:00', minutes: 60, repeat: 'weekly', until: day }]; d.tasks = [s.task({ title: 'T', date: day, time: '10:30' })]; assert.equal(s.conflicts(d, day).length, 1); assert.equal(s.eventsOn(d, '2026-12-31').length, 0); });
test('timeline merge and undo', () => { let d = s.fresh(); d.tasks = [s.task({ id: 'a', title: 'A', date: day, minutes: 300, priority: 'low' }), s.task({ id: 'b', title: 'B', date: day, minutes: 300 })]; const b = s.suggestBranch(d, day); assert.deepEqual(b.moves.map(m => m.id), ['a']); d.branches = [b]; const m = s.mergeBranch(d, b.id, ['a']); assert.equal(m.tasks[0].date, '2026-12-25'); assert.equal(s.undoMerge(m, m.history[0].id).tasks[0].date, day); });
test('money uses whole minor units', () => { assert.equal(s.amountCents('19.9'), 1990); for (const x of ['-1', '1.234', 'a', '']) assert.throws(() => s.amountCents(x)); });
test('assistant reads tasks and only changes data through its action', () => { const d = s.fresh(), r = answer(d, 'Add task call the dentist tomorrow at 5pm for 20 min', day); assert.equal(d.tasks.length, 0); r.action.run(d); const t = d.tasks[0]; assert.deepEqual([t.title, t.date, t.time, t.minutes], ['Call the dentist', '2026-12-25', '17:00', 20]); s.validate(d); });
test('assistant logs money and groceries', () => { const d = s.fresh(); answer(d, 'Spent 250.50 on lunch', day).action.run(d); assert.equal(d.transactions[0].amount, 25050); answer(d, 'Add milk and eggs to groceries', day).action.run(d); assert.deepEqual(d.groceries.map(g => g.title), ['Milk', 'Eggs']); s.validate(d); assert.equal(answer(d, 'spent 0 on x', day).action, undefined); });
test('assistant previews and logs grouped income and expenses without losing digits', () => {
  const d = s.fresh();
  const r = answer(d, 'I received Rs. 1,23,456.70 from design tomorrow', day);
  assert.deepEqual(r.lines, ['Design: 1,23,456.70 INR, 2026-12-25']);
  assert.equal(d.transactions.length, 0);
  r.action.run(d);
  answer(d, 'spent ₹ 1,234,567 online', day).action.run(d);
  assert.deepEqual(d.transactions.map(t => [t.type, t.amount, t.title]), [
    ['income', 12345670, 'Design'], ['expense', 123456700, 'Online']
  ]);
  s.validate(d);
});
test('a payment can end with punctuation before the description or at the end of a sentence', () => {
  for (const [input, cents, title] of [
    ['paid 40/- for tea', 4000, 'Tea'], ['spent 250.', 25000, 'Expense'],
    ['spent 250: lunch', 25000, 'Lunch'], ['spent 250, for lunch', 25000, 'Lunch'],
    ['paid ₹1,250.50! travel', 125050, 'Travel'],
  ]) {
    const d = s.fresh();
    const reply = answer(d, input, day);
    assert.ok(reply.action, input);
    reply.action.run(d);
    assert.deepEqual(d.transactions.map(t => [t.amount, t.title]), [[cents, title]]);
  }
});
test('assistant rejects incomplete or malformed amounts instead of taking a numeric prefix', () => {
  for (const amount of ['12,34', '1,234,56', '12.999', '1.234,56', '1,000,000,000', '2k']) {
    const r = answer(s.fresh(), `paid ${amount} for dinner`, day);
    assert.equal(r.action, undefined);
    assert.match(r.text, /amount/i);
  }
});
test('assistant finds weekdays and admits what it cannot do', () => { assert.equal(findDate('gym on friday', day).date, '2026-12-25'); assert.equal(findDate('gym thursday', day).date, '2026-12-31'); assert.match(answer(s.fresh(), 'sing', day).text, /did not understand/); });
test('calendar export escapes text and crosses midnight', () => { const t = ics([{ id: 'e', title: 'A, b; c', date: '2026-12-31', time: '23:30', minutes: 60, repeat: 'daily', until: '2027-01-05' }]); assert.match(t, /SUMMARY:A\\, b\\; c/); assert.match(t, /DTEND:20270101T003000/); assert.match(t, /UNTIL=20270105T235959/); });
