import { amountCents, conflicts, dayLog, eventsOn, loadMinutes, localDate, mergeBranch, minutesAt, monthTotals, moveFor, preview, review, shiftDate, streak, suggestBranch, task, toggleTask, uid, undoMerge, weekDates,
  type Branch, type Data, type Day, type Event as Entry, type Goal, type Habit, type Note, type Project, type Task, type Transaction, type Vision, type Workout, type Routine, type Walk } from './store.js';
import { doing } from './routine.js';
import { measure, putDevice, readExport, walked, walkedIn, type Unit } from './walk.js';
import { bar, button, columns, confirmBox, download, h, icon, openForm, show, toast, type Child } from './ui.js';
import { answer, examples, type Reply } from './assistant.js';
import { clock, island, pointAt, tones, type Item } from './island.js';
import { rebuild, scene } from './scene.js';
import { city, coins, gallery, garden, lanes, market, peaks, robot, shelf, sites, track } from './models.js';

export type Context = { data: () => Data; save: (change: (d: Data) => Data | void, message?: string, quiet?: boolean) => void; undo: () => void; render: () => void };
let app: Context;
export const appRef = () => app;
export const connect = (context: Context) => { app = context; };

export const ui = { date: localDate(), filter: 'all', project: '', month: localDate().slice(0, 7), search: '', note: '', category: '', week: '', measure: '', walk: '', unit: 'steps' as Unit, activity: 'Run', minutes: 30, solid: false, chat: [] as { you: string; reply: Reply; done?: boolean }[] };
export const data = () => app.data();
export const fmt = (s: string, options: Intl.DateTimeFormatOptions) => new Date(s + 'T12:00:00').toLocaleDateString(undefined, options);
export const short = (s: string) => fmt(s, { month: 'short', day: 'numeric', year: s.slice(0, 4) === localDate().slice(0, 4) ? undefined : 'numeric' });
export const span = (n: number) => n >= 60 ? `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}` : `${n} min`;
export const money = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: data().settings.currency }).format(n / 100);
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const colors: [string, string][] = [['green', 'Green'], ['cyan', 'Blue'], ['violet', 'Violet'], ['amber', 'Amber'], ['rose', 'Rose']];

// Remove a record and offer to bring it back, instead of asking first every time.
type Lists = 'walks' | 'routine' | 'tasks' | 'habits' | 'notes' | 'transactions' | 'goals' | 'groceries' | 'workouts' | 'visions' | 'events' | 'branches';
function remove(list: Lists, id: string, name: string): void {
  app.save(d => { (d[list] as { id: string }[]) = (d[list] as { id: string }[]).filter(x => x.id !== id); });
  toast(`Deleted ${name}`, app.undo);
}
function put<T extends { id: string }>(rows: T[], value: T): void {
  const i = rows.findIndex(x => x.id === value.id);
  if (i < 0) rows.push(value); else rows[i] = value;
}

// ---- Forms
export function taskForm(t?: Task): void {
  const x = t ?? task({ title: '', date: ui.date, project: ui.project });
  openForm(t ? 'Edit task' : 'New task', [
    { name: 'title', label: 'Task', value: x.title, required: true },
    { name: 'date', label: 'Date', type: 'date', value: x.date, required: true }, { name: 'time', label: 'Time (optional)', type: 'time', value: x.time },
    { name: 'minutes', label: 'Estimate, minutes', type: 'number', value: x.minutes, min: 1, max: 1440, required: true }, { name: 'actual', label: 'Time spent, minutes', type: 'number', value: x.actual, min: 0, max: 10080, required: true },
    { name: 'priority', label: 'Priority', type: 'select', value: x.priority, options: [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']] },
    { name: 'recurrence', label: 'Repeat', type: 'select', value: x.recurrence, options: [['none', 'Never'], ['daily', 'Every day'], ['weekly', 'Every week']] },
    { name: 'project', label: 'Project', type: 'select', value: x.project, options: [['', 'No project'], ...data().projects.map(p => [p.id, p.title] as [string, string])] },
  ], v => app.save(d => put(d.tasks, { ...x, ...v, minutes: Number(v.minutes), actual: Number(v.actual) } as Task), t ? 'Task updated' : 'Task added'),
  t ? 'Save' : 'Add task', t && (() => remove('tasks', t.id, t.title)));
}
export function eventForm(e?: Entry): void {
  const x: Entry = e ?? { id: uid(), title: '', date: ui.date, time: '09:00', minutes: 60, repeat: 'none', until: '' };
  openForm(e ? 'Edit event' : 'New event', [
    { name: 'title', label: 'Event', value: x.title, required: true }, { name: 'date', label: 'Date', type: 'date', value: x.date, required: true },
    { name: 'time', label: 'Starts', type: 'time', value: x.time, required: true }, { name: 'minutes', label: 'Length, minutes', type: 'number', value: x.minutes, min: 1, max: 1440, required: true },
    { name: 'repeat', label: 'Repeat', type: 'select', value: x.repeat, options: [['none', 'Never'], ['daily', 'Every day'], ['weekly', 'Every week']] },
    { name: 'until', label: 'Repeat until (optional)', type: 'date', value: x.until },
  ], v => { if (v.until && v.until < v.date) throw Error('The last day is before the first.'); app.save(d => put(d.events, { ...x, ...v, minutes: Number(v.minutes) } as Entry), 'Event saved'); },
  'Save', e && (() => remove('events', e.id, e.title)));
}
function projectForm(p?: Project): void {
  const x: Project = p ?? { id: uid(), title: '', detail: '', date: '', color: 'green', status: 'active' };
  openForm(p ? 'Edit project' : 'New project', [
    { name: 'title', label: 'Project', value: x.title, required: true }, { name: 'detail', label: 'Notes', type: 'textarea', value: x.detail },
    { name: 'date', label: 'Due (optional)', type: 'date', value: x.date }, { name: 'color', label: 'Colour', type: 'select', value: x.color, options: colors },
    { name: 'status', label: 'Status', type: 'select', value: x.status, options: [['active', 'Active'], ['paused', 'Paused'], ['done', 'Done']] },
  ], v => app.save(d => put(d.projects, { ...x, ...v } as Project), 'Project saved'), 'Save', p && (() => {
    app.save(d => { d.projects = d.projects.filter(a => a.id !== p.id); for (const t of d.tasks) if (t.project === p.id) t.project = ''; });
    if (ui.project === p.id) { ui.project = ''; app.render(); }
    toast(`Deleted ${p.title}. Its tasks were kept.`, app.undo);
  }));
}
export function habitForm(x?: Habit): void {
  openForm(x ? 'Edit habit' : 'New habit', [{ name: 'title', label: 'Habit', value: x?.title, required: true }, { name: 'detail', label: 'Detail (optional)', value: x?.detail }],
    v => app.save(d => put(d.habits, { id: x?.id ?? uid(), days: x?.days ?? [], title: v.title, detail: v.detail }), 'Habit saved'), 'Save', x && (() => remove('habits', x.id, x.title)));
}

function routineForm(x?: Routine): void {
  openForm(x ? 'Edit routine' : 'Add to your routine', [{ name: 'title', label: 'What', value: x?.title, required: true }, { name: 'kind', label: 'Kind', type: 'select', value: x?.kind ?? 'must', options: [['must', 'Have to do'], ['good', 'Good to do'], ['avoid', 'Not to do']] }, { name: 'time', label: 'Time (optional)', type: 'time', value: x?.time }],
    v => app.save(d => { if (!x && d.routine.length >= 60) throw Error('A routine can hold up to 60 lines'); put(d.routine, { id: x?.id ?? uid(), days: x?.days ?? [], minutes: x?.minutes ?? 0, title: v.title, kind: v.kind as Routine['kind'], time: v.kind === 'avoid' ? '' : v.time }); }, 'Routine saved'), 'Save', x && (() => remove('routine', x.id, x.title)));
}
export function toggleRoutine(id: string, date: string): void {
  app.save(d => { const r = d.routine.find(r => r.id === id); if (r) r.days = r.days.includes(date) ? r.days.filter(x => x !== date) : [...r.days, date]; });
}
/** The routine in three parts: what has to happen, what is good to do, and what to leave out. */
export function routineLists(date: string, editing = true): HTMLElement {
  const d = data(), steps = doing(d), part = (kind: Routine['kind'], title: string, rows: Routine[]) => rows.length > 0 && h('section', { class: 'routine-' + kind }, h('h3', null, title), h('ul', null, ...rows.map(r => { const on = r.days.includes(date); return h('li', { class: on ? 'done' : '' },
    h('label', null, h('input', { type: 'checkbox', checked: on, 'data-key': 'rt' + r.id, onchange: () => toggleRoutine(r.id, date) }), r.time && h('time', null, r.time), h('span', { class: 'name' }, r.title)), editing && edit(r.title, () => routineForm(r), r.id)); })));
  return h('div', { class: 'routine' }, part('must', 'Have to do', steps.filter(r => r.kind === 'must')), part('good', 'Good to do', steps.filter(r => r.kind === 'good')), part('avoid', 'Not to do', d.routine.filter(r => r.kind === 'avoid')));
}
export const newRoutineLine = () => routineForm();

// ---- Shared parts
/** Good morning from 5, good afternoon from noon, good evening from 17. */
export const greeting = (name = '', hour = new Date().getHours()) => `Good ${hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : 'evening'}${name ? ', ' + name : ''}`;
const top = (title: Child, text: Child, ...actions: Child[]) => h('header', { class: 'top' }, h('div', null, h('h1', null, title), text && h('p', null, text)), h('div', { class: 'actions' }, ...actions));
const panel = (title: Child, side: Child, ...body: Child[]) => h('section', { class: 'panel' }, title && h('div', { class: 'panel-head' }, h('h2', null, title), side), ...body);
const empty = (title: string, text: string, action?: Child) => h('div', { class: 'empty' }, h('h3', null, title), h('p', null, text), action);
const edit = (label: string, run: () => void, key: string) => button(icon('edit'), run, 'btn icon-only quiet', { 'aria-label': `Edit ${label}`, title: 'Edit', 'data-key': 'edit' + key });
const step = (name: 'back' | 'next', label: string, run: () => void, key: string) => button(icon(name), run, 'btn icon-only', { 'aria-label': label, title: label, 'data-key': key });
const add = (label: string, run: () => void) => h('button', { type: 'button', class: 'btn primary', onclick: run }, icon('plus'), label);
export const dot = (tone: string) => h('i', { class: 'dot', 'aria-hidden': 'true', style: { background: tones[tone] ?? tones.cyan } });
export const toneOf = (t: Task) => data().projects.find(p => p.id === t.project)?.color ?? 'cyan';
const rank = { high: 0, normal: 1, low: 2 };
const byTime = (a: Task, b: Task) => (a.time || '99').localeCompare(b.time || '99') || rank[a.priority] - rank[b.priority];
const passes = (t: Task) => ui.filter === 'all' || t.done === (ui.filter === 'done');
const until = (start: number, minutes: number) => clock((start + minutes) % 1440);

/** Saves a moment after typing stops, and when the field loses focus, without redrawing the page. */
function autosave(field: HTMLInputElement | HTMLTextAreaElement, store: (d: Data, value: string) => void): void {
  let timer = 0, last = field.value;
  const write = () => { clearTimeout(timer); const value = field.value; if (value !== last) { last = value; app.save(d => store(d, value), undefined, true); } };
  field.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(write, 700); });
  field.addEventListener('change', write);
  field.addEventListener('blur', write);
}

function taskRow(t: Task, dated = false): HTMLElement {
  const project = data().projects.find(p => p.id === t.project);
  const meta = [dated && short(t.date), t.time, span(t.minutes), t.recurrence !== 'none' && (t.recurrence === 'daily' ? 'Every day' : 'Every week')].filter(Boolean).join(' · ');
  return h('li', { class: 'row' + (t.done ? ' done' : ''), 'data-id': t.id },
    h('label', { class: 'grow' }, h('input', { type: 'checkbox', checked: t.done, 'data-key': 'done' + t.id, onchange: () => app.save(d => toggleTask(d, t.id)) }), h('span', { class: 'name' }, t.title)),
    t.priority === 'high' && !t.done && h('span', { class: 'flag' }, 'High'), project && h('span', { class: 'tagline' }, dot(project.color), project.title), h('span', { class: 'meta' }, meta), edit(t.title, () => taskForm(t), t.id));
}
const filters = () => h('div', { class: 'segments', role: 'group', 'aria-label': 'Filter tasks' }, ...[['all', 'All'], ['open', 'Open'], ['done', 'Done']].map(([id, label]) =>
  h('button', { type: 'button', 'aria-pressed': String(ui.filter === id), 'data-key': 'filter' + id, onclick: () => { ui.filter = id; app.render(); } }, label)));
export function toggleHabit(id: string, date: string): void {
  app.save(d => { const x = d.habits.find(a => a.id === id)!; x.days = x.days.includes(date) ? x.days.filter(a => a !== date) : [...x.days, date]; });
}
const care = ['Drink water after waking', 'Morning walk', 'Stretch', 'Meditate', 'Skincare', 'Read 10 pages', 'Take vitamins', 'Call someone I like', 'No phone in bed', 'Sleep by 23:00'];
/** Self-care ideas that become habits with one press. */
function starters(): Child {
  const left = care.filter(x => !data().habits.some(y => y.title.toLowerCase() === x.toLowerCase()));
  return left.length > 0 && h('div', { class: 'starters' }, h('h3', null, 'Ideas to add'), h('div', { class: 'chips' }, ...left.map(x => button(h('span', { class: 'pair' }, icon('plus'), x), () => { app.save(d => { d.habits.push({ id: uid(), title: x, detail: '', days: [] }); }); toast(`${x} added`, app.undo); }, 'chip', { 'data-key': 'idea' + x }))));
}
export const readLog = (date: string): Day => data().days.find(d => d.date === date) ?? { date, water: 0, sleep: 0, mood: 0, energy: 0, reflection: '' };
export const setLog = (date: string, patch: Partial<Day>) => app.save(d => { Object.assign(dayLog(d, date), patch); });

function habitTable(week: string[]): HTMLElement {
  const d = data(), now = localDate();
  if (!d.habits.length) return empty('No habits yet', 'Press one below to start, or write your own.', button('Write my own', () => habitForm()));
  return h('table', { class: 'habits' }, h('thead', null, h('tr', null, h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Habit')), ...week.map(x => h('th', { scope: 'col', class: x === now ? 'now' : '' }, fmt(x, { weekday: 'narrow' }))), h('th', { scope: 'col' }, 'Streak'))),
    h('tbody', null, ...d.habits.map(x => h('tr', null, h('th', { scope: 'row' }, h('button', { type: 'button', class: 'plain', 'aria-label': `Edit ${x.title}`, onclick: () => habitForm(x) }, x.title, x.detail && h('small', null, x.detail))),
      ...week.map(day => h('td', null, h('input', { type: 'checkbox', class: 'round', checked: x.days.includes(day), disabled: day > now, 'aria-label': `${x.title}, ${fmt(day, { weekday: 'long' })}`, 'data-key': 'h' + x.id + day, onchange: () => toggleHabit(x.id, day) }))),
      h('td', { class: 'number' }, streak(x))))));
}
function trackers(date: string): HTMLElement {
  const log = readLog(date), goal = data().settings.waterGoal;
  const stepper = (label: string, value: string, key: 'water' | 'sleep', by: number, max: number) => h('div', { class: 'tracker' }, h('span', null, label), h('strong', null, value), h('div', { class: 'pair' },
    button(icon('minus'), () => setLog(date, { [key]: Math.max(0, log[key] - by) }), 'btn icon-only', { 'aria-label': `Less ${label.toLowerCase()}`, disabled: log[key] <= 0, 'data-key': key + '-' }),
    button(icon('plus'), () => setLog(date, { [key]: Math.min(max, log[key] + by) }), 'btn icon-only', { 'aria-label': `More ${label.toLowerCase()}`, disabled: log[key] >= max, 'data-key': key + '+' })));
  const scale = (key: 'mood' | 'energy', label: string, words: string[]) => h('div', { class: 'tracker', role: 'group', 'aria-label': label }, h('span', null, label), h('strong', null, log[key] ? words[log[key] - 1] : 'Not set'), h('div', { class: 'scale' }, ...words.map((w, i) =>
    h('button', { type: 'button', 'aria-label': `${label}: ${w}`, title: w, class: i < log[key] ? 'on' : '', 'aria-pressed': String(log[key] === i + 1), 'data-key': key + i, onclick: () => setLog(date, { [key]: log[key] === i + 1 ? 0 : i + 1 }) }))));
  return h('div', null, stepper('Water', `${log.water} of ${goal} glasses`, 'water', 1, 50), stepper('Sleep', log.sleep ? `${log.sleep} hours` : 'Not set', 'sleep', .5, 24),
    scale('mood', 'Mood', ['Very low', 'Low', 'Okay', 'Good', 'Great']), scale('energy', 'Energy', ['Empty', 'Low', 'Okay', 'High', 'Full']));
}
export const loads = (d: Data, days: string[], selected = '') => columns(days.map(w => { const n = loadMinutes(d, w), over = n > d.settings.capacity; return { label: fmt(w, { weekday: 'short' }), value: n, text: n ? span(n) : '', title: `${fmt(w, { weekday: 'long' })}: ${n ? span(n) : 'nothing'} planned${over ? ', over your limit' : ''}`, current: w === selected, over }; }), d.settings.capacity);

// ---- The 3D day
export const minuteNow = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
export function itemsOn(date: string): Item[] {
  const d = data();
  return [...eventsOn(d, date).map(e => ({ id: e.id, kind: 'event' as const, title: e.title, start: minutesAt(e.time), minutes: e.minutes, tone: 'rose', done: false, high: false, movable: e.repeat === 'none' })),
    ...d.tasks.filter(t => t.date === date).sort(byTime).map(t => ({ id: t.id, kind: 'task' as const, title: t.title, start: t.time ? minutesAt(t.time) : null, minutes: t.minutes, tone: toneOf(t), done: t.done, high: t.priority === 'high', movable: !t.done }))];
}
export const openItem = (i: Item) => { if (i.kind === 'event') eventForm(data().events.find(e => e.id === i.id)); else taskForm(data().tasks.find(t => t.id === i.id)); };
const mark = (id: string) => { for (const row of document.querySelectorAll<HTMLElement>('.plan [data-id]')) row.classList.toggle('lit', row.dataset.id === id); };
let head: Child[] = [], foot: HTMLElement | undefined, stageDate = ui.date;
/** The same model, smaller, as the top of the dashboard. */
export function heroIsland(date: string, title: Child[], below: HTMLElement): HTMLElement { head = title; foot = below; stageDate = date; return dayIsland(date); }
function dayIsland(date: string): HTMLElement {
  const d = data();
  return island({ date, now: date === localDate() ? minuteNow() : null, items: itemsOn(date), water: readLog(date).water / d.settings.waterGoal, head, hover: mark, open: openItem,
    foot, trees: d.habits.map(x => ({ title: x.title, done: x.days.includes(date), streak: streak(x, date) })),
    move: (i, start) => {
      const time = start === null ? '' : clock(start);
      app.save(x => { const row = (i.kind === 'event' ? x.events : x.tasks).find(a => a.id === i.id); if (row) row.time = time; });
      toast(time ? `${i.title} starts at ${time}` : `${i.title} has no set time`, app.undo);
    } });
}
/** Moves the clock hand along without redrawing the page. */
export function tick(): void { if (stageDate === localDate() && document.querySelector('.stage')) dayIsland(stageDate); }

/** Everything on one day, in order, beside the model. */
function plan(date: string, withAdd = true): HTMLElement {
  const d = data(), items = itemsOn(date), now = date === localDate() ? minuteNow() : -1, load = loadMinutes(d, date), limit = d.settings.capacity;
  const timed = items.filter(i => i.start !== null).sort((a, b) => a.start! - b.start!), loose = items.filter(i => i.start === null).sort((a, b) => Number(a.done) - Number(b.done));
  const row = (i: Item) => h('li', { class: 'slot' + (i.done ? ' done' : '') + (i.start !== null && now >= i.start && now < i.start + i.minutes ? ' now' : ''), 'data-id': i.id, onpointerenter: () => pointAt(i.id), onpointerleave: () => pointAt('') },
    h('time', null, i.start === null ? '' : clock(i.start)),
    i.kind === 'task' ? h('input', { type: 'checkbox', checked: i.done, 'aria-label': `Done: ${i.title}`, 'data-key': 'plan' + i.id, onchange: () => app.save(x => toggleTask(x, i.id)) }) : h('span', { class: 'ring', 'aria-hidden': 'true' }),
    h('button', { type: 'button', class: 'plain', 'data-key': 'open' + i.id, onclick: () => openItem(i) }, h('span', { class: 'name' }, i.title), h('small', null, dot(i.tone), i.kind === 'event' ? `Event, until ${until(i.start!, i.minutes)}` : i.start === null ? span(i.minutes) : `${span(i.minutes)}, until ${until(i.start, i.minutes)}`, i.high && !i.done && h('b', null, 'High priority'))));
  const quick = h('input', { id: 'quick', maxlength: 300, required: true, placeholder: 'Add a task', 'aria-label': 'Add a task', 'data-key': 'quick' });
  const clash = conflicts(d, date);
  return h('div', { class: 'plan' },
    h('div', { class: 'load' }, h('p', null, h('strong', null, load ? span(load) : 'Nothing'), load ? ` still to do. Your limit is ${span(limit)}.` : ' left to do'), bar(load, limit, `${span(load)} planned of ${span(limit)}`), load > limit && h('p', { class: 'warn' }, `${span(load - limit)} over your limit. `, h('a', { href: '#forge' }, 'Try a lighter day'))),
    withAdd && h('form', { class: 'quick', onsubmit: (e: Event) => { e.preventDefault(); const title = quick.value.trim(); if (title) { quick.value = ''; app.save(x => { x.tasks.push(task({ title, date })); }); } } }, icon('plus'), quick, h('button', { class: 'btn small', type: 'submit' }, 'Add')),
    items.length ? h('div', { class: 'slots' }, timed.length > 0 && h('ol', null, ...timed.map(row)), ...clash.map(c => h('p', { class: 'warn' }, `${c.a} overlaps ${c.b}.`)), loose.length > 0 && h('h3', null, 'No set time'), loose.length > 0 && h('ul', null, ...loose.map(row)))
      : empty('An open day', 'Add a task above, or an event with a time.'));
}

// ---- Views
export function today(): Child[] {
  const d = data(), date = ui.date, now = localDate(), week = weekDates(date), items = itemsOn(date);
  const total = items.filter(i => i.kind === 'task').length + d.habits.length, finished = items.filter(i => i.done).length + d.habits.filter(x => x.days.includes(date)).length;
  const late = d.tasks.filter(t => t.date < now && !t.done);
  const go = (s: string) => { if (s) ui.date = s; app.render(); };
  const hello = date === now ? greeting(d.settings.name) + '. ' : '';
  foot = undefined; stageDate = date;
  head = [h('h1', null, fmt(date, { weekday: 'long' }), h('span', null, fmt(date, { month: 'long', day: 'numeric' }))), h('p', null, hello + (total ? `${finished} of ${total} tasks and habits done.` : 'Nothing planned yet.')),
    h('nav', { class: 'week', 'aria-label': 'Week' }, step('back', 'Previous week', () => go(shiftDate(date, -7)), 'prev'), ...week.map(day => h('button', { type: 'button', class: (day === date ? 'on' : '') + (day === now ? ' today' : ''), 'aria-label': fmt(day, { dateStyle: 'full' }), 'aria-pressed': String(day === date), 'data-key': day, onclick: () => go(day) }, h('span', null, fmt(day, { weekday: 'narrow' })), h('strong', null, Number(day.slice(8))))),
      step('next', 'Next week', () => go(shiftDate(date, 7)), 'next'), date !== now && button('Today', () => go(now), 'btn small'))];
  return [h('div', { class: 'day' }, dayIsland(date), h('aside', { class: 'day-plan', 'aria-label': 'Plan' }, h('div', { class: 'panel-head' }, h('h2', null, 'Plan'), h('div', { class: 'pair' }, button('Add event', () => eventForm()), add('Task', () => taskForm()))),
    late.length > 0 && date === now && h('div', { class: 'notice' }, h('span', null, `${plural(late.length, 'task')} left from earlier days`), button('Move to today', () => { app.save(x => { for (const t of x.tasks) if (t.date < now && !t.done) t.date = now; }); toast('Moved to today', app.undo); }, 'btn small')), plan(date))),
    h('div', { class: 'below' }, panel('Habits', h('a', { class: 'link', href: '#habits' }, 'Open'), habitTable(week)), panel('Check-in', null, trackers(date)), panel('Week load', h('span', { class: 'meta' }, `Limit ${span(d.settings.capacity)} a day`), loads(d, week, date)))];
}

export function tasks(): Child[] {
  const d = data(), now = localDate(), list = d.tasks.filter(t => (!ui.project || t.project === ui.project) && passes(t)), current = d.projects.find(p => p.id === ui.project), r = review(d, now);
  const sorted = (rows: Task[]) => rows.sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b));
  const groups: [string, Task[]][] = [['Overdue', sorted(list.filter(t => !t.done && t.date < now))], ['Today', sorted(list.filter(t => !t.done && t.date === now))], ['Upcoming', sorted(list.filter(t => !t.done && t.date > now))], ['Done', sorted(list.filter(t => t.done)).reverse()]];
  const item = (id: string, title: string, tone: string, all: Task[]) => { const done = all.filter(t => t.done).length; return h('button', { type: 'button', class: 'pick', 'aria-pressed': String(ui.project === id), 'data-key': 'show' + id, onclick: () => { ui.project = id; app.render(); } }, h('span', null, tone && dot(tone), title), h('small', null, `${done}/${all.length}`), bar(done, all.length, `${done} of ${all.length} done`, tone ? tones[tone] : '')); };
  return [top('Work', `${r.done} of ${plural(r.planned, 'task')} finished this week.`, button('New project', () => projectForm()), add('New task', () => taskForm())),
    d.projects.length > 0 && scene(sites(d.projects.map(p => { const all = d.tasks.filter(t => t.project === p.id); return { id: p.id, title: p.title, color: p.color, done: all.filter(t => t.done).length, all: all.length }; }), ui.project, id => { ui.project = ui.project === id ? '' : id; app.render(); })),
    h('div', { class: 'split' }, h('aside', { class: 'picks', 'aria-label': 'Projects' }, item('', 'All tasks', '', d.tasks), ...d.projects.map(p => item(p.id, p.title, p.color, d.tasks.filter(t => t.project === p.id)))),
      h('div', null, h('div', { class: 'panel-head' }, h('div', null, h('h2', null, current?.title ?? 'All tasks'), current && h('p', { class: 'meta' }, [current.detail, current.date && `Due ${short(current.date)}`, current.status !== 'active' && (current.status === 'paused' ? 'Paused' : 'Finished')].filter(Boolean).join(' · '))), h('div', { class: 'pair' }, current && button('Edit project', () => projectForm(current)), filters())),
        list.length ? h('div', null, ...groups.filter(g => g[1].length).map(([name, rows]) => h('section', { class: 'group' + (name === 'Overdue' ? ' late' : '') }, h('h3', null, name, h('small', null, rows.length)), h('ul', { class: 'rows' }, ...rows.slice(0, 200).map(t => taskRow(t, name !== 'Today')))))) : empty('No tasks here', ui.filter === 'all' ? 'Add one to get this moving.' : 'Try another filter.', ui.filter === 'all' && h('div', { class: 'pair' }, button('New task', () => taskForm()), !d.projects.length && button('New project', () => projectForm())))))];
}

export function calendar(): Child[] {
  const d = data(), first = ui.month + '-01', start = weekDates(first)[0], now = localDate();
  const move = (n: number) => { const x = new Date(first + 'T12:00:00'); x.setMonth(x.getMonth() + n); ui.month = localDate(x).slice(0, 7); app.render(); };
  let cells = 28;
  while (shiftDate(start, cells).slice(0, 7) === ui.month) cells += 7;
  const model = ui.solid ? scene(city(Array.from({ length: cells }, (_, i) => { const day = shiftDate(start, i), n = [...eventsOn(d, day), ...d.tasks.filter(t => t.date === day)].reduce((a, x) => a + x.minutes, 0); return { date: day, label: fmt(day, { weekday: 'short', day: 'numeric', month: 'short' }), value: n, text: n ? `${span(n)} planned` : 'Nothing planned', inside: day.slice(0, 7) === ui.month, today: day === now, over: n > d.settings.capacity }; }), ui.date, day => { ui.date = day; app.render(); })) : null, solid = model && !model.hidden;
  const kind = (on: boolean, label: string) => h('button', { type: 'button', 'aria-pressed': String(ui.solid === on), 'data-key': 'kind' + label, onclick: () => { ui.solid = on; app.render(); } }, label);
  return [top(h('span', null, fmt(first, { month: 'long' }), h('em', null, ' ' + first.slice(0, 4))), '', h('div', { class: 'segments', role: 'group', 'aria-label': 'Calendar view' }, kind(false, 'Grid'), kind(true, '3D')), step('back', 'Previous month', () => move(-1), 'mprev'), button('This month', () => { ui.month = now.slice(0, 7); ui.date = now; app.render(); }), step('next', 'Next month', () => move(1), 'mnext'), add('Event', () => eventForm())),
    h('div', { class: 'split right' }, solid ? h('div', { class: 'tall-scene' }, model) : h('div', { class: 'month' }, ...weekDates(start).map(x => h('span', { class: 'month-name' }, fmt(x, { weekday: 'short' }))),
      ...Array.from({ length: cells }, (_, i) => {
        const day = shiftDate(start, i), events = eventsOn(d, day), open = d.tasks.filter(t => t.date === day).sort(byTime), names = [...events.map(e => ({ t: e.title, c: 'rose', done: false })), ...open.map(t => ({ t: t.title, c: toneOf(t), done: t.done }))];
        return h('button', { type: 'button', class: 'cell' + (day.slice(0, 7) !== ui.month ? ' outside' : '') + (day === now ? ' today' : '') + (day === ui.date ? ' on' : ''), 'aria-pressed': String(day === ui.date), 'aria-label': `${fmt(day, { dateStyle: 'long' })}, ${plural(events.length, 'event')}, ${plural(open.length, 'task')}`, 'data-key': 'cal' + day, onclick: () => { ui.date = day; app.render(); } },
          h('strong', null, Number(day.slice(8))), ...names.slice(0, 3).map(n => h('span', { class: 'entry' + (n.done ? ' done' : '') }, dot(n.c), h('span', null, n.t))), names.length > 3 && h('small', null, `${names.length - 3} more`));
      })),
      h('aside', null, h('div', { class: 'panel-head' }, h('h2', null, fmt(ui.date, { weekday: 'long', month: 'short', day: 'numeric' })), h('a', { class: 'link', href: '#today' }, 'Open day')), plan(ui.date),
        button('Export events (.ics)', () => d.events.length ? download(ics(d.events), 'lifeos-events.ics', 'text/calendar') : toast('There are no events to export yet.'), 'btn', { title: 'Opens in Google Calendar, Outlook and Apple Calendar' })))];
}
export function ics(events: Entry[], stamp = new Date()): string {
  const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  // Lines are folded at 75 bytes or fewer, as the format requires.
  const fold = (line: string) => { const out: string[] = []; let row = '', size = 0; for (const c of line) { const n = new TextEncoder().encode(c).length; if (size + n > 73) { out.push(row); row = ' '; size = 1; } row += c; size += n; } return [...out, row].join('\r\n'); };
  const at = (date: string, minutes: number) => shiftDate(date, Math.floor(minutes / 1440)).replaceAll('-', '') + 'T' + String(Math.floor(minutes % 1440 / 60)).padStart(2, '0') + String(minutes % 60).padStart(2, '0') + '00';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LifeOS//Local planner//EN', ...events.flatMap(e => ['BEGIN:VEVENT', `UID:${e.id}@lifeos.local`, `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${at(e.date, minutesAt(e.time))}`, `DTEND:${at(e.date, minutesAt(e.time) + e.minutes)}`, `SUMMARY:${text(e.title)}`,
    ...(e.repeat === 'none' ? [] : [`RRULE:FREQ=${e.repeat.toUpperCase()}${e.until ? `;UNTIL=${e.until.replaceAll('-', '')}T235959` : ''}`]), 'END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

export function habits(): Child[] {
  const d = data(), week = weekDates(ui.date), log = readLog(ui.date), now = localDate();
  const note = h('textarea', { id: 'reflection', rows: 6, maxlength: 10000, value: log.reflection, placeholder: 'What went well? What can wait?', 'aria-label': 'Reflection', 'data-key': 'reflection' }), date = ui.date;
  autosave(note, (x, value) => { dayLog(x, date).reflection = value; });
  const kept = d.habits.reduce((n, x) => n + week.filter(w => x.days.includes(w)).length, 0), possible = d.habits.length * week.filter(w => w <= now).length;
  const go = (n: number) => { ui.date = shiftDate(ui.date, n); app.render(); };
  return [top('Self-care', possible ? `${kept} of ${possible} habit days kept, ${short(week[0])} to ${short(week[6])}.` : `${short(week[0])} to ${short(week[6])}`, step('back', 'Previous week', () => go(-7), 'hprev'), step('next', 'Next week', () => go(7), 'hnext'), add('New habit', () => habitForm())),
    !d.habits.length && panel('Start with one small thing', button('Write my own', () => habitForm()), starters()),
    d.habits.length > 0 && scene(garden(d.habits.map(x => ({ id: x.id, title: x.title, streak: streak(x), done: x.days.includes(now), week: weekDates(now).map(w => x.days.includes(w)) })), id => toggleHabit(id, now))),
    h('div', { class: 'split right' }, h('div', null, d.routine.length > 0 && panel('Daily routine', button('Add', newRoutineLine, 'btn'), routineLists(ui.date)), d.habits.length > 0 && panel('Habits', null, habitTable(week), starters()), panel('Reflection', h('span', { class: 'meta' }, fmt(ui.date, { weekday: 'long', month: 'short', day: 'numeric' })), note)), h('aside', null, h('div', { class: 'panel-head' }, h('h2', null, 'Check-in'), h('input', { type: 'date', value: ui.date, max: now, 'aria-label': 'Check-in date', 'data-key': 'hdate', onchange: (e: Event) => { const v = (e.target as HTMLInputElement).value; if (v) ui.date = v; app.render(); } })), trackers(ui.date)))];
}

const activities = ['Run', 'Strength', 'Cycling', 'Yoga', 'Swim', 'Sport', 'Home workout', 'Stretching'];
const units: [Unit, string][] = [['steps', 'Steps'], ['km', 'Km'], ['minutes', 'Minutes']];
export const steps = (n: number) => n.toLocaleString();
export const far = (meters: number) => meters < 1000 ? `${meters} metres` : `${(meters / 1000).toFixed(1)} km`;
function workoutForm(w?: Workout, start: Partial<Workout> = {}): void {
  openForm(w ? 'Edit workout' : 'Log a workout', [{ name: 'title', label: 'Activity', value: w?.title ?? start.title, required: true }, { name: 'date', label: 'Date', type: 'date', value: w?.date ?? localDate(), required: true }, { name: 'minutes', label: 'Minutes', type: 'number', value: w?.minutes ?? start.minutes ?? 30, min: 1, max: 1440, required: true }, { name: 'detail', label: 'Sets, distance or notes', type: 'textarea', value: w?.detail }],
    v => app.save(x => put(x.workouts, { ...v, id: w?.id ?? uid(), minutes: Number(v.minutes) } as Workout), 'Workout saved'), 'Save', w && (() => remove('workouts', w.id, w.title)));
}
function saveWalk(amount: number, unit: Unit, date: string, id: string = uid()): void {
  const m = measure(amount, unit);
  if (!(m.steps >= 1) || m.steps > 200_000) throw Error('Enter how far you walked, up to 200,000 steps.');
  app.save(d => put(d.walks, { id, date, ...m, source: 'manual' }));
  const total = walked(data(), date), typed = data().walks.filter(w => w.date === date && w.source === 'manual').reduce((n, w) => n + w.steps, 0);
  toast(total.steps > typed ? 'Walk saved. Your device already counted more that day, so the total stays the same.' : `Walk saved: ${steps(m.steps)} steps, ${far(m.meters)}`, app.undo);
}
export function walkForm(w?: Walk): void {
  openForm(w ? 'Edit walk' : 'Log a walk', [{ name: 'amount', label: 'How much', type: 'number', value: w?.steps, min: 0, step: 'any', required: true, hint: 'Steps, distance or time. The rest is worked out.' }, { name: 'unit', label: 'Unit', type: 'select', value: 'steps', options: units }, { name: 'date', label: 'Date', type: 'date', value: w?.date ?? localDate(), required: true }],
    v => { if (v.date > localDate()) throw Error('Choose today or an earlier day.'); saveWalk(Number(v.amount), v.unit as Unit, v.date, w?.id); }, 'Save', w && (() => remove('walks', w.id, 'walk')));
}
/** What the plus on the dashboard asks: a walk or a workout. */
export function moveMenu(): void {
  const pick = (label: string, run: () => void) => button(label, () => { (document.getElementById('dialog') as HTMLDialogElement).close(); run(); }, 'btn');
  show('Log movement', h('div', { class: 'menu-list' }, pick('A walk', () => walkForm()), pick('A workout', () => workoutForm()), pick('Import from my phone or watch', importDialog)));
}
export function importDialog(): void {
  const status = h('p', { role: 'status', class: 'form-error' }), input = h('input', { type: 'file', accept: '.zip,.xml,.csv,.txt', 'aria-label': 'Health export file', class: 'sr-only', onchange: async () => {
    const file = input.files?.[0];
    if (!file) return;
    status.textContent = 'Reading the file. A long history can take a minute.';
    pick.disabled = true;
    try {
      const days = await readExport(file, localDate()), last = days[days.length - 1], fresh = days.slice(-1826);
      if (!status.isConnected) return;
      confirmBox(`Import ${plural(fresh.length, 'day')} of walking?`, `From ${short(fresh[0].date)} to ${short(last.date)}. The latest day has ${steps(last.steps)} steps and ${far(last.meters)}. Walks you typed in stay.`, 'Import', () => app.save(d => putDevice(d, fresh), `Imported ${plural(fresh.length, 'day')} of walking`));
    } catch (e) { status.textContent = e instanceof Error ? e.message : 'This file could not be read.'; }
    pick.disabled = false; input.value = '';
  } }), pick = button('Choose the file', () => input.click(), 'btn primary');
  show('Import from your phone or watch', h('div', { class: 'import' }, h('p', null, 'A web page cannot connect to a phone’s health app directly, but every big one can export a file. Send it to this computer and open it here. It is read on this computer only. Import a newer file any time to update.'),
    h('dl', null, h('dt', null, 'Apple Health (iPhone, Apple Watch)'), h('dd', null, 'Health app, your picture, Export All Health Data. Choose export.zip.'), h('dt', null, 'Samsung Health'), h('dd', null, 'Settings, Download personal data. Choose the file with pedometer_day_summary in its name.'), h('dt', null, 'Google Fit'), h('dd', null, 'takeout.google.com, select only Fit. Choose the zip.'), h('dt', null, 'Fitbit, Garmin and others'), h('dd', null, 'Any CSV file with a date and steps or distance.')),
    input, pick, status));
}

export function fitness(): Child[] {
  const d = data(), now = localDate(), goal = d.settings.stepGoal, today = walked(d, now), counting = ui.measure ? ui.measure === 'steps' : d.walks.length > 0 || !d.workouts.length;
  const total = (days: string[]) => counting ? walkedIn(d, days).steps : d.workouts.filter(w => days.includes(w.date)).reduce((n, w) => n + w.minutes, 0), say = (n: number) => counting ? steps(n) : span(n);
  const weeks = Array.from({ length: 8 }, (_, i) => weekDates(shiftDate(now, (i - 7) * 7))), sums = weeks.map(total), exercise = d.workouts.filter(w => weeks[7].includes(w.date)).reduce((n, w) => n + w.minutes, 0), week = walkedIn(d, weeks[7]);
  const model = scene({ ...track(weeks.map((w, i) => ({ id: w[0], label: `Week of ${short(w[0])}`, value: sums[i], text: sums[i] ? say(sums[i]) + (counting ? ' steps' : '') : 'Nothing' })), ui.week, id => { ui.week = ui.week === id ? '' : id; app.render(); }), hint: `${counting ? 'Steps' : 'Workout time'} in the last eight weeks. Press a week to see it.` });
  const shown = weeks.find(w => w[0] === ui.week), inside = (x: { date: string }) => !shown || shown.includes(x.date), byDate = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date), rows = d.workouts.filter(inside).sort(byDate), walks = d.walks.filter(inside).sort(byDate), device = d.walks.filter(w => w.source === 'device').length;
  const amount = h('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', value: ui.walk, placeholder: ui.unit === 'steps' ? '3000' : ui.unit === 'km' ? '2.5' : '20', 'aria-label': 'How much you walked', 'data-key': 'walk-amount', oninput: () => { ui.walk = amount.value; } });
  const pickers = <T extends string | number>(label: string, options: [T, string][], value: T, pick: (v: T) => void) => h('div', { class: 'segments', role: 'group', 'aria-label': label }, ...options.map(([v, name]) => h('button', { type: 'button', 'aria-pressed': String(v === value), 'data-key': label + v, onclick: () => { pick(v); app.render(); } }, name)));
  return [top('Fitness', `${steps(week.steps)} steps, ${far(week.meters)} and ${span(exercise)} of workouts this week.`, button('Import from phone', importDialog, 'btn', { 'data-key': 'import' }), add('Log a workout', () => workoutForm())),
    h('div', { class: 'move' },
      h('section', { class: 'card' }, h('div', { class: 'panel-head' }, h('h2', null, 'Walking today'), button(`Goal ${steps(goal)}`, () => openForm('Daily step goal', [{ name: 'goal', label: 'Steps a day', type: 'number', value: goal, min: 100, max: 100000, required: true }], v => app.save(x => { x.settings.stepGoal = Math.round(Number(v.goal)); }, 'Goal saved')), 'btn small', { 'data-key': 'step-goal' })),
        h('p', { class: 'move-big' }, h('strong', null, steps(today.steps)), h('span', null, `steps, ${far(today.meters)}`)), bar(Math.min(today.steps, goal), goal, `${today.steps} of ${goal} steps`),
        h('form', { class: 'move-form', onsubmit: (e: Event) => { e.preventDefault(); const n = Number(ui.walk); if (!(n > 0)) { amount.focus(); return toast('Type how much you walked first.'); } try { const typed = ui.walk; ui.walk = ''; try { saveWalk(n, ui.unit, now); } catch (x) { ui.walk = typed; throw x; } } catch (x) { toast(x instanceof Error ? x.message : 'Not saved'); } } }, amount, pickers('Unit', units, ui.unit, u => { ui.unit = u; }), h('button', { type: 'submit', class: 'btn primary', 'data-key': 'walk-add' }, 'Add walk')),
        h('small', { class: 'meta' }, 'Distance and time are estimated from steps when you enter only one. ', button('Another day', () => walkForm(), 'link'))),
      h('section', { class: 'card' }, h('div', { class: 'panel-head' }, h('h2', null, 'Quick workout'), button('Add details', () => workoutForm(undefined, { title: ui.activity, minutes: ui.minutes }), 'btn small')),
        h('div', { class: 'chips', role: 'group', 'aria-label': 'Activity' }, ...activities.map(x => button(x, () => { ui.activity = x; app.render(); }, 'chip', { 'aria-pressed': String(ui.activity === x), 'data-key': 'act' + x }))),
        pickers('Minutes', [10, 20, 30, 45, 60].map((n): [number, string] => [n, `${n} min`]), ui.minutes, n => { ui.minutes = n; }),
        button(`Log ${ui.activity.toLowerCase()}, ${ui.minutes} min`, () => { const w = { id: uid(), title: ui.activity, date: now, minutes: ui.minutes, detail: '' }; app.save(x => { x.workouts.push(w); }); toast(`${w.title} logged`, app.undo); }, 'btn primary', { 'data-key': 'quick-log' }))),
    pickers('Show', [['steps', 'Steps'], ['time', 'Workouts']], counting ? 'steps' : 'time', m => { ui.measure = m; }), sums.some(n => n > 0) ? model : h('p', { class: 'meta' }, 'Your chart appears here after the first entry.'),
    model.hidden && h('section', { class: 'figure' }, columns(weeks.map((w, i) => ({ label: fmt(w[0], { day: 'numeric', month: 'short' }), value: sums[i], text: sums[i] ? say(sums[i]) : '', title: `Week of ${short(w[0])}: ${say(sums[i])}`, current: i === 7 })))),
    shown && h('div', { class: 'panel-head' }, h('h2', null, `Week of ${short(shown[0])}`), button('Show all', () => { ui.week = ''; app.render(); }, 'btn small')),
    h('div', { class: 'move' },
      panel('Workouts', h('span', { class: 'meta' }, plural(rows.length, 'workout')), rows.length ? h('ul', { class: 'rows' }, ...rows.slice(0, 200).map(w => h('li', { class: 'row' }, h('span', { class: 'meta fixed' }, short(w.date)), h('span', { class: 'grow name' }, w.title, w.detail && h('small', null, w.detail)), h('strong', { class: 'number' }, span(w.minutes)), edit(w.title, () => workoutForm(w), w.id)))) : empty(shown ? 'No workouts that week' : 'No workouts yet', 'Choose an activity above and press Log.')),
      panel('Walks', device > 0 ? button('Remove imported', () => confirmBox('Remove imported walking?', `${plural(device, 'day')} from your phone or watch leave LifeOS. Walks you typed in stay.`, 'Remove', () => { app.save(x => { x.walks = x.walks.filter(w => w.source !== 'device'); }); toast('Imported walking removed', app.undo); }), 'btn small') : h('span', { class: 'meta' }, plural(walks.length, 'walk')),
        walks.length ? h('ul', { class: 'rows' }, ...walks.slice(0, 30).map(w => h('li', { class: 'row' }, h('span', { class: 'meta fixed' }, short(w.date)), h('span', { class: 'grow name' }, `${steps(w.steps)} steps`, h('small', null, `${far(w.meters)}${w.source === 'device' ? ', from your device' : ''}`)), w.source === 'manual' && edit('walk', () => walkForm(w), w.id)))) : empty(shown ? 'No walks that week' : 'No walks yet', 'Type one in above, or import from your phone.', button('Import from phone', importDialog))))];
}

export const basket = (id: string) => { const g = data().groceries.find(x => x.id === id); if (!g) return; const into = !g.done; app.save(x => { x.groceries.find(a => a.id === id)!.done = into; }); toast(`${g.title} ${into ? 'is in the basket' : 'is back on the list'}`, app.undo); };
export function groceries(): Child[] {
  const d = data(), groups = [...new Set(d.groceries.map(g => g.category))].sort(), bought = d.groceries.filter(g => g.done).length;
  const title = h('input', { required: true, maxlength: 300, placeholder: 'Add an item', 'aria-label': 'Item', 'data-key': 'gtitle' }), quantity = h('input', { maxlength: 100, placeholder: 'Quantity', 'aria-label': 'Quantity', class: 'narrow' }), category = h('input', { maxlength: 100, placeholder: 'Aisle', 'aria-label': 'Aisle', list: 'aisles', class: 'narrow' });
  return [top('Groceries', d.groceries.length ? `${bought} of ${plural(d.groceries.length, 'item')} in the basket.` : '', bought > 0 && button('Untick all', () => app.save(x => { for (const g of x.groceries) g.done = false; })), bought > 0 && button('Clear bought', () => { app.save(x => { x.groceries = x.groceries.filter(g => !g.done); }); toast('Cleared bought items', app.undo); })),
    h('form', { class: 'inline', onsubmit: (e: Event) => { e.preventDefault(); if (!title.value.trim()) return; const item = { id: uid(), title: title.value.trim(), quantity: quantity.value.trim() || '1', category: category.value.trim() || 'Other', done: false }; title.value = ''; app.save(x => { x.groceries.push(item); }); } }, title, quantity, category, h('datalist', { id: 'aisles' }, ...[...new Set([...groups, 'Produce', 'Dairy', 'Bakery', 'Pantry', 'Frozen', 'Household'])].map(x => h('option', { value: x }))), h('button', { type: 'submit', class: 'btn primary' }, 'Add')),
    groups.length > 0 && scene(market(d.groceries.map(g => ({ id: g.id, title: g.title, quantity: g.quantity, aisle: g.category, done: g.done })), basket, a => [...document.querySelectorAll<HTMLElement>('[data-aisle]')].find(x => x.dataset.aisle === a)?.scrollIntoView({ block: 'center', behavior: 'smooth' }))),
    groups.length ? h('div', { class: 'aisles' }, ...groups.map(g => { const rows = d.groceries.filter(x => x.category === g); return h('section', { class: 'group', 'data-aisle': g }, h('h3', null, g, h('small', null, `${rows.filter(x => x.done).length}/${rows.length}`)), h('ul', { class: 'rows' }, ...rows.map(x => h('li', { class: 'row' + (x.done ? ' done' : '') }, h('label', { class: 'grow' }, h('input', { type: 'checkbox', checked: x.done, 'data-key': 'g' + x.id, onchange: () => app.save(y => { const i = y.groceries.find(a => a.id === x.id)!; i.done = !i.done; }) }), h('span', { class: 'name' }, x.title)), h('span', { class: 'meta' }, x.quantity), button(icon('close'), () => remove('groceries', x.id, x.title), 'btn icon-only quiet', { 'aria-label': `Delete ${x.title}`, title: 'Delete' }))))); })) : empty('The list is empty', 'Add the first item above.')];
}

export function notebook(): Child[] {
  const d = data(), q = ui.search.toLowerCase(), found = d.notes.filter(n => `${n.title}\n${n.body}\n${n.tags}`.toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date)), current = d.notes.find(n => n.id === ui.note) ?? (innerWidth > 850 ? found[0] : undefined);
  const tags = [...new Set(d.notes.flatMap(n => n.tags.split(',').map(t => t.trim()).filter(Boolean)))].sort();
  const create = () => { const id = uid(); ui.search = ''; ui.note = id; app.save(x => { x.notes.push({ id, title: 'Untitled', body: '', tags: '', date: localDate() }); }); const f = document.querySelector<HTMLInputElement>('.editor .title'); f?.focus(); f?.select(); };
  const editor = (n: Note) => {
    const keep = (key: 'title' | 'body' | 'tags') => (x: Data, value: string) => { const row = x.notes.find(a => a.id === n.id); if (!row) return; row[key] = key === 'title' ? value.trim() || 'Untitled' : value; row.date = localDate(); if (key !== 'tags') { const line = document.querySelector(`[data-note="${n.id}"]`); if (line) { line.querySelector('strong')!.textContent = row.title; line.querySelector('span')!.textContent = row.body.slice(0, 120) || 'Empty note'; } } };
    const title = h('input', { class: 'title', value: n.title, maxlength: 300, 'aria-label': 'Title', 'data-key': 'ntitle' }), body = h('textarea', { value: n.body, maxlength: 100000, placeholder: 'Start writing', 'aria-label': 'Note', 'data-key': 'nbody' }), tag = h('input', { value: n.tags, maxlength: 500, placeholder: 'Tags, separated by commas', 'aria-label': 'Tags', 'data-key': 'ntags' });
    autosave(title, keep('title')); autosave(body, keep('body')); autosave(tag, keep('tags'));
    return h('article', { class: 'editor' }, h('div', { class: 'panel-head' }, button(icon('back'), () => { ui.note = ''; app.render(); }, 'btn icon-only only-phone', { 'aria-label': 'All notes' }), h('span', { class: 'meta' }, `Edited ${short(n.date)}`), button('Delete', () => { ui.note = ''; remove('notes', n.id, n.title); }, 'btn quiet')), title, body, tag);
  };
  return [top('Notebook', '', d.notes.length > 0 && button('Export Markdown', () => download(d.notes.map(n => `# ${n.title}\n\n${n.date}${n.tags ? ' · ' + n.tags : ''}\n\n${n.body}\n`).join('\n---\n\n'), 'lifeos-notes.md', 'text/markdown')), add('New note', create)),
    d.notes.length > 0 && scene(shelf(found.map(n => ({ id: n.id, title: n.title, detail: `Edited ${short(n.date)}`, tag: n.tags.split(',')[0].trim(), length: n.body.length })), current?.id ?? '', id => { ui.note = id; app.render(); })),
    h('div', { class: 'split notes' + (ui.note && current ? ' open' : '') }, h('aside', { class: 'picks' }, h('input', { type: 'search', value: ui.search, placeholder: 'Search notes', 'aria-label': 'Search notes', 'data-key': 'search', oninput: (e: Event) => { ui.search = (e.target as HTMLInputElement).value; app.render(); } }), tags.length > 0 && h('div', { class: 'chips' }, ...tags.slice(0, 12).map(t => button(t, () => { ui.search = ui.search === t ? '' : t; app.render(); }, 'chip', { 'aria-pressed': String(ui.search === t) }))),
      ...found.map(n => h('button', { type: 'button', class: 'pick note', 'data-note': n.id, 'aria-pressed': String(n === current), 'data-key': 'n' + n.id, onclick: () => { ui.note = n.id; app.render(); } }, h('strong', null, n.title), h('span', null, n.body.slice(0, 120) || 'Empty note'))), !found.length && empty(d.notes.length ? 'No notes match' : 'No notes yet', d.notes.length ? 'Try another word.' : 'Write down one thing you want to remember.')),
      current ? editor(current) : h('div', { class: 'editor' }))];
}

export function finance(): Child[] {
  const d = data(), t = monthTotals(d, ui.month), first = ui.month + '-01', budget = d.settings.budget, now = localDate();
  const move = (n: number) => { const x = new Date(first + 'T12:00:00'); x.setMonth(x.getMonth() + n); ui.month = localDate(x).slice(0, 7); app.render(); };
  const list = d.transactions.filter(x => x.date.startsWith(ui.month)).sort((a, b) => b.date.localeCompare(a.date)), cats = new Map<string, number>();
  for (const x of list) if (x.type === 'expense') cats.set(x.category, (cats.get(x.category) ?? 0) + x.amount);
  const form = (x?: Transaction) => openForm(x ? 'Edit entry' : 'New entry', [{ name: 'title', label: 'Description', value: x?.title, required: true }, { name: 'type', label: 'Type', type: 'select', value: x?.type ?? 'expense', options: [['expense', 'Expense'], ['income', 'Income']] }, { name: 'amount', label: `Amount, ${d.settings.currency}`, type: 'number', step: '0.01', min: .01, value: x ? (x.amount / 100).toFixed(2) : '', required: true }, { name: 'date', label: 'Date', type: 'date', value: x?.date ?? now, required: true }, { name: 'category', label: 'Category', value: x?.category ?? 'Food', required: true, max: 100 }],
    v => { const amount = amountCents(v.amount); if (!amount) throw Error('Enter an amount above zero.'); app.save(y => put(y.transactions, { ...v, id: x?.id ?? uid(), amount } as Transaction), 'Entry saved'); }, 'Save', x && (() => remove('transactions', x.id, x.title)));
  const setBudget = () => openForm('Monthly budget', [{ name: 'budget', label: `Amount, ${d.settings.currency}`, type: 'number', min: 0, step: '0.01', value: budget / 100, required: true, hint: 'Use 0 for no budget.' }], v => { const n = amountCents(v.budget); app.save(x => { x.settings.budget = n; }, 'Budget saved'); });
  const ranked = [...cats].sort((a, b) => b[1] - a[1]), picked = cats.has(ui.category) ? ui.category : '', rows = picked ? list.filter(x => x.type === 'expense' && x.category === picked) : list, pick = (name: string) => { ui.category = ui.category === name ? '' : name; app.render(); };
  const days = Number(shiftDate(shiftDate(first, 31).slice(0, 7) + '-01', -1).slice(8)) - Number(now.slice(8)) + 1, left = budget - t.expense;
  return [top(h('span', null, 'Money', h('em', null, ' ' + fmt(first, { month: 'long', year: 'numeric' }))), '', step('back', 'Previous month', () => move(-1), 'mprev'), step('next', 'Next month', () => move(1), 'mnext'), add('New entry', () => form())),
    h('section', { class: 'figure' }, h('div', null, h('strong', null, money(t.expense)), h('p', null, budget ? left < 0 ? `spent. That is ${money(-left)} over your ${money(budget)} budget.` : `spent of ${money(budget)}. ${money(left)} left${ui.month === now.slice(0, 7) ? `, or ${money(Math.floor(left / days))} a day` : ''}.` : 'spent this month.'), budget > 0 && bar(t.expense, budget, `${Math.round(t.expense / budget * 100)}% of the budget used`), button(budget ? 'Change budget' : 'Set a budget', setBudget)),
      h('dl', null, h('div', null, h('dt', null, 'Income'), h('dd', null, money(t.income))), h('div', null, h('dt', null, 'Spent'), h('dd', null, money(t.expense))), h('div', null, h('dt', null, 'Balance'), h('dd', null, money(t.income - t.expense))))),
    ranked.length > 0 && scene(coins(ranked.map(([name, n]) => ({ name, amount: n, text: money(n) })), picked, pick)),
    h('div', { class: 'split right' }, panel(picked || 'Entries', picked ? button('Show all', () => pick(picked), 'btn small') : h('span', { class: 'meta' }, `${list.length} ${list.length === 1 ? 'entry' : 'entries'}`), rows.length ? h('ul', { class: 'rows' }, ...rows.map(x => h('li', { class: 'row' }, h('span', { class: 'meta fixed' }, short(x.date)), h('span', { class: 'grow name' }, x.title, h('small', null, x.category)), h('strong', { class: 'number ' + x.type }, (x.type === 'income' ? '+' : '−') + money(x.amount)), edit(x.title, () => form(x), x.id)))) : empty('No entries this month', 'Log income or an expense to begin. Nothing connects to your bank.')),
      h('aside', null, h('div', { class: 'panel-head' }, h('h2', null, 'Where it went')), cats.size ? h('div', { class: 'cats' }, ...ranked.map(([name, n]) => h('div', { title: `${Math.round(n / t.expense * 100)}% of spending` }, h('p', null, h('span', null, name), h('strong', null, money(n))), bar(n, t.expense, `${name}: ${Math.round(n / t.expense * 100)}%`)))) : h('p', { class: 'meta' }, 'Spending by category appears here.')))];
}

export function goals(): Child[] {
  const d = data();
  const form = (g?: Goal) => openForm(g ? 'Edit goal' : 'New goal', [{ name: 'title', label: 'Goal', value: g?.title, required: true }, { name: 'detail', label: 'Why it matters', type: 'textarea', value: g?.detail }, { name: 'target', label: 'Target', type: 'number', step: 'any', min: 1, max: 100000000, value: g?.target ?? 10, required: true }, { name: 'current', label: 'So far', type: 'number', step: 'any', min: 0, max: 1000000000, value: g?.current ?? 0, required: true }, { name: 'unit', label: 'Unit', value: g?.unit ?? 'steps', required: true, max: 50 }, { name: 'date', label: 'By (optional)', type: 'date', value: g?.date }],
    v => app.save(x => put(x.goals, { ...v, id: g?.id ?? uid(), target: Number(v.target), current: Number(v.current) } as Goal), 'Goal saved'), 'Save', g && (() => remove('goals', g.id, g.title)));
  const change = (g: Goal, n: number) => app.save(x => { const i = x.goals.find(a => a.id === g.id)!; i.current = Math.max(0, Math.round((i.current + n) * 1000) / 1000); });
  return [top('Goals', d.goals.length ? `${d.goals.filter(g => g.current >= g.target).length} of ${plural(d.goals.length, 'goal')} reached.` : '', add('New goal', () => form())),
    d.goals.length > 0 && scene(peaks(d.goals.map(g => ({ id: g.id, title: g.title, share: g.current / g.target, detail: `${g.current} of ${g.target} ${g.unit}` })), id => { const g = d.goals.find(x => x.id === id)!; change(g, 1); toast(`Added one to ${g.title}`, app.undo); })),
    d.goals.length ? h('div', { class: 'goals' }, ...d.goals.map(g => {
      const pct = Math.min(100, Math.floor(g.current / g.target * 100)), left = g.date ? Math.round((Date.parse(g.date) - Date.parse(localDate())) / 864e5) : 0;
      return h('article', null, h('strong', { class: 'big' }, `${pct}%`), h('div', { class: 'grow' }, h('h2', null, g.title), h('p', { class: 'meta' }, [`${g.current} of ${g.target} ${g.unit}`, g.date && (left < 0 ? `was due ${short(g.date)}` : left === 0 ? 'due today' : `${plural(left, 'day')} left`), g.detail].filter(Boolean).join(' · ')), bar(g.current, g.target, `${pct}% of ${g.title}`)),
        h('div', { class: 'pair' }, button(icon('minus'), () => change(g, -1), 'btn icon-only', { 'aria-label': `One less, ${g.title}`, disabled: g.current <= 0, 'data-key': 'g-' + g.id }), button(icon('plus'), () => change(g, 1), 'btn icon-only', { 'aria-label': `One more, ${g.title}`, 'data-key': 'g+' + g.id }), edit(g.title, () => form(g), g.id)));
    })) : empty('No goals yet', 'Give a goal a number and watch it move.')];
}

// Small copies of the board's pictures, as rows of colours for the 3D gallery.
const painted = new Map<string, string[] | null>();
function paint(src: string, across: number): string[] | null {
  const key = across + src, had = painted.get(key);
  if (had !== undefined) return had;
  if (painted.size > 60) painted.clear();
  painted.set(key, null);
  const img = new Image();
  img.onload = () => {
    const down = Math.round(across * .8), c = h('canvas', { width: across, height: down }), pen = c.getContext('2d', { willReadFrequently: true });
    if (!pen || !img.width || !img.height) return;
    // Fill the frame and crop what is left over, as the board does.
    const k = Math.max(across / img.width, down / img.height), w = img.width * k, t = img.height * k;
    pen.imageSmoothingQuality = 'high'; pen.fillStyle = '#ffffff'; pen.fillRect(0, 0, across, down); pen.drawImage(img, (across - w) / 2, (down - t) / 2, w, t);
    const px = pen.getImageData(0, 0, across, down).data;
    painted.set(key, Array.from({ length: across * down }, (_, i) => '#' + [0, 1, 2].map(n => (px[i * 4 + n] & 0xf8).toString(16).padStart(2, '0')).join('')));
    rebuild();
  };
  img.src = src;
  return null;
}
export function vision(): Child[] {
  const d = data(), full = d.visions.length >= 30;
  const form = (x?: Vision) => openForm(x ? 'Edit card' : 'New card', [{ name: 'title', label: 'Title', value: x?.title, required: true }, { name: 'detail', label: 'Caption', type: 'textarea', value: x?.detail }, { name: 'image', label: x?.image ? 'Replace image (optional)' : 'Image (optional)', type: 'image', value: x?.image, hint: 'Made smaller and kept in this browser.' }, { name: 'color', label: 'Colour', type: 'select', value: x?.color ?? 'green', options: colors }],
    v => app.save(y => put(y.visions, { ...v, id: x?.id ?? uid() } as Vision), 'Card saved'), 'Save', x && (() => remove('visions', x.id, x.title)));
  return [top('Vision board', full ? 'The board is full at 30 cards.' : '', h('button', { type: 'button', class: 'btn primary', disabled: full, onclick: () => form() }, icon('plus'), 'New card')),
    d.visions.length > 0 && scene(gallery(d.visions, paint, id => form(d.visions.find(x => x.id === id)))),
    d.visions.length ? h('div', { class: 'board' }, ...d.visions.map(x => h('button', { type: 'button', class: 'vision' + (x.image ? ' photo' : ''), 'data-tilt': true, 'data-key': 'v' + x.id, style: x.image ? {} : { 'background-color': tones[x.color] ?? tones.cyan }, onclick: () => form(x) }, x.image && h('img', { src: x.image, alt: '' }), h('span', null, h('strong', null, x.title), x.detail && h('small', null, x.detail))))) : empty('An open wall', 'Add a picture or a sentence that keeps you going.')];
}

export function forge(): Child[] {
  const d = data(), day = ui.date, open = d.tasks.filter(t => t.date === day && !t.done).sort(byTime), week = Array.from({ length: 8 }, (_, i) => shiftDate(day, i));
  const create = (b: Branch) => app.save(x => { x.branches = [b, ...x.branches].slice(0, 40); });
  const suggest = () => { const b = suggestBranch(d, day); if (b.moves.length) create(b); else toast(open.length ? 'This day already fits your limit.' : 'There are no open tasks on this day.'); };
  const apply = (b: Branch) => b.moves.length ? confirmBox('Apply this version?', `${b.moves.map(m => `${m.title} moves to ${short(m.to)}`).join('. ')}. You can undo this below.`, 'Apply', () => app.save(x => { const y = mergeBranch(x, b.id, b.moves.map(m => m.id)); y.branches = y.branches.filter(a => a.id !== b.id); return y; }, 'Version applied')) : toast('Move a task in this version first.');
  const lane = (id: string, title: string, from: Data) => { const values = week.map(w => loadMinutes(from, w)); return { id, title, detail: `${span(values[0])} on ${fmt(day, { weekday: 'short', day: 'numeric' })}`, values }; };
  const branch = (b: Branch) => {
    const picked = new Set(b.moves.map(m => m.id)), pool = [...open, ...d.tasks.filter(t => picked.has(t.id) && t.date !== day)];
    return h('article', { class: 'draft' }, h('div', { class: 'panel-head' }, h('h2', null, b.title), button(icon('close'), () => remove('branches', b.id, b.title), 'btn icon-only quiet', { 'aria-label': `Delete ${b.title}`, title: 'Delete' })), loads(preview(d, b.moves), week, day),
      h('div', { class: 'moves' }, ...pool.map(t => { const m = b.moves.find(a => a.id === t.id), options = new Map([['', 'Keep'], [shiftDate(day, 1), 'Tomorrow'], ...week.slice(2).map(w => [w, fmt(w, { weekday: 'short', day: 'numeric' })] as [string, string])]); if (m && !options.has(m.to)) options.set(m.to, short(m.to));
        const select = h('select', { 'aria-label': `${b.title}: ${t.title}`, 'data-key': b.id + t.id, onchange: () => app.save(x => { const y = x.branches.find(a => a.id === b.id)!; y.moves = y.moves.filter(a => a.id !== t.id); if (select.value && select.value !== t.date) y.moves.push(moveFor(t, select.value)); }) }, ...[...options].map(([value, label]) => h('option', { value }, label)));
        select.value = m?.to ?? ''; return h('label', { class: m ? 'moved' : '' }, h('span', null, t.title, h('small', null, span(t.minutes))), select); })),
      button(b.moves.length ? `Apply ${plural(b.moves.length, 'change')}` : 'Nothing changed yet', () => apply(b), 'btn primary', { disabled: !b.moves.length }));
  };
  return [top('LifeForge', 'Compare versions of a day. Nothing changes until you apply one.', h('input', { id: 'forge-date', type: 'date', value: day, 'aria-label': 'Planning date', 'data-key': 'fdate', onchange: (e: Event) => { const v = (e.target as HTMLInputElement).value; if (v) ui.date = v; app.render(); } }), button('Blank version', () => create({ id: uid(), title: `Version ${d.branches.length + 1}`, created: new Date().toISOString(), moves: [] })), button('Suggest a lighter day', suggest, 'btn primary')),
    scene(lanes([lane('', 'Current plan', d), ...d.branches.map(b => lane(b.id, b.title, preview(d, b.moves)))], d.settings.capacity, id => { const b = d.branches.find(x => x.id === id); if (b) apply(b); else suggest(); })),
    h('div', { class: 'drafts' }, h('article', { class: 'draft current' }, h('div', { class: 'panel-head' }, h('h2', null, 'Current plan'), h('span', { class: 'meta' }, fmt(day, { weekday: 'short', month: 'short', day: 'numeric' }))), loads(d, week, day), h('div', { class: 'moves' }, ...(open.length ? open.map(t => h('div', null, h('span', null, t.title), h('small', null, span(t.minutes)))) : [h('p', { class: 'meta' }, 'No open tasks on this day.')]))), ...d.branches.map(branch)),
    d.history.length > 0 && panel('Applied versions', null, h('ul', { class: 'rows' }, ...d.history.slice(0, 10).map(x => h('li', { class: 'row' }, h('span', { class: 'grow name' }, x.title, h('small', null, plural(x.moves.length, 'change') + (x.undone ? ', undone' : ''))), !x.undone && button('Undo', () => app.save(y => undoMerge(y, x.id), 'Original dates restored'), 'btn', { 'aria-label': `Undo ${x.title}` })))))];
}

export function ask(text: string): void { ui.chat.push({ you: text, reply: answer(data(), text, localDate()) }); app.render(); document.querySelector('.messages')?.lastElementChild?.scrollIntoView({ block: 'nearest' }); }
export const replies = (last: number) => h('div', { class: 'messages', 'aria-live': 'polite' }, ...ui.chat.slice(-last).flatMap(c => [h('p', { class: 'you' }, c.you), h('div', { class: 'reply' }, h('p', null, c.reply.text), c.reply.lines.length > 0 && h('ul', null, ...c.reply.lines.map(l => h('li', null, l))), c.reply.action && (c.done ? h('span', { class: 'meta' }, 'Done') : button(c.reply.action.label, () => { c.done = true; app.save(c.reply.action!.run, 'Done'); }, 'btn primary')))]));
export function assistant(): Child[] {
  const box = h('input', { maxlength: 300, required: true, placeholder: 'Ask, or tell it what to add', 'aria-label': 'Message', 'data-key': 'ask' });
  return [top('Assistant', 'Works offline with a fixed set of requests, and shows every change before making it.'),
    scene(robot(examples.map((text, i) => ({ name: ['Plan day', 'Tomorrow', 'Add task', 'Lighten', 'Spending', 'Groceries', 'My week'][i] ?? text, text })), ui.chat.length > 0, ask)),
    h('section', { class: 'chat' }, replies(20),
      !ui.chat.length && h('div', { class: 'examples' }, ...examples.map(x => h('button', { type: 'button', onclick: () => ask(x) }, x, icon('next')))),
      h('form', { class: 'inline', onsubmit: (e: Event) => { e.preventDefault(); const v = box.value.trim(); if (v) ask(v); } }, box, h('button', { type: 'submit', class: 'btn primary' }, 'Send')))];
}

/** Matches for the search box: pages are added by the shell. */
export function find(q: string): { label: string; detail: string; run: () => void }[] {
  const d = data(), hit = (s: string) => s.toLowerCase().includes(q), to = (page: string, set: () => void) => () => { set(); if (location.hash === '#' + page) app.render(); else location.hash = page; };
  return [...d.tasks.filter(t => hit(t.title)).sort((a, b) => Number(a.done) - Number(b.done) || b.date.localeCompare(a.date)).slice(0, 6).map(t => ({ label: t.title, detail: `Task, ${short(t.date)}`, run: () => taskForm(t) })),
    ...d.events.filter(e => hit(e.title)).slice(0, 4).map(e => ({ label: e.title, detail: `Event, ${short(e.date)}`, run: () => eventForm(e) })),
    ...d.projects.filter(p => hit(p.title)).slice(0, 4).map(p => ({ label: p.title, detail: 'Project', run: to('tasks', () => { ui.project = p.id; }) })),
    ...d.notes.filter(n => hit(n.title + ' ' + n.body)).slice(0, 5).map(n => ({ label: n.title, detail: 'Note', run: to('notebook', () => { ui.search = ''; ui.note = n.id; }) }))];
}
