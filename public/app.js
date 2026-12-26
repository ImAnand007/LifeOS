import { BACKUP_KEY, KEY, LEGACY_KEY, Repository, fresh, localDate } from './store.js';
import { button, confirmBox, download, h, icon, openForm, show, toast } from './ui.js';
import * as views from './views.js';
import { beat, busy, dashboard, onRecolour } from './dashboard.js';
import { redraw, scene } from './scene.js';
import { applyPalette, nextPalette } from './palette.js';
import { ripple } from './motion.js';
import * as welcome from './welcome.js';
import { drums } from './models.js';
const $ = (id) => document.getElementById(id);
const pages = {
    home: ['Dashboard', dashboard], today: ['Today', views.today], tasks: ['Work', views.tasks], calendar: ['Calendar', views.calendar], forge: ['LifeForge', views.forge],
    habits: ['Self-care', views.habits], fitness: ['Fitness', views.fitness], groceries: ['Groceries', views.groceries], notebook: ['Notebook', views.notebook],
    money: ['Money', views.finance], goals: ['Goals', views.goals], vision: ['Vision board', views.vision], assistant: ['Assistant', views.assistant], recovery: ['Data & settings', recovery],
};
let page = 'home', shownPage = '', leaning = null, previous = null, memory = false;
function storage() {
    try {
        localStorage.getItem(KEY);
        return localStorage;
    }
    catch {
        memory = true;
        const map = new Map();
        return { getItem: k => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: k => { map.delete(k); } };
    }
}
const repo = new Repository(storage());
const reason = (e) => e instanceof DOMException && e.name === 'QuotaExceededError' ? 'This browser is out of storage space.' : e instanceof Error ? e.message : String(e);
function save(change, message, quiet = false) {
    const before = repo.data;
    try {
        repo.save(change);
    }
    catch (e) {
        $('status').textContent = 'Not saved';
        render();
        // A form shows the reason next to its button; anything else shows it at the bottom.
        if ($('dialog').open)
            throw e;
        toast(reason(e));
        return;
    }
    previous = before;
    $('status').textContent = memory ? 'Kept until you close this tab' : 'Saved in this browser';
    if (!quiet)
        render();
    if (message)
        toast(message);
}
function undo() {
    const old = previous;
    if (old) {
        save(() => old);
        previous = null;
        toast('Restored');
    }
}
function render() {
    const active = document.activeElement, key = active?.dataset?.key;
    const caret = key && active && 'selectionStart' in active && active.type !== 'number' && active.type !== 'date' ? active.selectionStart : null;
    const hello = welcome.active(), [name, build] = hello ? ['Welcome', welcome.view] : pages[page];
    document.body.classList.toggle('greeting', hello);
    // The 3D model leaves the old page while the new one is built, so every scroll position is put back afterwards.
    const top = scrollY, inner = shownPage === page ? ['.day-plan', '.drafts'].map(q => { const e = document.querySelector(q); return [q, e?.scrollTop ?? 0, e?.scrollLeft ?? 0]; }) : [];
    const cards = () => [...document.querySelectorAll('[data-tilt]')], lean = leaning ? cards().indexOf(leaning) : -1, tilt = leaning?.style.transform ?? '';
    const blocked = repo.blocked && page !== 'recovery' ? [h('div', { class: 'banner' }, h('span', null, repo.blocked), h('a', { class: 'btn', href: '#recovery' }, 'Open recovery'))] : [];
    $('view').replaceChildren(...[...blocked, ...build()].filter((c) => c instanceof Node));
    $('view').dataset.page = hello ? 'welcome' : page;
    shownPage = page;
    for (const [q, y, x] of inner) {
        const e = document.querySelector(q);
        if (e) {
            e.scrollTop = y;
            e.scrollLeft = x;
        }
    }
    leaning = lean < 0 ? null : cards()[lean] ?? null;
    if (leaning)
        leaning.style.transform = tilt;
    document.title = `${name} · LifeOS`;
    if (key) {
        const next = document.querySelector(`#view [data-key="${CSS.escape(key)}"]`);
        next?.focus({ preventScroll: true });
        if (next && caret !== null)
            try {
                next.setSelectionRange(caret, caret);
            }
            catch { /* Not a text field. */ }
    }
    if (scrollY !== top)
        scrollTo(scrollX, top);
}
let arrived = false, reading = [];
try {
    reading = (sessionStorage.getItem('lifeos.place') ?? '').split(' ');
}
catch { /* Starts at the top. */ }
window.addEventListener('pagehide', () => { try {
    sessionStorage.setItem('lifeos.place', `${page} ${Math.round(scrollY)}`);
}
catch { /* Starts at the top. */ } });
function route() {
    const next = location.hash.slice(1);
    if (next === 'main')
        return;
    if (welcome.active() && next)
        welcome.close();
    page = Object.hasOwn(pages, next) ? next : 'home';
    for (const a of document.querySelectorAll('[data-view]'))
        if (a.dataset.view === page)
            a.setAttribute('aria-current', 'page');
        else
            a.removeAttribute('aria-current');
    render();
    // A refresh stays where it was; going to another page starts at its top.
    if (arrived)
        window.scrollTo(0, 0);
    else {
        arrived = true;
        if (reading[0] === page)
            scrollTo(0, Number(reading[1]) || 0);
    }
}
// ---- Data & settings
const exportBackup = () => { download(repo.blocked ? repo.raw ?? repo.storage.getItem(LEGACY_KEY) ?? '' : JSON.stringify(repo.data), `lifeos-backup-${localDate()}.json`, 'application/json'); toast('Backup downloaded'); };
function load(text, message) {
    try {
        repo.import(text);
        previous = null;
        welcome.close();
        render();
        toast(message);
    }
    catch (e) {
        toast(e instanceof SyntaxError ? 'This file is not a LifeOS backup.' : reason(e));
    }
}
function pickBackup() {
    const input = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => {
            const file = input.files?.[0];
            if (!file)
                return;
            if (file.size > 5_000_000)
                return toast('Backups can be up to 5 MB.');
            const text = await file.text();
            const run = () => { load(text, 'Backup opened'); $('dialog').close(); };
            if (repo.raw || repo.migrated)
                confirmBox('Replace everything?', 'The backup takes the place of your current workspace. Your current data is kept under Restore previous data.', 'Replace', run);
            else
                run();
        } });
    input.click();
}
function recovery() {
    const s = repo.data.settings, row = (title, text, action) => h('div', null, h('div', null, h('h2', null, title), h('p', null, text)), action);
    const settings = () => openForm('Settings', [
        { name: 'name', label: 'Your name (optional)', value: s.name, max: 80 },
        { name: 'currency', label: 'Currency', type: 'select', value: s.currency, options: ['INR', 'USD', 'EUR', 'GBP'].map(c => [c, c]), hint: 'Changes the label only. Amounts are not converted.' },
        { name: 'capacity', label: 'Daily limit, minutes', type: 'number', value: s.capacity, min: 30, max: 1440, required: true },
        { name: 'stepGoal', label: 'Steps a day', type: 'number', value: s.stepGoal, min: 100, max: 100000, required: true },
        { name: 'waterGoal', label: 'Glasses of water a day', type: 'number', value: s.waterGoal, min: 1, max: 30, required: true },
    ], v => save(d => { Object.assign(d.settings, { name: v.name, currency: v.currency, capacity: Number(v.capacity), waterGoal: Number(v.waterGoal), stepGoal: Math.round(Number(v.stepGoal)) }); }, 'Settings saved'));
    return [h('header', { class: 'top' }, h('div', null, h('h1', null, 'Data & settings'), h('p', null, 'Everything stays in this browser. It is not encrypted, so keep backups somewhere private.'))),
        !repo.blocked && scene(drums([['tasks', 'Tasks', 'tasks'], ['calendar', 'Events', 'events'], ['habits', 'Habits', 'habits'], ['fitness', 'Workouts', 'workouts'], ['groceries', 'Groceries', 'groceries'], ['notebook', 'Notes', 'notes'], ['money', 'Money', 'transactions'], ['goals', 'Goals', 'goals'], ['vision', 'Vision', 'visions']].map(([id, title, list]) => ({ id, title, count: repo.data[list].length })), id => { location.hash = id; })),
        h('div', { class: 'settings' }, row('Preferences', `${s.name || 'No name'}, ${s.capacity} minutes a day, ${s.waterGoal} glasses of water, ${s.currency}.`, button('Change', settings, 'btn', { disabled: !!repo.blocked })), !repo.blocked && row('Welcome screen', welcome.everyDay() ? 'Shows your routine when you open LifeOS.' : 'LifeOS opens on the dashboard.', h('div', { class: 'pair' }, button(welcome.everyDay() ? 'Turn off' : 'Turn on', () => welcome.setEveryDay(!welcome.everyDay()), 'btn', { 'data-key': 'greet' }), button('Change my answers', welcome.setup))), row('Download a backup', repo.blocked ? 'Save the unreadable data exactly as it is.' : 'One JSON file with everything in this workspace.', button('Download', exportBackup, 'btn primary')), row('Open a backup', 'Works with files from this version and every earlier one.', button('Choose file', pickBackup)), row('Restore previous data', 'Bring back what you had before the last import, restore or fresh start.', button('Restore', () => { const old = repo.storage.getItem(BACKUP_KEY); if (!old)
            return toast('There is no previous copy yet.'); confirmBox('Restore previous data?', 'It swaps places with your current workspace.', 'Restore', () => load(old, 'Previous data restored')); })), row('Start fresh', 'Empty the workspace. The current one moves to Restore previous data.', button('Start fresh', () => confirmBox('Start fresh?', 'All records leave the workspace. You can bring them back once with Restore previous data.', 'Start fresh', () => load(JSON.stringify({ ...fresh(), settings: { ...fresh().settings, onboarded: true } }), 'Workspace emptied')), 'btn danger')))];
}
// ---- Shell
const groups = [['home', 'today', 'tasks', 'calendar', 'forge'], ['habits', 'fitness', 'groceries', 'notebook', 'money', 'goals', 'vision'], ['assistant', 'recovery']];
const linkTo = (id) => h('a', { href: '#' + id, 'data-view': id }, icon(id), pages[id][0]);
function shell() {
    $('nav').append(...groups.flatMap((g, i) => [...(i ? [h('hr')] : []), ...g.map(linkTo)]));
    $('finder').prepend(icon('search'));
    $('finder').addEventListener('click', search);
    const more = h('button', { type: 'button', onclick: () => show('All pages', h('div', { class: 'found' }, ...groups.flat().map(id => { const a = linkTo(id); a.addEventListener('click', () => $('dialog').close()); return a; }), h('button', { type: 'button', onclick: search }, 'Search'), h('button', { type: 'button', onclick: () => { $('dialog').close(); recolour(); } }, 'Change colours'), h('button', { type: 'button', onclick: () => { $('dialog').close(); flip(); } }, 'Light or dark'))) }, icon('more'), 'More');
    $('tabs').append(linkTo('home'), linkTo('today'), h('button', { type: 'button', id: 'tab-add', 'aria-label': 'New task', onclick: () => views.taskForm() }, icon('plus')), linkTo('calendar'), more);
}
function search() {
    if (welcome.active())
        return;
    const list = h('div', { class: 'found' }), close = () => $('dialog').close();
    const box = h('input', { type: 'search', placeholder: 'Pages, tasks, notes, events', 'aria-label': 'Search', autocomplete: 'off', oninput: () => fill() });
    const fill = () => {
        const q = box.value.trim().toLowerCase(), hits = [...Object.entries(pages).filter(([, p]) => p[0].toLowerCase().includes(q)).slice(0, q ? 4 : 20).map(([id, p]) => ({ label: p[0], detail: 'Page', run: () => { location.hash = id; } })), ...(q ? views.find(q) : [])];
        list.replaceChildren(...(hits.length ? hits.map(x => h('button', { type: 'button', onclick: () => { close(); x.run(); } }, h('span', null, x.label), h('small', null, x.detail))) : [h('p', { class: 'meta' }, 'Nothing matches.')]));
    };
    fill();
    show('Search', h('div', { onkeydown: (e) => {
            const rows = [...list.querySelectorAll('button')], at = rows.indexOf(document.activeElement);
            if (e.key === 'Enter' && document.activeElement === box) {
                e.preventDefault();
                rows[0]?.click();
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                rows[Math.min(at + 1, rows.length - 1)]?.focus();
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                (at > 0 ? rows[at - 1] : box).focus();
            }
        } }, box, list));
}
views.connect({ data: () => repo.data, save, undo, render });
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => { if (e.key === KEY && !memory) {
    repo.read();
    previous = null;
    if (!$('dialog').open)
        render();
    $('status').textContent = 'Updated from another tab';
} });
shell();
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    search();
} });
function theme(dark) {
    document.body.classList.toggle('dark', dark);
    $('theme').replaceChildren(icon(dark ? 'sun' : 'moon'), dark ? 'Light theme' : 'Dark theme');
    redraw();
    applyPalette();
}
function flip() { ripple(() => { const dark = !document.body.classList.contains('dark'); theme(dark); render(); try {
    localStorage.setItem('lifeos.theme', dark ? 'dark' : 'light');
}
catch { /* Applies to this visit only. */ } }); }
/** One press moves the whole app to the next set of colours. */
function recolour() { ripple(() => { nextPalette(); render(); redraw(); }); }
onRecolour(recolour);
{
    let saved = null;
    try {
        saved = localStorage.getItem('lifeos.theme');
    }
    catch { /* Follow the system. */ }
    theme(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
}
$('theme').addEventListener('click', flip);
$('colours').prepend(h('i', { class: 'swatch' }));
$('colours').addEventListener('click', recolour);
route();
setInterval(() => { if (document.hidden)
    return; if (welcome.active())
    return; if (page === 'home' && !busy())
    render();
else if (page === 'today')
    views.tick(); }, 30_000);
setInterval(beat, 1000);
// Cards marked data-tilt lean towards the pointer.
document.addEventListener('pointermove', e => {
    const card = e.pointerType === 'mouse' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? e.target.closest('[data-tilt]') : null;
    if (leaning && leaning !== card)
        leaning.style.removeProperty('transform');
    leaning = card;
    if (!card)
        return;
    const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
    card.style.transform = `perspective(700px) rotateX(${(-y * 9).toFixed(1)}deg) rotateY(${(x * 11).toFixed(1)}deg)`;
});
welcome.start({ theme: dark => { if (dark !== document.body.classList.contains('dark'))
        flip(); }, backup: pickBackup }, !!repo.blocked);
