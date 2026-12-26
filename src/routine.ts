import { minutesAt, uid, type Data, type Profile, type Routine } from './store.js';

// Turns a few answers about someone's life into a day: what must happen, what is good to do, and what to leave out.
// These are general suggestions, chosen by fixed rules on this computer. They are not medical advice.
export const works = ['Student', 'Office job', 'Work from home', 'Shift or field work', 'Own business', 'Freelance or creative', 'Homemaker', 'Looking for work', 'Retired'];
export const lives = ['Mostly sitting', 'Late nights', 'Always busy', 'Lots of screen time', 'Irregular meals', 'Often stressed', 'Already active', 'Pretty balanced'];
export const wants = ['More energy', 'Get fit', 'Better sleep', 'More focus', 'Less stress', 'Learn new things', 'More family time', 'Save money'];
export const spans: [Profile['span'], string][] = [['days', 'Next few days'], ['month', 'This month'], ['year', 'This year'], ['years', 'Coming years']];
export const answered = (p: Profile) => !!(p.age || p.work || p.now.length || p.want.length);

type Kind = 'study' | 'desk' | 'shift' | 'business' | 'creative' | 'home' | 'search' | 'retired';
/** Reads the usual answers, and makes a sensible guess from a job someone typed in. */
export function kindOf(work: string): Kind {
  const has = (r: RegExp) => r.test(work.toLowerCase());
  return has(/student|school|college|universit|study/) ? 'study' : has(/retire/) ? 'retired' : has(/home ?maker|house ?wife|house ?husband|stay.at.home|parent/) ? 'home' : has(/looking|unemploy|job ?seek|between jobs/) ? 'search'
    : has(/shift|field|nurse|doctor|driver|police|guard|chef|cook|waiter|factory|farm|electric|plumb|mechanic|retail|soldier|army|pilot|construction/) ? 'shift' : has(/business|founder|owner|shop|entrepreneur/) ? 'business' : has(/freelance|creative|artist|writer|design|music|photo|video|creator|actor/) ? 'creative' : 'desk';
}
const job: Record<Kind, [string, string]> = {
  study: ['Study the hardest subject first', 'Revise what you learned today'], desk: ['Do your most important work first', 'Finish and close one open task'], shift: ['Check today’s shift and pack food', 'Rest your feet and stretch after work'], business: ['Work on what grows the business', 'Reply to customers in one go'],
  creative: ['Make something before opening messages', 'Send invoices and replies in one go'], home: ['Do the main house work, then stop', 'One hour that is only yours'], search: ['Send two good applications', 'Practise one skill for the job you want'], retired: ['Spend time on a hobby or project', 'Call or meet someone'],
};
/** Hours of sleep to leave room for, by age. No age counts as an adult. */
export const sleepFor = (age: number) => !age ? 8 : age < 13 ? 10 : age < 18 ? 9 : age < 65 ? 8 : 7.5;
const clock = (n: number) => { const m = (Math.round(n / 5) * 5 % 1440 + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export function buildRoutine(p: Profile): Routine[] {
  const now = (s: string) => p.now.includes(s), want = (s: string) => p.want.includes(s), kind = kindOf(p.work), up = minutesAt(p.wake || '07:00'), bed = 1440 - sleepFor(p.age) * 60, young = p.age > 0 && p.age < 16, older = p.age >= 60;
  const plan: { at: number; title: string; minutes: number; must?: boolean; rank: number }[] = [], add = (at: number, title: string, minutes: number, rank: number, must = false) => { plan.push({ at, title, minutes, rank, must }); };
  // Rank 0 is always kept. Higher ranks drop out first when the plan has to stay short.
  add(0, 'Wake up and drink a glass of water', 5, 0, true);
  if (want('Get fit')) add(15, older ? 'Gentle walk and stretching' : young ? 'Play a sport or run around outside' : now('Already active') ? 'Your usual workout' : 'Exercise, starting easy', older ? 25 : 30, 0, true);
  else add(15, now('Already active') ? 'Your usual workout' : older ? 'Slow stretching' : 'Stretch or walk for ten minutes', now('Already active') ? 30 : 10, want('More energy') || now('Mostly sitting') ? 1 : 3);
  add(60, 'Eat breakfast', 20, now('Irregular meals') || want('More energy') ? 0 : 2, now('Irregular meals'));
  add(120, job[kind][0], kind === 'shift' ? 15 : 90, 0, true);
  if (want('More focus')) add(225, 'One focus session, phone in another room', 25, 1);
  add(330, 'Lunch away from the screen', 30, now('Irregular meals') ? 0 : 2, now('Irregular meals'));
  if (now('Mostly sitting') || now('Lots of screen time')) add(400, 'Stand up and walk for ten minutes', 10, 1);
  add(480, job[kind][1], 45, 2);
  if (now('Always busy')) add(560, 'Choose what can wait until tomorrow', 5, 1);
  if (want('Less stress') || now('Often stressed')) add(600, 'Sit quietly and breathe slowly', 10, 1);
  if (want('Learn new things')) add(630, 'Learn one thing, read or practise', 30, 1);
  if (want('More family time')) add(bed - 225, 'Time with family, phones away', 45, 1);
  add(bed - 170, 'Eat dinner', 30, now('Irregular meals') ? 1 : 4);
  if (want('Save money')) add(bed - 120, 'Write down what you spent today', 5, 1);
  if (want('Better sleep') || now('Late nights') || now('Lots of screen time')) add(bed - 60, 'Screens off, dim the lights', 30, 1);
  add(bed - 25, 'Pick tomorrow’s most important thing', 5, 2);
  add(bed, now('Late nights') ? 'Go to bed, 15 minutes earlier each night until you reach this time' : 'Go to bed', 5, 0, true);
  // A plan for the next few days stays short, so that it can actually be kept.
  const room = p.span === 'days' ? 7 : p.span === 'month' ? 9 : 11, keep = new Set([...plan].sort((a, b) => a.rank - b.rank || a.at - b.at).slice(0, room));
  const doing = plan.filter(x => keep.has(x)).sort((a, b) => a.at - b.at).map((x): Routine => ({ id: uid(), kind: x.must ? 'must' : 'good', title: x.title, time: clock(up + x.at), minutes: x.minutes, days: [] }));

  const no: string[] = [], skip = (when: boolean, text: string) => { if (when) no.push(text); };
  skip(want('Better sleep') || now('Late nights'), young ? 'No energy drinks' : `No tea, coffee or energy drinks after ${clock(up + 480)}`);
  skip(now('Lots of screen time') || want('More focus'), 'No phone in the first 30 minutes after waking');
  skip(now('Mostly sitting'), 'Don’t sit for more than an hour at a time');
  skip(now('Irregular meals'), 'Don’t skip meals to save time');
  skip(now('Always busy'), 'Don’t say yes to anything new before checking your day');
  skip(now('Often stressed') || want('Less stress'), kind === 'study' ? 'No study after dinner' : 'No work messages after dinner');
  skip(want('Get fit'), 'Don’t miss exercise two days in a row');
  skip(want('Save money'), 'Don’t buy unplanned things the day you see them');
  skip(want('More family time'), 'No phones at the table');
  skip(want('Learn new things'), 'Don’t start a second course before finishing the first');
  skip(kind === 'study', 'Don’t leave study for the night before');
  for (const text of ['No screens in the last half hour before bed', 'Don’t plan more than fits in the day', 'Don’t check messages before your first important task']) if (no.length < 3) no.push(text);
  return [...doing, ...no.slice(0, p.span === 'days' ? 4 : 6).map((title): Routine => ({ id: uid(), kind: 'avoid', title, time: '', minutes: 0, days: [] }))];
}

/** Things to do, in the order they happen, counted from waking up. */
export const doing = (d: Data) => { const up = minutesAt(d.profile.wake), at = (r: Routine) => r.time ? (minutesAt(r.time) - up + 1440) % 1440 : 1500; return d.routine.filter(r => r.kind !== 'avoid').sort((a, b) => at(a) - at(b)); };
/** A routine for new answers, with the lines someone wrote themselves kept in it. */
export function rebuild(d: Data, p: Profile): Routine[] {
  const made = new Set(buildRoutine(d.profile).map(r => r.title)), next = answered(p) ? buildRoutine(p) : [];
  return [...next, ...d.routine.filter(r => !made.has(r.title) && !next.some(n => n.title === r.title))].slice(0, 60);
}
/** Swaps in a new routine. A line that stays the same keeps its history. */
export function replaceRoutine(d: Data, next: Routine[]): void { d.routine = next.map(r => ({ ...r, days: d.routine.find(o => o.title === r.title)?.days ?? [] })); }

const matter: Record<Kind, string[]> = { study: ['Study for an hour', 'Finish an assignment'], desk: ['Finish one important task', 'Clear my inbox'], shift: ['Rest well before my shift', 'Sort out my next shifts'], business: ['Win one customer', 'Check the accounts'], creative: ['Finish one piece of work', 'Pitch a client'], home: ['Get the house in order', 'Plan the week’s meals'], search: ['Apply for two jobs', 'Update my CV'], retired: ['Work on my hobby', 'See a friend'] };
/** Ready-made answers to "What matters most today?", with the most fitting ones first. */
export function matterIdeas(p: Profile, goals: string[] = []): string[] {
  const from: [string, string][] = [['Get fit', 'Exercise for 30 minutes'], ['Better sleep', 'Be in bed on time'], ['Less stress', 'Take a real break'], ['Learn new things', 'Learn something for 30 minutes'], ['More family time', 'Spend time with family'], ['Save money', 'Spend nothing extra today']];
  return [...new Set([...goals.slice(0, 2).map(g => `Work on: ${g}`.slice(0, 300)), ...matter[kindOf(p.work)], ...from.filter(([w]) => p.want.includes(w)).map(([, t]) => t), 'Exercise for 30 minutes', 'Pay the bills', 'Call family', 'Tidy up at home', 'Rest and recover'])].slice(0, 9);
}
