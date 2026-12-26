import { Mesh, Renderer, castRay, lookAt, multiply, perspective, screen, unit, type Light, type Mat, type V3 } from './gl.js';
import { h, icon } from './ui.js';

// The 3D stage used by every page except the day itself. A page describes a model: how to draw it, and which
// parts can be pointed at and pressed. There is one stage, moved from page to page.
export type Pin = { id: string; at: V3; title: string; detail: string; wide: number; deep?: number; tall: number; tag?: V3; show?: boolean; quiet?: boolean; mark?: string; on?: boolean; run: () => void };
export type Model = { key: string; label: string; hint: string; size: number; aim: number; pitch?: number; yaw?: number; half?: number; pins: Pin[]; build: (m: Mesh, grow: (id: string) => number, glass?: Mesh) => void };

const FOV = .5, clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const LIGHT: Light = { dir: unit([.55, .95, .5]), sun: [.98, .93, .85], sky: [.36, .39, .44], ground: [.25, .24, .24] };
const DUSK: Light = { dir: unit([.55, .95, .5]), sun: [.62, .64, .78], sky: [.25, .28, .4], ground: [.14, .14, .2] };

let current: Scene | null = null;
export function scene(model: Model): HTMLElement {
  current ??= new Scene();
  current.update(model);
  return current.root;
}
/** Draws the stage again, for example after the theme changes. */
export const redraw = () => current?.wake();
/** Builds the model again, for example once a picture has loaded. */
export const rebuild = () => current?.stale();

class Scene {
  root: HTMLElement;
  private canvas = h('canvas', { tabindex: 0, role: 'img', 'data-key': 'scene' });
  private labels = h('div', { class: 'island-labels' });
  private hint = h('p', { class: 'scene-hint' });
  private gl: Renderer | null = null;
  private model!: Model;
  private tags = new Map<string, HTMLElement>();
  private lift = new Map<string, number>();
  private hover = '';
  private yaw = 0; private pitch = .5; private zoom = 1; private grown = 0;
  private to = { yaw: 0, pitch: .5, zoom: 1 };
  private drag: { id: string; x: number; y: number; moved: boolean; yaw: number; pitch: number } | null = null;
  private dirty = true; private running = false; private seen = false; private last = 0; private eye: V3 = [0, 0, 1];
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    const turn = (n: number) => { this.to.yaw += n; this.wake(); }, near = (n: number) => { this.to.zoom = clamp(this.to.zoom * n, .55, 1.3); this.wake(); };
    const tool = (name: string, label: string, run: () => void) => h('button', { type: 'button', class: 'tool', 'aria-label': label, title: label, onclick: run }, icon(name));
    const view = h('div', { class: 'stage-view' }, this.canvas, this.labels);
    this.root = h('section', { class: 'scene' }, view, this.hint, h('div', { class: 'stage-tools' }, tool('left', 'Turn left', () => turn(-.6)), tool('right', 'Turn right', () => turn(.6)), tool('plus', 'Move closer', () => near(.84)), tool('minus', 'Move away', () => near(1.19))));
    try { this.gl = new Renderer(this.canvas); } catch (e) { console.warn(e); }
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; });
    this.canvas.addEventListener('webglcontextrestored', () => { try { this.gl = new Renderer(this.canvas); this.dirty = true; this.wake(); } catch { /* The page still has its list. */ } });
    this.canvas.addEventListener('keydown', e => {
      const run = ({ ArrowLeft: () => turn(-.25), ArrowRight: () => turn(.25), ArrowUp: () => { this.to.pitch = clamp(this.to.pitch + .12, .15, 1.4); }, ArrowDown: () => { this.to.pitch = clamp(this.to.pitch - .12, .15, 1.4); }, '+': () => near(.84), '=': () => near(.84), '-': () => near(1.19) } as Record<string, () => void>)[e.key];
      if (run) { e.preventDefault(); run(); this.wake(); }
    });
    this.canvas.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); near(e.deltaY > 0 ? 1.08 : .93); } }, { passive: false });
    view.addEventListener('pointerdown', e => { if (!e.button && this.gl) this.drag = { id: this.pick(e), x: e.clientX, y: e.clientY, moved: false, yaw: this.to.yaw, pitch: this.to.pitch }; });
    view.addEventListener('pointermove', e => {
      const d = this.drag;
      if (!d) { if (e.pointerType !== 'touch') this.point(this.pick(e)); return; }
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved) { if (Math.hypot(dx, dy) < 6) return; d.moved = true; try { view.setPointerCapture(e.pointerId); } catch { /* The pointer has already gone. */ } }
      this.to.yaw = d.yaw - dx * .008;
      this.to.pitch = clamp(d.pitch + dy * .006, .15, 1.4);
      this.wake();
    });
    view.addEventListener('pointerup', e => {
      const d = this.drag;
      this.drag = null;
      // A tap on a label already arrives as a click on its button.
      if (d && !d.moved && d.id && e.target === this.canvas) this.model.pins.find(p => p.id === d.id)?.run();
    });
    view.addEventListener('pointercancel', () => { this.drag = null; });
    view.addEventListener('pointerleave', () => { if (!this.drag) this.point(''); });
    new ResizeObserver(() => this.wake()).observe(view);
    new IntersectionObserver(list => { this.seen = list[list.length - 1].isIntersecting; this.wake(); }).observe(this.root);
    document.addEventListener('visibilitychange', () => this.wake());
  }

  update(model: Model): void {
    const fresh = this.model?.key !== model.key, old = new Set(this.model?.pins.map(p => p.id));
    this.model = model;
    // Without WebGL2 the list on the page carries everything, so the stage steps aside.
    this.root.hidden = !this.gl;
    this.root.setAttribute('aria-label', model.label);
    this.canvas.setAttribute('aria-label', `${model.label}. Use the arrow keys to turn it.`);
    this.hint.textContent = model.hint;
    this.tags.clear();
    this.hover = '';
    this.labels.replaceChildren(...model.pins.map(p => {
      const tag = h('button', { type: 'button', class: 'tag' + (p.show ? ' now' : '') + (p.on ? ' on' : '') + (p.mark ? ' mark' : '') + (p.quiet ? ' quiet' : ''), 'data-item': p.id, 'data-key': 'pin' + p.id, 'aria-label': `${p.title}, ${p.detail}`, onclick: () => this.model.pins.find(x => x.id === p.id)?.run(), onfocus: () => this.point(p.id), onblur: () => this.point('') },
        h('i', null, p.mark), h('span', null, h('b', null, p.title), h('small', null, p.detail)));
      this.tags.set(p.id, tag);
      return tag;
    }));
    // A part that has just been added starts tiny and grows into place.
    if (!fresh) for (const p of model.pins) if (!this.lift.has(p.id) && !old.has(p.id)) this.lift.set(p.id, -14);
    if (fresh) {
      this.lift.clear();
      this.grown = this.calm.matches ? 1 : 0;
      this.to = { yaw: model.yaw ?? .42, pitch: model.pitch ?? .5, zoom: 1 };
      this.yaw = this.calm.matches ? this.to.yaw : this.to.yaw - .77; this.pitch = this.to.pitch; this.zoom = 1;
    }
    this.dirty = true;
    this.wake();
  }

  private pick(e: PointerEvent): string {
    const tag = (e.target as HTMLElement).closest<HTMLElement>('[data-item]');
    if (tag) return tag.dataset.item!;
    if (e.target !== this.canvas) return '';
    const box = this.canvas.getBoundingClientRect(), dir = castRay(this.eye, this.model.aim, FOV, (e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2, box.width / box.height);
    let best = '', near = Infinity;
    for (const p of this.model.pins) {
      const deep = p.deep ?? p.wide, lo = [p.at[0] - p.wide, p.at[1], p.at[2] - deep], hi = [p.at[0] + p.wide, p.at[1] + p.tall + .1, p.at[2] + deep];
      let a = 0, b = Infinity;
      for (let n = 0; n < 3; n++) { const u = (lo[n] - this.eye[n]) / dir[n], v = (hi[n] - this.eye[n]) / dir[n]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
      if (a <= b && a < near) { near = a; best = p.id; }
    }
    return best;
  }
  private point(id: string): void {
    if (id === this.hover) return;
    this.hover = id;
    for (const [key, tag] of this.tags) tag.classList.toggle('hover', key === id);
    this.canvas.classList.toggle('over', !!id);
    this.wake();
  }

  stale(): void { this.dirty = true; this.wake(); }
  wake(): void { if (!this.running && this.seen && !document.hidden && this.gl && this.model) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); } }

  private frame(now: number): void {
    this.running = false;
    if (!this.seen || document.hidden || !this.gl || !this.root.isConnected) return;
    const ease = this.calm.matches ? 1 : 1 - Math.exp(-Math.min(.1, (now - this.last) / 1000) * 6);
    let busy = false;
    const go = (from: number, to: number, end = .001) => { if (Math.abs(to - from) < end) return to; busy = true; return from + (to - from) * ease; };
    this.yaw = go(this.yaw, this.to.yaw); this.pitch = go(this.pitch, this.to.pitch); this.zoom = go(this.zoom, this.to.zoom);
    const grown = go(this.grown, 1, .004);
    if (grown !== this.grown) { this.grown = grown; this.dirty = true; }
    for (const p of this.model.pins) { const was = this.lift.get(p.id) ?? 0, is = go(was, this.hover === p.id ? 1 : 0, .02); if (was !== is) { this.lift.set(p.id, is); this.dirty = true; } }
    const width = this.canvas.clientWidth, tall = this.canvas.clientHeight, ratio = Math.min(devicePixelRatio, width < 600 ? 1.5 : 2);
    if (!width || !tall) return;
    if (this.canvas.width !== Math.round(width * ratio) || this.canvas.height !== Math.round(tall * ratio)) { this.canvas.width = Math.round(width * ratio); this.canvas.height = Math.round(tall * ratio); }
    if (this.dirty) { const m = new Mesh(), glass = new Mesh(); this.model.build(m, id => this.grown * (1 + (this.lift.get(id) ?? 0) * .07), glass); this.gl.upload(0, m); this.gl.upload(2, glass); this.dirty = false; }
    // A wide model gives its half width, and the camera steps back until that fits.
    const near = this.model.size * 3.35, away = this.zoom * (this.model.half ? Math.max(near, this.model.half * 1.15 / (Math.tan(FOV / 2) * width / tall)) : near / Math.min(1, width / tall / 1.5)), aim = this.model.aim;
    this.eye = [Math.cos(this.pitch) * Math.sin(this.yaw) * away, aim + Math.sin(this.pitch) * away, Math.cos(this.pitch) * Math.cos(this.yaw) * away];
    const view = multiply(perspective(FOV, width / tall, 1, 90), lookAt(this.eye, [0, aim, 0]));
    this.gl.draw(view, document.body.classList.contains('dark') ? DUSK : LIGHT);
    this.label(view, width, tall);
    if (busy || this.drag) { this.last = now; this.running = true; requestAnimationFrame(t => this.frame(t)); }
  }

  private label(view: Mat, width: number, tall: number): void {
    // Read every width first: mixing reads and writes would force a layout per label.
    const wide = this.model.pins.map(p => this.tags.get(p.id)!.offsetWidth / 2);
    this.model.pins.forEach((p, n) => {
      const tag = this.tags.get(p.id)!, [x, y, w] = screen(view, p.tag ?? [p.at[0], p.at[1] + p.tall * this.grown + .16, p.at[2]], width, tall);
      tag.style.transform = `translate(${clamp(x, wide[n] + 4, width - wide[n] - 4).toFixed(1)}px,${Math.max(p.show || this.hover === p.id ? 60 : 34, y).toFixed(1)}px) translate(-50%,-100%)`;
      tag.style.zIndex = String(Math.round(1000 - w * 10));
    });
  }
}
