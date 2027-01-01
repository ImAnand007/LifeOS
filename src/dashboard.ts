import { conflicts, loadMinutes, localDate, monthTotals, shiftDate, streak, toggleTask, weekDates, type Data } from './store.js';
import { button, h, icon, show, svg, toast, type Child } from './ui.js';
import { begin, blob, count, grow, poke, pop, rise, sweep } from './motion.js';
import { walked } from './walk.js';
import { clock, tones, type Item } from './island.js';
import { capture, placeTask, planDay, runLate } from './plan.js';
import { appRef as app, ask, data, dot, eventForm, far, fmt, greeting, habitForm, heroIsland, itemsOn, minuteNow, money, moveMenu, newRoutineLine, openItem, plural, readLog, replies, routineLists, setLog, short, span, steps, taskForm, toggleHabit, toneOf, ui } from './views.js';

// Set by the welcome screen, which is loaded after this page.
let setup = () => {}, recolour = () => {};
export const onRecolour = (run: () => void) => { recolour = run; };
export const onSetup = (run: () => void) => { setup = run; };

// The first page: the whole day at a glance, with something to press in every part of it.
const draft = { capture: '', task: '', ask: '' };
const typed = (key: keyof typeof draft, props: Record<string, unknown>) => h('input', { ...props, value: draft[key], 'data-key': 'dash-' + key, oninput: (e: Event) => { draft[key] = (e.target as HTMLInputElement).value; } });


// ---- Focus timer. Kept outside the workspace, so it survives a reload but not a backup.
type Focus = { date: string; sessions: number; length: number; left: number; end: number; task: string };
const FOCUS = 'lifeos.focus', whole = (v: unknown, lo: number, hi: number, or: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : or;
const focus: Focus = (() => {
  let old: Partial<Focus> = {};
  try { old = JSON.parse(localStorage.getItem(FOCUS) ?? '{}') ?? {}; } catch { /* Start clean. */ }
  const length = whole(old.length, 1, 120, 25), same = old.date === localDate();
  return { date: localDate(), sessions: same ? whole(old.sessions, 0, 99, 0) : 0, length, left: whole(old.left, 0, length * 60, length * 60), end: whole(old.end, 0, Date.now() + length * 60_000, 0), task: typeof old.task === 'string' ? old.task : '' };
})();
const keepFocus = () => { try { localStorage.setItem(FOCUS, JSON.stringify(focus)); } catch { /* Lasts until the tab closes. */ } };
const seconds = () => focus.end ? Math.max(0, Math.round((focus.end - Date.now()) / 1000)) : focus.left;
const digits = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const RING = 2 * Math.PI * 84;
function startFocus(id?: string): void {
  if (id !== undefined && id !== focus.task) { focus.task = id; focus.left = focus.length * 60; focus.end = 0; }
  if (focus.end) { focus.left = seconds(); focus.end = 0; } else { if (!focus.left) focus.left = focus.length * 60; focus.end = Date.now() + focus.left * 1000; }
  keepFocus();
  app().render();
}
function paintFocus(): void {
  const n = seconds(), text = document.querySelector('.dial-time'), ring = document.querySelector<SVGElement>('.dial-ring');
  if (text) text.textContent = digits(n);
  ring?.setAttribute('stroke-dashoffset', String(RING * (1 - n / (focus.length * 60))));
}
/** Runs on every page, so a session also ends while you are somewhere else. */
export function beat(): void {
  if (!focus.end) return;
  if (seconds() > 0) return paintFocus();
  const t = data().tasks.find(x => x.id === focus.task), minutes = focus.length;
  if (focus.date !== localDate()) { focus.date = localDate(); focus.sessions = 0; }
  focus.sessions++; focus.end = 0; focus.left = minutes * 60;
  keepFocus();
  if (t) app().save(d => { const x = d.tasks.find(a => a.id === t.id)!; x.actual = Math.min(10080, x.actual + minutes); }, `Focus session done. ${minutes} minutes added to ${t.title}.`);
  else { app().render(); toast('Focus session done. Take a short break.'); }
}
function timer(date: string): HTMLElement {
  const open = data().tasks.filter(t => t.date === date && !t.done).sort((a, b) => Number(b.priority === 'high') - Number(a.priority === 'high')), on = !!focus.end, n = seconds();
  const select = h('select', { 'aria-label': 'Working on', 'data-key': 'focus-task', onchange: () => { focus.task = select.value; keepFocus(); } }, h('option', { value: '' }, 'Nothing in particular'), ...open.map(t => h('option', { value: t.id }, t.title)));
  select.value = open.some(t => t.id === focus.task) ? focus.task : '';
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * Math.PI * 2, r = i % 5 ? 95 : 92; return svg('line', { x1: 100 + Math.sin(a) * r, y1: 100 - Math.cos(a) * r, x2: 100 + Math.sin(a) * 98, y2: 100 - Math.cos(a) * 98 }); });
  return tile('focus h2', 'k', 'Focus', h('span', { class: 'bt-chip' }, `${plural(focus.sessions, 'session')} today`),
    h('div', { class: 'segments', role: 'group', 'aria-label': 'Session length' }, ...[15, 25, 50].map(m => h('button', { type: 'button', 'aria-pressed': String(focus.length === m), disabled: on, 'data-key': 'len' + m, onclick: () => { focus.length = m; focus.left = m * 60; keepFocus(); app().render(); } }, `${m} min`))),
    h('div', { class: 'dial' }, svg('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }, svg('g', { class: 'dial-ticks' }, ...ticks), svg('circle', { class: 'dial-track', cx: 100, cy: 100, r: 84 }), svg('circle', { class: 'dial-ring', cx: 100, cy: 100, r: 84, transform: 'rotate(-90 100 100)', 'stroke-dasharray': RING, 'stroke-dashoffset': RING * (1 - n / (focus.length * 60)) })),
      h('div', null, h('small', null, on ? 'Focusing' : n < focus.length * 60 ? 'Paused' : 'Ready'), h('strong', { class: 'dial-time', role: 'timer' }, digits(n)), h('small', null, `of ${focus.length} min`))),
    select, h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn go', 'data-key': 'focus-go', onclick: () => startFocus() }, icon(on ? 'pause' : 'play'), on ? 'Pause' : n < focus.length * 60 ? 'Carry on' : 'Start session'), button(icon('left'), () => { focus.end = 0; focus.left = focus.length * 60; keepFocus(); app().render(); }, 'btn icon-only', { 'aria-label': 'Reset timer', title: 'Reset timer' })));
}

// ---- Tiles. One colour, one big number and one small chart each, all worked out from the workspace.
type Slot = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'n' | 'k';
const tile = (cls: string, slot: Slot, title: Child, side: Child, ...body: Child[]) => h('section', { class: 'bt ' + cls, 'data-slot': slot }, h('header', null, h('h2', null, title), side), ...body);
const link = (title: string, href: string) => h('a', { href }, title);
const big = (key: string, value: number, write: (n: number) => string = String, after: Child = null) => h('p', { class: 'bt-big' }, count(h('strong'), key, value, write), after && h('span', null, after));
const plus = (label: string, key: string, run: () => void, name = 'plus') => button(icon(name), run, 'bt-round', { 'aria-label': label, title: label, 'data-key': key });
const round = (n: number, whole = false) => { const long = !whole && Math.abs(n) >= 1e7; return new Intl.NumberFormat(undefined, { style: 'currency', currency: data().settings.currency, maximumFractionDigits: long ? 1 : 0, ...(long ? { notation: 'compact' as const } : {}) }).format(n / 100); };
const pill = (key: string, value: number, max: number, label: string) => { const share = max > 0 ? Math.min(1, value / max) : 0; return h('div', { class: 'bt-pill', role: 'img', 'aria-label': label }, grow(h('i', { style: { width: share * 100 + '%' } }), key, share, 'X')); };
/** Upright bars in pill tracks. The top of the scale is the largest value, the limit, or a clean step above them. */
function trackBars(key: string, rows: { label: string; value: number; text: string; title: string; now: boolean; run?: () => void }[], limit = 0): HTMLElement {
  const top = Math.max(1, limit, ...rows.map(r => r.value));
  return h('div', { class: 'bt-bars' }, ...rows.map((r, i) => h('button', { type: 'button', class: (r.now ? 'now' : '') + (limit && r.value > limit ? ' over' : ''), 'aria-label': r.title, title: r.title, 'data-key': key + i, onclick: r.run },
    h('small', null, r.text), h('span', null, grow(h('i', { style: { height: r.value / top * 100 + '%' } }), key + r.label + i, r.value / top, 'Y', i), limit > 0 && h('b', { style: { bottom: limit / top * 100 + '%' } })), h('small', { class: 'wd' }, r.label))));
}

function stepsTile(date: string): HTMLElement {
  const d = data(), walk = walked(d, date), goal = d.settings.stepGoal, pct = Math.round(walk.steps / goal * 100);
  return tile('', 'a', link('Steps', '#fitness'), plus('Log movement', 'move', moveMenu), big('steps', walk.steps, steps), h('p', { class: 'bt-sub' }, walk.steps ? `${pct}% of ${steps(goal)}, ${far(walk.meters)}` : `Of ${steps(goal)}. Press + to log a walk`), pill('stepbar', walk.steps, goal, `${walk.steps} of ${goal} steps`));
}
function waterTile(date: string): HTMLElement {
  const d = data(), n = readLog(date).water, goal = d.settings.waterGoal, set = (v: number) => setLog(date, { water: Math.max(0, Math.min(50, v)) });
  return tile('', 'd', link('Water', '#habits'), h('div', { class: 'pair' }, button(icon('minus'), () => set(n - 1), 'bt-round soft', { 'aria-label': 'One glass less', title: 'One glass less', disabled: n < 1, 'data-key': 'glass-' }), plus('Drink a glass', 'glass', () => set(n + 1))),
    big('water', n, String, `/ ${goal}`), h('p', { class: 'bt-sub' }, n >= goal ? 'Goal reached' : `${goal - n} more ${goal - n === 1 ? 'glass' : 'glasses'} to go`),
    h('div', { class: 'bt-cups' }, ...Array.from({ length: goal }, (_, i) => h('button', { type: 'button', class: i < n ? 'on' : '', 'aria-label': `Glass ${i + 1} of ${goal}`, 'aria-pressed': String(i < n), 'data-key': 'cup' + i, onclick: () => set(i + 1 === n ? i : i + 1) }))));
}
function doneTile(date: string): HTMLElement {
  const all = data().tasks.filter(t => t.date === date), done = all.filter(t => t.done).length, pct = all.length ? Math.round(done / all.length * 100) : 0;
  return tile('', 'b', link('Today', '#today'), h('span', { class: 'bt-chip' }, `${done} / ${all.length}`), h('div', { class: 'bt-end' }, all.length ? big('done', pct, n => n + '%') : h('p', { class: 'bt-big' }, h('strong', null, '–')), h('p', { class: 'bt-sub' }, all.length ? done === all.length ? 'Everything is done' : `${plural(all.length - done, 'task')} left` : 'Nothing planned yet')));
}
function moneyTile(date: string): HTMLElement {
  const d = data(), month = date.slice(0, 7), budget = d.settings.budget, spent = monthTotals(d, month).expense, today = d.transactions.filter(t => t.type === 'expense' && t.date === date).reduce((n, t) => n + t.amount, 0);
  // What is left this month, shared over the days that remain, less what was spent today.
  const last = Number(shiftDate(shiftDate(month + '-01', 31).slice(0, 7) + '-01', -1).slice(8)), daily = Math.max(0, Math.floor((budget - spent + today) / (last - Number(date.slice(8)) + 1))), left = daily - today;
  return budget ? tile('', 'c', link('Left today', '#money'), null, big('money', Math.max(0, left), round), h('p', { class: 'bt-sub' }, left < 0 ? `${round(-left)} over for today` : `${round(Math.max(0, budget - spent))} left this month`), pill('moneybar', spent, budget, `${round(spent)} of ${round(budget)} spent this month`))
    : tile('', 'c', link('Spent', '#money'), null, big('money', spent, round), h('p', { class: 'bt-sub' }, 'This month'), h('a', { class: 'bt-more', href: '#money' }, 'Set a budget'));
}
let back = 0;
function walkTile(date: string): HTMLElement {
  const d = data(), week = weekDates(shiftDate(date, -7 * back)), days = week.map(x => walked(d, x)), sum = days.reduce((n, x) => n + x.steps, 0), minutes = d.workouts.filter(w => week.includes(w.date)).reduce((n, w) => n + w.minutes, 0), before = weekDates(shiftDate(date, -7)).some(x => walked(d, x).steps);
  const side = (before || back > 0) && h('div', { class: 'bt-tabs', role: 'group', 'aria-label': 'Week' }, ...['This week', 'Last week'].map((name, i) => h('button', { type: 'button', 'aria-pressed': String(back === i), 'data-key': 'back' + i, onclick: () => { back = i; app().render(); } }, name)));
  return tile('w2', 'e', link('Movement', '#fitness'), side, h('div', { class: 'bt-split' }, h('div', null, big('week', sum, steps), h('p', { class: 'bt-sub' }, `steps, ${span(minutes)} of workouts`)),
    sum ? trackBars('walk', days.map((x, i) => ({ label: fmt(week[i], { weekday: 'narrow' }), value: x.steps, text: x.steps >= 1000 ? (x.steps / 1000).toFixed(1).replace('.0', '') + 'k' : x.steps ? String(x.steps) : '', title: `${fmt(week[i], { weekday: 'long' })}: ${steps(x.steps)} steps`, now: week[i] === date, run: () => { location.hash = 'fitness'; } }))) : h('div', { class: 'bt-none' }, h('p', null, 'No walks this week yet'), button('Log one', moveMenu, 'bt-more', { 'data-key': 'walk-first' }))));
}
function routineTile(date: string): HTMLElement {
  const rows = data().routine, ticked = rows.filter(r => r.days.includes(date)).length;
  if (!rows.length) return tile('w2 h2 bt-routine', 'f', 'Routine', null, h('div', { class: 'bt-end' }, h('p', { class: 'bt-say' }, 'A day made for the way you live'), h('p', { class: 'bt-sub' }, 'Answer a few questions and get what to do, and what to leave out.'), button('Make my routine', setup, 'bt-more solid', { 'data-key': 'make-routine' })));
  return tile('w2 h2 bt-routine', 'f', 'Routine', plus('Add to my routine', 'add-routine', newRoutineLine), big('routine', ticked, String, `/ ${rows.length} today`), pill('routinebar', ticked, rows.length, `${ticked} of ${rows.length} done`), h('div', { class: 'bt-scroll', 'data-keep': 'routine', tabindex: 0, 'aria-label': 'Routine' }, routineLists(date)));
}
function moodTile(date: string): HTMLElement {
  const log = readLog(date), words = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
  return tile('bt-mood', 'a', link('Mood', '#habits'), h('span', { class: 'bt-chip' }, log.mood ? words[log.mood - 1] : 'Not set'),
    h('div', { class: 'bt-week', 'aria-hidden': 'true' }, ...Array.from({ length: 7 }, (_, n) => { const day = shiftDate(date, n - 6), m = readLog(day).mood; return h('div', null, h('span', null, grow(h('i', { style: { height: m * 20 + '%' } }), 'mood' + n, m / 5, 'Y', n)), h('small', null, fmt(day, { weekday: 'narrow' }))); })),
    h('div', { class: 'bt-faces', role: 'group', 'aria-label': 'Mood' }, ...words.map((w, i) => h('button', { type: 'button', 'aria-pressed': String(log.mood === i + 1), 'data-key': 'face' + i, onclick: () => setLog(date, { mood: log.mood === i + 1 ? 0 : i + 1 }) }, w))));
}
function soonTile(date: string): HTMLElement {
  const d = data(), soon = [...d.events.filter(e => e.date > date).map(e => ({ date: e.date, title: e.title, href: '#calendar' })), ...d.goals.filter(g => g.date >= date && g.current < g.target).map(g => ({ date: g.date, title: g.title, href: '#goals' })), ...d.projects.filter(p => p.date >= date && p.status === 'active').map(p => ({ date: p.date, title: p.title, href: '#tasks' }))].sort((a, b) => a.date.localeCompare(b.date))[0];
  const away = soon ? Math.round((Date.parse(soon.date) - Date.parse(date)) / 864e5) : 0;
  return tile('', 'b', link('Coming up', soon?.href ?? '#calendar'), null, h('div', { class: 'bt-end' }, soon ? away ? big('soon', away, String, away === 1 ? 'day' : 'days') : h('p', { class: 'bt-big' }, h('strong', null, 'Today')) : h('p', { class: 'bt-big' }, h('strong', null, 'Clear')), h('p', { class: 'bt-sub two' }, soon ? `${soon.title}, ${short(soon.date)}` : 'No dates ahead')));
}
function habitsTile(date: string): HTMLElement {
  const d = data(), days = Array.from({ length: 14 }, (_, i) => shiftDate(date, i - 13)), kept = d.habits.filter(x => x.days.includes(date)).length, dots: Element[] = [];
  const node = tile('w2 h2', 'd', link('Habits', '#habits'), d.habits.length > 0 && h('span', { class: 'bt-chip' }, 'Last 14 days'), d.habits.length ? big('habits', kept, String, `/ ${d.habits.length} today`) : h('div', { class: 'bt-end' }, h('p', { class: 'bt-say' }, 'Small things, most days'), h('a', { class: 'bt-more solid', href: '#habits' }, 'Add a habit')),
    d.habits.length > 0 && h('div', { class: 'bt-habits' }, ...d.habits.slice(0, 6).map(x => { const on = x.days.includes(date), n = streak(x, date); return h('button', { type: 'button', 'aria-pressed': String(on), 'data-key': 'hc' + x.id, onclick: () => toggleHabit(x.id, date) }, h('span', { class: 'tick' }, icon('habits')), h('span', { class: 'name' }, x.title, h('small', null, n ? `${plural(n, 'day')} in a row` : 'Press to tick')),
      h('span', { class: 'bt-dots', 'aria-hidden': 'true' }, ...days.map(w => { const dot = h('i', { class: x.days.includes(w) ? 'on' : '' }); dots.push(dot); return dot; }))); })), d.habits.length > 6 && h('a', { class: 'bt-more', href: '#habits' }, `${d.habits.length - 6} more`));
  pop(dots);
  return node;
}
function loadTile(date: string): HTMLElement {
  const d = data(), week = weekDates(date), cap = d.settings.capacity, mins = week.map(w => loadMinutes(d, w)), sum = mins.reduce((a, b) => a + b, 0), over = mins.filter(m => m > cap).length;
  return tile('w2', 'e', link('Week load', '#calendar'), h('span', { class: 'bt-chip' }, `Limit ${span(cap)}`), h('div', { class: 'bt-split' }, h('div', null, big('load', sum, span), h('p', { class: 'bt-sub' }, over ? `${plural(over, 'day')} over your limit` : 'still to do this week')),
    trackBars('load', mins.map((m, i) => ({ label: fmt(week[i], { weekday: 'narrow' }), value: m, text: m ? `${Math.round(m / 6) / 10}h` : '', title: `${fmt(week[i], { weekday: 'long' })}: ${m ? span(m) : 'nothing'} planned`, now: week[i] === date, run: () => { ui.date = week[i]; location.hash = 'today'; } })), cap)));
}
function goalsTile(): HTMLElement {
  const d = data(), list = [...d.goals].sort((a, b) => Number(a.current >= a.target) - Number(b.current >= b.target) || (a.date || '9').localeCompare(b.date || '9')).slice(0, 4), share = (g: typeof list[number]) => Math.max(0, Math.min(100, Math.floor(g.current / g.target * 100)));
  const middle = h('strong', null, share(list[0]) + '%'), under = h('small', null, list[0].title), arcs = list.map((g, i) => sweep(svg('circle', { class: 'arc', cx: 120, cy: 120, r: 108 - i * 19, pathLength: 100, 'stroke-dasharray': '100 100', 'stroke-dashoffset': 100 - share(g), transform: 'rotate(-90 120 120)', style: { opacity: share(g) ? String(1 - i * .16) : '0' } }), 'goal' + g.id, share(g), i));
  const look = (n: number) => { middle.textContent = share(list[Math.max(0, n)]) + '%'; under.textContent = list[Math.max(0, n)].title; arcs.forEach((a, i) => a.classList.toggle('dim', n >= 0 && i !== n)); };
  return tile('w2 h2 bt-goals', 'f', link('Goals', '#goals'), h('a', { class: 'bt-chip', href: '#goals' }, 'See all'), h('div', { class: 'bt-rings' }, svg('svg', { viewBox: '0 0 240 240', 'aria-hidden': 'true' }, ...list.map((_, i) => svg('circle', { class: 'track', cx: 120, cy: 120, r: 108 - i * 19 })), ...arcs), h('div', null, middle, under)),
    h('ul', null, ...list.map((g, i) => h('li', { onpointerenter: () => look(i), onpointerleave: () => look(-1), onfocusin: () => look(i), onfocusout: () => look(-1) }, h('i', { style: { opacity: String(1 - i * .16) } }), h('span', { class: 'name' }, g.title, h('small', null, `${g.current} of ${g.target} ${g.unit}`)), h('b', null, share(g) + '%'), plus(`Add one to ${g.title}`, 'goal+' + g.id, () => app().save(x => { const y = x.goals.find(a => a.id === g.id); if (y) y.current++; }))))));
}
function addTile(): HTMLElement {
  const menu = () => { const close = () => (document.getElementById('dialog') as HTMLDialogElement).close(), pick = (label: string, run: () => void) => button(label, () => { close(); run(); }); show('Add', h('div', { class: 'menu-list' }, pick('Task', () => taskForm()), pick('Event', () => { ui.date = localDate(); eventForm(); }), pick('Habit', () => habitForm()), pick('Routine line', newRoutineLine), pick('Walk or workout', moveMenu), pick('Money, goal or note', () => show('Open a page', h('div', { class: 'menu-list' }, ...[['Money', 'money'], ['Goals', 'goals'], ['Notebook', 'notebook']].map(([n, to]) => pick(n, () => { location.hash = to; }))))))); };
  return tile('w2 bt-add', 'k', 'Something new', null, button(h('span', null, icon('plus'), 'Add item'), menu, 'bt-huge', { 'data-key': 'add-item' }));
}

// ---- Your day, as three draggable lanes
const lanes: [string, number, string][] = [['Night', 0, 'moon'], ['Morning', 360, 'today'], ['Afternoon', 720, 'sun'], ['Evening', 1080, 'moon']];
let dragging = false;
/** Lets a block or a chip be dropped on a lane. Gives back a guard that swallows the click after a drag. */
function draggable(node: HTMLElement, minutes: number, drop: (start: number) => void): void {
  let from: { x: number; y: number; grab: number } | null = null, mark: HTMLElement | null = null, start = -1, moved = false;
  const stop = () => { from = null; mark?.remove(); mark = null; dragging = false; node.classList.remove('lifted'); node.style.removeProperty('translate'); };
  node.addEventListener('pointerdown', e => { if (e.button) return; const lane = node.closest<HTMLElement>('.lane'); moved = false; start = -1; from = { x: e.clientX, y: e.clientY, grab: lane ? (e.clientX - node.getBoundingClientRect().left) / lane.clientWidth * 360 : Math.min(minutes, 60) / 2 }; });
  node.addEventListener('pointermove', e => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!moved) { if (Math.hypot(dx, dy) < 6) return; moved = dragging = true; node.classList.add('lifted'); try { node.setPointerCapture(e.pointerId); } catch { /* The pointer has already gone. */ } }
    node.style.setProperty('translate', `${dx}px ${dy}px`);
    const lane = [...document.querySelectorAll<HTMLElement>('.lane')].find(l => { const b = l.getBoundingClientRect(); return e.clientY >= b.top && e.clientY <= b.bottom && e.clientX >= b.left - 20 && e.clientX <= b.right + 20; });
    if (!lane) { mark?.remove(); mark = null; start = -1; return; }
    const box = lane.getBoundingClientRect(), base = Number(lane.dataset.from);
    start = Math.min(base + 345, Math.max(base, Math.round((base + (e.clientX - box.left) / box.width * 360 - from.grab) / 15) * 15));
    mark ??= h('div', { class: 'drop' });
    mark.textContent = clock(start);
    mark.style.left = (start - base) / 3.6 + '%';
    mark.style.width = Math.min(minutes, base + 360 - start) / 3.6 + '%';
    if (mark.parentElement !== lane) lane.append(mark);
  });
  node.addEventListener('pointerup', () => { const to = moved ? start : -1; stop(); if (to >= 0) drop(to); });
  node.addEventListener('pointercancel', stop);
  node.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
}
function setTime(i: { id: string; kind: string; title: string }, start: number): void {
  app().save(d => { const x = (i.kind === 'event' ? d.events : d.tasks).find(a => a.id === i.id); if (x) x.time = clock(start); });
  toast(`${i.title} starts at ${clock(start)}`, app().undo);
}
const later = () => Math.max(480, minuteNow());
export function planAll(): void {
  let n = 0;
  const before = data().tasks.filter(t => t.date === localDate() && !t.done && !t.time).length;
  if (!before) return toast('Everything open today already has a time.');
  app().save(d => { n = planDay(d, localDate(), later()); });
  toast(n === before ? `${plural(n, 'task')} given a time` : n ? `${n} of ${before} fitted. The rest have no room today.` : 'There is no free time left today.', n ? app().undo : undefined);
}
export function late(): void {
  let n = 0;
  app().save(d => { n = runLate(d, localDate(), minuteNow()); });
  toast(n ? `${plural(n, 'task')} moved back` : 'Nothing with a set time is left to move.', n ? app().undo : undefined);
}
function timeline(date: string): HTMLElement {
  const d = data(), items = itemsOn(date), now = minuteNow(), timed = items.filter(i => i.start !== null).sort((a, b) => a.start! - b.start!), loose = items.filter(i => i.start === null && !i.done);
  const current = timed.find(i => i.start! <= now && now < i.start! + i.minutes), load = timed.concat(loose).reduce((n, i) => n + i.minutes, 0), clash = conflicts(d, date);
  const piece = (i: Item, base: number, row: number, rows: number) => {
    const start = Math.max(i.start!, base), end = Math.min(i.start! + i.minutes, base + 360), wide = end - start;
    const node = h('button', { type: 'button', class: 'block' + (wide < 45 ? ' slim' : '') + (i.done ? ' done' : '') + (i === current ? ' now' : '') + (i.start! + i.minutes <= now ? ' past' : ''), title: `${i.title}, ${clock(i.start!)} to ${clock(i.start! + i.minutes)}`, 'data-key': `block${i.id}${base}`, style: { '--t': tones[i.tone] ?? tones.cyan, left: (start - base) / 3.6 + '%', width: `calc(${wide / 3.6}% - 3px)`, top: `calc(26px + (100% - 32px) * ${row / rows})`, height: `calc((100% - 32px) / ${rows} - 3px)` }, onclick: () => openItem(i) },
      (wide >= 30 || start === i.start) && h('strong', null, i.title), rows === 1 && wide >= 60 && h('small', null, `${clock(i.start!)} to ${clock(i.start! + i.minutes)}`));
    if (i.movable && start === i.start) draggable(node, i.minutes, to => setTime(i, to));
    return node;
  };
  const rowFor = ([name, base, sign]: [string, number, string]) => {
    const inside = timed.filter(i => i.start! < base + 360 && i.start! + i.minutes > base), ends: number[] = [], rows = inside.map(i => { let r = ends.findIndex(e => e <= i.start!); if (r < 0) r = ends.length; ends[r] = i.start! + i.minutes; return r; });
    const from = Math.max(base, now);
    let free = 0; for (let m = from; m < base + 360; m += 5) if (!inside.some(i => i.start! <= m && m < i.start! + i.minutes)) free += 5;
    return h('div', { class: 'lane-row' + (now >= base + 360 ? ' over' : '') }, h('div', { class: 'lane-name' }, icon(sign), h('strong', null, name), h('small', null, now >= base + 360 ? 'Over' : free ? `${span(free)} free` : 'Full')),
      h('div', { class: 'lane', 'data-from': base }, ...Array.from({ length: 6 }, (_, n) => h('span', { class: 'lane-hour', style: { left: n / .06 + '%' } }, clock(base + n * 60))), ...inside.map((i, n) => piece(i, base, rows[n], ends.length)), now >= base && now < base + 360 && h('i', { class: 'lane-now', style: { left: (now - base) / 3.6 + '%' } }, h('span', null, clock(now)))));
  };
  const chips = loose.slice(0, 4).map(i => { const node = h('button', { type: 'button', class: 'todo', title: 'Drag it onto the day, or press for the next free time', 'data-key': 'chip' + i.id, onclick: () => { let at: string | null = null; app().save(x => { at = placeTask(x, i.id, later()); }); toast(at ? `${i.title} starts at ${at}` : 'There is no free time left today.', at ? app().undo : undefined); } }, dot(i.tone), i.title, h('small', null, span(i.minutes))); draggable(node, i.minutes, to => setTime(i, to)); return node; });
  return tile('w4 h2 timeline', 'n', link('Your day', '#today'), h('div', { class: 'pair' }, h('span', { class: 'bt-sub' }, load ? `${span(load)} planned` : 'Nothing planned yet', current ? [', now ', current.title].join('') : ''), h('button', { type: 'button', class: 'bt-more', onclick: late }, icon('clock'), 'Running late')),
    h('div', { class: 'to-plan' }, h('strong', null, loose.length ? `${loose.length} to plan` : items.length ? 'Everything has a time' : 'Add a task to start planning'), ...chips, loose.length > 4 && h('a', { class: 'link', href: '#today' }, `${loose.length - 4} more`), loose.length > 0 && h('button', { type: 'button', class: 'bt-more solid magic', onclick: planAll }, icon('spark'), 'Plan my day')),
    ...lanes.filter(l => l[1] || timed.some(i => i.start! < 360)).map(rowFor), clash.length > 0 && h('p', { class: 'warn' }, clash.map(c => `${c.a} overlaps ${c.b}.`).join(' ')));
}

// ---- Cards
function todayList(date: string): HTMLElement {
  const d = data(), all = d.tasks.filter(t => t.date === date).sort((a, b) => Number(a.done) - Number(b.done) || (a.time || '99').localeCompare(b.time || '99')), done = all.filter(t => t.done).length, left = all.filter(t => !t.done).reduce((n, t) => n + t.minutes, 0), pct = all.length ? Math.round(done / all.length * 100) : 0;
  const stars = all.filter(t => t.priority === 'high').slice(0, 3), rest = all.filter(t => !stars.includes(t));
  const row = (t: typeof all[number]) => h('li', { class: t.done ? 'done' : '' }, h('input', { type: 'checkbox', checked: t.done, 'aria-label': `Done: ${t.title}`, 'data-key': 'dl' + t.id, onchange: () => app().save(x => toggleTask(x, t.id)) }), h('button', { type: 'button', class: 'plain grow', onclick: () => taskForm(t) }, h('span', { class: 'name' }, t.title), h('small', null, dot(toneOf(t)), [t.time, span(t.minutes)].filter(Boolean).join(', '))),
    h('button', { type: 'button', class: 'star', 'aria-pressed': String(t.priority === 'high'), 'aria-label': `High priority: ${t.title}`, title: 'High priority', 'data-key': 'star' + t.id, onclick: () => app().save(x => { const y = x.tasks.find(a => a.id === t.id)!; y.priority = y.priority === 'high' ? 'normal' : 'high'; }) }, icon('star')));
  const box = typed('task', { placeholder: 'Add a task', 'aria-label': 'Add a task', maxlength: 300 });
  return tile('list w2 h2', 'c', link('Today’s list', '#today'), h('span', { class: 'bt-chip' }, left ? `${span(left)} left` : all.length ? `${pct}% done` : 'Empty'),
    h('form', { class: 'quick', onsubmit: (e: Event) => { e.preventDefault(); add(box.value, 'task'); } }, icon('plus'), box, h('button', { type: 'submit', class: 'btn small' }, 'Add')),
    h('div', { class: 'bt-scroll', 'data-keep': 'list' }, stars.length > 0 && h('h3', null, 'Most important'), stars.length > 0 && h('ul', null, ...stars.map(row)), rest.length > 0 && stars.length > 0 && h('h3', null, 'Also today'), rest.length > 0 && h('ul', null, ...rest.slice(0, 6).map(row)),
    !all.length && h('p', { class: 'meta' }, 'Nothing on the list. Add the first thing above.'), rest.length > 6 && h('a', { class: 'bt-more', href: '#today' }, `See all ${all.length}`)));
}
type Notice = { icon: string; tone: string; title: string; detail: string; href: string; act?: [string, () => void] };
function notices(date: string): Notice[] {
  const d = data(), out: Notice[] = [], load = loadMinutes(d, date), days = (s: string) => Math.round((Date.parse(s) - Date.parse(date)) / 864e5), when = (n: number) => n < 0 ? `${plural(-n, 'day')} late` : n === 0 ? 'Due today' : `Due in ${plural(n, 'day')}`;
  for (const t of d.tasks.filter(t => t.date < date && !t.done).sort((a, b) => a.date.localeCompare(b.date))) out.push({ icon: 'tasks', tone: 'rose', title: t.title, detail: when(days(t.date)), href: '#tasks', act: ['Move to today', () => { app().save(x => { x.tasks.find(a => a.id === t.id)!.date = date; }); toast(`${t.title} moved to today`, app().undo); }] });
  if (load > d.settings.capacity) out.push({ icon: 'forge', tone: 'amber', title: 'Today is too full', detail: `${span(load - d.settings.capacity)} over your limit`, href: '#forge' });
  for (const p of d.projects.filter(p => p.status === 'active' && p.date && days(p.date) <= 7)) out.push({ icon: 'calendar', tone: p.color, title: p.title, detail: when(days(p.date)), href: '#tasks' });
  for (const g of d.goals.filter(g => g.date && g.current < g.target && days(g.date) <= 14)) out.push({ icon: 'goals', tone: 'cyan', title: g.title, detail: `${when(days(g.date))}, ${Math.round((g.target - g.current) * 100) / 100} ${g.unit} left`, href: '#goals', act: ['Add one', () => { app().save(x => { x.goals.find(a => a.id === g.id)!.current++; }); toast(`Added one to ${g.title}`, app().undo); }] });
  const spent = monthTotals(d, date.slice(0, 7)).expense, budget = d.settings.budget, buy = d.groceries.filter(g => !g.done).length;
  if (budget && spent > budget * .9) out.push({ icon: 'money', tone: 'amber', title: spent > budget ? 'Over budget this month' : 'Close to your budget', detail: `${money(spent)} of ${money(budget)}`, href: '#money' });
  if (buy) out.push({ icon: 'groceries', tone: 'green', title: `${plural(buy, 'item')} to buy`, detail: d.groceries.filter(g => !g.done).slice(0, 3).map(g => g.title).join(', '), href: '#groceries' });
  return out;
}
function attention(list: Notice[]): HTMLElement {
  return tile('attention w2', 'k', 'Needs attention', h('span', { class: 'bt-chip' }, list.length ? String(list.length) : 'All clear'),
    list.length ? h('ul', { class: 'bt-scroll', 'data-keep': 'attention', tabindex: 0, 'aria-label': 'Needs attention' }, ...list.map(x => h('li', null, icon(x.icon), h('a', { class: 'grow', href: x.href }, h('span', { class: 'name' }, x.title), h('small', null, x.detail)), x.act ? button(x.act[0], x.act[1], 'bt-more') : h('a', { class: 'bt-more', href: x.href }, 'Open')))) : h('p', { class: 'bt-sub' }, 'Late tasks, near deadlines and a stretched budget show up here.'));
}
function assistantPanel(date: string, list: Notice[]): HTMLElement {
  const d = data(), items = itemsOn(date), now = minuteNow(), loose = d.tasks.filter(t => t.date === date && !t.done && !t.time), next = items.filter(i => i.kind === 'task' && !i.done && i.start !== null && i.start + i.minutes > now).sort((a, b) => a.start! - b.start!)[0];
  const first = d.tasks.filter(t => t.date === date && !t.done).sort((a, b) => Number(b.priority === 'high') - Number(a.priority === 'high') || (a.time || '99').localeCompare(b.time || '99'))[0];
  const on = items.find(i => i.start !== null && !i.done && i.start <= now && now < i.start + i.minutes), box = typed('ask', { placeholder: 'What is on tomorrow?', 'aria-label': 'Ask the assistant', maxlength: 300 });
  const tip = (_: string, name: string, title: string, detail: string, run: () => void) => h('button', { type: 'button', class: 'bt-more', title: detail, onclick: () => { poke(); run(); } }, icon(name), title);
  return tile('w2 bt-ask', 'n', link('Assistant', '#assistant'), null, blob(), h('p', { class: 'bt-say' }, d.settings.name ? `What next, ${d.settings.name}?` : 'What next?'), h('p', { class: 'bt-sub' }, on ? `You are in ${on.title} until ${clock(on.start! + on.minutes)}.` : next ? `Free until ${clock(next.start!)}, then ${next.title}.` : 'Nothing with a set time is left today.'),
    h('div', { class: 'bt-tips' }, loose.length > 0 && tip('violet', 'spark', 'Plan my day', `${plural(loose.length, 'task')} without a time`, planAll), next && tip('rose', 'clock', 'I am running 30 min late', `${next.title} is at ${clock(next.start!)}`, late), first && tip('green', 'play', 'Start with the first thing', first.title, () => { if (!focus.end || focus.task !== first.id) startFocus(first.id); document.querySelector('.focus')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }),
      list[0] && tip('amber', list[0].icon, list[0].title, list[0].detail, list[0].act?.[1] ?? (() => { location.hash = list[0].href; })), !loose.length && !next && !first && tip('cyan', 'calendar', 'Look at tomorrow', 'See what is waiting', () => ask('What is on tomorrow?'))),
    replies(1), h('form', { class: 'quick', onsubmit: (e: Event) => { e.preventDefault(); const text = box.value.trim(); if (text) { draft.ask = ''; poke(); ask(text); } } }, box, h('button', { type: 'submit', class: 'btn icon-only', 'aria-label': 'Send' }, icon('next'))));
}

function add(text: string, key: 'capture' | 'task'): void {
  if (!text.trim()) return;
  let said: string[] | undefined;
  app().save((d: Data) => { said = capture(d, text, localDate()); draft[key] = ''; });
  if (!said) return;
  toast(said.length ? `Added ${said.join(', ')}` : 'There was nothing to add in that.', said.length ? app().undo : undefined);
}
/** True while a rebuild would get in the way of a drag or something being typed. */
export const busy = () => dragging || !!document.activeElement?.closest('#view input, #view select, .stage');

export function dashboard(): Child[] {
  const d = data(), date = localDate(), now = minuteNow(), items = itemsOn(date), ahead = items.filter(i => !i.done && (i.start === null || i.start + i.minutes > now)).length, list = notices(date), name = d.settings.name;
  const box = typed('capture', { placeholder: 'Gym at 5, buy milk', 'aria-label': 'Say what you need to do', maxlength: 300 });
  const head = [h('p', { class: 'hero-date' }, fmt(date, { weekday: 'long', day: 'numeric', month: 'long' }), h('span', null, clock(now))), h('h1', null, greeting() + (name ? ',' : '.'), name && h('span', null, name + '.')), h('p', null, ahead ? `${plural(ahead, 'thing')} still ahead today.` : 'Nothing left for today.')];
  const foot = h('form', { class: 'hero-foot', onsubmit: (e: Event) => { e.preventDefault(); add(box.value, 'capture'); } }, box, h('button', { type: 'submit', class: 'btn primary' }, 'Add'), h('a', { class: 'btn', href: '#today' }, 'Open day'));
  // The entrance plays when the page is opened, not on every small change.
  begin(document.getElementById('view')!.dataset.page !== 'home' || replay);
  replay = false;
  const kept = new Map([...document.querySelectorAll<HTMLElement>('#view [data-keep]')].map(e => [e.dataset.keep, e.scrollTop]));
  const tiles = [h('div', { class: 'bt-hero w3 h2' }, heroIsland(date, head, foot)), stepsTile(date), waterTile(date), routineTile(date), doneTile(date), moneyTile(date), walkTile(date), timeline(date), todayList(date), timer(date), moodTile(date), soonTile(date), habitsTile(date), attention(list), loadTile(date), ...(d.goals.length ? [goalsTile()] : []), assistantPanel(date, list), addTile()];
  rise(tiles);
  queueMicrotask(() => { for (const e of document.querySelectorAll<HTMLElement>('#view [data-keep]')) e.scrollTop = kept.get(e.dataset.keep) ?? 0; });
  return [h('div', { class: 'bento-bar' }, h('button', { type: 'button', class: 'swatch', 'aria-label': 'Change colours', title: 'Change colours', 'data-key': 'colours', onclick: () => recolour() }),
    button('Replay', () => { replay = true; app().render(); }, 'btn small', { 'data-key': 'replay' })), h('div', { class: 'bento' }, ...tiles)];
}
let replay = false;
