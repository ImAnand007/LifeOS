import test from 'node:test';
import assert from 'node:assert/strict';
import { angleOf, clock, layout, timeAt } from '../public/island.js';
const at = (minutes, r = 3.7) => timeAt(Math.sin(angleOf(minutes)) * r, -Math.cos(angleOf(minutes)) * r);
test('dropping on the island gives the hour it was dropped at', () => { for (let m = 0; m < 1440; m += 15) assert.equal(at(m), m); assert.equal(at(1436), 0); assert.equal(at(547), 540); });
test('dropping near the pond clears the time', () => assert.equal(at(600, 1.5), null));
test('clock text stays inside one day', () => { assert.equal(clock(0), '00:00'); assert.equal(clock(1439.8), '00:00'); assert.equal(clock(1455), '00:15'); assert.equal(clock(1065), '17:45'); });
test('buildings that start together do not share a spot', () => { const item = (id, start) => ({ id, start, minutes: 30 }); const p = layout([item('a', 600), item('b', 600), item('c', null), item('d', null)]); assert.equal(p.size, 4); const all = [...p.values()]; all.forEach((x, i) => all.slice(i + 1).forEach(y => assert.ok(Math.hypot(x[0] - y[0], x[2] - y[2]) > .5))); });
