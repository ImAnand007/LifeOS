import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem: () => {} };
const { palettes, colours, contrast, shell } = await import('../public/palette.js');
test('text and charts stay readable on every tile, in every palette and both themes', () => {
  assert.equal(palettes.length, 5);
  for (const p of palettes) for (const dark of [false, true]) {
    const c = colours(p, dark);
    for (const s of 'abcdefnk') {
      const where = `${p.id} ${s} ${dark ? 'dark' : 'light'}`;
      assert.ok(Object.values(c).every(x => /^#[0-9a-f]{6}$/i.test(x)), where);
      assert.ok(contrast(c[s], c[s + '-ink']) >= 4.5, `${where} text ${contrast(c[s], c[s + '-ink'])}`);
      assert.ok(contrast(c[s], c[s + '-mut']) >= 4.5, `${where} small text`);
      assert.ok(contrast(c[s], c[s + '-chart']) >= 3, `${where} chart`);
    }
  }
});
test('pages, menus and buttons stay readable in every palette and both themes', () => {
  for (const p of palettes) for (const dark of [false, true]) {
    const c = shell(p, dark), where = `${p.id} ${dark ? 'dark' : 'light'}`;
    for (const under of ['bg', 'card', 'sunk', 'page', 'sky-top', 'sky-low']) assert.ok(contrast(c.ink, c[under]) >= 4.5, `${where} text on ${under}`);
    for (const under of ['bg', 'card', 'sunk']) assert.ok(contrast(c.muted, c[under]) >= 4.5, `${where} small text on ${under} ${contrast(c.muted, c[under])}`);
    assert.ok(contrast(c.btn, c['btn-ink']) >= 4.5, `${where} button`);
    assert.ok(contrast(c.btn, c.bg) >= 3, `${where} button edge`);
  }
});
