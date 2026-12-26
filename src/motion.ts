// Motion for the dashboard. Everything is drawn in its final state first, so nothing stays hidden if an animation never runs.
const calm = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;
const last = new Map<string, number>(), OUT = 'cubic-bezier(.16,1,.3,1)', BACK = 'cubic-bezier(.34,1.45,.64,1)';
let queue: (() => void)[] = [], fresh = false, base = 0;

/** Starts a new drawing of the page. `entering` plays the full entrance; otherwise only what changed moves. */
export function begin(entering: boolean): void {
  fresh = entering; queue = [];
  if (fresh) last.clear();
  requestAnimationFrame(() => { const jobs = queue; queue = []; if (!calm()) for (const job of jobs) job(); });
}
/** Tiles rise one after another. */
export function rise(tiles: HTMLElement[]): void {
  if (fresh) queue.push(() => tiles.forEach((t, i) => t.animate([{ opacity: 0, transform: 'translateY(28px) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: i * 45, easing: OUT, fill: 'backwards' })));
  base = fresh ? 180 : 0;
}
/** Counts a number from what it was to what it is. */
export function count(node: HTMLElement, key: string, value: number, write: (n: number) => string): HTMLElement {
  const from = last.get(key) ?? 0;
  last.set(key, value);
  node.textContent = write(value);
  if (from !== value) queue.push(() => {
    const start = performance.now() + base, step = (now: number) => { if (!node.isConnected) return; const x = Math.min(1, Math.max(0, (now - start) / 1000)); node.textContent = write(x === 1 ? value : Math.round(from + (value - from) * (1 - (1 - x) ** 4))); if (x < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  return node;
}
/** Grows a part of a chart from its old size to its new one, along one axis. Both sizes are shares from 0 to 1. */
export function grow<T extends Element>(node: T, key: string, value: number, axis: 'X' | 'Y', order = 0): T {
  const from = last.get(key) ?? 0;
  last.set(key, value);
  if (from !== value && value > 0) queue.push(() => node.animate([{ transform: `scale${axis}(${from / value})` }, { transform: `scale${axis}(1)` }], { duration: 750, delay: base + order * 45, easing: BACK, fill: 'backwards' }));
  return node;
}
/** Draws a ring from its old length to its new one. The ring uses pathLength 100. */
export function sweep<T extends Element>(node: T, key: string, value: number, order = 0): T {
  const from = last.get(key) ?? 0;
  last.set(key, value);
  if (from !== value) queue.push(() => node.animate([{ strokeDashoffset: 100 - from }, { strokeDashoffset: 100 - value }], { duration: 1000, delay: base + order * 110, easing: OUT, fill: 'backwards' }));
  return node;
}
/** Dots pop in one after another when the page opens. */
export function pop(nodes: Element[]): void { if (fresh) queue.push(() => nodes.forEach((n, i) => n.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 420, delay: base + i * 9, easing: BACK, fill: 'backwards' }))); }

/** A ball of dots that breathes. It rests when it is off screen, and stands still when less motion is asked for. */
let ball: HTMLCanvasElement | null = null, seen = false, on = false, push = 0;
export function blob(): HTMLCanvasElement {
  if (ball) return ball;
  const c = ball = document.createElement('canvas'), g = c.getContext('2d');
  c.className = 'bt-blob'; c.setAttribute('aria-hidden', 'true');
  const points = Array.from({ length: 900 }, (_, i) => { const y = 1 - (i + .5) / 450, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const draw = (now: number) => {
    on = false;
    if (!g || !c.isConnected) return;
    const wide = c.clientWidth, tall = c.clientHeight, k = Math.min(2, devicePixelRatio), t = now / 1500, style = getComputedStyle(c), ink = style.color, chart = style.getPropertyValue('--chart') || ink;
    if (!wide || !tall) return;
    if (c.width !== Math.round(wide * k) || c.height !== Math.round(tall * k)) { c.width = Math.round(wide * k); c.height = Math.round(tall * k); }
    push *= .96;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, wide, tall);
    const size = Math.min(wide, tall) * .38, cos = Math.cos(t * .3), sin = Math.sin(t * .3), amp = .06 + push * .14;
    for (const [x, y, z] of points) {
      const lift = Math.sin(3 * x + t) + Math.sin(4 * y + t) + Math.sin(5 * z - t), r = 1 + lift * amp, px = (x * cos + z * sin) * r, pz = (z * cos - x * sin) * r, near = 3 / (3 - pz);
      g.globalAlpha = .18 + (pz + 1.3) / 2.6 * .7; g.fillStyle = lift > 1.3 ? chart : ink;
      g.fillRect(wide / 2 + px * size * near, tall / 2 + y * r * size * near, lift > 1.3 ? 2.4 : 1.6, lift > 1.3 ? 2.4 : 1.6);
    }
    if (seen && !calm()) { on = true; requestAnimationFrame(draw); }
  };
  const wake = () => { if (!on) { on = true; requestAnimationFrame(draw); } };
  new IntersectionObserver(list => { seen = list[list.length - 1].isIntersecting; if (seen) wake(); }).observe(c);
  document.addEventListener('visibilitychange', wake);
  return c;
}
export const poke = () => { push = 1; };

/** Makes a change to the look of the whole page spread out like a ripple from the last press. */
let from = { x: 0, y: 0 };
if (typeof document !== 'undefined') document.addEventListener('click', e => { const b = (e.target as Element).getBoundingClientRect?.(); from = e.detail && (e.clientX || e.clientY) || !b ? { x: e.clientX, y: e.clientY } : { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, true);
export function ripple(change: () => void): void {
  const start = (document as Document & { startViewTransition?: (run: () => void) => { ready: Promise<void>; finished: Promise<void> } }).startViewTransition;
  if (!start || calm()) return change();
  const { x, y } = from, root = document.documentElement.style;
  root.setProperty('--wave-x', x + 'px'); root.setProperty('--wave-y', y + 'px');
  root.setProperty('--wave-end', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 200 + 'px');
  const t = start.call(document, change);
  // A second press cuts the first ripple short, which is fine.
  t.ready.catch(() => {}); t.finished.catch(() => {});
}
