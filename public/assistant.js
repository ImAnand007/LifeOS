import { amountCents, conflicts, eventsOn, loadMinutes, monthTotals, review, shiftDate, suggestBranch, task, uid, weekDates } from './store.js';
import { walkedIn } from './walk.js';
export const examples = ['Plan my day', 'What is on tomorrow?', 'Add task call the dentist tomorrow at 17:00 for 20 min', 'Lighten today', 'Spent 250 on lunch', 'Add milk to groceries', 'How was my week?'];
const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
const title = (s) => { const t = tidy(s); return t.charAt(0).toUpperCase() + t.slice(1, 300); };
const span = (n) => n >= 60 ? `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}` : `${n} min`;
export function findDate(text, today) {
    let date = today;
    const rest = text.replace(/\b(?:on\s+|for\s+)?(today|tomorrow|(?:next\s+)?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)|\d{4}-\d{2}-\d{2})\b/i, (_, word) => {
        const w = word.toLowerCase().replace(/^next\s+/, '');
        if (w === 'tomorrow')
            date = shiftDate(today, 1);
        else if (days.includes(w)) {
            const now = new Date(today + 'T12:00:00').getDay();
            date = shiftDate(today, (days.indexOf(w) - now + 7) % 7 || 7);
        }
        else if (w !== 'today')
            date = w;
        return ' ';
    });
    return { date, rest };
}
function agenda(d, date) {
    const timed = [...eventsOn(d, date).map(e => ({ time: e.time, text: `${e.title} (${span(e.minutes)})` })),
        ...d.tasks.filter(t => t.date === date && !t.done && t.time).map(t => ({ time: t.time, text: `${t.title} (${span(t.minutes)})` }))]
        .sort((a, b) => a.time.localeCompare(b.time)).map(x => `${x.time} ${x.text}`);
    const rank = { high: 0, normal: 1, low: 2 };
    const loose = d.tasks.filter(t => t.date === date && !t.done && !t.time).sort((a, b) => rank[a.priority] - rank[b.priority])
        .map(t => `Any time: ${t.title} (${span(t.minutes)}${t.priority === 'high' ? ', high priority' : ''})`);
    return [...timed, ...loose];
}
// Match the entire amount before deciding whether a comma starts another quick note.
export const transactionStart = /^(?:i\s+)?(spent|paid|earned|received)\s+(?:(?:[₹$€£]|rs\.?)\s*)?(\d+(?:[.,]+\d+)*)/i;
function transactionAmount(raw) {
    // Accept both 1,234,567 and 12,34,567. Validate grouping before removing commas.
    if (raw.includes(',') && !/^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d+)?$/.test(raw))
        return null;
    try {
        return amountCents(raw.replaceAll(',', ''));
    }
    catch {
        return null;
    }
}
export function answer(d, input, today) {
    const text = tidy(input);
    let m;
    if ((m = text.match(transactionStart))) {
        const amount = transactionAmount(m[2]);
        // Allow a payment suffix or sentence punctuation, but never consume part of a number.
        const detail = text.slice(m[0].length)
            .replace(/^(?:rs\.?|[₹$€£])(?=[\s.,:!?-]|$)/i, '')
            .replace(/^(?:\/-|[.,:!?-])(?=\s|$)/, '');
        if (amount === null || /^\S/.test(detail))
            return { text: 'Check the amount. Use up to nine digits before the decimal point and up to two after it, for example 1,250.50.', lines: [] };
        const income = /earned|received/i.test(m[1]), { date, rest } = findDate(detail.replace(/^\s+(?:on|for|from)\b/i, ''), today);
        if (!amount)
            return { text: 'The amount has to be more than zero.', lines: [] };
        const name = title(rest) || (income ? 'Income' : 'Expense');
        return { text: `I can log this ${income ? 'income' : 'expense'}.`, lines: [`${name}: ${m[2]} ${d.settings.currency}, ${date}`],
            action: { label: 'Log it', run: x => { x.transactions.push({ id: uid(), title: name, date, amount, category: income ? 'Income' : 'Other', type: income ? 'income' : 'expense' }); } } };
    }
    if ((m = text.match(/^(?:add|buy|get)\s+(.+?)\s+(?:to|on)\s+(?:my\s+|the\s+)?(?:grocer(?:y|ies)|shopping)(?:\s+list)?$/i))) {
        const names = m[1].split(/,|\s+and\s+/).map(title).filter(Boolean);
        return { text: 'I can add this to Groceries.', lines: names, action: { label: 'Add to list', run: x => {
                    for (const name of names)
                        x.groceries.push({ id: uid(), title: name, quantity: '1', category: 'Other', done: false });
                } } };
    }
    if ((m = text.match(/^(?:add\s+(?:a\s+)?(?:new\s+)?task|remind me|new task|todo)\s*:?\s*(?:to\s+)?(.+)$/i))) {
        let { date, rest } = findDate(m[1], today), minutes = 30, time = '', priority = 'normal';
        rest = rest.replace(/\bfor\s+(\d{1,3})\s*(min(?:ute)?s?|h(?:ou)?rs?|h)\b/i, (_, n, unit) => { minutes = Math.min(1440, Math.max(1, Number(n) * (/^h/i.test(unit) ? 60 : 1))); return ' '; });
        rest = rest.replace(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i, (all, hour, min = '00', half) => {
            let n = Number(hour);
            if (half)
                n = n % 12 + (/pm/i.test(half) ? 12 : 0);
            if (n > 23 || Number(min) > 59)
                return all;
            time = `${String(n).padStart(2, '0')}:${min}`;
            return ' ';
        });
        rest = rest.replace(/\b(high|low)\s+priority\b/i, (_, p) => { priority = p.toLowerCase(); return ' '; });
        const name = title(rest);
        if (!name)
            return { text: 'What should the task be called?', lines: [] };
        return { text: 'I can add this task.', lines: [`${name}: ${date}${time ? ' at ' + time : ''}, ${span(minutes)}${priority !== 'normal' ? `, ${priority} priority` : ''}`],
            action: { label: 'Add task', run: x => { x.tasks.push(task({ title: name, date, time, minutes, priority })); } } };
    }
    if (/\b(lighten|free up|too much|overloaded|reschedule|make room)\b/i.test(text)) {
        const { date } = findDate(text, today), branch = suggestBranch(d, date), load = loadMinutes(d, date);
        if (!branch.moves.length)
            return { text: load ? `${span(load)} planned, within your ${span(d.settings.capacity)} limit. Nothing needs to move.` : 'Nothing is planned for that day.', lines: [] };
        return { text: `${span(load)} is planned against a limit of ${span(d.settings.capacity)}. I suggest moving:`, lines: branch.moves.map(x => `${x.title} to ${x.to}`),
            action: { label: 'Save as a LifeForge timeline', run: x => { x.branches.unshift(branch); x.branches = x.branches.slice(0, 40); } } };
    }
    if (/\bweek\b/i.test(text)) {
        const r = review(d, today), week = weekDates(today), moved = d.workouts.filter(w => week.includes(w.date)).reduce((n, w) => n + w.minutes, 0);
        return { text: r.planned ? `You finished ${r.done} of ${r.planned} tasks this week.` : 'No tasks are planned this week yet.', lines: [
                `${span(r.minutes)} of planned work completed`, `${span(moved)} of exercise and ${walkedIn(d, week).steps.toLocaleString()} steps`,
                ...(r.ratio ? [`Tasks took ${Math.round(r.ratio * 100)}% of the estimated time (${r.samples} timed)`] : []),
                ...(r.overloaded ? [`${r.overloaded} day${r.overloaded > 1 ? 's' : ''} over your daily limit`] : [])
            ] };
    }
    if (/\b(money|budget|spend|spending)\b/i.test(text)) {
        const t = monthTotals(d, today.slice(0, 7)), f = (n) => `${(n / 100).toFixed(2)} ${d.settings.currency}`;
        return { text: `This month: ${f(t.expense)} spent, ${f(t.income)} received.`, lines: d.settings.budget ? [`Budget ${f(d.settings.budget)}, ${f(Math.abs(d.settings.budget - t.expense))} ${t.expense > d.settings.budget ? 'over' : 'left'}`] : [] };
    }
    if (/\b(plan|agenda|schedule|what|today|tomorrow|day)\b/i.test(text)) {
        const { date } = findDate(text, today), lines = agenda(d, date), clash = conflicts(d, date);
        const late = date === today ? d.tasks.filter(t => t.date < today && !t.done).length : 0;
        return { text: lines.length ? `${span(loadMinutes(d, date))} planned for ${date === today ? 'today' : date}.` : `Nothing is planned for ${date === today ? 'today' : date}.`,
            lines: [...lines, ...clash.map(c => `Overlap: ${c.a} and ${c.b}`), ...(late ? [`${late} unfinished from earlier days`] : [])] };
    }
    return { text: 'I did not understand that. I work offline from a fixed set of requests, for example:', lines: examples };
}
