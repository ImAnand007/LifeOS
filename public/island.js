import { skyTint } from './palette.js';
import { Mesh, Renderer, castRay, lookAt, multiply, perspective, screen, unit } from './gl.js';
import { button, h, icon } from './ui.js';
const TURN = Math.PI * 2;
export const tones = { green: '#2f9160', cyan: '#2f74d0', violet: '#7a5fd0', amber: '#dc8d1d', rose: '#cf4a70' };
export const angleOf = (minutes) => minutes / 1440 * TURN;
export const clock = (n) => { const m = ((Math.round(n) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Turns a point on the ground into a start time in quarter hours, or null when it is dropped near the pond. */
export function timeAt(x, z) {
    if (Math.hypot(x, z) < 2.5)
        return null;
    return Math.round(((Math.atan2(x, -z) + TURN) % TURN) / TURN * 96) % 96 * 15;
}
const spot = (a, r, y = 0) => [Math.sin(a) * r, y, -Math.cos(a) * r];
/** Where everything stands. Things that start close together step back a row instead of overlapping. */
export function layout(items) {
    const out = new Map(), used = [], loose = items.filter(i => i.start === null);
    for (const i of items.filter(x => x.start !== null).sort((a, b) => a.start - b.start)) {
        const rows = [3.65, 2.85].map(r => spot(angleOf(i.start), r)), gap = (p) => Math.min(9, ...used.map(u => Math.hypot(u[0] - p[0], u[2] - p[2])));
        const p = rows.find(r => gap(r) > .74) ?? rows.sort((a, b) => gap(b) - gap(a))[0];
        used.push(p);
        out.set(i.id, p);
    }
    loose.forEach((i, n) => out.set(i.id, spot((n + .5) / Math.max(5, loose.length) * TURN, loose.length > 12 && n % 2 ? 1.5 : 1.95)));
    return out;
}
const SKY = [[0, '#12182b', '#2b3454'], [5, '#232b4a', '#6d6a8e'], [6.5, '#a9b3cf', '#f0cdb8'], [9, '#b4cfe0', '#edf2f3'], [15, '#adcadd', '#ebf1f2'], [17.2, '#a8aecb', '#f3cba9'], [18.6, '#4c4a73', '#c98a86'], [20.5, '#1b2240', '#434a72'], [24, '#12182b', '#2b3454']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
let current = null;
/** The model is built once and moved between renders, so the camera stays where you left it. */
export function island(day) {
    current ??= new Island();
    current.update(day);
    return current.root;
}
/** Points at a building from elsewhere on the page, such as the plan beside it. */
export const pointAt = (id) => current?.point(id, false);
class Island {
    root;
    canvas = h('canvas', { tabindex: 0, role: 'img', 'data-key': 'island' });
    sky = h('div', { class: 'island-stars', 'aria-hidden': 'true' });
    labels = h('div', { class: 'island-labels' });
    marks = [0, 6, 12, 18].map(n => ({ at: spot(angleOf(n * 60), 5.25, .1), node: h('span', { class: 'hour', 'aria-hidden': 'true' }, String(n).padStart(2, '0')) }));
    range = h('input', { type: 'range', min: 0, max: 1435, step: 5, 'aria-label': 'Time of day' });
    track = h('div', { class: 'day-track', 'aria-hidden': 'true' });
    line = h('p', { class: 'day-line' });
    head = h('div', { class: 'stage-head' });
    foot = h('div', { class: 'stage-foot' });
    back = button('Now', () => { this.scrub = null; this.refresh(); this.face(); }, 'btn small');
    gl = null;
    day;
    spots = new Map();
    tags = new Map();
    lift = new Map();
    scrub = null;
    time = 720;
    yaw = 0;
    pitch = .56;
    zoom = 1;
    aim = .42;
    shift = 0;
    to = { yaw: 0, pitch: .56, zoom: 1 };
    hover = '';
    drag = null;
    dirty = true;
    running = false;
    seen = false;
    last = 0;
    view = new Float32Array(16);
    eye = [0, 0, 1];
    calm = matchMedia('(prefers-reduced-motion: reduce)');
    constructor() {
        const turn = (n) => { this.to.yaw += n; this.wake(); }, near = (n) => { this.to.zoom = clamp(this.to.zoom * n, .6, 1.35); this.wake(); };
        const tool = (name, label, run) => h('button', { type: 'button', class: 'tool', 'aria-label': label, title: label, onclick: run }, icon(name));
        const stage = h('div', { class: 'stage-view' }, this.sky, this.canvas, this.labels);
        this.root = h('section', { class: 'stage', 'aria-label': 'Your day in 3D' }, stage, this.head, h('div', { class: 'stage-tools' }, tool('left', 'Turn left', () => turn(-.6)), tool('right', 'Turn right', () => turn(.6)), tool('plus', 'Move closer', () => near(.84)), tool('minus', 'Move away', () => near(1.19))), h('div', { class: 'stage-bar' }, this.line, h('div', { class: 'day-range' }, this.track, this.range), this.back), this.foot);
        // Scattered with the golden ratio, so they look random but never change.
        this.sky.style.backgroundImage = Array.from({ length: 70 }, (_, i) => `radial-gradient(circle at ${(i * 61.803 % 100).toFixed(1)}% ${(i * i * 7.31 % 100).toFixed(1)}%, rgba(255,255,255,${(.45 + i % 5 * .13).toFixed(2)}) ${i % 7 ? .8 : 1.5}px, transparent ${i % 7 ? 1.4 : 2.2}px)`).join(',');
        this.labels.append(...this.marks.map(m => m.node));
        try {
            this.gl = new Renderer(this.canvas);
        }
        catch (e) {
            console.warn(e);
            this.root.classList.add('flat');
        }
        this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; });
        this.canvas.addEventListener('webglcontextrestored', () => { try {
            this.gl = new Renderer(this.canvas);
            this.dirty = true;
            this.wake();
        }
        catch {
            this.root.classList.add('flat');
        } });
        this.range.addEventListener('input', () => { this.scrub = Number(this.range.value); this.refresh(); });
        this.canvas.addEventListener('keydown', e => {
            const run = { ArrowLeft: () => turn(-.25), ArrowRight: () => turn(.25), ArrowUp: () => { this.to.pitch = clamp(this.to.pitch + .12, .2, 1.4); }, ArrowDown: () => { this.to.pitch = clamp(this.to.pitch - .12, .2, 1.4); }, '+': () => near(.84), '=': () => near(.84), '-': () => near(1.19) }[e.key];
            if (run) {
                e.preventDefault();
                run();
                this.wake();
            }
        });
        this.canvas.addEventListener('wheel', e => { if (e.ctrlKey) {
            e.preventDefault();
            near(e.deltaY > 0 ? 1.08 : .93);
        } }, { passive: false });
        stage.addEventListener('pointerdown', e => this.press(e));
        stage.addEventListener('pointermove', e => this.slide(e, stage));
        stage.addEventListener('pointerup', e => this.release(e));
        stage.addEventListener('pointercancel', () => { this.drag = null; this.place(); });
        stage.addEventListener('pointerleave', () => this.point(''));
        new ResizeObserver(() => this.wake()).observe(stage);
        new IntersectionObserver(list => { this.seen = list[list.length - 1].isIntersecting; this.wake(); }).observe(this.root);
        document.addEventListener('visibilitychange', () => this.wake());
    }
    update(day) {
        const fresh = this.day?.date !== day.date;
        // The same head means only the clock moved, so whatever has focus in there is left alone.
        if (this.day?.head !== day.head) {
            this.head.replaceChildren(...day.head.filter((c) => c instanceof Node));
            this.foot.replaceChildren(...(day.foot ? [day.foot] : []));
        }
        this.day = day;
        this.root.classList.toggle('hero', !!day.foot);
        this.track.replaceChildren(...day.items.filter(i => i.start !== null).map(i => h('i', { style: { left: i.start / 14.4 + '%', width: Math.min(i.minutes, 1440 - i.start) / 14.4 + '%', background: tones[i.tone] ?? tones.cyan } })));
        if (fresh) {
            this.scrub = null;
        }
        this.drag = null;
        this.hover = '';
        this.tags.clear();
        this.labels.replaceChildren(...this.marks.map(m => m.node), ...day.items.map(i => {
            const tag = h('button', { type: 'button', class: 'tag' + (i.done ? ' done' : ''), 'data-item': i.id, 'data-key': 'tag' + i.id, onclick: () => i.kind && this.day.open(i),
                onfocus: () => this.point(i.id), onblur: () => this.point('') }, h('i'), h('span'));
            this.tags.set(i.id, tag);
            return tag;
        }));
        this.place();
        if (fresh) {
            this.time = this.target();
            this.face();
            this.yaw = this.to.yaw - (this.calm.matches ? 0 : .9);
        }
        this.refresh();
    }
    target() { return this.scrub ?? this.day.now ?? 600; }
    face() { const want = Math.PI - angleOf(this.target()) + .95; this.to.yaw = want + Math.round((this.yaw - want) / TURN) * TURN; this.wake(); }
    startOf(i) { return this.drag?.id === i.id && this.drag.moved && this.drag.start !== undefined ? this.drag.start : i.start; }
    place() {
        this.spots = layout(this.day.items.map(i => ({ ...i, start: this.startOf(i) })));
        for (const i of this.day.items) {
            const s = this.startOf(i), tag = this.tags.get(i.id);
            if (!tag)
                continue;
            tag.lastChild.textContent = (s === null ? '' : clock(s) + '  ') + i.title;
            tag.setAttribute('aria-label', `${i.title}, ${s === null ? 'no set time' : clock(s)}${i.done ? ', done' : ''}. Edit`);
        }
        this.dirty = true;
        this.wake();
    }
    refresh() {
        const t = this.target(), live = this.scrub === null && this.day.now !== null, timed = this.day.items.filter(i => i.start !== null).sort((a, b) => a.start - b.start);
        const on = timed.filter(i => i.start <= t && t < i.start + i.minutes), next = timed.find(i => i.start > t && !i.done);
        this.range.value = String(Math.floor(t / 5) * 5);
        this.range.setAttribute('aria-valuetext', clock(t));
        this.back.hidden = this.scrub === null;
        this.back.textContent = this.day.now === null ? 'Reset' : 'Now';
        this.line.replaceChildren(h('strong', { class: live ? 'live' : '' }, clock(t)), h('span', null, on.length ? `${on.map(i => i.title).join(', ')}, until ${clock(on[0].start + on[0].minutes)}` : next ? `Free until ${clock(next.start)}, then ${next.title}` : 'Nothing left with a set time'));
        for (const [id, tag] of this.tags)
            tag.classList.toggle('now', on.some(i => i.id === id) || (!on.length && next?.id === id));
        const list = this.day.items.length;
        this.canvas.setAttribute('aria-label', `A 3D model of your day with ${list} thing${list === 1 ? '' : 's'} planned. Use the arrow keys to turn it.`);
        this.wake();
    }
    // ---- Pointer
    ray(e) {
        const box = this.canvas.getBoundingClientRect();
        return { from: this.eye, dir: castRay(this.eye, this.aim, FOV, (e.clientX - box.left) / box.width * 2 - 1 - this.shift, 1 - (e.clientY - box.top) / box.height * 2, box.width / box.height) };
    }
    pick(e) {
        const tag = e.target.closest('[data-item]');
        if (tag)
            return tag.dataset.item;
        if (e.target !== this.canvas)
            return '';
        const { from, dir } = this.ray(e);
        let best = '', near = Infinity;
        for (const i of this.day.items) {
            const p = this.spots.get(i.id), top = height(i) + .4, lo = [p[0] - .36, 0, p[2] - .36], hi = [p[0] + .36, top, p[2] + .36];
            let a = 0, b = Infinity;
            for (let n = 0; n < 3; n++) {
                const u = (lo[n] - from[n]) / dir[n], v = (hi[n] - from[n]) / dir[n];
                a = Math.max(a, Math.min(u, v));
                b = Math.min(b, Math.max(u, v));
            }
            if (a <= b && a < near) {
                near = a;
                best = i.id;
            }
        }
        return best;
    }
    point(id, tell = true) {
        if (id === this.hover)
            return;
        this.hover = id;
        if (tell)
            this.day.hover(id);
        for (const [key, tag] of this.tags)
            tag.classList.toggle('hover', key === id);
        this.canvas.classList.toggle('over', !!id);
        this.wake();
    }
    press(e) {
        if (e.button || !this.gl)
            return;
        this.drag = { id: this.pick(e), x: e.clientX, y: e.clientY, moved: false, from: { yaw: this.to.yaw, pitch: this.to.pitch } };
    }
    slide(e, stage) {
        const d = this.drag;
        if (!d) {
            if (e.pointerType !== 'touch')
                this.point(this.pick(e));
            return;
        }
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved) {
            if (Math.hypot(dx, dy) < 6)
                return;
            d.moved = true;
            try {
                stage.setPointerCapture(e.pointerId);
            }
            catch { /* The pointer has already gone. */ }
        }
        const item = this.day.items.find(i => i.id === d.id);
        if (item?.movable) {
            const { from, dir } = this.ray(e);
            if (dir[1] > -.02)
                return;
            const k = -from[1] / dir[1], x = from[0] + dir[0] * k, z = from[2] + dir[2] * k, start = item.kind === 'event' ? timeAt(x, z) ?? item.start : timeAt(x, z);
            this.point(item.id);
            if (start !== d.start) {
                d.start = start;
                this.place();
            }
        }
        else {
            this.to.yaw = d.from.yaw - dx * .008;
            this.to.pitch = clamp(d.from.pitch + dy * .006, .2, 1.4);
            this.wake();
        }
    }
    release(e) {
        const d = this.drag, item = d && this.day.items.find(i => i.id === d.id);
        this.drag = null;
        if (!d || !item)
            return;
        // A tap on a label already arrives as a click on its button.
        if (!d.moved) {
            if (e.target === this.canvas)
                this.day.open(item);
            return;
        }
        if (item.movable && d.start !== undefined && d.start !== item.start)
            this.day.move(item, d.start);
        else
            this.place();
    }
    // ---- Drawing
    wake() { if (!this.running && this.seen && !document.hidden && this.gl && this.day) {
        this.running = true;
        this.last = performance.now();
        requestAnimationFrame(t => this.frame(t));
    } }
    frame(now) {
        this.running = false;
        if (!this.seen || document.hidden || !this.gl || !this.root.isConnected)
            return;
        const step = Math.min(.1, (now - this.last) / 1000), ease = this.calm.matches ? 1 : 1 - Math.exp(-step * 7);
        let busy = false;
        const go = (from, to, end = .001) => { if (Math.abs(to - from) < end)
            return to; busy = true; return from + (to - from) * ease; };
        this.yaw = go(this.yaw, this.to.yaw);
        this.pitch = go(this.pitch, this.to.pitch);
        this.zoom = go(this.zoom, this.to.zoom);
        this.time = go(this.time, this.target(), .5);
        for (const i of this.day.items) {
            const was = this.lift.get(i.id) ?? 0, is = go(was, this.hover === i.id ? 1 : 0, .02);
            if (was !== is) {
                this.lift.set(i.id, is);
                this.dirty = true;
            }
        }
        const width = this.canvas.clientWidth, tall = this.canvas.clientHeight, ratio = Math.min(devicePixelRatio, width < 600 ? 1.5 : 2);
        if (!width || !tall)
            return;
        if (this.canvas.width !== Math.round(width * ratio) || this.canvas.height !== Math.round(tall * ratio)) {
            this.canvas.width = Math.round(width * ratio);
            this.canvas.height = Math.round(tall * ratio);
        }
        if (this.dirty) {
            this.gl.upload(0, this.build());
            this.dirty = false;
        }
        // Beside the greeting on the dashboard, the model moves to the right.
        this.shift = this.day.foot && width > 560 ? .46 : 0;
        const away = (this.day.foot ? 16 : 17.8) * this.zoom / Math.min(1, width * (1 - this.shift) / tall / (this.day.foot ? 1.12 : 1.26));
        // On tall, narrow screens the model sits lower, clear of the heading.
        this.aim = width / tall < .9 ? 1.5 : this.day.foot ? -.1 : .42;
        this.eye = [Math.cos(this.pitch) * Math.sin(this.yaw) * away, this.aim + Math.sin(this.pitch) * away, Math.cos(this.pitch) * Math.cos(this.yaw) * away];
        const lens = perspective(FOV, width / tall, 1, 90);
        lens[8] = -this.shift;
        this.view = multiply(lens, lookAt(this.eye, [0, this.aim, 0]));
        this.gl.upload(1, this.moving());
        this.gl.draw(this.view, this.light());
        this.label(width, tall);
        if (busy || this.drag) {
            this.last = now;
            this.running = true;
            requestAnimationFrame(t => this.frame(t));
        }
    }
    sun() { const a = angleOf(this.time); return unit([Math.sin(a), -Math.cos(a) * 1.05 + .12, -Math.cos(a)]); }
    light() {
        const s = this.sun(), up = clamp(s[1] * 3, 0, 1), hour = this.time / 60, i = Math.max(0, SKY.findIndex(k => k[0] > hour) - 1), a = SKY[i], b = SKY[i + 1] ?? a, t = clamp((hour - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
        const stage = this.canvas.parentElement;
        stage.style.background = `linear-gradient(${skyTint(mix(a[1], b[1], t))},${skyTint(mix(a[2], b[2], t))})`;
        this.sky.style.opacity = String(1 - clamp(s[1] * 4 + .6, 0, 1));
        const glow = 1 - clamp(s[1] * 1.6, 0, 1), dir = s[1] > 0 ? unit([s[0], Math.max(s[1], .3), s[2]]) : unit([-s[0], Math.max(-s[1], .35), -s[2]]), night = 1 - up;
        this.root.classList.toggle('night', s[1] < .16);
        const moon = night * clamp(-s[1] * 5, 0, 1);
        return s[1] > 0 ? { dir, sun: [.98 * up, (.94 - glow * .3) * up, (.86 - glow * .46) * up], sky: [.2 + up * .14, .22 + up * .15, .36 + up * .05], ground: [.13 + up * .11, .12 + up * .11, .19 + up * .03] }
            : { dir, sun: [.26 * moon, .33 * moon, .56 * moon], sky: [.2, .22, .36], ground: [.13, .12, .19] };
    }
    build() {
        const m = new Mesh();
        // Laminated card, like a contour model, with the clock drawn on top.
        [[4.9, '#ece9e2'], [4.86, '#cdc6b9'], [4.62, '#d9d3c7'], [4.3, '#c4bcae'], [3.85, '#d3ccbf'], [3.2, '#bdb4a5'], [2.4, '#cbc3b5']].forEach(([r, c], n) => m.prism([0, n ? -.1 - n * .13 : -.1, 0], r, r, n ? .13 : .1, 96, c));
        m.band(0, TURN, 4.2, 4.6, .006, '#ffffff');
        for (let n = 0; n < 96; n++) {
            const a = angleOf(n * 15), long = n % 24 === 0 ? .2 : n % 4 ? .05 : .12;
            m.band(a - .0035, a + .0035, 4.66, 4.66 + long, .006, n % 4 ? '#a59d90' : '#4d4a45');
        }
        for (let n = 0; n < 24; n++)
            m.band(angleOf(n * 60) - .002, angleOf(n * 60) + .002, 1.35, 4.2, .005, '#d6d1c6');
        // The pond fills up with each glass of water.
        m.prism([0, 0, 0], 1.12, 1.12, .05, 64, '#ffffff');
        m.prism([0, .02, 0], 1, 1, .034, 64, '#d8d3c8');
        if (this.day.water > 0) {
            const r = .3 + .7 * Math.min(1, this.day.water);
            m.prism([0, .05, 0], r, r, .008, 64, '#6cb0d8');
        }
        // One tree for each habit, in the quiet hours after midnight. It blossoms when the habit is done.
        this.day.trees.slice(0, 12).forEach((t, n) => {
            const p = spot(angleOf(35 + (n % 6) * 58), n < 6 ? 2.75 : 3.65), s = .6 + Math.min(t.streak, 21) / 21 * .5;
            m.prism(p, .025, .02, .5 * s, 8, '#8c8273');
            m.ball([p[0], .74 * s, p[2]], .36 * s, t.done ? '#e58fae' : '#a9b8a3', 0, 1.08, 20);
        });
        for (const i of this.day.items)
            this.house(m, i);
        return m;
    }
    house(m, i) {
        const p = this.spots.get(i.id), start = this.startOf(i), y = (this.lift.get(i.id) ?? 0) * .16, a = Math.atan2(p[0], -p[2]), color = tones[i.tone] ?? tones.cyan, at = (h0) => [p[0], y + h0, p[2]];
        const round = i.kind === 'event', sides = round ? 32 : 4, slab = round ? .33 : .47, core = round ? .27 : .38, body = i.done ? '#ffdf9a' : color, glow = i.done ? .55 : 0;
        if (start !== null) {
            const end = Math.min(1440, start + i.minutes);
            m.band(angleOf(start), angleOf(end), 4.24, 4.56, .012, color);
            if (start + i.minutes > 1440)
                m.band(0, angleOf(start + i.minutes - 1440), 4.24, 4.56, .012, color);
        }
        m.prism(at(0), slab + .04, slab + .04, .04, sides, '#ffffff', -a);
        if (start === null) {
            m.prism(at(.04), core, core, .07, sides, body, -a, glow);
            return;
        }
        const floors = storeys(i.minutes);
        for (let n = 0; n < floors; n++) {
            m.prism(at(.04 + n * .27), core, core, .22, sides, body, -a, glow);
            m.prism(at(.26 + n * .27), slab, slab, .05, sides, '#ffffff', -a);
        }
        if (i.high && !i.done) {
            const top = .04 + floors * .27;
            m.prism(at(top), .014, .014, .46, 6, '#2a2d30');
            const w = [Math.cos(a) * .24, 0, Math.sin(a) * .24], b = at(top + .3), c = at(top + .45), tip = [b[0] + w[0], b[1] + .075, b[2] + w[2]], ink = [.02, .024, .028];
            m.tri(b, tip, c, ink);
            m.tri(c, tip, b, ink);
        }
    }
    moving() {
        const m = new Mesh(), s = this.sun(), a = angleOf(this.time);
        // The sun and moon shrink away when they would pass between you and the model.
        const toward = s[0] * Math.sin(this.yaw) + s[2] * Math.cos(this.yaw), sunSize = .34 * clamp((.45 - toward) * 5, 0, 1), moonSize = .26 * clamp((.45 + toward) * 5, 0, 1);
        if (s[1] > -.25 && sunSize)
            m.ball([s[0] * 7, s[1] * 4.6 + .4, s[2] * 7], sunSize, '#fff0c4', 1, 1, 28);
        if (s[1] < .1 && moonSize)
            m.ball([-s[0] * 7, -s[1] * 4.6 + .4, -s[2] * 7], moonSize, '#eef1ff', 1, 1, 28);
        // The hand of the clock.
        m.band(a - .006, a + .006, 1.12, 4.86, .02, '#e8452b', .5);
        m.prism(spot(a, 4.72, .02), .022, .022, .62, 10, '#e8452b', 0, .5);
        m.ball(spot(a, 4.72, .7), .1, '#e8452b', .6, 1, 20);
        return m;
    }
    label(width, tall) {
        // Read every width first: mixing reads and writes would force a layout per label.
        const wide = new Map([...this.tags.values()].map(t => [t, t.offsetWidth]));
        const put = (node, p, fade) => {
            const [x, y, w] = screen(this.view, p, width, tall);
            const half = (wide.get(node) ?? 0) / 2;
            node.style.transform = `translate(${(fade ? clamp(x, half + 4, width - half - 4) : x).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
            node.style.zIndex = String(Math.round(1000 - w * 10));
        };
        for (const mark of this.marks)
            put(mark.node, mark.at, false);
        for (const i of this.day.items) {
            const p = this.spots.get(i.id), tag = this.tags.get(i.id), start = this.startOf(i);
            put(tag, [p[0], height({ ...i, start }) + .22 + (i.high && !i.done && start !== null ? .42 : 0) + (this.lift.get(i.id) ?? 0) * .16, p[2]], true);
        }
    }
}
const FOV = .5;
const storeys = (minutes) => clamp(Math.round(minutes / 30), 1, 8);
const height = (i) => i.start === null ? .12 : .06 + storeys(i.minutes) * .27;
