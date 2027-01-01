import { eventsOn, minutesAt, shiftDate, task, uid } from './store.js';
import { answer, findDate, transactionStart } from './assistant.js';
const time = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const rank = { high: 0, normal: 1, low: 2 };
/** The first gap of this length after `from`, in quarter hours. Null when the day is full. */
export function freeSlot(busy, minutes, from, to = 1440) {
    let at = Math.ceil(from / 15) * 15;
    for (const b of [...busy].sort((a, c) => a.start - c.start))
        if (b.end > at && b.start < at + minutes)
            at = Math.ceil(b.end / 15) * 15;
    return at + minutes <= to ? at : null;
}
export function busyOn(d, date, skip = []) {
    return [...eventsOn(d, date), ...d.tasks.filter(t => t.date === date && t.time)].filter(x => !skip.includes(x.id)).map(x => ({ start: minutesAt(x.time), end: minutesAt(x.time) + x.minutes }));
}
/** Evenings end at 22:00 unless it is already later than that. */
const slot = (busy, minutes, from) => freeSlot(busy, minutes, from, 1320) ?? freeSlot(busy, minutes, Math.max(from, 1260));
/** Gives one task the next free time. */
export function placeTask(d, id, from) {
    const t = d.tasks.find(x => x.id === id);
    if (!t)
        return null;
    const at = slot(busyOn(d, t.date, [id]), t.minutes, from);
    if (at === null)
        return null;
    return t.time = time(at);
}
/** Gives every open task without a time a place, most important first. Returns how many fitted. */
export function planDay(d, date, from) {
    return d.tasks.filter(t => t.date === date && !t.done && !t.time).sort((a, b) => rank[a.priority] - rank[b.priority] || b.minutes - a.minutes).filter(t => placeTask(d, t.id, from)).length;
}
/** Moves what is left of the day back. Events keep their time, and tasks step around them. */
export function runLate(d, date, now, by = 30) {
    const left = d.tasks.filter(t => t.date === date && !t.done && t.time && minutesAt(t.time) + t.minutes > now).sort((a, b) => a.time.localeCompare(b.time));
    const busy = busyOn(d, date, left.map(t => t.id));
    let moved = 0;
    for (const t of left) {
        const at = freeSlot(busy, t.minutes, minutesAt(t.time) + by);
        if (at !== null) {
            t.time = time(at);
            moved++;
        }
        busy.push({ start: minutesAt(t.time), end: minutesAt(t.time) + t.minutes });
    }
    return moved;
}
function* notes(text) {
    for (const line of text.split(/[;\n]/)) {
        let rest = line.trim();
        while (rest) {
            // Commas can group whole digits, but after the decimal they start another note.
            const prefix = rest.match(transactionStart)?.[0] ?? '';
            const decimal = prefix.search(/\d\.\d/);
            const comma = rest.indexOf(',', decimal < 0 ? prefix.length : decimal);
            if (comma < 0) {
                yield rest;
                break;
            }
            if (comma)
                yield rest.slice(0, comma).trimEnd();
            rest = rest.slice(comma + 1).trimStart();
        }
    }
}
/** Reads a quick note such as "Gym at 5, buy milk" and returns what it would add, in words. */
export function capture(d, text, today) {
    const said = [];
    for (const part of notes(text)) {
        if (transactionStart.test(part)) {
            const reply = answer(d, part, today);
            if (!reply.action)
                throw Error(reply.text);
            reply.action.run(d);
            said.push(reply.lines[0]);
            continue;
        }
        const buy = part.match(/^(?:buy|get)\s+(.+)$/i);
        if (buy && !/\b(?:at|today|tomorrow)\b/i.test(part)) {
            const title = buy[1].charAt(0).toUpperCase() + buy[1].slice(1, 300);
            d.groceries.push({ id: uid(), title, quantity: '1', category: 'Other', done: false });
            said.push(`${title} in Groceries`);
            continue;
        }
        let { date, rest } = findDate(part, today), minutes = 30, at = '';
        rest = rest.replace(/\bfor\s+(\d{1,3})\s*(min(?:ute)?s?|m|h(?:ou)?rs?|h)\b/i, (_, n, unit) => { minutes = Math.min(1440, Math.max(1, Number(n) * (/^h/i.test(unit) ? 60 : 1))); return ' '; });
        rest = rest.replace(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i, (all, hour, min = '', half) => {
            let n = Number(hour);
            if (half)
                n = n % 12 + (/pm/i.test(half) ? 12 : 0);
            // "At 5" means the afternoon for most plans; "at 05:00" says what it means.
            else if (n >= 1 && n <= 7 && hour.length === 1)
                n += 12;
            if (n > 23 || Number(min) > 59)
                return all;
            at = `${String(n).padStart(2, '0')}:${min || '00'}`;
            return ' ';
        });
        const name = rest.replace(/^\s*(?:add|remind me to|todo:?)\s+/i, '').replace(/\s+/g, ' ').trim();
        if (!name)
            continue;
        const title = name.charAt(0).toUpperCase() + name.slice(1, 300);
        d.tasks.push(task({ title, date, time: at, minutes }));
        said.push(`${title}${at ? ' at ' + at : ''}${date !== today ? ' on ' + date : ''}`);
    }
    return said;
}
/** Open tasks from the last seven days. A repeating task that is already on today's list is left out. */
export function unfinished(d, today) {
    const from = shiftDate(today, -7), here = new Set(d.tasks.filter(t => t.date === today && t.series).map(t => t.series));
    return d.tasks.filter(t => { if (t.done || t.date >= today || t.date < from || (t.series && here.has(t.series)))
        return false; if (t.series)
        here.add(t.series); return true; });
}
/** Moves them to today without a time, since the old one has passed. */
export function carryOver(d, today) { for (const t of unfinished(d, today)) {
    t.date = today;
    t.time = '';
} }
