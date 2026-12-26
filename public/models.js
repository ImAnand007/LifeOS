import { rgb } from './gl.js';
import { tones } from './island.js';
// What the 3D stage shows on each page. Heights are always proportional to the number they stand for.
const TURN = Math.PI * 2, tone = (c) => tones[c] ?? tones.cyan, order = ['cyan', 'green', 'amber', 'rose', 'violet'];
const plate = (m, r, top = '#ece9e2') => { m.prism([0, -.12, 0], r, r, .12, 96, top); m.prism([0, -.3, 0], r - .05, r - .05, .18, 96, '#c9c2b5'); m.prism([0, -.5, 0], r - .3, r - .3, .2, 96, '#b8b0a2'); };
/** Even spots on a ring, turned so that a few things never hide behind each other, or a second ring inside it when there are many. */
const spots = (n, r, inner = r * .5) => n === 1 ? [[0, 0, 0]] : Array.from({ length: n }, (_, i) => {
    const outer = n > 8 ? Math.ceil(n * .65) : n, out = i < outer, a = (out ? i / outer : (i - outer + .5) / (n - outer)) * TURN + (n === 2 ? 1.99 : n === 3 ? 1.47 : .3), k = out ? r : inner;
    return [Math.sin(a) * k, 0, Math.cos(a) * k];
});
const flag = (m, at, tall, color) => { m.prism(at, .025, .025, tall, 8, '#2a2d30'); m.prism([at[0] + .2, at[1] + tall - .26, at[2]], .19, .19, .22, 4, color, 0); };
/** A garden: one tree a habit. Trees grow with the streak and blossom once today is done. */
export function garden(rows, toggle) {
    const list = rows.slice(0, 14), at = spots(list.length, 2.9), size = (n) => .8 + Math.min(n, 30) / 30 * .9;
    const pins = list.map((x, i) => ({ id: x.id, at: at[i], title: x.title, detail: `${x.done ? 'Done today' : 'Not done yet'}, ${x.streak} day streak`, wide: .55, tall: 1.75 * size(x.streak), show: list.length < 7, on: x.done, run: () => toggle(x.id) }));
    return { key: 'garden', label: 'Your habits as a garden', hint: 'Press a tree to tick the habit. Drag to turn.', size: 4.4, aim: .9, pins, build: (m, grow) => {
            plate(m, 4.4, '#dfe6d3');
            m.prism([0, 0, 0], .01, .01, .01, 4, '#dfe6d3');
            list.forEach((x, i) => {
                const [px, , pz] = at[i], s = size(x.streak) * grow(x.id), leaf = x.done ? '#ef94b4' : '#7fae78', light = x.done ? '#f8b8cd' : '#9cc490';
                m.prism([px, 0, pz], .62, .62, .05, 40, '#f4f1ea');
                m.prism([px, .05, pz], .09 * s, .06 * s, .85 * s, 12, '#8a7560');
                m.ball([px, 1.15 * s, pz], .46 * s, leaf, 0, 1, 24);
                m.ball([px + .28 * s, .98 * s, pz + .16 * s], .3 * s, light, 0, 1, 20);
                m.ball([px - .26 * s, 1.02 * s, pz - .12 * s], .32 * s, light, 0, 1, 20);
                m.ball([px + .02, 1.48 * s, pz + .05], .28 * s, light, 0, 1, 20);
                // Seven stones, one for each day of the week.
                x.week.forEach((on, n) => { const a = n / 7 * TURN; m.prism([px + Math.sin(a) * .5, .05, pz + Math.cos(a) * .5], .06, .055, on ? .09 : .03, 14, on ? '#e8779c' : '#cfc9bd'); });
            });
        } };
}
/** Mountains: each goal is a peak, coloured up to where you are, with a flag at that height. */
export function peaks(rows, step) {
    const list = rows.slice(0, 9), at = spots(list.length, list.length < 3 ? 1.7 : 2.5, .6), tall = 2.9, r = list.length > 5 ? 1.05 : 1.45;
    return { key: 'peaks', label: 'Your goals as mountains', hint: 'Press a mountain to add one. The flag shows how far up you are.', size: 4.5, aim: 1.05, pitch: .34,
        pins: list.map((g, i) => ({ id: g.id, at: at[i], title: g.title, detail: `${Math.floor(g.share * 100)}%, ${g.detail}`, wide: r * .6, tall: tall + .1 + (g.share >= 1 ? .5 : 0), show: list.length < 6, run: () => step(g.id) })),
        build: (m, grow) => {
            plate(m, 4.4, '#e4e8ea');
            list.forEach((g, i) => {
                const p = at[i], c = tone(order[i % 5]), share = Math.min(1, Math.max(0, g.share)), k = grow(g.id), top = tall * k, cut = Math.max(.001, top * share), side = r * (1 - share), turn = i * .7;
                if (share > 0)
                    m.prism(p, r, side, cut, 7, c, turn, 0, .05);
                if (share < 1)
                    m.prism([p[0], share ? cut : 0, p[2]], side, 0, top - (share ? cut : 0), 7, '#ffffff', turn, 0, .05);
                for (let n = 0; n < 5; n++) {
                    const a = n * 1.7 + i, far = r + .16;
                    m.prism([p[0] + Math.sin(a) * far, 0, p[2] + Math.cos(a) * far], .1, 0, .3, 7, '#5f8f6b');
                }
                const a = turn + .2;
                flag(m, share >= 1 ? [p[0], top, p[2]] : [p[0] + Math.sin(a) * side, share ? cut : 0, p[2] + Math.cos(a) * side], .62, '#e8452b');
            });
        } };
}
/** Stacks of coins: one for each kind of spending. */
export function coins(rows, picked, pick) {
    const list = rows.slice(0, 9), max = Math.max(1, ...list.map(x => x.amount)), at = spots(list.length, 2.6, .7), tall = (n) => Math.max(.12, n / max * 3);
    return { key: 'coins', label: 'Your spending as stacks of coins', hint: 'Press a stack to see only those entries.', size: 4.3, aim: 1.05, pitch: .42,
        pins: list.map((x, i) => ({ id: x.name, at: at[i], title: x.name, detail: x.text, wide: .55, tall: tall(x.amount), show: list.length < 7, on: picked === x.name, run: () => pick(x.name) })),
        build: (m, grow) => {
            plate(m, 4.2);
            list.forEach((x, i) => {
                const p = at[i], full = tall(x.amount) * grow(x.name), n = Math.max(1, Math.round(full / .13)), each = full / n, c = tone(order[i % 5]);
                m.prism([p[0], 0, p[2]], .72, .72, .02, 48, picked === x.name ? '#e8452b' : '#ffffff');
                for (let k = 0; k < n; k++) {
                    const slip = Math.sin(k * 5.1 + i) * .035;
                    m.prism([p[0] + slip, .02 + k * each, p[2] + Math.cos(k * 3.7 + i) * .035], .52, .52, each * .78, 36, c);
                    m.prism([p[0] + slip, .02 + (k + .78) * each, p[2] + Math.cos(k * 3.7 + i) * .035], .47, .47, each * .22, 36, '#ffffff');
                }
            });
        } };
}
/** A running track with a tower for each of the last eight weeks. */
export function track(rows, picked, pick) {
    const max = Math.max(1, ...rows.map(x => x.value)), at = rows.map((_, i) => [(i - (rows.length - 1) / 2) * 1.02, 0, Math.cos((i - (rows.length - 1) / 2) * .34) * 1.1 - .7]), tall = (n) => n / max * 2.7;
    return { key: 'track', label: 'Your last eight weeks of movement', hint: 'Press a week to see its workouts.', size: 4.5, aim: .95, pitch: .38,
        pins: rows.map((x, i) => ({ id: x.id, at: at[i], title: x.text, detail: x.label, wide: .42, tall: Math.max(.1, tall(x.value)), show: i === rows.length - 1 || picked === x.id, mark: x.value ? x.text : '0', on: picked === x.id, run: () => pick(x.id) })),
        build: (m, grow) => {
            plate(m, 4.7, '#e7e4dc');
            m.band(0, TURN, 3.72, 4.4, .006, '#cf6a4f');
            for (const r of [3.92, 4.18])
                m.band(0, TURN, r, r + .02, .01, '#f4e3dc');
            rows.forEach((x, i) => {
                const last = i === rows.length - 1, k = Math.max(.05, tall(x.value) * grow(x.id));
                m.prism([at[i][0], 0, at[i][2]], .56, .56, .05, 4, picked === x.id ? '#e8452b' : '#ffffff');
                m.prism([at[i][0], .05, at[i][2]], .44, .44, k, 4, x.value ? last ? '#e8452b' : tones.cyan : '#cfc9bd');
                if (x.value)
                    m.prism([at[i][0], .05 + k, at[i][2]], .5, .5, .06, 4, '#ffffff');
            });
        } };
}
/** Building sites: one for each project, one storey for each task. Finished tasks are finished storeys. */
export function sites(rows, picked, pick) {
    const list = rows.slice(0, 9), at = spots(list.length, 2.5, .6), max = Math.max(4, ...list.map(p => p.all)), each = Math.min(.42, 3.2 / max);
    return { key: 'sites', label: 'Your projects as buildings', hint: 'Press a building to open its project. Every storey is a task.', size: 4.3, aim: 1, pitch: .42,
        pins: list.map((p, i) => ({ id: p.id, at: at[i], title: p.title, detail: `${p.done} of ${p.all} tasks done`, wide: .7, tall: Math.max(.2, p.all * each), show: list.length < 7, on: picked === p.id, run: () => pick(p.id) })),
        build: (m, grow) => {
            plate(m, 4.2);
            list.forEach((p, i) => {
                const [x, , z] = at[i], k = each * grow(p.id), c = tone(p.color);
                m.prism([x, 0, z], 1.12, 1.12, .05, 4, picked === p.id ? '#e8452b' : '#ffffff');
                for (let n = 0; n < p.all; n++) {
                    const y = .05 + n * k;
                    if (n < p.done)
                        m.prism([x, y, z], .84, .84, k * .82, 4, c);
                    else
                        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
                            m.prism([x + sx * .52, y, z + sz * .52], .05, .05, k * .82, 4, '#8f9aa1');
                    m.prism([x, y + k * .82, z], .95, .95, k * .18, 4, '#ffffff');
                }
                // The crane stays until the project is finished.
                if (p.all > p.done || !p.all) {
                    const top = Math.max(1, p.all * k + .7) * Math.min(1, grow(p.id));
                    m.prism([x + .85, 0, z - .2], .045, .045, top, 4, '#dc8d1d');
                    m.prism([x + .45, top, z - .2], .03, .03, .05, 4, '#dc8d1d');
                    for (let n = 0; n < 9; n++)
                        m.prism([x + 1.1 - n * .16, top, z - .2], .075, .075, .06, 4, '#dc8d1d', 0);
                }
            });
        } };
}
/** The month as a city: a block for each day, as tall as the time planned on it. */
export function city(days, picked, pick) {
    const weeks = days.length / 7, gap = 1.06, max = Math.max(240, ...days.map(x => x.value)), at = days.map((_, i) => [(i % 7 - 3) * gap, 0, (Math.floor(i / 7) - (weeks - 1) / 2) * gap]), tall = (n) => n / max * 2.1;
    return { key: 'city' + days[0].date, label: 'Your month as a city', hint: 'Press a day to open it. Taller blocks are busier days.', size: 5.3, aim: .3, pitch: .72,
        pins: days.map((x, i) => ({ id: x.date, at: at[i], title: x.label, detail: x.text, wide: .46, tall: .12 + tall(x.value), show: x.date === picked, mark: String(Number(x.date.slice(8))), on: x.date === picked, run: () => pick(x.date) })),
        build: (m, grow) => {
            m.prism([0, -.3, 0], 5.3, 5.3, .3, 4, '#d3ccbf');
            days.forEach((x, i) => {
                const [px, , pz] = at[i], k = tall(x.value) * grow(x.date);
                m.prism([px, 0, pz], .69, .69, .07, 4, x.date === picked ? '#e8452b' : x.inside ? '#ffffff' : '#e0dbd0');
                if (x.value)
                    m.prism([px, .07, pz], .52, .52, Math.max(.03, k), 4, x.today ? '#e8452b' : x.over ? tones.amber : x.inside ? tones.cyan : '#a9b4bd');
            });
        } };
}
/** LifeForge: one row for each version of the plan, one block for each of the next eight days, and a wire at your daily limit. */
export function lanes(rows, limit, run) {
    const list = rows.slice(0, 6), max = Math.max(limit * 1.15, ...list.flatMap(r => r.values)), tall = (n) => n / max * 1.9, gap = 1.35, z = (i) => ((list.length - 1) / 2 - i) * gap;
    return { key: 'lanes', label: 'Versions of your plan, side by side', hint: 'Each row is a version and each block a day. Press a version to apply it.', size: list.length < 4 ? 3.7 : 4.7, aim: .5, pitch: .5, yaw: .2, half: 4.6,
        pins: list.map((r, i) => ({ id: r.id || 'current', at: [0, 0, z(i)], tag: [-3.6, .1, z(i) + .5], title: r.title, detail: r.detail, wide: 4, deep: .5, tall: .6, mark: r.title.slice(0, 24), on: !r.id, run: () => run(r.id) })),
        build: (m, grow) => {
            m.box([0, -.3, 0], 4.5, .3, list.length * gap / 2 + .3, '#d3ccbf');
            list.forEach((r, i) => {
                const k = grow(r.id || 'current');
                m.box([0, 0, z(i)], 4.2, .06, .52, r.id ? '#ffffff' : '#e8e2d6');
                r.values.forEach((v, n) => { const x = (n - 3.5) * .98 + .15; m.box([x, .06, z(i)], .34, Math.max(.03, tall(v) * k), .34, v > limit ? tones.amber : v ? r.id ? tones.violet : tones.cyan : '#cfc9bd'); });
                for (const x of [-3.95, 4.1])
                    m.box([x, .06, z(i) - .44], .03, tall(limit), .03, '#2a2d30');
                m.box([.075, .06 + tall(limit), z(i) - .44], 4.05, .03, .02, '#e8452b');
            });
        } };
}
/** Groceries: a crate for each aisle around one basket. Ticked items move into the basket. */
export function market(items, toggle, open) {
    const aisles = [...new Set(items.map(x => x.aisle))].sort().slice(0, 8), crate = aisles.length === 1 ? [[0, 0, -2.2]] : spots(aisles.length, aisles.length < 6 ? 2.6 : 3.1), inside = new Map();
    const next = (key) => { const n = inside.get(key) ?? 0; inside.set(key, n + 1); return n; };
    const list = items.filter(x => aisles.includes(x.aisle)).slice(0, 60).map(x => {
        const n = next(x.done ? '' : x.aisle), c = crate[aisles.indexOf(x.aisle)];
        if (x.done) {
            const a = n % 7 * TURN / 6, r = n % 7 === 6 ? 0 : .62;
            return { ...x, at: [Math.sin(a) * r, .2 + Math.floor(n / 7) * .36, Math.cos(a) * r] };
        }
        return { ...x, at: [c[0] + (n % 3 - 1) * .44, .16 + Math.floor(n / 9) * .4, c[2] + (1 - Math.floor(n % 9 / 3)) * .44] };
    });
    return { key: 'market', label: 'Your shopping as a market', hint: 'Press an item to put it in the basket, or take it out.', size: aisles.length < 6 ? 3.7 : 4.3, aim: .35, pitch: .62,
        pins: [...aisles.map((a, i) => { const all = items.filter(x => x.aisle === a); return { id: 'aisle ' + a, at: crate[i], tag: [crate[i][0], .1, crate[i][2] + .95], title: a, detail: `${all.filter(x => x.done).length} of ${all.length} in the basket`, wide: .8, tall: .1, mark: a, run: () => open(a) }; }),
            ...list.map((x) => ({ id: x.id, at: x.at, title: x.title, detail: `${x.quantity}, ${x.done ? 'in the basket' : x.aisle}`, wide: .22, tall: .48, on: x.done, run: () => toggle(x.id) }))],
        build: (m, grow) => {
            plate(m, aisles.length < 6 ? 3.9 : 4.4, '#e6e9dc');
            crate.forEach(([x, , z]) => { m.box([x, 0, z], .78, .14, .78, '#c69a63'); for (const s of [-1, 1]) {
                m.box([x + s * .78, 0, z], .04, .36, .82, '#a97b45');
                m.box([x, 0, z + s * .78], .82, .36, .04, '#a97b45');
            } });
            m.prism([0, 0, 0], .95, 1.05, .16, 40, '#8a7560');
            for (let n = 0; n < 26; n++) {
                const a = n / 26 * TURN;
                m.prism([Math.sin(a) * 1.02, 0, Math.cos(a) * 1.02], .045, .05, .62, 6, '#a48a70');
            }
            for (let n = 0; n <= 24; n++) {
                const a = n / 24 * Math.PI;
                m.ball([Math.cos(a) * 1.02, .6 + Math.sin(a) * .95, 0], .06, '#a48a70', 0, 1, 8);
            }
            list.forEach(x => {
                const k = .25 * grow(x.id), i = aisles.indexOf(x.aisle), c = tone(order[i % 5]), [px, py, pz] = x.at;
                if (i % 3 === 0) {
                    m.box([px, py, pz], k * .85, k * 1.9, k * .6, c);
                    m.box([px, py + k * .6, pz], k * .87, k * .6, k * .62, '#ffffff');
                }
                else if (i % 3 === 1) {
                    m.prism([px, py, pz], k * .7, k * .7, k * 1.5, 18, c);
                    m.prism([px, py + k * 1.5, pz], k * .45, k * .35, k * .4, 14, '#ffffff');
                }
                else {
                    m.ball([px, py + k * .9, pz], k * .95, c, 0, 1, 16);
                    m.prism([px, py + k * 1.75, pz], .015, .015, .08, 5, '#5f7a4d');
                }
            });
        } };
}
/** The notebook: a bookcase with a book for each note. Longer notes are thicker, and notes that share a first tag share a colour. */
export function shelf(rows, picked, open) {
    const list = rows.slice(0, 42), each = Math.max(6, Math.ceil(list.length / 3)), tiers = Math.max(1, Math.ceil(list.length / each)), tags = [...new Set(rows.map(x => x.tag).filter(Boolean))].sort(), fat = list.length < 8 ? 1.7 : 1;
    const thick = (n) => (.13 + Math.min(n, 3000) / 3000 * .16) * fat, high = (i) => 1.35 + Math.sin(i * 4.7) * .17, floor = (t) => .12 + (tiers - 1 - t) * 1.85;
    const wide = Math.max(1.9, ...Array.from({ length: tiers }, (_, t) => list.slice(t * each, (t + 1) * each).reduce((n, x) => n + thick(x.length) + .02, .2)));
    const at = [];
    for (let t = 0; t < tiers; t++) {
        let x = -wide + .14;
        for (const b of list.slice(t * each, (t + 1) * each)) {
            x += thick(b.length);
            at.push([x, floor(t), b.id === picked ? .62 : .1]);
            x += thick(b.length) + .04;
        }
    }
    return { key: 'shelf', label: 'Your notes as a bookcase', hint: 'Press a book to open the note.', size: Math.max(wide * .8, tiers * 1.2, 1.7) + .3, aim: tiers * .925, pitch: .16, yaw: .24, half: wide + .4,
        pins: list.map((x, i) => ({ id: x.id, at: at[i], title: x.title, detail: x.detail, wide: thick(x.length), deep: .5, tall: high(i), show: x.id === picked, on: x.id === picked, run: () => open(x.id) })),
        build: (m, grow) => {
            const top = tiers * 1.85 + .06;
            m.box([0, 0, -.62], wide + .1, top + .06, .05, '#b98d5c');
            for (const s of [-1, 1])
                m.box([s * (wide + .1), 0, 0], .06, top + .06, .67, '#a97b45');
            for (let t = 0; t <= tiers; t++)
                m.box([0, t * 1.85, 0], wide + .1, .1, .67, '#c69a63');
            list.forEach((x, i) => {
                const [px, py, pz] = at[i], w = thick(x.length), k = high(i) * Math.min(1.04, grow(x.id)), c = x.tag ? tone(order[tags.indexOf(x.tag) % 5]) : '#8f9aa1';
                m.box([px, py, pz], w, k, .46, c);
                m.box([px, py + .03, pz - .03], w * .78, k, .43, '#f4f1ea');
                m.box([px, py + k * .72, pz + .465], w * .7, .13, .006, '#ffffff');
                m.box([px, py + k * .16, pz + .465], w * .7, .04, .006, '#ffffff');
            });
        } };
}
/** The vision board: framed cards on steps, with each picture drawn in small coloured tiles. */
export function gallery(rows, paint, open) {
    const list = rows.slice(0, 30), each = list.length < 6 ? Math.max(1, list.length) : Math.min(8, Math.ceil(list.length / Math.ceil(list.length / 7))), steps = Math.ceil(list.length / each), gap = 1.5;
    const across = Math.max(12, Math.min(44, Math.floor(Math.sqrt(5200 / Math.max(1, list.filter(x => x.image).length)))));
    const at = list.map((_, i) => { const s = Math.floor(i / each), n = Math.min(each, list.length - s * each), u = i % each - (n - 1) / 2; return [u * gap, .1 + s * .85, .9 - s * 1.15 + u * u * .07]; }), turn = (i) => -at[i][0] * .1, half = Math.max(1, (each - 1) / 2) * gap + .95;
    return { key: 'gallery', label: 'Your vision board as a gallery', hint: 'Press a frame to open the card.', size: Math.max(half * .72, 1.5 + steps * .55), aim: .25 + steps * .42, pitch: .2, yaw: .14, half: half + .4,
        pins: list.map((x, i) => ({ id: x.id, at: at[i], title: x.title, detail: x.detail || 'Vision card', wide: .6, deep: .22, tall: 1.12, show: list.length < 4, run: () => open(x.id) })),
        build: (m, grow) => {
            for (let s = 0; s < steps; s++)
                m.box([0, -.2, .9 - s * 1.15 + (s ? 0 : .3)], half, .3 + s * .85, s ? .6 : .9, s % 2 ? '#ddd7ca' : '#ece9e2');
            list.forEach((x, i) => {
                const p = at[i], k = grow(x.id), w = .6 * Math.min(1.05, k), tall = .96 * k, a = turn(i), c = tone(x.color), tiles = x.image ? paint(x.image, across) : null;
                m.box(p, w + .06, tall + .12, .05, '#ffffff', a);
                const cos = Math.cos(a), sin = Math.sin(a), put = (u, y) => [p[0] + u * cos + .056 * sin, p[1] + .06 + y, p[2] - u * sin + .056 * cos];
                const face = (u0, u1, y0, y1, hex, glow) => { const v = rgb(hex); m.tri(put(u0, y0), put(u1, y0), put(u1, y1), v, glow); m.tri(put(u0, y0), put(u1, y1), put(u0, y1), v, glow); };
                if (!tiles) {
                    face(-w, w, 0, tall, c, 0);
                    return;
                }
                const down = tiles.length / across;
                tiles.forEach((hex, n) => { const col = n % across, row = Math.floor(n / across); face(-w + col / across * w * 2, -w + (col + 1) / across * w * 2, tall * (1 - (row + 1) / down), tall * (1 - row / down), hex, .75); });
            });
        } };
}
/** The assistant: a small robot with a button around it for each thing it can do. */
export function robot(rows, talking, say) {
    const at = rows.map((_, i) => { const a = (i / rows.length + .5 / rows.length) * TURN; return [Math.sin(a) * 3, 0, Math.cos(a) * 3]; });
    return { key: 'robot', label: 'The assistant as a robot', hint: 'Press a button to ask for that. You see every change before it is made.', size: 4, aim: .9, pitch: .4,
        pins: rows.map((x, i) => ({ id: x.name, at: at[i], title: x.name, detail: x.text, wide: .55, tall: .4, mark: x.name, run: () => say(x.text) })),
        build: (m, grow) => {
            plate(m, 4);
            m.prism([0, 0, 0], 1.25, 1.25, .1, 64, '#ffffff');
            m.prism([0, .1, 0], .55, .4, .25, 32, '#2a2d30');
            m.prism([0, .35, 0], .62, .82, .85, 40, '#ffffff');
            m.ball([0, 1.2, 0], .82, '#ffffff', 0, .3, 36);
            for (const s of [-1, 1]) {
                m.ball([s * .98, .98, 0], .2, tones.cyan, 0, 1, 18);
                m.prism([s * .98, .42, .06], .1, .13, .5, 16, '#dfe4e8');
                m.ball([s * .98, .4, .06], .14, '#2a2d30', 0, 1, 14);
            }
            m.prism([0, 1.35, 0], .16, .16, .25, 16, '#2a2d30');
            m.ball([0, 2.1, 0], .82, '#ffffff', 0, .8, 40);
            m.ball([0, 2.1, .2], .68, '#1c2733', 0, .74, 36);
            for (const s of [-1, 1])
                m.ball([s * .25, 2.16, .82], .1, talking ? '#7ff0b2' : '#7fd0ff', 1, 1.25, 14);
            m.prism([0, 2.72, 0], .03, .03, .34, 8, '#2a2d30');
            m.ball([0, 3.12, 0], .11, '#e8452b', .5, 1, 14);
            m.ball([0, .95, .7], .12, tones[talking ? 'green' : 'cyan'], .6, 1, 14);
            rows.forEach((x, i) => { const c = tones[order[i % 5]], k = grow(x.name), [px, , pz] = at[i]; m.prism([px, 0, pz], .62, .62, .1, 40, '#ffffff'); m.prism([px, .1, pz], .46, .42, .26 * k, 36, c); });
        } };
}
/** Data & settings: a drum for each kind of record, as tall as the number of records in it. */
export function drums(rows, open) {
    const max = Math.max(1, ...rows.map(x => x.count)), at = rows.map((_, i) => { const a = i / rows.length * TURN; return [Math.sin(a) * 2.95, 0, Math.cos(a) * 2.95]; }), tall = (n) => Math.max(.08, n / max * 2.2);
    return { key: 'drums', label: 'Everything saved in this workspace', hint: 'Each drum holds one kind of record. Press one to open its page.', size: 4.2, aim: .75, pitch: .5,
        pins: rows.map((x, i) => ({ id: x.title, at: at[i], title: x.title, detail: `${x.count} saved`, wide: .55, tall: tall(x.count), mark: `${x.title} ${x.count}`, run: () => open(x.id) })),
        build: (m, grow) => {
            plate(m, 4.1);
            m.band(0, TURN, 1.2, 1.26, .01, '#b8b0a2');
            // A padlock in the middle: the data never leaves this browser.
            m.box([0, 0, 0], .62, .82, .28, '#dc8d1d');
            m.prism([0, .42, .28], .1, .1, .02, 18, '#2a2d30');
            m.box([0, .2, .285], .035, .26, .01, '#2a2d30');
            m.ball([0, .46, .27], .09, '#2a2d30', 0, 1, 14);
            for (const s of [-1, 1])
                m.prism([s * .38, .82, 0], .075, .075, .25, 14, '#8f9aa1');
            for (let n = 0; n <= 20; n++) {
                const a = n / 20 * Math.PI;
                m.ball([Math.cos(a) * .38, 1.07 + Math.sin(a) * .38, 0], .078, '#8f9aa1', 0, 1, 10);
            }
            rows.forEach((x, i) => {
                const [px, , pz] = at[i], full = tall(x.count) * grow(x.title), n = Math.max(1, Math.round(full / .4)), each = full / n, c = x.count ? tones[order[i % 5]] : '#cfc9bd';
                m.prism([px, 0, pz], .7, .7, .03, 44, '#ffffff');
                for (let k = 0; k < n; k++) {
                    m.prism([px, .03 + k * each, pz], .52, .52, each * .84, 36, c);
                    m.prism([px, .03 + (k + .84) * each, pz], .48, .48, each * .16, 36, '#ffffff');
                }
            });
        } };
}
/** The welcome place. An apartment block with a door that opens once there is something inside, a table with one real glass
 *  for each glass of water, a tree a habit and a flag for the next task. During setup each floor is one question;
 *  afterwards each front window is one part of the daily routine. */
export function apartment(w, press) {
    const FLOORS = 7, [x, , z] = [-.45, 0, -.6], W = 1.25, D = .85, BASE = .06, G = .68, F = .53, roof = BASE + G + FLOORS * F, cols = [-.8, 0, .8], table = [2.2, 0, 1.6], TOP = .52, pole = [-2.3, 0, 1.75], sun = [2.5, 4.7, -2.4];
    const trees = w.habits.slice(0, 14), size = (n) => .75 + Math.min(n, 30) / 30 * .5, left = Math.ceil(trees.length / 2), right = trees.length - left;
    // Trees stand to both sides, so that none is lost behind the building.
    const at = trees.map((_, i) => { const side = i % 2, n = i >> 1, count = side ? right : left, a = side ? 1.75 + (n + .5) / count * .95 : -1.3 - (n + .5) / count * 1.25, r = count > 4 && n % 2 ? 2.7 : 3.35; return [Math.sin(a) * r, 0, Math.cos(a) * r]; });
    const total = Math.min(30, w.water), outer = total > 10 ? Math.ceil(total * .64) : total, wide = Math.min(.155, .8 * TURN / outer * .37);
    const cups = Array.from({ length: total }, (_, i) => { const out = i < outer, a = out ? i / outer * TURN : (i - outer + .5) / (total - outer) * TURN, r = out ? .8 : .46; return [table[0] + Math.sin(a) * r, TOP, table[2] + Math.cos(a) * r]; });
    const level = (i) => BASE + G + i * F, spot = (i) => [x + cols[i % 3], level(FLOORS - 1 - Math.floor(i / 3)), z + D + .1], panes = w.windows.slice(0, FLOORS * 3);
    const pins = [
        { id: 'door', at: [x, 0, z + D + .12], title: w.door.open ? 'The door is open' : 'The door is locked', detail: w.door.detail, wide: .3, deep: .2, tall: .6, tag: [x, .86, z + D + .5], mark: w.door.mark, run: () => press('door') },
        ...w.floors.map((f, i) => ({ id: f.id, at: [x, level(i), z], title: f.title, detail: f.detail, wide: W + .06, deep: D + .06, tall: F - .11, quiet: !f.now, show: f.now, tag: [x + W * .55, level(i) + F * .8, z + D + .2], on: f.on, run: () => press(f.id) })),
        ...panes.map((f, i) => ({ id: f.id, at: spot(i), title: f.title, detail: f.detail, wide: .34, deep: .16, tall: F - .11, quiet: !f.show, show: f.show, on: f.on, run: () => press(f.id) })),
        { id: 'home', at: [x, 0, z], title: w.door.open ? 'Your apartment' : 'Still locked', detail: w.door.detail, wide: W, deep: D, tall: roof + .3, quiet: true, run: () => press('door') },
        { id: 'water', at: [table[0], TOP, table[2]], title: 'Water jug', detail: 'Press to pour a glass', wide: .22, tall: .62, mark: w.drunk < total ? `${w.drunk} of ${w.water} glasses` : `${w.water} glasses`, run: () => press('water') },
        ...cups.map((p, i) => ({ id: 'cup' + i, at: p, title: `Glass ${i + 1}`, detail: i < w.drunk ? 'Full' : 'Empty', wide: wide, tall: wide * 2.3, quiet: true, run: () => press('cup' + i) })),
        { id: 'sky', at: [sun[0], sun[1] - .5, sun[2]], title: w.night ? 'Moon' : 'Sun', detail: w.night ? 'Press for the light theme' : 'Press for the dark theme', wide: .5, tall: 1, quiet: true, run: () => press('sky') },
        ...trees.map((t, i) => ({ id: t.id, at: at[i], title: t.title, detail: t.detail, wide: .4, tall: 1.7 * size(t.streak), on: t.done, run: () => press(t.id) }))
    ];
    if (w.task)
        pins.push({ id: 'task', at: pole, title: w.task, detail: w.note ?? 'What matters first', wide: .4, tall: 1.5, show: true, run: () => press('task') });
    return { key: w.key, label: 'An apartment built from your day', hint: w.hint, size: 3.15, aim: 2.05, pitch: .24, yaw: .3, pins, build: (m, grow, glass) => {
            const up = Math.max(.001, grow('home')), pop = (id) => Math.min(1.09, Math.max(.94, grow(id) / up)), front = z + D;
            const lit = w.night ? '#ffd58a' : '#ffcf73', dark = w.night ? '#2c3a55' : '#7fa9c6';
            plate(m, 3.95, '#dfe6d3');
            m.ball(sun, .5 * Math.max(.05, grow('sky')), w.night ? '#e8ecff' : '#ffcf5a', 1, 1, 28);
            for (const [cx, y, cz, s] of [[-2.7, 4.7, -2.2, .9], [3, 3.3, -2.9, .7]])
                for (const [dx, r] of [[-.36, .24], [0, .34], [.38, .22]])
                    m.ball([cx + dx * s, y, cz], r * s, '#ffffff', .25, .7, 18);
            // Paving, the path to the door and the way to the table.
            m.box([x, 0, z], W + .3, .03, D + .34, '#e6dfd1');
            for (let n = 0; n < 5; n++) {
                m.box([x, 0, front + .62 + n * .36], .3, .025, .14, '#f4f1ea');
                if (n < 4)
                    m.prism([x + .62 + n * .36, 0, front + 1.15 + n * .06], .15, .14, .025, 14, '#f4f1ea');
            }
            // Ground floor: glass front, canopy, steps and a door that is either shut with a padlock or standing open.
            m.box([x, .03, z], W, (G + .03) * up, D, '#39434d');
            for (const s of [-1, 1]) {
                m.box([x + s * .78, .14, front], .38, .42 * up, .025, '#f7f3ea');
                m.box([x + s * .78, .17, front + .02], .345, .36 * up, .02, w.door.open ? lit : dark, 0, w.door.open ? .75 : .1);
                m.prism([x + s * .5, .03, front + .3], .022, .022, .5 * up, 8, '#2a2d30');
                m.ball([x + s * .5, .03 + .55 * up, front + .3], .065, w.door.open ? '#ffe2a3' : '#d9d4c8', w.door.open ? 1 : .2, 1, 14);
                m.box([x + s * 1.02, .03, front + .24], .2, .12, .09, '#b9694c');
                for (const d of [-.11, 0, .11])
                    m.ball([x + s * 1.02 + d, .2, front + .24], .085, '#5f9a66', 0, 1, 12);
            }
            const pull = pop('door');
            m.box([x, .03, front + .16], .34, .05, .18, '#f4f1ea');
            m.box([x, .08, front], .24 * pull, .5 * up, .035, '#f7f3ea');
            if (w.door.open) {
                m.box([x, .08, front + .02], .19, .45 * up, .025, '#ffdf9a', 0, .9);
                m.box([x - .19, .08, front + .19], .018, .45 * up, .16, '#2f9160');
                m.ball([x - .165, .3 * up, front + .3], .02, '#f3d58a', .4, 1, 10);
            }
            else {
                m.box([x, .08, front + .02], .19 * pull, .45 * up, .03, '#b5392a');
                m.box([x, .26 * up, front + .06], .055 * pull, .09, .025, '#f0b93a');
                for (const s of [-1, 1])
                    m.box([x + s * .034, .26 * up + .09, front + .06], .009, .05, .009, '#c9ced2');
                m.box([x, .26 * up + .135, front + .06], .043, .016, .009, '#c9ced2');
            }
            m.box([x, .03 + .64 * up, front + .17], .42, .05, .2, '#e8452b');
            for (let i = 0; i < FLOORS; i++) {
                const f = w.floors[i], g = f ? pop(f.id) : 1, y = level(i) * up, tall = F * up, face = z + D * g, active = !!f?.now;
                m.box([x, y, z], (W + .05) * g, .06 * up, (D + .05) * g, active ? '#e8452b' : '#ffffff');
                m.box([x, y + .06 * up, z], W * g, tall - .06 * up, D * g, i % 2 ? '#f3e7d6' : '#eddcc6');
                m.box([x, y + .06 * up, face], .37 * g, tall - .06 * up, .02, '#c8684a');
                cols.forEach((c, n) => {
                    const pane = panes[(FLOORS - 1 - i) * 3 + n], on = f ? f.on : !!pane?.on, k = pane ? pop(pane.id) : 1, cx = x + c * g, base = y + .12 * up;
                    m.box([cx, base, face + .02], .255 * k, .29 * up, .02, '#ffffff');
                    m.box([cx, base + .025 * up, face + .035], .22 * k, .24 * up, .015, on ? lit : dark, 0, on ? .85 : .08);
                    m.box([cx, base + .025 * up, face + .05], .009, .24 * up, .006, '#ffffff');
                    if (on) {
                        for (const s of [-1, 1])
                            m.box([cx + s * .185 * k, base + .025 * up, face + .052], .03, .24 * up, .004, '#fff3da', 0, .35);
                    }
                    // A red awning marks the things that have to happen.
                    if (pane?.must)
                        m.box([cx, base + .285 * up, face + .09], .28 * k, .03, .075, '#e8452b');
                    if (n !== 1) {
                        m.box([cx, y + .06 * up, face + .15], .33, .035 * up, .14, '#ffffff');
                        glass?.box([cx, y + .095 * up, face + .28], .32, .13 * up, .006, '#bfe0f2');
                        m.box([cx, y + .22 * up, face + .28], .33, .014, .011, '#39434d');
                        if ((i + n) % 3 === 0) {
                            m.prism([cx + .22, y + .095 * up, face + .2], .04, .05, .07 * up, 10, '#b9694c');
                            m.ball([cx + .22, y + .2 * up, face + .2], .065 * up, '#5f9a66', 0, 1, 12);
                        }
                    }
                });
                for (const s of [-1, 1])
                    for (const c of [-.4, .4]) {
                        m.box([x + s * W * g, y + .12 * up, z + c], .02, .29 * up, .2, '#ffffff');
                        m.box([x + s * (W * g + .015), y + .145 * up, z + c], .015, .24 * up, .165, f?.on ? lit : dark, 0, f?.on ? .85 : .08);
                    }
                for (const c of cols)
                    m.box([x + c, y + .14 * up, z - D * g], .2, .24 * up, .02, f?.on ? lit : dark, 0, f?.on ? .85 : .08);
            }
            // Roof terrace.
            const top = roof * up;
            m.box([x, top, z], W + .07, .06 * up, D + .07, '#ffffff');
            for (const s of [-1, 1]) {
                m.box([x + s * (W + .03), top + .06 * up, z], .035, .13 * up, D + .065, '#f3e7d6');
                m.box([x, top + .06 * up, z + s * (D + .03)], W + .065, .13 * up, .035, '#f3e7d6');
            }
            m.box([x - .72, top + .06 * up, z - .3], .36, .44 * up, .34, '#c8684a');
            m.box([x - .72, top + .5 * up, z - .3], .41, .04 * up, .39, '#ffffff');
            m.box([x - .72, top + .08 * up, z + .045], .11, .3 * up, .012, '#39434d');
            for (const n of [0, 1])
                m.box([x + .1 + n * .5, top + (.2 + n * .001) * up, z - .42], .21, .025, .27, '#23467c', .12);
            m.prism([x + .72, top + .06 * up, z + .28], .018, .018, .52 * up, 8, '#f4f1ea');
            m.prism([x + .72, top + .5 * up, z + .28], .36, 0, .16 * up, 10, '#e8452b');
            m.prism([x + .72, top + .06 * up, z + .28], .13, .13, .15 * up, 16, '#ffffff');
            for (const n of [0, 1, 2]) {
                m.box([x - .75 + n * .4, top + .06 * up, z + .66], .15, .11 * up, .07, '#b9694c');
                m.ball([x - .75 + n * .4, top + .24 * up, z + .66], .12 * up, n % 2 ? '#7fae78' : '#5f9a66', 0, 1, 12);
            }
            // The table: glasses you can see through, filled as you drink, and the jug they are poured from.
            m.prism(table, .42, .38, .05, 32, '#a77a4d');
            m.prism([table[0], .05, table[2]], .08, .07, TOP - .11, 16, '#a77a4d');
            m.prism([table[0], TOP - .06, table[2]], 1.03, 1.05, .06, 56, '#d3a874');
            const cup = (p, r, tall, fill) => {
                m.prism(p, r * .74, r * .76, tall * .06, 20, '#e4f2f9');
                if (fill) {
                    m.prism([p[0], p[1] + tall * .07, p[2]], r * .7, r * (.7 + .22 * fill), tall * .86 * fill, 20, '#3f9fdc', 0, .25);
                    m.prism([p[0], p[1] + tall * (.07 + .86 * fill), p[2]], r * (.7 + .22 * fill), r * (.7 + .22 * fill), .004, 20, '#a5dcf7', 0, .4);
                }
                (glass ?? m).tube(p, r * .78, r, tall, 24, '#d8effb');
                m.tube([p[0], p[1] + tall, p[2]], r * 1.02, r * 1.02, r * .09, 24, '#ffffff');
            };
            cups.forEach((p, i) => { const g = Math.max(.02, Math.min(1.12, grow('cup' + i))); cup(p, wide * g, wide * 2.3 * g, i < w.drunk ? .85 : 0); });
            const jug = Math.max(.02, Math.min(1.1, grow('water'))), hold = [table[0], TOP, table[2]];
            cup(hold, .19 * jug, .5 * jug, .3 + .6 * (1 - Math.min(1, w.drunk / Math.max(1, w.water))));
            for (const [dy, h] of [[.12, .03], [.38, .03]])
                m.box([hold[0] + .24 * jug, TOP + dy * jug, hold[2]], .06 * jug, h * jug, .018, '#ffffff');
            m.box([hold[0] + .3 * jug, TOP + .12 * jug, hold[2]], .016, .29 * jug, .018, '#ffffff');
            trees.forEach((t, i) => { const [px, , pz] = at[i], s = Math.max(.01, size(t.streak) * grow(t.id)), leaf = t.done ? '#ef94b4' : '#7fae78', light = t.done ? '#f8b8cd' : '#9cc490'; m.prism([px, 0, pz], .08 * s, .055 * s, .85 * s, 10, '#8a7560'); m.ball([px, 1.12 * s, pz], .42 * s, leaf, 0, 1, 20); m.ball([px + .24 * s, .96 * s, pz + .15 * s], .27 * s, light, 0, 1, 16); m.ball([px - .06 * s, 1.42 * s, pz], .26 * s, light, 0, 1, 16); });
            if (w.task)
                flag(m, pole, 1.4 * Math.max(.05, grow('task')), '#e8452b');
        } };
}
