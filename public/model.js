export const empty = () => ({ version: 1, tasks: [] });
export function validDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s))
        return false;
    const d = new Date(s + 'T00:00:00Z');
    return !isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === s;
}
export function validate(x) {
    if (!x || typeof x !== 'object')
        throw Error('Invalid backup');
    const s = x;
    if (s.version !== 1 || !Array.isArray(s.tasks) || s.tasks.length > 10000)
        throw Error('Unsupported backup');
    const ids = new Set();
    const tasks = s.tasks.map(t => { if (!t || typeof t.id !== 'string' || !t.id || ids.has(t.id) || typeof t.title !== 'string' || !t.title.trim() || t.title.length > 300 || !validDate(t.date) || typeof t.done !== 'boolean')
        throw Error('Invalid task'); ids.add(t.id); return { id: t.id, title: t.title, date: t.date, done: t.done }; });
    const forge = s.forge;
    if (forge === undefined)
        return { version: 1, tasks };
    if (!Array.isArray(forge) || forge.length > 10000)
        throw Error('Invalid LifeForge checkpoint');
    const seen = new Set();
    const clean = forge.map(m => { if (!m || typeof m.id !== 'string' || !m.id || seen.has(m.id) || !validDate(m.from) || !validDate(m.to) || m.from === m.to)
        throw Error('Invalid LifeForge move'); seen.add(m.id); return { id: m.id, from: m.from, to: m.to }; });
    return { version: 1, tasks, forge: clean };
}
export function score(tasks, date) { const a = tasks.filter(t => t.date === date); return a.length ? Math.round(100 * a.filter(t => t.done).length / a.length) : null; }
export function localDate(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function shiftDate(s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return localDate(d); }
export function weekDates(s) { const d = new Date(s + 'T12:00:00'); const monday = shiftDate(s, -((d.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => shiftDate(monday, i)); }
export function applyMoves(state, moves) {
    if (!moves.length)
        throw Error('No changes to apply');
    const checked = validate({ ...state, forge: moves }).forge;
    const byId = new Map(checked.map(m => [m.id, m]));
    for (const m of checked) {
        const t = state.tasks.find(t => t.id === m.id);
        if (!t || t.done || t.date !== m.from)
            throw Error('Task changed; refresh your draft.');
    }
    return validate({ ...state, tasks: state.tasks.map(t => byId.has(t.id) ? { ...t, date: byId.get(t.id).to } : t), forge: checked });
}
export function undoMoves(state) {
    if (!state.forge?.length)
        throw Error('No applied timeline to undo');
    const moves = state.forge.map(m => ({ id: m.id, from: m.to, to: m.from }));
    const next = applyMoves(state, moves);
    return { version: 1, tasks: next.tasks };
}
export function projectMoves(state, moves, day) {
    const tasks = moves.length ? applyMoves(state, moves).tasks : state.tasks;
    const open = tasks.filter(t => !t.done);
    const tomorrow = shiftDate(day, 1);
    return { today: open.filter(t => t.date === day).length, tomorrow: open.filter(t => t.date === tomorrow).length, later: open.filter(t => t.date > tomorrow).length };
}
