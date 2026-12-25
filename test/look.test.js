// Themes, cards and wording: readable in light and dark, complete in every language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme } from '../src/theme.js';
import { cardFace, initials, inkOn, lifeSpan } from '../src/renderers/card.js';
import { opsToSVG } from '../src/ops.js';
import { LOCALES, resolveStrings } from '../src/strings.js';

const lum = (hex) => { const v = parseInt(hex.slice(1), 16), c = [v >> 16, (v >> 8) & 255, v & 255].map(x => { const s = x / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const shape = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])) : typeof o);

for (const name of ['names', 'genealogy', 'estate']) for (const mode of ['light', 'dark']) {
  test(`${name}, ${mode}: text reaches 4.5:1 and signs 3:1`, () => {
    const t = resolveTheme(name, mode), c = t.card;
    const text = [['label', t.nodeLabel, t.nodeFill], ['second line', t.nodeSubLabel, t.nodeFill], ['on paper', t.nodeLabel, t.background], ['second line on paper', t.nodeSubLabel, t.background],
      ['centre', t.centerInk, t.centerFill], ['centre, second line', t.centerSub, t.centerFill], ['main card', c.mainInk, c.mainFill], ['main card, second line', c.mainMuted, c.mainFill],
      ['hero', c.heroInk, c.heroFill], ['hero, second line', c.heroMuted, c.heroFill], ['charge', t.danger, t.nodeFill], ['spelling', t.chipInk, t.chipFill],
      ...Object.entries(t.edgeFamilies).filter(([f]) => /^F[1-8]$/.test(f)).map(([f, e]) => [`name of sector ${f}`, e.stroke, t.background])];
    for (const [what, a, b] of text) assert.ok(contrast(a, b) >= 4.5, `${what}: ${contrast(a, b).toFixed(2)}`);
    const signs = [...Object.entries(t.genderColors), ...Object.entries(t.typeColors), ...Object.entries(t.edgeFamilies).filter(([f]) => /^F[1-8]$/.test(f)).map(([f, e]) => [f, e.stroke]), ['focus', t.focusRing], ['path', t.path]];
    for (const [what, a] of signs) for (const b of [t.nodeFill, t.background]) assert.ok(contrast(a, b) >= 3, `${what}: ${contrast(a, b).toFixed(2)}`);
  });
}

test('light and dark have the same tokens', () => {
  for (const name of ['names', 'genealogy', 'estate']) assert.deepEqual(shape(resolveTheme(name, 'light')), shape(resolveTheme(name, 'dark')));
});

test('themes from 0.2 still resolve, and a single object can extend one', () => {
  assert.equal(resolveTheme('editorialLight').background, '#fbfaf8');
  assert.equal(resolveTheme(undefined).centerGlow, '#02b9b9');
  assert.equal(resolveTheme({ centerGlow: '#ff0000' }).centerGlow, '#ff0000');         // on the dark base, as before
  assert.equal(resolveTheme({ base: 'names', accent: '#123456' }, 'light').accent, '#123456');
});

test('every language has every text, with the same parameters', () => {
  for (const [lang, s] of Object.entries(LOCALES)) {
    assert.deepEqual(Object.keys(s).sort(), Object.keys(LOCALES.en).sort(), lang);
    for (const k of Object.keys(s)) {
      assert.equal(typeof s[k], typeof LOCALES.en[k], `${lang}.${k}`);
      if (typeof s[k] === 'function') { const out = s[k](3, 'Ana'); assert.equal(typeof out, 'string'); assert.ok(!/undefined|NaN/.test(out), `${lang}.${k}: ${out}`); }
    }
  }
  assert.equal(resolveStrings('hr-HR').zoomIn, LOCALES.hr.zoomIn);
  assert.equal(resolveStrings('xx').zoomIn, LOCALES.en.zoomIn);
  assert.equal(resolveStrings('hr', { fit: 'Sve' }).fit, 'Sve');
});

const env = (edge) => ({ theme: resolveTheme('genealogy'), measure: (t, f) => t.length * parseFloat(/([\d.]+)px/.exec(f)[1]) * 0.55, edge });
const texts = (face) => face.ops.filter(o => o.k === 'text');

test('a person card: name, years, and a sign whose shape says the sex', () => {
  const card = { variant: 'compact', role: 'kin', w: 148, h: 58 };
  const m = cardFace({ id: 'a', label: 'Ante Zorić', gender: 'M', birth: 1868, death: 1941 }, card, env());
  assert.deepEqual(texts(m).map(o => o.t), ['Ante Zorić', '1868–1941']);
  const sign = (g) => { const b = cardFace({ id: 'a', label: 'A', gender: g }, card, env()).ops.filter(o => o.k === 'box').at(-1); return [b.r === b.w / 2, b.lw > 0]; };
  assert.deepEqual(['M', 'F', 'U'].map(sign), [[false, false], [true, false], [true, true]]);
});

test('text shrinks a little before it is cut; a cut text is reported', () => {
  const card = { variant: 'compact', role: 'kin', w: 148, h: 58 }, face = (label) => cardFace({ id: 'a', label }, card, env());
  assert.equal(texts(face('Ana'))[0].size, 12.5);
  const long = face('Bartholomeus-X Konstantinopoulos');
  assert.ok(texts(long)[0].size < 12.5 && !long.cut);
  assert.ok(face('Llanfairpwllgwyngyllgogerychwyrndrobwll').cut);
});

test('from far away a name gets smaller letters before it is cut', () => {
  const far = (label) => cardFace({ id: 'a', label }, { variant: 'tall', role: 'kin', w: 86, h: 84 }, env()).far.filter(o => o.k === 'text');
  assert.deepEqual(far('Ante Zorić').map(o => [o.t, o.size]), [['Ante', 22], ['Zorić', 22]]);
  assert.deepEqual(far('Antonija Karlić').map(o => o.t), ['Antonija', 'Karlić']);
  assert.ok(far('Antonija Karlić')[0].size >= 16);
  assert.ok(far('Konstantinopoulos').some(o => o.t.endsWith('…')));
});

test('in a narrow row the icon gives way before the name is cut', () => {
  const card = { variant: 'line', role: 'holds', tie: 'holds', links: [{ label: '1/4' }], w: 156, h: 36 }, row = (label) => cardFace({ id: 'a', type: 'person', label }, card, { ...env(), theme: resolveTheme('estate') });
  const icons = (f) => f.ops.filter(o => o.k === 'path').length;
  assert.equal(icons(row('Ana Kos')), 1);
  assert.equal(icons(row('Marija Horvatić')), 0);
  assert.ok(!row('Marija Horvatić').cut);
});

test('a name with more to say about it than fits in one row gets two; a share stays beside the name', () => {
  const row = (label, w, link) => cardFace({ id: 'a', type: 'person', label }, { variant: 'line', role: /\//.test(link.label) ? 'holds' : 'lead', tie: /\//.test(link.label) ? 'holds' : 'heir', links: [link], w, h: 36 }, { ...env(), theme: resolveTheme('estate') });
  const heir = { type: 'heir', label: 'possible heir' }, one = texts(row('Ana Kos', 300, heir)), two = texts(row('Marija Horvatić-Perković', 210, heir));
  assert.deepEqual(two.map(o => o.t), ['Marija Horvatić-Perković', 'possible heir']); assert.ok(two[1].y > two[0].y + 8, 'one below the other');
  assert.ok(Math.abs(one.find(o => o.t === 'Ana Kos').y - one.find(o => o.t === 'possible heir').y) < 2, 'in one row where there is room');
  const share = texts(row('Marija Horvatić', 156, { type: 'owns', label: '1/4' }));
  assert.ok(share.some(o => o.t === '1/4') && Math.abs(share[0].y - share[share.length - 1].y) < 3);
});

test('small helpers: life span, initials, ink on a fill', () => {
  assert.deepEqual([{ birth: 1868, death: 1941 }, { birth: 1950 }, { death: 1941 }, { years: 'oko 1800' }, {}].map(lifeSpan), ['1868–1941', '* 1950', '† 1941', 'oko 1800', '']);
  assert.deepEqual(['Ante Zorić', 'Šime', 'Carlos Zorić Vidal', 'de la Cruz', '浩', ''].map(initials), ['AZ', 'Š', 'CV', 'C', '浩', '?']);
  assert.deepEqual(['#ffffff', '#032b5e'].map(inkOn), ['#10141c', '#ffffff']);
});

test('SVG output escapes names', () => {
  const s = opsToSVG(cardFace({ id: 'a', label: '<b>&"x"' }, { variant: 'compact', role: 'kin', w: 148, h: 58 }, env()).ops);
  assert.ok(!s.includes('<b>') && s.includes('&lt;b&gt;&amp;'));
});
