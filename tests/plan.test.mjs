import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, Repository, task } from '../public/store.js';
import { capture, freeSlot, placeTask, planDay, runLate } from '../public/plan.js';
const day = '2026-12-24', times = d => d.tasks.map(t => t.time);
const event = (time, minutes) => ({ id: 'e' + time, title: 'Event', date: day, time, minutes, repeat: 'none', until: '' });

test('free time skips what is busy and rounds up to a quarter', () => {
  assert.equal(freeSlot([{ start: 540, end: 600 }], 30, 541), 600);
  assert.equal(freeSlot([{ start: 540, end: 600 }, { start: 615, end: 700 }], 30, 540), 705);
  assert.equal(freeSlot([], 30, 1425), null);
});
test('planning fills gaps by importance and never overlaps', () => {
  const d = fresh();
  d.events = [event('09:00', 60)];
  d.tasks = [task({ title: 'Low', date: day, priority: 'low' }), task({ title: 'High', date: day, priority: 'high', minutes: 60 }), task({ title: 'Done', date: day, done: true }), task({ title: 'Other day', date: '2026-12-25' })];
  assert.equal(planDay(d, day, 480), 2);
  assert.deepEqual(times(d), ['10:00', '08:00', '', '']);
});
test('a full day leaves tasks without a time', () => {
  const d = fresh();
  d.events = [event('00:00', 1440)];
  d.tasks = [task({ title: 'A', date: day })];
  assert.equal(planDay(d, day, 480), 0);
  assert.equal(placeTask(d, d.tasks[0].id, 480), null);
  assert.equal(d.tasks[0].time, '');
});
test('running late moves open tasks, not events, finished or earlier ones', () => {
  const d = fresh();
  d.events = [event('12:00', 60)];
  d.tasks = [task({ title: 'Earlier', date: day, time: '08:00' }), task({ title: 'Next', date: day, time: '11:15' }), task({ title: 'After', date: day, time: '13:00' }), task({ title: 'Done', date: day, time: '14:00', done: true })];
  assert.equal(runLate(d, day, 660), 2);
  assert.deepEqual(times(d), ['08:00', '13:00', '13:30', '14:00']);
  assert.equal(d.events[0].time, '12:00');
});
test('running late never pushes a task past midnight', () => {
  const d = fresh();
  d.tasks = [task({ title: 'Late', date: day, time: '23:30' })];
  assert.equal(runLate(d, day, 1380), 0);
  assert.equal(d.tasks[0].time, '23:30');
});
test('quick notes become tasks, groceries and spending', () => {
  const d = fresh(), said = capture(d, 'Gym at 5, buy milk, call Sam tomorrow at 09:30 for 1h, spent 250 on lunch', day);
  assert.equal(said.length, 4);
  assert.deepEqual(d.tasks.map(t => [t.title, t.date, t.time, t.minutes]), [['Gym', day, '17:00', 30], ['Call Sam', '2026-12-25', '09:30', 60]]);
  assert.equal(d.groceries[0].title, 'Milk');
  assert.equal(d.transactions[0].amount, 25000);
  assert.deepEqual(capture(fresh(), ' , ;', day), []);
});
test('quick notes keep commas inside an amount and split the surrounding list', () => {
  const d = fresh();
  const said = capture(d, 'buy milk, spent ₹1,250.50 on groceries,call Sam; paid 3,000 for rent\nGym at 5', day);
  assert.equal(said.length, 5);
  assert.deepEqual(d.transactions.map(t => [t.title, t.amount]), [['Groceries', 125050], ['Rent', 300000]]);
  assert.deepEqual(d.tasks.map(t => t.title), ['Call Sam', 'Gym']);
  assert.deepEqual(d.groceries.map(g => g.title), ['Milk']);
});
test('commas between numbered tasks still separate notes', () => {
  const d = fresh();
  capture(d, 'Read chapter 1,200 steps,paid 25,buy eggs', day);
  assert.deepEqual(d.tasks.map(t => t.title), ['Read chapter 1', '200 steps']);
  assert.equal(d.transactions[0].amount, 2500);
  assert.equal(d.groceries[0].title, 'Eggs');
});
test('a numbered task can immediately follow a decimal payment', () => {
  for (const [amount, cents] of [['25.50', 2550], ['Rs.1,250.50', 125050]]) {
    const d = fresh();
    capture(d, `paid ${amount},200 steps`, day);
    assert.deepEqual(d.transactions.map(t => t.amount), [cents]);
    assert.deepEqual(d.tasks.map(t => t.title), ['200 steps']);
  }
});
test('a currency marker after the amount stays out of the payment title', () => {
  const d = fresh();
  capture(d, 'paid 500rs for tea, spent 20$ on lunch, paid 1,250.50Rs. for rent, earned 60₹', day);
  assert.deepEqual(d.transactions.map(t => [t.title, t.amount]), [
    ['Tea', 50000], ['Lunch', 2000], ['Rent', 125050], ['Income', 6000],
  ]);
  assert.equal(d.tasks.length, 0);
});
test('a malformed payment cannot save part of a quick note', () => {
  const repo = new Repository({ getItem: () => null, setItem: () => {} });
  for (const amount of ['1,25', '12k', '12rs2', '20$extra']) {
    assert.throws(() => repo.save(d => { capture(d, `buy milk, paid ${amount} for lunch`, day); }), /amount/i);
  }
  assert.equal(repo.data.transactions.length, 0);
  assert.equal(repo.data.groceries.length, 0);
  assert.equal(repo.data.tasks.length, 0);
});
test('the greeting follows the clock and uses the name', async () => {
  const { greeting } = await import('../public/views.js');
  assert.deepEqual([4, 5, 11, 12, 16, 17, 23].map(n => greeting('', n)), ['Good evening', 'Good morning', 'Good morning', 'Good afternoon', 'Good afternoon', 'Good evening', 'Good evening']);
  assert.equal(greeting('Asha', 8), 'Good morning, Asha');
});
test('unfinished tasks move to today, without old times, doubles or anything older than a week', async () => {
  const { carryOver, unfinished } = await import('../public/plan.js'), { fresh, task } = await import('../public/store.js');
  const d = fresh(), today = '2026-12-25';
  d.tasks = [task({ title: 'Late', date: '2026-12-24', time: '09:00' }), task({ title: 'Done', date: '2026-12-24', done: true }), task({ title: 'Old', date: '2026-12-10' }), task({ title: 'Edge', date: '2026-12-18' }), task({ title: 'Later', date: '2026-12-26', time: '08:00' }),
    task({ title: 'Daily', date: '2026-12-24', series: 's1' }), task({ title: 'Daily', date: today, series: 's1' }), task({ title: 'Weekly', date: '2026-12-22', series: 's2' }), task({ title: 'Weekly', date: '2026-12-23', series: 's2' })];
  assert.deepEqual(unfinished(d, today).map(t => t.title), ['Late', 'Edge', 'Weekly']);
  carryOver(d, today);
  assert.equal(d.tasks[0].date + d.tasks[0].time, today);
  assert.equal(d.tasks[4].time, '08:00');
  assert.equal(unfinished(d, today).length, 0);
});
