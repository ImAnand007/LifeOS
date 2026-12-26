import test from 'node:test';
import assert from 'node:assert/strict';
const m = await import('../public/models.js'), { Mesh } = await import('../public/gl.js');
const none = () => {}, rows = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const kinds = {
  lanes: n => m.lanes(rows(n, i => ({ id: i ? 'b' + i : '', title: 'Version ' + i, detail: '', values: rows(8, d => d * i * 40) })), 360, none),
  market: n => m.market(rows(n, i => ({ id: 'g' + i, title: 'Item', quantity: '1', aisle: 'Aisle ' + i % 11, done: i % 3 === 0 })), none, none),
  shelf: n => m.shelf(rows(n, i => ({ id: 'n' + i, title: 'Note', detail: '', tag: i % 2 ? 'work' : '', length: i * 5000 })), 'n0', none),
  gallery: n => m.gallery(rows(n, i => ({ id: 'v' + i, title: 'Card', detail: '', color: 'green', image: i % 2 ? 'x' : '' })), (_, across) => rows(across * 4, () => '#336699'), none),
  robot: n => m.robot(rows(n, i => ({ name: 'Ask ' + i, text: 'Text' })), true, none),
  apartment: n => m.apartment({ key: 'k', floors: n % 2 ? rows(7, i => ({ id: 'floor' + i, title: 'Floor', detail: '', on: i % 2 === 0, now: i === 1 })) : [], windows: n % 2 ? [] : rows(n, i => ({ id: 'r' + i, title: 'Step', detail: '', on: i % 2 === 0, must: i % 3 === 0 })), door: { open: n > 2, mark: '', detail: '' }, water: Math.max(1, n), drunk: n, task: n ? 'First' : '', night: n % 2 === 0, hint: '', habits: rows(n, i => ({ id: 'h' + i, title: 'Habit', detail: '', streak: i, done: i % 2 === 0 })) }, none),
  drums: n => m.drums(rows(n, i => ({ id: 'tasks', title: 'Kind ' + i, count: i * 100 })), none),
};
for (const [name, make] of Object.entries(kinds)) test(`the ${name} model holds up when empty, small and very full`, () => {
  for (const n of [0, 1, 2, 9, 80]) {
    const model = make(n), mesh = new Mesh();
    const glass = new Mesh();
    model.build(mesh, () => 1, glass);
    model.build(new Mesh(), () => 0, new Mesh());
    assert.ok(glass.data.every(Number.isFinite));
    assert.equal(mesh.data.length % 30, 0);
    assert.ok(mesh.data.every(Number.isFinite), `${name} with ${n}`);
    assert.equal(new Set(model.pins.map(p => p.id)).size, model.pins.length);
    assert.ok([model.size, model.aim, model.half ?? 1, ...model.pins.flatMap(p => [...p.at, p.wide, p.tall])].every(Number.isFinite));
  }
});
