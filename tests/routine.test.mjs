import test from 'node:test';
import assert from 'node:assert/strict';
const r = await import('../public/routine.js'), s = await import('../public/store.js');
const me = over => ({ age: 30, work: 'Office job', now: ['Mostly sitting'], want: ['Get fit'], span: 'month', wake: '07:00', ...over });

test('every mix of answers gives a routine that can be saved', () => {
  let made = 0;
  for (const age of [0, 8, 15, 17, 30, 64, 80, 120]) for (const work of [...r.works, 'Nurse', '']) for (const wake of ['05:00', '07:00', '12:00', '23:30']) for (const [span] of r.spans) for (const [now, want] of [[[], []], [r.lives, r.wants], [['Late nights'], ['Better sleep']], [['Irregular meals', 'Often stressed'], ['Save money']]]) {
    const rows = r.buildRoutine(me({ age, work, wake, span, now, want })), d = s.fresh();
    d.routine = rows; d.profile = me({ age, work, wake, span, now, want });
    assert.deepEqual(s.validate(JSON.parse(JSON.stringify(d))).routine, rows);
    const todo = rows.filter(x => x.kind !== 'avoid'), avoid = rows.filter(x => x.kind === 'avoid');
    assert.ok(todo.some(x => x.kind === 'must') && avoid.length >= 3 && avoid.length <= 6);
    assert.ok(todo.length <= 11 && todo.every(x => x.time));
    assert.equal(new Set(rows.map(x => x.title)).size, rows.length);
    made++;
  }
  assert.ok(made > 1000);
});
test('answers change the routine', () => {
  const titles = over => r.buildRoutine(me(over)).map(x => x.title).join('\n');
  assert.match(titles({ work: 'Student' }), /Study the hardest subject/);
  assert.match(titles({ now: ['Lots of screen time'] }), /No phone in the first 30 minutes/);
  assert.match(titles({ now: ['Late nights'] }), /No tea, coffee or energy drinks after 15:00/);
  assert.match(titles({ age: 70 }), /Gentle walk/);
  assert.match(titles({ want: ['Save money'] }), /what you spent/);
  assert.equal(r.buildRoutine(me()).find(x => x.title === 'Go to bed').time, '23:00');
  assert.equal(r.buildRoutine(me({ age: 15 })).find(x => x.title === 'Go to bed').time, '22:00');
  assert.ok(r.buildRoutine(me({ span: 'days', now: r.lives, want: r.wants })).filter(x => x.kind !== 'avoid').length <= 7);
});
test('typed jobs are recognised', () => {
  for (const [work, kind] of [['Nurse', 'shift'], ['college student', 'study'], ['Shop owner', 'business'], ['Video editor', 'creative'], ['Accountant', 'desk'], ['Work from home', 'desk'], ['Homemaker', 'home'], ['Retired teacher', 'retired']]) assert.equal(r.kindOf(work), kind, work);
});
test('things to do are listed in order from waking up, past midnight too', () => {
  const d = s.fresh(); d.profile.wake = '10:00';
  d.routine = [['a', '01:00'], ['b', '10:00'], ['c', '22:00'], ['d', '']].map(([id, time]) => ({ id, kind: 'good', title: id, time, minutes: 5, days: [] }));
  assert.equal(r.doing(d).map(x => x.id).join(''), 'bcad');
});
test('a new routine keeps the history of lines that stay the same', () => {
  const d = s.fresh(); d.routine = r.buildRoutine(me()); d.routine[0].days = ['2026-12-24'];
  r.replaceRoutine(d, r.buildRoutine(me({ want: ['Save money'] })));
  assert.deepEqual(d.routine[0].days, ['2026-12-24']);
});
test('new answers keep the lines someone wrote themselves', () => {
  const d = s.fresh(); d.profile = me(); d.routine = [...r.buildRoutine(me()), { id: 'own', kind: 'good', title: 'Call mum', time: '18:30', minutes: 0, days: [] }];
  const next = r.rebuild(d, me({ want: ['Save money'] })).map(x => x.title);
  assert.ok(next.includes('Call mum') && !next.includes('Exercise, starting easy'));
  assert.deepEqual(r.rebuild(s.fresh(), s.noProfile()), []);
});
test('older saves open without a routine, and bad ones are refused', () => {
  const old = JSON.parse(JSON.stringify(s.fresh())); delete old.routine; delete old.profile;
  const d = s.validate(old);
  assert.deepEqual([d.routine, d.profile], [[], s.noProfile()]);
  for (const bad of [{ profile: { ...s.noProfile(), age: 400 } }, { profile: { ...s.noProfile(), wake: '' } }, { profile: null }, { routine: [{ id: 'x', kind: 'maybe', title: 'x', time: '', minutes: 0, days: [] }] }, { routine: null }]) assert.throws(() => s.validate({ ...s.fresh(), ...bad }));
});
test('there are always distinct ideas for what matters most', () => {
  for (const work of [...r.works, '']) { const ideas = r.matterIdeas(me({ work, want: r.wants }), ['Run 10 km', 'Save', 'Third']); assert.ok(ideas.length >= 5 && ideas.length <= 9 && new Set(ideas).size === ideas.length); assert.equal(ideas[0], 'Work on: Run 10 km'); }
});
