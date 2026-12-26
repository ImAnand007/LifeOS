import { localDate, streak, task, uid, weekDates } from './store.js';
import { button, h, icon, toast } from './ui.js';
import { scene } from './scene.js';
import { apartment } from './models.js';
import { sample } from './sample.js';
import { carryOver, unfinished } from './plan.js';
import { doing, lives, matterIdeas, rebuild, replaceRoutine, spans, wants, works } from './routine.js';
import { onSetup, planAll } from './dashboard.js';
import { appRef as app, data, fmt, greeting, itemsOn, minuteNow, plural, readLog, routineLists, setLog, span, toggleHabit, toggleRoutine } from './views.js';
import { clock } from './island.js';
const SEEN = 'lifeos.welcome', GREETED = 'lifeos.greeted', LAST = 7, PACE = 4;
const ideas = ['Morning walk', 'Stretch', 'Read 10 pages', 'Meditate', 'Tidy for 10 minutes', 'Cook at home', 'No phone after 22:00', 'Write a few lines'];
const blank = () => ({ name: '', age: '', work: '', now: [], want: [], span: 'month', wake: '07:00', capacity: 360, water: 8, currency: 'INR', habits: [], own: '', task: '', time: '', main: '' });
let mode = '', step = 0, shell, draft = blank(), plan = [], built = '', off = new Set();
const read = () => { try {
    return localStorage.getItem(SEEN);
}
catch {
    return null;
} };
const write = (v) => { try {
    localStorage.setItem(SEEN, v);
}
catch { /* Asked again next time. */ } };
// Kept for this tab only, so that a reload does not greet again but opening LifeOS does.
const greeted = () => { try {
    return sessionStorage.getItem(GREETED) === localDate();
}
catch {
    return false;
} };
const markGreeted = () => { try {
    sessionStorage.setItem(GREETED, localDate());
}
catch { /* Greets once more. */ } };
const named = () => { const n = data().settings.name; return n === 'Sample' ? '' : n; };
const isEmpty = (d) => !Object.values(d).some(v => Array.isArray(v) && v.length);
// Unfinished answers survive a refresh. They are dropped as soon as setup ends.
const HALF = 'lifeos.setup';
const keepHalf = () => { if (mode === 'setup' && !data().settings.onboarded)
    try {
        localStorage.setItem(HALF, JSON.stringify({ step, draft, off: plan.filter(r => off.has(r.id)).map(r => r.title) }));
    }
    catch { /* Starts over after a refresh. */ } };
const dropHalf = () => { try {
    localStorage.removeItem(HALF);
}
catch { /* Nothing was kept. */ } };
function resume(kept) {
    try {
        const old = JSON.parse(kept ?? 'null');
        if (!old || typeof old.draft !== 'object' || !Number.isInteger(old.step))
            return;
        const base = blank();
        for (const [k, v] of Object.entries(base)) {
            const x = old.draft[k];
            if (Array.isArray(v) ? Array.isArray(x) && x.every(i => typeof i === 'string') : typeof x === typeof v && !Array.isArray(x))
                base[k] = x;
        }
        draft = base;
        if (!spans.some(s => s[0] === draft.span))
            draft.span = 'month';
        draft.water = Math.min(30, Math.max(1, Math.round(draft.water)));
        draft.capacity = Math.min(1440, Math.max(30, Math.round(draft.capacity)));
        go(old.step);
        if (step === LAST && Array.isArray(old.off)) {
            off = new Set(plan.filter(r => old.off.includes(r.title)).map(r => r.id));
            app().render();
        }
    }
    catch { /* Start from the first question. */ }
}
const isDark = () => document.body.classList.contains('dark');
const years = () => { const n = Math.round(Number(draft.age)); return n >= 1 && n <= 120 ? n : 0; };
const profile = () => ({ age: years(), work: draft.work.trim(), now: draft.now, want: draft.want, span: draft.span, wake: draft.wake || '07:00' });
/** What the door is still waiting for, with the step that asks for it. */
const missing = () => [[!draft.name.trim(), 'your name', 0], [!years(), 'your age', 0], [!draft.work.trim(), 'your work', 1], [!draft.now.length, 'your life now', 2], [!draft.want.length, 'the life you want', 3]].filter(x => x[0]).map(([, name, n]) => [name, n]);
const listed = (names) => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
export const active = () => mode !== '';
export const everyDay = () => read() !== 'off';
export const setEveryDay = (on) => { write(on ? 'on' : 'off'); app().render(); };
export function setup() {
    const { settings: s, profile: p } = data();
    draft = { ...blank(), name: named(), age: p.age ? String(p.age) : '', work: p.work, now: [...p.now], want: [...p.want], span: p.span, wake: p.wake, capacity: s.capacity, water: s.waterGoal, currency: s.currency };
    // A routine that is already there stays as it is until an answer changes.
    plan = data().routine;
    built = plan.length ? JSON.stringify(profile()) : '';
    off = new Set();
    mode = 'setup';
    go(0);
}
onSetup(setup);
export function close() { mode = ''; dropHalf(); markGreeted(); }
/** Called once when the app opens. */
export function start(tools, blocked) {
    shell = tools;
    if (blocked)
        return;
    if (!data().settings.onboarded && isEmpty(data())) {
        let kept = null;
        try {
            kept = localStorage.getItem(HALF);
        }
        catch { /* Nothing was kept. */ }
        setup();
        resume(kept);
    }
    else if (['', '#home'].includes(location.hash) && everyDay() && !greeted()) {
        mode = 'daily';
        markGreeted();
        app().render();
        focus();
    }
}
function leave() { close(); app().render(); scrollTo(0, 0); document.getElementById('main')?.focus({ preventScroll: true }); }
/** Puts the cursor in the first field where there is a keyboard, and on the heading elsewhere so that a phone keyboard stays shut. */
function focus() { (matchMedia('(hover: hover)').matches && document.querySelector('.hello [data-first]') || document.querySelector('.hello h1'))?.focus({ preventScroll: true }); }
function go(n) {
    step = Math.max(0, Math.min(LAST, n));
    if (step === LAST) {
        const key = JSON.stringify(profile());
        if (key !== built) {
            built = key;
            off = new Set();
            plan = rebuild(data(), profile());
        }
    }
    app().render();
    scrollTo(0, 0);
    focus();
}
function addOwn() {
    const own = draft.own.trim(), taken = [...draft.habits, ...data().habits.map(x => x.title)].some(t => t.toLowerCase() === own.toLowerCase());
    draft.own = '';
    if (own && !taken && draft.habits.length < 12)
        draft.habits.push(own);
}
/** The way in. It stays shut until there is something inside. */
function open() {
    const left = missing();
    if (!left.length) {
        if (step === LAST)
            finish(false);
        else
            go(LAST);
        return;
    }
    go(left[0][1]);
    toast(`The door opens once you add ${listed(left.map(x => x[0]))}.`);
}
/** Writes every answer in one go. Records that are already there stay as they are. */
function finish(withSample) {
    const today = localDate(), t = draft.task.trim(), known = data().settings.onboarded, me = profile();
    if (JSON.stringify(me) !== built) {
        plan = rebuild(data(), me);
        off = new Set();
    }
    app().save(old => {
        const d = withSample ? sample(today) : old;
        Object.assign(d.settings, { name: draft.name.trim(), capacity: draft.capacity, waterGoal: draft.water, currency: draft.currency, onboarded: true });
        d.profile = me;
        replaceRoutine(d, plan.filter(r => !off.has(r.id)));
        for (const title of draft.habits)
            if (!d.habits.some(x => x.title === title))
                d.habits.push({ id: uid(), title, detail: '', days: [] });
        if (t)
            d.tasks.push(task({ title: t, date: today, time: draft.time, priority: 'high' }));
        return d;
    });
    if (!data().settings.onboarded)
        return;
    leave();
    toast(withSample ? 'Sample workspace loaded. Clear it any time in Data & settings.' : plan.length ? 'Your routine is ready.' : 'Your planner is ready.', known ? app().undo : undefined);
}
const field = (key, props) => h('input', { value: draft[key], 'data-key': 'w-' + key, ...props, oninput: (e) => { draft[key] = e.target.value; keepHalf(); } });
const choice = (label, options, value, pick) => h('div', { class: 'hello-row' }, h('span', null, label), h('div', { class: 'segments', role: 'group', 'aria-label': label }, ...options.map(([v, name]) => h('button', { type: 'button', 'aria-pressed': String(v === value), 'data-key': 'w-' + label + v, onclick: () => { pick(v); app().render(); } }, name))));
const chips = (label, options, on, press, full = false) => h('div', { class: 'chips', role: 'group', 'aria-label': label }, ...options.map(x => button(x, () => { press(x); app().render(); }, 'chip', { 'aria-pressed': String(on(x)), disabled: full && !on(x), 'data-key': 'w-h' + x })));
const flip = (list, x) => list.includes(x) ? list.filter(y => y !== x) : [...list, x];
/** Presses that work the same way during setup and afterwards. */
const sky = () => shell.theme(!isDark());
/** The apartment beside the questions. Each floor is one question, and its lights come on once it is answered. */
function growing() {
    const left = missing(), has = (n) => !left.some(x => x[1] === n), mine = data().habits.length;
    const floors = [['You', [draft.name.trim(), years() || ''].filter(Boolean).join(', '), has(0)], ['Your work', draft.work.trim(), has(1)], ['Your life now', draft.now.join(', '), has(2)], ['The life you want', draft.want.join(', '), has(3)],
        ['Your pace', `${span(draft.capacity)} a day, ${draft.water} ${draft.water === 1 ? 'glass' : 'glasses'}`, step > PACE || data().settings.onboarded], ['Your habits', draft.habits.length ? plural(draft.habits.length, 'new habit') : mine ? plural(mine, 'habit') : '', draft.habits.length + mine > 0], ['What matters today', draft.task.trim(), !!draft.task.trim()]];
    return scene(apartment({ key: 'setup', floors: floors.map(([title, detail, on], i) => ({ id: 'floor' + i, title, detail: detail || 'Nothing here yet', on, now: i === step })), windows: [],
        door: { open: !left.length, mark: left.length ? `Answer ${left.length} more to open` : 'Open', detail: left.length ? `Needs ${listed(left.map(x => x[0]))}` : 'Press to go in' },
        water: draft.water, drunk: draft.water, task: draft.task.trim(), night: isDark(), hint: 'Answer a question to light its floor.',
        habits: draft.habits.map(title => ({ id: 'tree' + title, title, detail: 'New habit', streak: 3, done: false })) }, id => {
        if (id === 'sky')
            sky();
        else if (id === 'door')
            open();
        else if (id.startsWith('floor'))
            go(Number(id.slice(5)));
        else if (id === 'task')
            go(6);
        else if (id.startsWith('tree'))
            go(5);
        // The jug pours one more glass; pressing a glass makes it the last one on the table.
        else {
            draft.water = id === 'water' ? Math.min(30, draft.water + 1) : Math.max(1, Number(id.slice(3)) + (Number(id.slice(3)) + 1 === draft.water ? 0 : 1));
            if (step === PACE)
                app().render();
            else
                go(PACE);
        }
    }));
}
function questions() {
    const mine = data().habits.map(x => x.title), name = draft.name.trim(), refresh = () => { growing(); };
    if (step === 0)
        return [h('h1', { tabindex: -1 }, 'Welcome to LifeOS'), h('p', null, 'A few questions, then a daily routine made for you. Your answers stay in this browser.'),
            h('label', { for: 'w-name' }, 'What should we call you?'), field('name', { id: 'w-name', maxlength: 40, autocomplete: 'given-name', placeholder: 'Your name', class: 'big-input', 'data-first': true, onchange: refresh }),
            h('label', { for: 'w-age' }, 'How old are you?'), field('age', { id: 'w-age', type: 'number', min: 1, max: 120, step: 1, inputmode: 'numeric', placeholder: 'Age', class: 'big-input short-input', onchange: refresh })];
    if (step === 1)
        return [h('h1', { tabindex: -1 }, name ? `What do you do, ${name}?` : 'What do you do?'), h('p', null, 'Pick the closest one, or write your own.'),
            chips('Your work', works, x => draft.work === x, x => { draft.work = draft.work === x ? '' : x; }),
            field('work', { id: 'w-work', maxlength: 100, placeholder: 'Or type your profession', 'aria-label': 'Your profession', class: 'big-input', onchange: () => app().render() }),
            h('label', { for: 'w-wake' }, 'When do you want to wake up?'), field('wake', { id: 'w-wake', type: 'time', required: true, class: 'short-input' })];
    if (step === 2)
        return [h('h1', { tabindex: -1 }, 'What is your life like now?'), h('p', null, 'Choose everything that fits. It decides what your routine helps with.'), chips('Your life now', lives, x => draft.now.includes(x), x => { draft.now = flip(draft.now, x); })];
    if (step === 3)
        return [h('h1', { tabindex: -1 }, 'What life do you want?'), h('p', null, 'Choose what you want more of, and how far ahead you are looking.'), chips('The life you want', wants, x => draft.want.includes(x), x => { draft.want = flip(draft.want, x); }),
            h('span', { class: 'hello-label' }, 'By when?'), h('div', { class: 'segments', role: 'group', 'aria-label': 'By when' }, ...spans.map(([v, label]) => h('button', { type: 'button', 'aria-pressed': String(v === draft.span), 'data-key': 'w-span' + v, onclick: () => { draft.span = v; app().render(); } }, label)))];
    if (step === PACE) {
        const out = h('output', { for: 'w-day' }, span(draft.capacity));
        return [h('h1', { tabindex: -1 }, 'Set your pace'), h('p', null, 'How much planned work fits in one of your days? LifeOS warns you when a day goes over.'),
            h('label', { for: 'w-day', class: 'hello-row' }, 'Daily limit', out),
            h('input', { id: 'w-day', type: 'range', min: Math.min(120, draft.capacity), max: Math.max(720, draft.capacity), step: 30, value: draft.capacity, 'data-key': 'w-day', 'data-first': true, 'aria-valuetext': span(draft.capacity), oninput: (e) => { const el = e.target; draft.capacity = Number(el.value); keepHalf(); out.textContent = span(draft.capacity); el.setAttribute('aria-valuetext', out.textContent); growing(); } }),
            h('div', { class: 'hello-row' }, h('span', null, 'Glasses of water a day'), h('div', { class: 'pair' }, button(icon('minus'), () => { draft.water--; app().render(); }, 'btn icon-only', { 'aria-label': 'One glass less', disabled: draft.water <= 1, 'data-key': 'w-less' }), h('strong', { class: 'number', 'aria-live': 'polite' }, draft.water), button(icon('plus'), () => { draft.water++; app().render(); }, 'btn icon-only', { 'aria-label': 'One glass more', disabled: draft.water >= 30, 'data-key': 'w-more' }))),
            choice('Currency', [['INR', '₹'], ['USD', '$'], ['EUR', '€'], ['GBP', '£']], draft.currency, v => { draft.currency = v; }),
            choice('Theme', [['light', 'Light'], ['dark', 'Dark']], isDark() ? 'dark' : 'light', v => shell.theme(v === 'dark'))];
    }
    if (step === 5)
        return [h('h1', { tabindex: -1 }, 'Plant a few habits'), h('p', null, mine.length ? `You already have ${plural(mine.length, 'habit')}. Each new one becomes a tree.` : 'Each one becomes a tree that grows as you keep it. Two or three is plenty.'),
            chips('Habits', [...ideas.filter(x => !mine.includes(x)), ...draft.habits.filter(x => !ideas.includes(x))], x => draft.habits.includes(x), x => { draft.habits = flip(draft.habits, x); }, draft.habits.length >= 12),
            h('label', { for: 'w-own' }, 'Or add your own'), h('div', { class: 'pair' }, field('own', { id: 'w-own', maxlength: 100, placeholder: 'Water the plants' }), button('Add', () => { addOwn(); app().render(); }, 'btn', { 'data-key': 'w-add' }))];
    if (step === 6)
        return [h('h1', { tabindex: -1 }, 'What matters most today?'), h('p', null, 'Pick one, or write your own. It goes at the top of today’s list.'),
            chips('Ideas for today', matterIdeas(profile(), data().goals.map(g => g.title)), x => draft.task === x, x => { draft.task = draft.task === x ? '' : x; }),
            field('task', { id: 'w-task', maxlength: 300, placeholder: 'Or write anything', 'aria-label': 'What matters most today', class: 'big-input', onchange: () => app().render() }),
            h('label', { for: 'w-time' }, 'Time, if it has one'), field('time', { id: 'w-time', type: 'time', class: 'short-input' })];
    const left = missing(), kinds = [['must', 'Have to do'], ['good', 'Good to do'], ['avoid', 'Not to do']];
    return [h('h1', { tabindex: -1 }, name ? `${name}, here is your routine` : 'Here is your routine'),
        left.length ? h('div', { class: 'hello-left' }, h('p', null, 'The door is still locked. Add these to open it:'), h('div', { class: 'chips' }, ...left.map(([label, n]) => button(label[0].toUpperCase() + label.slice(1), () => go(n), 'chip', { 'data-key': 'w-need' + label })))) : h('p', null, 'Untick anything that does not suit you. You can change it later on the dashboard.'),
        plan.length > 0 && h('div', { class: 'routine' }, ...kinds.map(([kind, title]) => h('section', { class: 'routine-' + kind }, h('h3', null, title), h('ul', null, ...plan.filter(r => r.kind === kind).map(r => h('li', null, h('label', null, h('input', { type: 'checkbox', checked: !off.has(r.id), 'data-key': 'w-r' + r.id, onchange: () => { if (off.has(r.id))
                off.delete(r.id);
            else
                off.add(r.id); } }), r.time && h('time', null, r.time), h('span', { class: 'name' }, r.title)))))))),
        plan.length > 0 && h('small', { class: 'meta' }, 'General suggestions based on your answers, not medical advice.')];
}
function setupView() {
    const known = data().settings.onboarded, last = step === LAST, left = missing();
    keepHalf();
    return [h('form', { class: 'hello-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (step === 5 && draft.own.trim()) {
                addOwn();
                app().render();
                return;
            } if (last)
                open();
            else
                go(step + 1); } }, h('div', { class: 'hello-steps', role: 'img', 'aria-label': `Step ${step + 1} of ${LAST + 1}` }, ...Array.from({ length: LAST + 1 }, (_, i) => h('i', { class: i <= step ? 'on' : '' }))), ...questions(), h('div', { class: 'hello-actions' }, step > 0 && button('Back', () => go(step - 1), 'btn', { 'data-key': 'w-back' }), h('button', { type: 'submit', class: 'btn primary', 'data-key': 'w-next', ...(last ? { 'data-first': true } : {}) }, !last ? 'Continue' : left.length ? 'Answer what is missing' : known ? 'Save and open' : 'Open my planner'), last && !known && !left.length && isEmpty(data()) && button('Fill it with sample data', () => finish(true), 'btn')), h('div', { class: 'hello-more' }, known ? button('Close without saving', leave, 'link') : (!last || left.length > 0) && button('Skip setup', () => finish(false), 'link'), step === 0 && !known && button('Open a backup', shell.backup, 'link')))];
}
function dailyView() {
    const d = data(), today = localDate(), now = minuteNow(), items = itemsOn(today), open = items.filter(i => !i.done && (i.kind !== 'event' || (i.start ?? 0) + i.minutes > now)), next = open.filter(i => i.start !== null && i.start >= now).sort((a, b) => a.start - b.start)[0];
    const loose = open.filter(i => i.start === null).length, old = unfinished(d, today), log = readLog(today), name = named(), week = weekDates(today), steps = doing(d), ready = d.routine.length > 0, ticked = steps.filter(r => r.days.includes(today)).length;
    const coming = steps.find(r => !r.days.includes(today) && r.time >= clock(now)) ?? steps.find(r => !r.days.includes(today));
    const act = (tone, art, title, text, run) => h('button', { type: 'button', class: 'hello-act', 'data-key': 'w-' + title, onclick: run }, h('span', { class: 'badge ' + tone }, icon(art)), h('span', null, h('strong', null, title), h('small', null, text)));
    const put = (title) => { app().save(x => { x.tasks.push(task({ title, date: today, priority: 'high' })); }); toast(`${title} is on today’s list`, app().undo); };
    const add = (e) => { e.preventDefault(); const title = draft.main.trim(); if (!title)
        return; draft.main = ''; put(title); };
    const choices = matterIdeas(d.profile, d.goals.map(g => g.title)).filter(x => !items.some(i => i.title === x)).slice(0, 5);
    return [h('div', { class: 'hello-form' }, h('p', { class: 'hello-date' }, fmt(today, { weekday: 'long', month: 'long', day: 'numeric' })), h('h1', { tabindex: -1 }, greeting(name) + '.'), h('p', null, open.length ? `${plural(open.length, 'thing')} ahead today${next ? `. Next is ${next.title} at ${clock(next.start)}` : ''}.` : ready ? 'Here is your day.' : 'Nothing planned yet. A clear day is yours to shape.'), h('div', { class: 'hello-actions' }, button('Start my day', leave, 'btn primary', { 'data-key': 'w-start' })), ready ? h('div', { class: 'hello-card' }, h('h2', null, 'Your routine'), routineLists(today, false)) : h('div', { class: 'hello-acts' }, act('green', 'habits', 'Make my routine', 'Tell us about your life and get a day made for you', setup)), !name && h('form', { class: 'pair', onsubmit: (e) => { e.preventDefault(); const n = draft.name.trim(); if (n)
                app().save(x => { x.settings.name = n; }); } }, field('name', { maxlength: 40, autocomplete: 'given-name', placeholder: 'What should we call you?', 'aria-label': 'What should we call you?' }), h('button', { type: 'submit', class: 'btn' }, 'Save')), h('span', { class: 'hello-label' }, 'What matters most today?'), h('div', { class: 'chips', role: 'group', 'aria-label': 'Ideas for today' }, ...choices.map(x => button(x, () => put(x), 'chip', { 'data-key': 'w-m' + x }))), h('form', { class: 'pair', onsubmit: add }, field('main', { maxlength: 300, placeholder: 'Or write anything', 'aria-label': 'What matters most today?' }), h('button', { type: 'submit', class: 'btn' }, 'Add')), h('div', { class: 'hello-acts' }, old.length > 0 && act('amber', 'back', 'Bring unfinished tasks to today', `${plural(old.length, 'task')} from the last seven days`, () => { app().save(x => { carryOver(x, today); }); toast(`Moved ${plural(old.length, 'task')} to today`, app().undo); }), loose > 0 && act('violet', 'spark', 'Plan my day', `${plural(loose, 'task')} without a time`, planAll)), h('div', { class: 'hello-row' }, h('span', null, 'How do you feel?'), h('div', { class: 'segments', role: 'group', 'aria-label': 'Mood' }, ...['Rough', 'Low', 'Okay', 'Good', 'Great'].map((m, i) => h('button', { type: 'button', 'aria-pressed': String(log.mood === i + 1), 'data-key': 'w-mood' + i, onclick: () => setLog(today, { mood: i + 1 }) }, m)))), h('label', { class: 'hello-check' }, h('input', { type: 'checkbox', checked: everyDay(), 'data-key': 'w-daily', onchange: (e) => setEveryDay(e.target.checked) }), 'Show this when I open LifeOS')),
        scene(apartment({ key: 'daily', floors: [], windows: steps.map(r => ({ id: r.id, title: r.title, detail: `${r.time ? r.time + ', ' : ''}${r.days.includes(today) ? 'done' : r.kind === 'must' ? 'have to do' : 'good to do'}`, on: r.days.includes(today), must: r.kind === 'must', show: r === coming })),
            door: { open: ready, mark: ready ? 'Open' : 'Locked', detail: ready ? 'Press to go in' : 'Answer a few questions first' }, water: d.settings.waterGoal, drunk: log.water, task: next?.title ?? '', note: next ? `Next up, ${clock(next.start)}` : '', night: isDark(),
            hint: ready ? `${ticked} of ${steps.length} windows lit. Press one when that part is done.` : 'Press the door to make your routine.',
            habits: d.habits.map(x => ({ id: 'tree' + x.id, title: x.title, detail: `${x.days.includes(today) ? 'Done today' : 'Not done yet'}, ${week.filter(w => x.days.includes(w)).length} this week`, streak: streak(x), done: x.days.includes(today) })) }, id => {
            if (id === 'sky')
                sky();
            else if (id === 'door') {
                if (ready)
                    leave();
                else {
                    setup();
                    toast('The door opens once you have answered the questions.');
                }
            }
            else if (id === 'task') {
                close();
                location.hash = 'today';
            }
            else if (id === 'water')
                setLog(today, { water: Math.min(30, log.water + 1) });
            else if (id.startsWith('cup')) {
                const n = Number(id.slice(3));
                setLog(today, { water: n + 1 === log.water ? n : n + 1 });
            }
            else if (id.startsWith('tree'))
                toggleHabit(id.slice(4), today);
            else
                toggleRoutine(id, today);
        }))];
}
export function view() {
    const parts = mode === 'setup' ? [...setupView(), growing()] : dailyView();
    return [h('div', { class: 'hello' + (parts[parts.length - 1].hidden ? ' flat' : '') }, ...parts)];
}
