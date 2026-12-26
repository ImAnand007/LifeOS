import { fresh, shiftDate, task, uid } from './store.js';
// Invented records, only loaded when someone chooses to explore a sample workspace.
export function sample(today) {
    const d = fresh(), day = (n) => shiftDate(today, n), run = (...offsets) => offsets.map(n => day(-n));
    const site = uid(), home = uid();
    Object.assign(d.settings, { budget: 3000000, onboarded: true });
    d.projects = [
        { id: site, title: 'Portfolio refresh', detail: 'New case studies and faster pages', date: day(18), color: 'green', status: 'active' },
        { id: home, title: 'Home office', detail: 'Desk, light and cables', date: '', color: 'amber', status: 'active' },
    ];
    d.tasks = [
        task({ title: 'Outline the first case study', date: today, time: '09:30', minutes: 90, priority: 'high', project: site, done: true, actual: 100 }),
        task({ title: 'Choose six screenshots', date: today, time: '11:30', minutes: 45, project: site }),
        task({ title: 'Reply to messages', date: today, minutes: 30, recurrence: 'daily' }),
        task({ title: 'Measure the desk', date: today, minutes: 15, priority: 'low', project: home }),
        task({ title: 'Read 20 pages', date: today, time: '21:00', minutes: 30, done: true }),
        task({ title: 'Edit the draft', date: day(1), time: '10:00', minutes: 120, priority: 'high', project: site }),
        task({ title: 'Order a monitor arm', date: day(2), minutes: 20, project: home }),
        task({ title: 'Collect feedback', date: day(-1), minutes: 40, project: site, done: true, actual: 35 }),
        task({ title: 'Compress images', date: day(-2), minutes: 60, project: site, done: true, actual: 50 }),
        task({ title: 'Plan the week', date: day(-3), minutes: 30, done: true }),
    ];
    d.habits = [
        { id: uid(), title: 'Morning walk', detail: '20 minutes outside', days: run(0, 1, 2, 3, 5, 6) },
        { id: uid(), title: 'Stretch', detail: 'Before bed', days: run(1, 2, 4) },
        { id: uid(), title: 'No phone after 22:00', detail: '', days: run(0, 1, 3, 4, 5) },
    ];
    d.events = [
        { id: uid(), title: 'Team call', date: day(-7), time: '14:00', minutes: 45, repeat: 'weekly', until: '' },
        { id: uid(), title: 'Dinner with friends', date: day(2), time: '19:30', minutes: 120, repeat: 'none', until: '' },
    ];
    d.groceries = [['Tomatoes', '1 kg', 'Produce'], ['Spinach', '2 bunches', 'Produce'], ['Milk', '2 L', 'Dairy'], ['Rice', '5 kg', 'Pantry'], ['Coffee', '250 g', 'Pantry']]
        .map(([title, quantity, category], i) => ({ id: uid(), title, quantity, category, done: i === 2 }));
    d.workouts = [[0, 'Run', 32, '5 km, easy pace'], [2, 'Strength', 45, 'Squat 3×8, press 3×8, row 3×10'], [4, 'Cycling', 50, ''], [8, 'Run', 28, ''], [11, 'Strength', 40, ''], [16, 'Swim', 35, '']]
        .map(([ago, title, minutes, detail]) => ({ id: uid(), title: String(title), date: day(-Number(ago)), minutes: Number(minutes), detail: String(detail) }));
    d.walks = [6400, 9100, 4300, 7800, 8800, 10200, 5600, 7100, 8300, 3900].map((n, ago) => ({ id: uid(), date: day(-ago), steps: n, meters: Math.round(n * .75), source: 'manual' }));
    d.notes = [
        { id: uid(), title: 'Case study structure', body: 'Problem, approach, result.\nLead with the result.\nOne screenshot per idea.', tags: 'work, writing', date: today },
        { id: uid(), title: 'Books to read', body: 'Ask at the library about new arrivals.', tags: 'reading', date: day(-4) },
    ];
    const month = (n) => { const x = day(-n); return x.slice(0, 7) === today.slice(0, 7) ? x : today; };
    d.transactions = [['Freelance payment', 6500000, 'Income', 'income', 6], ['Rent share', 1200000, 'Home', 'expense', 5], ['Groceries', 184050, 'Food', 'expense', 3], ['Train pass', 65000, 'Transport', 'expense', 2], ['Lunch', 32000, 'Food', 'expense', 0]]
        .map(([title, amount, category, type, ago]) => ({ id: uid(), title: String(title), amount: Number(amount), category: String(category), type: type, date: month(Number(ago)) }));
    d.goals = [
        { id: uid(), title: 'Read 24 books', detail: 'Two a month', date: today.slice(0, 4) + '-12-31', target: 24, current: 17, unit: 'books' },
        { id: uid(), title: 'Run 300 km', detail: '', date: '', target: 300, current: 118, unit: 'km' },
    ];
    d.visions = [
        { id: uid(), title: 'A calm place to work', detail: 'Light, plants, one clear desk', color: 'green', image: '' },
        { id: uid(), title: 'See the mountains', detail: 'A week of walking', color: 'cyan', image: '' },
        { id: uid(), title: 'Teach something', detail: 'Run one free workshop', color: 'amber', image: '' },
    ];
    d.days = [{ date: today, water: 5, sleep: 7.5, mood: 4, energy: 3, reflection: '' }, { date: day(-1), water: 8, sleep: 7, mood: 4, energy: 4, reflection: 'Good focus in the morning.' }];
    return d;
}
