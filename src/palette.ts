// The dashboard's colours. Each palette fills six tile colours plus one for charts on plain tiles (pop) and one for dark tiles (glow).
export type Palette = { id: string; name: string; a: string; b: string; c: string; d: string; e: string; f: string; pop: string; glow: string };
const make = (id: string, name: string, hex: string): Palette => { const [a, b, c, d, e, f, pop, glow] = hex.split(' ').map(x => '#' + x); return { id, name, a, b, c, d, e, f, pop, glow }; };
export const palettes = [
  make('forest', 'Forest', 'CBFF4D 1F9D55 F3EEDC BDEBCB 3A5A3F 14241A 1F9D55 CBFF4D'),
  make('citrus', 'Citrus Night', 'D4FF5A F2793A FBE78A 93B4FB 9C8CF7 2A2150 6A4FE0 D4FF5A'),
  make('cobalt', 'Cobalt', '0A64F5 6FA2FF C9DAFA A9C4FF 3D3DF5 0B1B3F 0A64F5 6FA2FF'),
  make('sorbet', 'Sorbet', 'FF7A6B FFC2D1 FFF07A A8F0D1 C9B6FF 2B1E3A FF7A6B FFC2D1'),
  make('ember', 'Mono Ember', 'FF5A1F E9DFCF D9CBB4 A3A39E 3A3A3A 141414 FF5A1F FF5A1F'),
];
const modes = { light: { n: '#ffffff', k: '#161616', ground: '#d5d8df' }, dark: { n: '#1a1a1a', k: '#242424', ground: '#0b0b0c' } };
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const mix = (from: string, to: string, t: number) => { const a = rgb(from), b = rgb(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const light = (hex: string) => { const [r, g, b] = rgb(hex).map(v => { const x = v / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a: string, b: string) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** Black or white, whichever reads better on this colour. */
const inkOn = (fill: string) => contrast('#141414', fill) >= contrast('#f7f7f5', fill) ? '#141414' : '#f7f7f5';
/** The softest version of a colour that still reads as small text. */
function readable(fill: string, ink: string, from: number, need = 4.5): string { for (let t = from; t < 1; t += .05) { const c = mix(fill, ink, t); if (contrast(c, fill) >= need) return c; } return ink; }

/** Every colour the tiles use, by name. `slot`, `slot-ink` and `slot-mut` for each tile colour, `slot-chart` for its data. */
export function colours(p: Palette, dark: boolean): Record<string, string> {
  const m = modes[dark ? 'dark' : 'light'], fills = { a: p.a, b: p.b, c: p.c, d: p.d, e: p.e, f: p.f, n: m.n, k: m.k }, out: Record<string, string> = { ground: m.ground };
  for (const [slot, fill] of Object.entries(fills)) {
    const ink = inkOn(fill), accent = slot === 'n' ? p.pop : slot === 'f' || slot === 'k' ? p.glow : ink;
    out[slot] = fill; out[slot + '-ink'] = ink; out[slot + '-mut'] = readable(fill, ink, .55);
    // Charts need three to one against their tile.
    out[slot + '-chart'] = [0, .2, .4, .6, .8, 1].map(t => mix(accent, ink, t)).find(c => contrast(c, fill) >= 3) ?? ink;
  }
  return out;
}

// The soft colour each palette gives to pages and skies.
const tints: Record<string, string> = { forest: '#bdebcb', citrus: '#fbe78a', cobalt: '#a9c4ff', sorbet: '#ffc2d1', ember: '#e3cfae' };
/** The colours of everything outside the tiles: pages, menus, buttons, fields and skies. */
export function shell(p: Palette, dark: boolean): Record<string, string> {
  const tint = tints[p.id], bg = dark ? mix('#111315', p.f, .55) : mix('#ffffff', tint, .2), ink = dark ? '#f1f4f5' : '#14181b', btn = dark ? p.glow : p.f;
  const card = dark ? mix(bg, ink, .06) : mix('#ffffff', tint, .05);
  return { bg, ink, card, sunk: mix(bg, ink, dark ? .08 : .05), line: mix(bg, ink, .13), strong: mix(bg, ink, .3), edge: mix(bg, ink, .11), page: mix(bg, ink, dark ? .1 : .04), muted: readable(mix(bg, ink, .08), ink, .55), btn, 'btn-ink': inkOn(btn),
    'sky-top': dark ? mix('#1a2138', p.f, .65) : mix('#c9dcea', tint, .7), 'sky-low': dark ? mix('#39415f', p.f, .55) : mix('#f4f6f5', tint, .25) };
}
/** Tints the sky over the day clock: pale colours by day, the deep one by night. */
export function skyTint(hex: string): string { const day = Math.min(1, Math.max(0, (light(hex) - .1) / .4)); return mix(hex, mix(chosen.f, tints[chosen.id], day), .5); }

const KEY = 'lifeos.palette';
let chosen = palettes[0];
try { chosen = palettes.find(p => p.id === localStorage.getItem(KEY)) ?? chosen; } catch { /* Forest it is. */ }
/** Colours the whole app for the theme that is on. */
export function applyPalette(): void {
  const dark = document.body.classList.contains('dark'), outside = shell(chosen, dark), tiles = { ...colours(chosen, dark), ground: dark ? mix(outside.bg, '#000000', .35) : mix(outside.bg, outside.ink, .1) };
  for (const [k, c] of Object.entries(tiles)) document.documentElement.style.setProperty('--b-' + k, c);
  for (const [k, c] of Object.entries(outside)) document.body.style.setProperty('--' + k, c);
}
export function nextPalette(): void { chosen = palettes[(palettes.indexOf(chosen) + 1) % palettes.length]; try { localStorage.setItem(KEY, chosen.id); } catch { /* Lasts for this visit. */ } applyPalette(); }
