import { shiftDate, validDate, type Data, type Walk } from './store.js';

// Walking. Someone can type in a walk, or open the file that a phone or watch app exports. Nothing is sent anywhere.
export type Unit = 'steps' | 'km' | 'minutes';
export type DayTotal = { date: string; steps: number; meters: number };
const STRIDE = .75, PACE = 100;
/** Fills in the numbers that were not given: about 0.75 m a step and 100 steps a minute. */
export function measure(amount: number, unit: Unit): { steps: number; meters: number } {
  const steps = unit === 'steps' ? amount : unit === 'km' ? amount * 1000 / STRIDE : amount * PACE;
  return { steps: Math.round(steps), meters: Math.round(unit === 'km' ? amount * 1000 : steps * STRIDE) };
}
/** A day's walking. A device already counts typed walks too, so the larger of the two is used and never the sum. */
export function walked(d: Data, date: string): DayTotal {
  const sum = (source: Walk['source']) => d.walks.filter(w => w.date === date && w.source === source).reduce((a, w) => ({ date, steps: a.steps + w.steps, meters: a.meters + w.meters }), { date, steps: 0, meters: 0 });
  const typed = sum('manual'), device = sum('device');
  return device.steps >= typed.steps && device.meters + device.steps > 0 ? device : typed;
}
export const walkedIn = (d: Data, dates: string[]) => dates.map(x => walked(d, x)).reduce((a, w) => ({ steps: a.steps + w.steps, meters: a.meters + w.meters }), { steps: 0, meters: 0 });
/** Puts device numbers in place of older device numbers for the same days. Typed walks stay. */
export function putDevice(d: Data, days: DayTotal[]): void {
  const fresh = new Set(days.map(x => x.date));
  d.walks = [...d.walks.filter(w => w.source !== 'device' || !fresh.has(w.date)), ...days.map((x): Walk => ({ id: 'device-' + x.date, source: 'device', ...x }))];
}

type Tally = Map<string, Map<string, { steps: number; meters: number }>>;
const put = (t: Tally, date: string, source: string, steps: number, meters: number) => { const day = t.get(date) ?? new Map(), x = day.get(source) ?? { steps: 0, meters: 0 }; x.steps += steps; x.meters += meters; day.set(source, x); t.set(date, day); };
/** A phone and a watch both count the same walk, so each day takes the source that saw the most. */
function settle(t: Tally, today: string): DayTotal[] {
  const from = shiftDate(today, -365 * 5), best = (day: Map<string, { steps: number; meters: number }>, k: 'steps' | 'meters') => Math.round(Math.max(...[...day.values()].map(x => x[k])));
  return [...t].filter(([date]) => date >= from && date <= today).map(([date, day]) => {
    const steps = best(day, 'steps'), meters = best(day, 'meters');
    return { date, steps: Math.min(1e6, steps || Math.round(meters / STRIDE)), meters: Math.min(1e6, meters || Math.round(steps * STRIDE)) };
  }).filter(x => x.steps > 0).sort((a, b) => a.date.localeCompare(b.date));
}

/** Apple Health writes every reading as one <Record>. The file can be huge, so it is read piece by piece. */
export async function readApple(text: AsyncIterable<string>, today: string): Promise<DayTotal[]> {
  const t: Tally = new Map(), record = /<Record\s[^>]*?type="HKQuantityTypeIdentifier(StepCount|DistanceWalkingRunning)"[^>]*>/g;
  let rest = '';
  const scan = (part: string) => { for (const [tag, kind] of part.matchAll(record)) {
    const get = (name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? '', date = get('startDate').slice(0, 10), value = Number(get('value')), unit = get('unit');
    if (!validDate(date) || !(value > 0)) continue;
    if (kind === 'StepCount') put(t, date, get('sourceName'), value, 0); else put(t, date, get('sourceName'), 0, value * (unit === 'mi' ? 1609.344 : unit === 'm' ? 1 : 1000));
  } };
  for await (const piece of text) { rest += piece; const cut = rest.lastIndexOf('>') + 1; if (cut) { scan(rest.slice(0, cut)); rest = rest.slice(cut); } if (rest.length > 1e6) rest = ''; }
  return settle(t, today);
}

function table(text: string): string[][] {
  const head = text.slice(0, 2000), mark = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0], rows: string[][] = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === mark) { rows[rows.length - 1].push(cell); cell = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows[rows.length - 1].push(cell);
  return rows.filter(r => r.some(x => x.trim()));
}
const pad = (n: string | number) => String(n).padStart(2, '0');
/** Works out how a column writes its dates. Returns nothing for a cell that is not a date. */
function dates(cells: string[]): (cell: string) => string {
  const slashed = cells.map(c => /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(c)).filter(m => m !== null), dayFirst = slashed.some(m => Number(m[1]) > 12), monthFirst = slashed.some(m => Number(m[2]) > 12);
  if (slashed.length && dayFirst === monthFirst) throw Error('The dates in this file could be day first or month first. Export it with dates like 2026-12-25.');
  return cell => {
    const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(cell), s = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(cell);
    const out = iso ? `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}` : s ? `${s[3]}-${pad(dayFirst ? s[2] : s[1])}-${pad(dayFirst ? s[1] : s[2])}` : /^\d{12,13}$/.test(cell) ? new Date(Number(cell)).toISOString().slice(0, 10) : '';
    return validDate(out) ? out : '';
  };
}
/** Reads the daily tables from Samsung Health, Google Fit and Fitbit, or any table with a date and steps or distance. */
export function readTable(text: string, today: string): DayTotal[] {
  const rows = table(text.replace(/^\uFEFF/, '')), clean = (s: string) => s.trim().toLowerCase().replace(/^.*\./, '').replace(/[\s_-]+/g, ' ');
  const find = (r: string[], test: RegExp) => r.findIndex(c => test.test(clean(c)));
  const DATE = /^(date|day|day time|start date|start time|timestamp)$/, STEPS = /^(steps|step count|total steps|count|actual)$/, FAR = /^(total )?distance( ?\((m|km|mi|miles|meters|metres)\))?$/;
  const at = rows.slice(0, 12).findIndex(r => find(r, DATE) >= 0 && (find(r, STEPS) >= 0 || find(r, FAR) >= 0));
  if (at < 0) return [];
  const head = rows[at], body = rows.slice(at + 1), on = find(head, DATE), steps = find(head, STEPS), far = find(head, FAR), num = (s = '') => { const n = Number(s.trim().replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
  const cells = body.map(r => (r[on] ?? '').trim()), day = dates(cells), t: Tally = new Map(), unit = /\((\w+)\)/.exec(clean(head[far] ?? ''))?.[1] ?? '';
  const scale = /^mi/.test(unit) ? 1609.344 : unit === 'km' ? 1000 : unit ? 1 : Math.max(0, ...body.map(r => num(r[far]))) > 200 ? 1 : 1000;
  // Rows with a time of day are parts of a day and are added up. Daily rows are totals, perhaps one for each device.
  const parts = cells.some(c => /\d[T ]\d{1,2}:\d{2}/.test(c) && !/[T ]0?0:00/.test(c));
  body.forEach((r, i) => { const date = day(cells[i]); if (date) put(t, date, parts ? 'all' : String(i), steps < 0 ? 0 : num(r[steps]), far < 0 ? 0 : num(r[far]) * scale); });
  return settle(t, today);
}

type Entry = { name: string; packed: boolean; size: number; at: number };
async function listZip(file: Blob): Promise<Entry[]> {
  const from = Math.max(0, file.size - 65_600), tail = new DataView(await file.slice(from).arrayBuffer());
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw Error('This zip file could not be opened.');
  const size = tail.getUint32(end + 12, true), start = tail.getUint32(end + 16, true);
  if (start === 0xffffffff) throw Error('This zip file is too large. Unzip it and choose the file inside.');
  const v = new DataView(await file.slice(start, start + size).arrayBuffer()), out: Entry[] = [];
  for (let p = 0; p + 46 <= v.byteLength && v.getUint32(p, true) === 0x02014b50;) {
    const name = v.getUint16(p + 28, true);
    out.push({ name: new TextDecoder().decode(new Uint8Array(v.buffer, p + 46, name)), packed: v.getUint16(p + 10, true) === 8, size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + name + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
async function unpack(file: Blob, e: Entry): Promise<ReadableStream<Uint8Array>> {
  const head = new DataView(await file.slice(e.at, e.at + 30).arrayBuffer()), from = e.at + 30 + head.getUint16(26, true) + head.getUint16(28, true), body = file.slice(from, from + e.size).stream();
  return (e.packed ? body.pipeThrough(new DecompressionStream('deflate-raw')) : body) as ReadableStream<Uint8Array>;
}
async function* textOf(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader(), decode = new TextDecoder();
  for (;;) { const { done, value } = await reader.read(); if (done) break; yield decode.decode(value, { stream: true }); }
}
async function whole(stream: ReadableStream<Uint8Array>): Promise<string> { let all = ''; for await (const x of textOf(stream)) { all += x; if (all.length > 60e6) throw Error('This table is too large to read.'); } return all; }

/** Opens an export from a phone or watch: a zip, Apple's export.xml or a table. */
export async function readExport(file: File, today: string): Promise<DayTotal[]> {
  const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  let days: DayTotal[] = [];
  if (magic[0] === 0x50 && magic[1] === 0x4b) {
    const list = await listZip(file), xml = list.filter(e => /\.xml$/i.test(e.name) && !/_cda\.xml$/i.test(e.name)).sort((a, b) => b.size - a.size)[0];
    if (xml) days = await readApple(textOf(await unpack(file, xml)), today);
    else {
      const tables = list.filter(e => /\.csv$/i.test(e.name)), best = tables.filter(e => /pedometer_day_summary|step_daily_trend|daily activity metrics\.csv|steps?/i.test(e.name)).sort((a, b) => Number(/pedometer_day_summary|metrics\.csv/i.test(b.name)) - Number(/pedometer_day_summary|metrics\.csv/i.test(a.name)));
      for (const e of (best.length ? best : tables).slice(0, 12)) { days = readTable(await whole(await unpack(file, e)), today); if (days.length) break; }
    }
  } else if (/\.xml$/i.test(file.name) || magic[0] === 0x3c) days = await readApple(textOf(file.stream() as ReadableStream<Uint8Array>), today);
  else days = readTable(await whole(file.stream() as ReadableStream<Uint8Array>), today);
  if (!days.length) throw Error('No steps or walking distance found in this file.');
  return days;
}
