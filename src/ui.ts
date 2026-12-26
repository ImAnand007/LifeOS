// Small DOM helpers. All user text goes through text nodes or properties, never innerHTML.
export type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  apply(node, props);
  for (const c of children) if (c || c === 0) node.append(typeof c === 'number' ? String(c) : c);
  return node;
}

function apply(node: Element, props: Props | null): void {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'style') for (const [k, v] of Object.entries(value as Record<string, string>)) (node as HTMLElement).style.setProperty(k, v);
    else if (key === 'value' || key === 'checked' || key === 'disabled') (node as unknown as Props)[key] = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
}

export function svg(tag: string, props: Props, ...children: Element[]): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  apply(node, props);
  node.append(...children);
  return node;
}

// Line icons on a 20 unit grid.
const paths: Record<string, string> = {
  today: 'M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1.4 1.4M13.6 13.6 15 15M5 15l1.4-1.4M13.6 6.4 15 5M13 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', tasks: 'M3.5 5.5 5 7l2.5-3M3.5 13.5 5 15l2.5-3M10.5 6H17M10.5 14H17',
  calendar: 'M4 5h12v12H4zM4 9h12M7 3v3.5M13 3v3.5', forge: 'M5 3v14M5 11c0-4 10-1 10-6M15 5V3M12.5 5.5 15 3l2.5 2.5', habits: 'M4 10.5 8 14.5 16 5.5', fitness: 'M2.5 10h3l2-5.5 4.5 11 2-5.5h3.5',
  groceries: 'M3 7.5h14l-1.5 9h-11zM7 7.5 8.5 3M13 7.5 11.5 3', notebook: 'M5 3h10v14H5zM8 7h4M8 10h4M3.5 6.500h3M3.5 13.5h3', money: 'M3 6h14v10H3zM3 6l9-3v3M13 11h1.500', goals: 'M5 17V3.500M5 4h10l-2.500 3.500L15 11H5',
  vision: 'M3 4h14v12H3zM3 13.500l4-4 3.500 3.500 2-2 4.500 4M13.500 7.500h.01', assistant: 'M4 4h12v9h-6l-3.500 3.500V13H4z', recovery: 'M3 6h8M15 6h2M3 14h2M9 14h8M13 4v4M7 12v4',
  home: 'M3.500 9 10 3.500 16.500 9v7.500h-13zM8 16.500v-4.500h4v4.500', star: 'M10 3l2.200 4.500 4.900.7-3.550 3.450.85 4.900L10 14.200l-4.400 2.350.85-4.900L2.900 8.200l4.900-.7z', clock: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM10 6v4l2.500 2', drop: 'M10 3c3 3.500 4.500 5.500 4.500 8a4.500 4.500 0 0 1-9 0c0-2.500 1.500-4.500 4.500-8Z',
  spark: 'M10 3l1.600 5.400L17 10l-5.400 1.600L10 17l-1.600-5.400L3 10l5.400-1.600z', play: 'M7 4.500v11l8.500-5.500z', pause: 'M7 5v10M13 5v10', bell: 'M5 14V9a5 5 0 0 1 10 0v5l1 1H4zM8.500 17h3', smile: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 11.500c1.500 2.300 4.500 2.300 6 0M7.500 7.800v.01M12.500 7.800v.01',
  plus: 'M10 4v12M4 10h12', minus: 'M4 10h12', left: 'M4 4v4.500h4.500M4.500 8.500A6 6 0 1 1 4 11.500', right: 'M16 4v4.500h-4.500M15.500 8.500A6 6 0 1 0 16 11.500', back: 'M12 4.500 6.500 10l5.500 5.500', next: 'M8 4.500 13.500 10 8 15.500', close: 'M5 5l10 10M15 5 5 15',
  search: 'M13 13l4 4M14.500 9a5.500 5.500 0 1 1-11 0 5.500 5.500 0 0 1 11 0Z', more: 'M4 6h12M4 10h12M4 14h12', moon: 'M16 11.500A6.500 6.500 0 1 1 8.500 4 5 5 0 0 0 16 11.500Z', sun: 'M10 2.500v1.500M10 16v1.500M2.500 10H4M16 10h1.500M13.500 10a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0Z', edit: 'M4 16l.8-3.500L13 4.300l2.700 2.700L7.500 15.200z',
};
export const icon = (name: string) => svg('svg', { class: 'icon', viewBox: '0 0 20 20', 'aria-hidden': 'true' }, svg('path', { d: paths[name] ?? paths.more }));

export const button = (label: Child, onclick: () => void, cls = 'btn', extra: Props = {}) =>
  h('button', { type: 'button', class: cls, onclick, ...extra }, label);

/** A plain horizontal bar. The text beside it carries the value. */
export function bar(value: number, max: number, label: string, tone = ''): HTMLElement {
  const pct = max > 0 ? Math.min(100, value / max * 100) : 0;
  return h('div', { class: 'bar' + (value > max && max > 0 ? ' over' : ''), role: 'img', 'aria-label': label }, h('i', { style: { width: pct + '%', ...(tone ? { background: tone } : {}) } }));
}

/** Upright bars with a label and a value each, and an optional limit line. */
export function columns(items: { label: string; value: number; text: string; title: string; current?: boolean; over?: boolean }[], limit = 0): HTMLElement {
  const max = Math.max(1, limit, ...items.map(i => i.value));
  return h('div', { class: 'columns', role: 'img', 'aria-label': items.map(i => i.title).join(', ') }, ...items.map(i =>
    h('div', { class: 'column' + (i.current ? ' current' : '') + (i.over ? ' over' : ''), title: i.title }, h('small', null, i.text), h('div', { class: 'well' }, limit > 0 && h('b', { style: { bottom: limit / max * 100 + '%' } }), h('i', { style: { height: i.value / max * 100 + '%' } })), h('span', null, i.label))));
}

export type Field = {
  name: string; label: string; type?: 'text' | 'textarea' | 'date' | 'time' | 'number' | 'select' | 'image';
  value?: string | number; options?: [string, string][]; required?: boolean; max?: number; min?: number; step?: string; hint?: string;
};
export type Values = Record<string, string>;

const LIMIT = 200_000;
async function shrink(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('Choose a PNG, JPEG or WebP image.');
  if (file.size > 25_000_000) throw Error('Choose an image under 25 MB.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw Error('This image could not be read.'); }
  for (let side = 1000; side > 200; side *= .75) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = h('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', .8);
    if (url.length < LIMIT) return url;
  }
  throw Error('This image is too detailed to store. Try a smaller one.');
}

const dialog = () => document.getElementById('dialog') as HTMLDialogElement;

export function openForm(title: string, fields: Field[], submit: (v: Values) => void, action = 'Save', remove?: () => void): void {
  const error = h('p', { class: 'form-error', role: 'alert' });
  const inputs: Record<string, HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> = {};
  const rows = fields.map(f => {
    const id = 'field-' + f.name, common = { id, name: f.name, required: f.required };
    let input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    if (f.type === 'textarea') input = h('textarea', { ...common, rows: 7, maxlength: f.max ?? 5000 });
    else if (f.type === 'select') input = h('select', common, ...(f.options ?? []).map(([value, label]) => h('option', { value }, label)));
    else if (f.type === 'image') input = h('input', { ...common, type: 'file', accept: 'image/png,image/jpeg,image/webp' });
    else input = h('input', { ...common, type: f.type ?? 'text', maxlength: f.type ? undefined : f.max ?? 300, min: f.min, max: f.type === 'number' ? f.max : undefined, step: f.step });
    if (f.type !== 'image' && f.value !== undefined) input.value = String(f.value);
    inputs[f.name] = input;
    return h('div', { class: 'field' + (f.type === 'textarea' || f.type === 'image' || !f.type ? ' wide' : '') }, h('label', { for: id }, f.label), input, f.hint && h('small', null, f.hint));
  });
  const form = h('form', { class: 'form-grid', onsubmit: async (e: SubmitEvent) => {
    e.preventDefault();
    error.textContent = '';
    try {
      const values: Values = {};
      for (const f of fields) {
        const input = inputs[f.name];
        if (f.type === 'image') {
          const file = (input as HTMLInputElement).files?.[0];
          values[f.name] = file ? await shrink(file) : String(f.value ?? '');
        } else values[f.name] = input.value.trim();
        if (f.required && !values[f.name]) throw Error(`${f.label} is required.`);
      }
      submit(values);
      dialog().close();
    } catch (err) { error.textContent = err instanceof Error ? err.message : String(err); }
  } }, ...rows, error, h('div', { class: 'form-actions wide' },
    remove && button('Delete', () => { dialog().close(); remove(); }, 'btn danger'),
    button('Cancel', () => dialog().close()), h('button', { class: 'btn primary', type: 'submit' }, action)));
  show(title, form);
}

export function show(title: string, ...body: Child[]): void {
  const d = dialog();
  d.replaceChildren(h('div', { class: 'dialog-head' }, h('h2', { id: 'dialog-title' }, title),
    button(icon('close'), () => d.close(), 'btn icon-only', { 'aria-label': 'Close' })), h('div', null, ...body));
  if (!d.open) d.showModal();
  d.querySelector<HTMLElement>('input,textarea,select')?.focus();
}

export function confirmBox(title: string, text: string, action: string, run: () => void): void {
  show(title, h('p', { class: 'muted' }, text), h('div', { class: 'form-actions' },
    button('Cancel', () => dialog().close()), button(action, () => { dialog().close(); run(); }, 'btn primary')));
}

let timer = 0;
export function toast(text: string, undo?: () => void): void {
  const box = document.getElementById('toast')!;
  box.replaceChildren(h('span', null, text), ...(undo ? [button('Undo', () => { box.hidden = true; undo(); }, 'link')] : []));
  box.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => { box.hidden = true; }, undo ? 7000 : 3500);
}

export function download(text: string, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
