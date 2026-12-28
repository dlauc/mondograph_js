// What readers and pages really do: turn the phone, press twice, load other data, bring their own layouts, use keys only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeElement, installFakeDom, makeContainer } from './helpers/fakedom.js';
import { arrowMoves } from '../src/arrows.js';
import { gapBetween } from '../src/shapes.js';
import { hullPolygon, outlineCircles, inside } from '../src/hulls.js';
import { readFileSync } from 'node:fs';
import { adapt } from '../examples/family/adapt.js';
import { picture, arrangement } from '../examples/names/picture.js';
import * as register from '../examples/estate/data.js';
import { people } from '../examples/genealogy/data.js';

installFakeDom();
let frames = [], now = 0, windowResized = [], coarse = false;
globalThis.requestAnimationFrame = (fn) => frames.push(fn);
globalThis.cancelAnimationFrame = () => { frames = []; };
globalThis.window.addEventListener = (t, fn) => { if (t === 'resize') windowResized.push(fn); };
globalThis.window.removeEventListener = (t, fn) => { windowResized = windowResized.filter(f => f !== fn); };
globalThis.window.matchMedia = (q) => ({ matches: /coarse/.test(q) && coarse, addEventListener() {}, removeEventListener() {} });
const { MondoGraph, registerLayout, layouts, fromFamilyChart } = await import('../src/index.js');

function rest() { for (let n = 0; frames.length && n < 3000; n++) frames.shift()(now += 16.7); }
function size(el, W, H) { for (const e of [el, el.querySelector('canvas')].filter(Boolean)) { e.offsetWidth = W; e.offsetHeight = H; } }
function make(opts, W = 1200, H = 800) {
  frames = [];
  const el = makeContainer(), create = document.createElement;
  size(el, W, H);
  document.createElement = (t) => Object.assign(create(t), t === 'canvas' ? { offsetWidth: W, offsetHeight: H } : {});
  const g = new MondoGraph({ container: el, ...opts });
  document.createElement = create;
  return { g, el, live: () => el.querySelectorAll('div').find(d => d.getAttribute('aria-live')).textContent };
}
/** As a ResizeObserver reports it; `withWindow`: because the window changed. */
function resize(g, el, W, H, withWindow) { if (withWindow) windowResized.forEach(f => f()); size(el, W, H); g.renderer._resize(); }
const tick = (ms) => new Promise(r => setTimeout(r, ms));
const ids = (g) => g.getScene().nodes.map(n => n.id);
const near = (a, b, e = 0.5, say) => assert.ok(Math.abs(a - b) <= e, `${say ?? ''} ${a} ≈ ${b}`);
const press = (id, key) => { const b = document.activeElement; b.dispatch('keydown', { key }); return b.dataset.id === id; };

const STAR = { nodes: Array.from({ length: 13 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), edges: Array.from({ length: 12 }, (_, i) => ({ id: `e${i + 1}`, from: 'n0', to: `n${i + 1}`, family: `F${2 + (i % 3)}` })) };
const parent = (a, b) => ({ from: a, to: b, type: 'parent' });
const LINE = {
  nodes: ['me', 'f', 'm', 'ff', 'fm', 'mf', 'mm', 'fff', 'ffm', 'mff', 'mfm'].map(id => ({ id, label: `Person ${id}`, gender: /f$/.test(id) ? 'M' : 'F' })),
  edges: [['f', 'me'], ['m', 'me'], ['ff', 'f'], ['fm', 'f'], ['mf', 'm'], ['mm', 'm'], ['fff', 'ff'], ['ffm', 'ff'], ['mff', 'mf'], ['mfm', 'mf']].map(([a, b]) => parent(a, b)),
};

// ── The buttons and what they cover ────────────────────────────────────────

const PARCEL = {
  nodes: [{ id: 'p', type: 'parcel', label: '1204/3', sub: 'Primjerovo · 1.840 m²' }, { id: 'b', type: 'bank', label: 'Primjer Banka d.d.' },
    ...Array.from({ length: 8 }, (_, i) => ({ id: `o${i}`, type: 'person', label: `Ana Perković ${i}` }))],
  edges: [...Array.from({ length: 8 }, (_, i) => ({ from: `o${i}`, to: 'p', type: 'owns', label: '1/8' })), { from: 'b', to: 'p', type: 'mortgage', label: 'Hipoteka 85.000 €' }],
};
/** What is cut at the edge, and what lies under the buttons, in the present view. */
function hidden(g, W, H) {
  const v = g.view, c = g._controls.box(W, H), cut = [], under = [];
  for (const [id, s] of g._shapes()) {
    const p = g.positionOf(id), x = p.x * v.scale + v.panX, y = (p.y + s.dy) * v.scale + v.panY, w = s.hw * v.scale, h = s.hh * v.scale;
    if (x - w < -1 || x + w > W + 1 || y - h < -1 || y + h > H + 1) cut.push(id);
    if (x + w > c.x0 && x - w < c.x1 && y + h > c.y0 && y - h < c.y1) under.push(id);
  }
  return { cut, under };
}
const flat = (el) => /mg-row/.test(el.querySelector('.mg-controls').className);

test('the buttons take their room from the longer side of the window', () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'sectors', controls: { back: true } }, 390, 640);
    g.setData(STAR, 'n0');
    assert.ok(flat(el), 'flat on a tall narrow screen');
    for (const [W, H, row] of [[390, 420, false], [844, 330, false], [667, 260, false], [844, 240, true], [1200, 800, false], [320, 568, true]]) {
      resize(g, el, W, H, true);
      assert.equal(flat(el), row, `${W}×${H}`);
    }
  } finally { coarse = false; }
});

test('on a phone held sideways every owner is in view, and none under the buttons', () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'ownership', theme: 'estate', controls: { back: true } }, 844, 330);
    g.setData(PARCEL, 'p');
    for (const [W, H] of [[844, 330], [932, 320], [780, 290], [743, 289], [743, 275], [667, 320], [640, 320], [600, 300]]) {
      resize(g, el, W, H, true); rest();
      assert.deepEqual(hidden(g, W, H), { cut: [], under: [] }, `${W}×${H}`);
    }
  } finally { coarse = false; }
});

test('where it does not all fit, no share stays under the buttons however far the reader scrolls', () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'ownership', theme: 'estate', controls: { back: true } }, 390, 320);
    g.setData(PARCEL, 'p');
    for (const [W, H] of [[390, 320], [360, 330], [320, 330], [430, 310]]) {
      resize(g, el, W, H, true); rest();
      assert.ok(hidden(g, W, H).cut.length, `${W}×${H}: there is more to see`);
      for (let i = 0; i < 14; i++) { assert.deepEqual(hidden(g, W, H).under, [], `${W}×${H}, step ${i}`); g.panBy(0, -30); }
    }
  } finally { coarse = false; }
});

test('the fit button frees what is left under the buttons', () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'sectors', controls: true }, 390, 640), fit = el.querySelectorAll('button').find(b => b.getAttribute('aria-label') === 'Fit to view');
    g.setData(STAR, 'n0');
    let met = 0;
    for (let W = 240; W <= 480; W += 20) for (let H = 260; H <= 520; H += 20) {
      resize(g, el, W, H, true); rest();
      const at = hidden(g, W, H);
      if (at.cut.length || !at.under.length) continue;
      met++; fit.dispatch('click'); rest();
      assert.deepEqual(hidden(g, W, H), { cut: [], under: [] }, `${W}×${H}`);
      fit.dispatch('click'); rest();
    }
    assert.ok(met, 'some window where everything fits only with a name under the buttons');
  } finally { coarse = false; }
});

test('the buttons stay as they are while a phone’s address bar comes and goes', () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'sectors', controls: { back: true } }, 390, 556);
    g.setData(STAR, 'n0');
    assert.ok(flat(el));
    for (const H of [500, 556, 500]) { g._resizedAt = 0; resize(g, el, 390, H, true); assert.ok(flat(el), `${H} px high`); }      // 1.35 × 390 = 526
    g._resizedAt = 0; resize(g, el, 390, 400, true);
    assert.ok(!flat(el), 'a keyboard or a turn is another matter');
  } finally { coarse = false; }
});

test('in full screen the view keeps clear of the buttons where they stand, beside a phone’s notch', () => {
  const style = globalThis.getComputedStyle, root = document.documentElement = new FakeElement('html');
  Object.assign(document, { addEventListener() {}, removeEventListener() {} });
  globalThis.getComputedStyle = (el) => ({ ...style(el), ...(/mg-controls/.test(el.className) ? { right: '59px', bottom: '33px' } : {}) });
  try {
    const { g, el } = make({ layout: 'ownership', theme: 'estate', controls: { back: true } }, 844, 330);
    g.setData(PARCEL, 'p');
    const before = g._controls.box(844, 330);
    size(el, 844, 390); g.toggleFullscreen(); rest();
    const at = g._controls.box(844, 390);
    assert.equal(before.x0 - at.x0, 59 - 12); assert.equal(at.h - (before.h), 33 - 12);
    assert.deepEqual(hidden(g, 844, 390), { cut: [], under: [] });
  } finally { globalThis.getComputedStyle = style; delete document.documentElement; assert.ok(root); }
});

test('a low window starts with the person in the middle and those around them, not with one row at its edge', () => {
  const G = { nodes: ['me', 'f', 'm', 'ff', 'fm', 'mf', 'mm'].map(id => ({ id, label: `Person ${id}`, gender: /f$/.test(id) ? 'M' : 'F', birth: 1900 })), edges: [['f', 'me'], ['m', 'me'], ['ff', 'f'], ['fm', 'f'], ['mf', 'm'], ['mm', 'm']].map(([a, b]) => parent(a, b)) };
  for (const touch of [true, false]) for (const [W, H] of [[480, 270], [667, 260], [568, 260], [743, 300], [844, 280]]) for (const position of ['bottom-right', 'top-right', 'top-left', 'bottom-left']) {
    coarse = touch;
    try {
      const { g } = make({ layout: 'family', theme: 'genealogy', controls: { back: true, position } }, W, H);
      g.setData(G, 'me'); rest();
      const v = g.view, seen = ids(g).filter((id) => { const p = g.positionOf(id), x = p.x * v.scale + v.panX, y = p.y * v.scale + v.panY; return x > 0 && x < W && y > 0 && y < H; });
      assert.ok(seen.includes('me') && seen.length >= 4, `${W}×${H} ${position}${touch ? ', touch' : ''}: ${seen}`);
    } finally { coarse = false; }
  }
});

test('a window of medium height starts with most of a family of three generations, not with a strip of it', () => {
  const kin = { nodes: ['me', 'f', 'm', 'ff', 'fm', 'mf', 'mm', 'w', 'b', 's', 'c1', 'c2', 'u'].map(id => ({ id, label: `Person ${id}` })), edges: [['f', 'me'], ['m', 'me'], ['f', 'b'], ['m', 'b'], ['f', 's'], ['m', 's'], ['ff', 'f'], ['fm', 'f'], ['mf', 'm'], ['mm', 'm'], ['ff', 'u'], ['fm', 'u'], ['me', 'c1'], ['w', 'c1'], ['me', 'c2'], ['w', 'c2']].map(([a, b]) => parent(a, b)).concat({ from: 'me', to: 'w', type: 'partner' }) };
  for (const touch of [true, false]) {
    coarse = touch;
    try {
      for (const [W, H] of [[640, 420], [700, 430], [743, 420], [743, 440]]) {
        const { g } = make({ layout: 'family', theme: 'genealogy' }, W, H); g.setData(kin, 'me'); rest();
        const all = ids(g), v = g.view, half = all.filter((id) => { const p = g.positionOf(id), x = p.x * v.scale + v.panX, y = p.y * v.scale + v.panY; return x > 0 && x < W && y > 0 && y < H; });
        assert.ok(half.length >= all.length * 0.7, `${W}×${H}, ${touch ? 'touch' : 'mouse'}: ${half.length} of ${all.length}`);
      }
    } finally { coarse = false; }
  }
});

test('a family tree and a parcel are not moved aside for the buttons: they stand in the middle of the window, or of the room beside the buttons', () => {
  const tree = fromFamilyChart(people), owners = (n) => ({ nodes: PARCEL.nodes.slice(0, 1).concat(Array.from({ length: n }, (_, i) => ({ id: `o${i}`, type: 'person', label: `Owner ${i}` }))), edges: Array.from({ length: n }, (_, i) => ({ from: `o${i}`, to: 'p', type: 'owns', label: `1/${n}` })) });
  let covered = 0;
  for (const [W, H] of [[390, 500], [700, 700], [844, 321]]) {
    coarse = W < 560 || H < 460;
    try {
      for (const [layout, theme, data, id] of [...people.map((p) => ['family', 'genealogy', tree, String(p.id)]), ...[4, 6, 9].map((n) => ['ownership', 'estate', owners(n), 'p'])]) {
        const { g } = make({ layout, theme, data, centerId: id, controls: { back: true } }, W, H), v = g.renderer.viewTarget, c = g._controls.box(W, H), b = g._bounds(), p = W < 560 || H < 460 ? 10 : 18;
        const [x0, x1] = [b.x0, b.x1].map((x) => x * v.scale + v.panX), [y0, y1] = [b.y0, b.y1].map((y) => y * v.scale + v.panY), mid = (a, z, ...of) => of.some((q) => Math.abs((a + z) / 2 - q) < 1);
        if (x0 > p - 1 && x1 < W - p + 1 && y0 > p - 1 && y1 < H - p + 1) {
          assert.ok(mid(x0, x1, W / 2, (W - c.w + p) / 2) && mid(y0, y1, H / 2, (H - c.h + p) / 2), `${id} ${W}x${H}: ${[x0, x1, y0, y1].map(Math.round)}`);
          if (hidden(g, W, H).under.length) covered++;
        }
        g.destroy();
      }
    } finally { coarse = false; }
  }
  assert.ok(covered, 'some have a card under the buttons');
});

test('the fit button shows everything first, wherever the buttons stand, and the starting view when pressed again', () => {
  const chain = { nodes: Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, label: `Name ${i}` })), edges: Array.from({ length: 11 }, (_, i) => ({ from: `c${i}`, to: `c${i + 1}`, family: 'F8' })) };
  try {
    for (coarse of [true, false]) for (const position of ['bottom-right', 'top-right', 'top-left']) for (const [W, H] of [[440, 250], [440, 210], [600, 300], [900, 500]]) {
      const { g, el } = make({ layout: 'layered', theme: 'names', layoutOptions: { direction: 'LR' }, controls: { back: true, position } }, W, H), fit = el.querySelectorAll('button').find(b => b.getAttribute('aria-label') === 'Fit to view');
      g.setData(chain, 'c0'); rest();
      const start = g.view;
      g.panBy(-90, 20);
      fit.dispatch('click'); rest();
      assert.deepEqual(hidden(g, W, H).cut, [], `${position} ${W}×${H}`);
      fit.dispatch('click'); rest();
      assert.deepEqual(g.view, start, `${position} ${W}×${H}`);
    }
  } finally { coarse = false; }
});

test('the picture cannot be pushed out of sight, not even into its empty corners', () => {
  for (const [layout, theme, data, id] of [['family', 'genealogy', LINE, 'me'], ['sectors', 'names', STAR, 'n0'], ['ownership', 'estate', PARCEL, 'p']]) for (const [W, H] of [[320, 568], [390, 664], [844, 390], [1200, 800]]) for (let a = 0; a < 16; a++) {
    const { g } = make({ layout, theme }, W, H);
    g.setData(data, id); rest();
    for (let i = 0; i < 80; i++) g.panBy(Math.cos(a * Math.PI / 8) * 40, Math.sin(a * Math.PI / 8) * 40);
    const v = g.view, some = [...g._shapes()].some(([k, s]) => {
      const p = g.positionOf(k), x = p.x * v.scale + v.panX, y = (p.y + s.dy) * v.scale + v.panY, w = s.hw * v.scale, h = s.hh * v.scale;
      return Math.min(x + w, W) - Math.max(x - w, 0) >= Math.min(20, w) && Math.min(y + h, H) - Math.max(y - h, 0) >= Math.min(14, h);
    });
    assert.ok(some, `${layout} ${W}×${H}, direction ${a}`);
  }
});

test('zoomed in, or where nodes stand far apart, the empty space between them can be crossed', () => {
  const far = { nodes: [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 3000, y: 1800 }], edges: [{ from: 'a', to: 'b' }] };
  const { g } = make({ layout: (gr) => new Map(gr.nodes.map(n => [n.id, { x: n.x, y: n.y }])), fit: true }, 390, 664);
  g.setData(far, 'a'); rest(); g.zoomTo(1);
  const reach = (id) => {
    for (let i = 0; i < 900; i++) { const p = g.positionOf(id), s = g.toScreen(p.x, p.y), dx = 195 - s.x, dy = 332 - s.y, d = Math.hypot(dx, dy); if (d < 13) return true; g.panBy(dx / d * 12, dy / d * 12); }
    return false;
  };
  assert.ok(reach('a') && reach('b') && reach('a'));
  g.setLayout('family'); g.setData(LINE, 'me'); rest(); g.zoomTo(3);
  for (const id of ids(g)) assert.ok(reach(id) && reach('me'), id);
});

// ── Branches ───────────────────────────────────────────────────────────────

test('a branch that opens comes clear of the buttons, and the whole picture stays in view if it can', () => {
  const REGISTER = { nodes: [...register.parcels.map(p => ({ id: p.id, type: 'parcel', label: p.number, sub: p.place })), ...register.owners.map(o => ({ id: o.id, type: o.type, label: o.name })), ...register.banks.map(b => ({ id: b.id, type: 'bank', label: b.name }))],
    edges: [...register.shares.map(([o, p, s]) => ({ from: o, to: p, type: 'owns', label: s })), ...register.charges.map(([b, p, sum]) => ({ from: b, to: p, type: 'mortgage', label: `${sum} €` }))] };
  coarse = true;
  try {
    for (const [layout, theme, data, id] of [['family', 'genealogy', LINE, 'me'], ['ownership', 'estate', REGISTER, register.CENTRE]]) for (const [W, H] of [[390, 640], [844, 330], [776, 338], [740, 304], [390, 420], [667, 300], [1200, 800]]) {
      const { g } = make({ layout, theme, controls: { back: true } }, W, H);
      g.setData(data, id); rest();
      for (const s of g.getScene().nodes.filter(n => n.toggle && n.toggle !== 'also' && !n.open)) {
        const had = new Set(ids(g));
        g.toggleBranch(s.id); rest();
        const fresh = ids(g).filter(id => !had.has(id)), { cut, under } = hidden(g, W, H);
        assert.ok(fresh.length, s.id); assert.deepEqual(fresh.filter(id => cut.includes(id) || under.includes(id)), [], `${W}×${H} ${s.id}`);
        const view = g.view;
        if (!cut.length) { g._relayout({ announce: false }); rest(); assert.deepEqual(hidden(g, W, H).cut, [], `${W}×${H}: and stays so when the content is laid out again`); }
        assert.ok(view.scale > 0.6);
        g.toggleBranch(s.id); rest(); g.fitView({ animate: false });
      }
    }
  } finally { coarse = false; }
});

test('a branch the reader opened stays open when the phone is turned, and no other one changes', () => {
  const { g, el } = make({ layout: 'family', theme: 'genealogy' }, 390, 844);
  g.setData(LINE, 'me');
  const toggle = g.getScene().nodes.find(n => n.id === 'parents:ff');
  assert.ok(toggle && !toggle.open && !ids(g).includes('fff'));
  g.toggleBranch('parents:ff');
  assert.ok(ids(g).includes('fff') && !ids(g).includes('mff'));
  for (const [W, H] of [[844, 390], [390, 844], [1200, 800], [390, 844]]) { resize(g, el, W, H, true); assert.ok(ids(g).includes('fff'), `${W}×${H}`); }
  g.toggleBranch('parents:ff');
  for (const [W, H] of [[1200, 800], [390, 844]]) { resize(g, el, W, H, true); assert.ok(!ids(g).includes('fff'), `closed by the reader, ${W}×${H}`); }
});

test('what was opened in one family does not open the family of another one with the same ids', () => {
  const { g } = make({ layout: 'family', theme: 'genealogy' }, 390, 844);
  g.setData(LINE, 'me'); g.toggleBranch('parents:ff');
  g.setData({ nodes: LINE.nodes.map(n => ({ ...n, popularity: 1 })), edges: LINE.edges }, 'me');
  assert.ok(ids(g).includes('fff'), 'the same people, loaded again');
  g.setData({ nodes: LINE.nodes.map(n => ({ ...n, label: `Other ${n.id}` })), edges: LINE.edges }, 'me');
  assert.ok(!ids(g).includes('fff'), 'somebody else');
});

test('onToggle and the spoken text say what happened, also when nobody new appears', async () => {
  const log = [], { g, live } = make({ layout: 'ownership', theme: 'estate', layoutOptions: { holdings: false }, onToggle: (s, open) => log.push([s.id, s.open, open]) }, 390, 800);
  const own = (a, b) => ({ from: a, to: b, type: 'owns', label: '1/2' });
  g.setData({ nodes: [{ id: 'p', type: 'parcel' }, { id: 'q', type: 'parcel' }, { id: 'ana' }, { id: 'ivo' }], edges: [own('ana', 'p'), own('ivo', 'p'), own('ana', 'q'), own('ivo', 'q')] }, 'p');
  g.toggleBranch('holdings:ana'); await tick(150);
  assert.match(live(), /1/);
  g.toggleBranch('holdings:ivo'); await tick(150);
  assert.match(live(), /1/, 'the same parcel, listed once more');
  g.toggleBranch('holdings:ivo');
  assert.deepEqual(log, [['holdings:ana', true, true], ['holdings:ivo', true, true], ['holdings:ivo', false, false]]);
  assert.equal(g.toggleBranch('nobody'), false);
});

// ── A page's own layouts ───────────────────────────────────────────────────

test('a layout of the page keeps its positions, whatever its name and whatever was shown before', () => {
  const place = (graph) => new Map(graph.nodes.map((n, i) => [n.id, { x: 40 + i * 24, y: 80 + (i % 5) * 60 }]));
  const exact = (g, say) => { rest(); STAR.nodes.forEach((n, i) => { const p = g.positionOf(n.id), s = g.toScreen(p.x, p.y); near(s.x, 40 + i * 24, 0.01, `${say} x`); near(s.y, 80 + (i % 5) * 60, 0.01, `${say} y`); }); };
  for (const name of ['layered', 'sectors', 'rings', 'family', 'ownership']) {
    const own = layouts[name];
    registerLayout(name, place);
    try { const { g } = make({ layout: name, theme: 'names' }, 390, 800); g.setData(STAR, 'n0'); exact(g, `registered as ${name}`); } finally { registerLayout(name, own); }
  }
  for (const before of ['rings', 'sectors', 'layered', 'similarity', 'family']) {
    const { g } = make({ layout: before, theme: 'names' }, 390, 800);
    g.setData(STAR, 'n0'); rest(); g.setLayout(place); exact(g, `after ${before}`);
    g.zoomTo(2, 100, 100); rest(); const view = g.view; g.setLayout(place); rest();
    assert.deepEqual(g.view, view, 'and the reader’s own view is kept');
  }
  const { g } = make({ layout: layouts.sectors, theme: 'names' }, 390, 800);
  g.setData(STAR, 'n0'); rest();
  assert.ok(ids(g).every((id) => { const p = g.positionOf(id), s = g.toScreen(p.x, p.y); return s.x > 0 && s.x < 390 && s.y > 0 && s.y < 800; }), 'the library’s own function is fitted as usual');
});

// ── Turning, panels and address bars ───────────────────────────────────────

test('when the phone is turned, the chosen card stays in view, or all of them if there is room', () => {
  coarse = true;
  try {
    for (const theirs of [false, true]) for (const id of ['fff', 'mfm', 'mm', 'me']) {
      const { g, el } = make({ layout: 'family', theme: 'genealogy', nodeClick: 'select', controls: { back: true } }, 390, 740);
      g.setData(LINE, 'me'); for (const s of g.getScene().nodes.filter(n => n.toggle && !n.open)) g.toggleBranch(s.id);
      rest(); g.selectNode(id); g.reveal(id, { bottom: 300 }); rest();
      if (theirs) { g.zoomTo(1.3); g.reveal(id); rest(); }                  // the reader has moved it, too
      for (const [W, H] of [[844, 300], [390, 740], [844, 300], [600, 300], [1200, 800]]) {
        g._resizedAt = 0; resize(g, el, W, H, true); rest();
        const { cut, under } = hidden(g, W, H);
        assert.ok(!cut.includes(id) && !under.includes(id), `${id} at ${W}×${H}${theirs ? ', moved' : ''}`);
      }
      if (!theirs) assert.deepEqual(hidden(g, 1200, 800).cut, [], 'room for all');
    }
  } finally { coarse = false; }
});

test('the reader’s own view keeps its zoom and its place in another window, and is there again when the phone is turned back', () => {
  let seed = 7; const some = (lo, hi) => lo + ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * (hi - lo);
  const seen = (g) => { const v = g.view; return Object.fromEntries(ids(g).map((id) => { const p = g.positionOf(id); return [id, { x: p.x * v.scale + v.panX, y: p.y * v.scale + v.panY }]; })); };
  const inSight = (g, W, H) => { const v = g.view; return [...g._shapes()].some(([id, k]) => { const p = g.positionOf(id), x = p.x * v.scale + v.panX, y = (p.y + k.dy) * v.scale + v.panY; return x + k.hw * v.scale > 8 && x - k.hw * v.scale < W - 8 && y + k.hh * v.scale > 8 && y - k.hh * v.scale < H - 8; }); };
  coarse = true;
  try {
    for (const [layout, theme, data, centre] of [['sectors', 'names', STAR, 'n0'], ['ownership', 'estate', PARCEL, 'p'], ['family', 'genealogy', LINE, 'me']]) {
      for (let i = 0; i < 60; i++) {
        const [W, H] = [[390, 640], [700, 900], [1280, 800]][i % 3], { g, el } = make({ layout, theme, nodeClick: 'select' }, W, H);
        g.setData(data, centre); rest();
        if (i % 4 === 3) g.selectNode(ids(g)[i % ids(g).length]);
        g.zoomTo(some(1.2, 4), some(0, W), some(0, H)); rest();
        if (!inSight(g, W, H)) continue;
        const from = seen(g), { scale } = g.view, less = 4 + (i % 9), say = `${layout} ${W}×${H}, ${scale.toFixed(2)}×`;
        g._resizedAt = 0; resize(g, el, W - less, H, true); rest();
        const at = seen(g), chosen = g.selectedNode?.id, moved = Math.min(...Object.keys(from).filter(id => at[id]).map(id => Math.hypot(at[id].x - from[id].x + less / 2, at[id].y - from[id].y)));
        assert.equal(g.view.scale, scale, `${say}: a little narrower`);
        assert.ok(moved < (chosen ? 24 : less), `${say}: moved by ${moved}`);
        for (const [w, h] of [[H, W], [W, H]]) { g._resizedAt = 0; resize(g, el, w, h, true); rest(); assert.ok(inSight(g, w, h), `${say}: empty at ${w}×${h}`); }
        assert.equal(g.view.scale, scale, `${say}: turned back`);
        const back = seen(g);
        for (const id of Object.keys(from)) if (back[id]) { near(back[id].x, from[id].x, 0.5, `${say}: ${id}`); near(back[id].y, from[id].y, 0.5, `${say}: ${id}`); }
      }
    }
  } finally { coarse = false; }
});

test('on a touch screen only the address bar leaves the picture as it is; a panel lays it out again', async () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'sectors', theme: 'names' }, 390, 760);
    g.setData(STAR, 'n0'); rest();
    const from = () => ids(g).map((id) => { const p = g.positionOf(id), c = g.positionOf('n0'); return `${Math.round(p.x - c.x)},${Math.round(p.y - c.y)}`; }).join(' ');
    const shape = from(), scale = g.view.scale;
    for (const H of [704, 760, 704]) { resize(g, el, 390, H, true); rest(); assert.equal(from(), shape, `address bar, ${H} px`); assert.equal(g.view.scale, scale); }
    for (const H of [650, 590, 530, 470, 420]) { resize(g, el, 390, H); rest(); }                  // a panel slides in, the window stays as it is
    for (const id of ids(g)) { const p = g.positionOf(id), s = g.toScreen(p.x, p.y), k = g.renderer.lookOf(g.getScene().nodes.find(n => n.id === id)); assert.ok(s.y - k.hh * g.view.scale >= 0 && s.y + k.hh * g.view.scale <= 420, `${id} is at ${s.y} of 420`); }
    assert.notEqual(from(), shape);
  } finally { coarse = false; }
});

/** Names, headings and edges of a picture whose headings had to make way for the buttons. */
const HEADED = (n) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Radoslava ${i}` })), edges: Array.from({ length: n - 1 }, (_, i) => ({ from: 'n0', to: `n${i + 1}`, family: `F${2 + (i % 4)}` })) });

test('after the address bar came or went, the fit button puts every heading where it belongs', () => {
  coarse = true;
  try {
    let moved = 0;
    for (const n of [6, 8, 9, 11, 12, 14]) for (const [H, by] of [[560, 56], [608, 56], [640, -56], [553, 82]]) {
      const { g, el } = make({ theme: 'names', layout: 'sectors', layoutOptions: { sectorLabels: (f) => `Heading ${f}` }, data: HEADED(n), centerId: 'n0' }, 390, H), r = g.renderer; rest();
      if (g._headings.first !== r.captions) moved++;
      const c = () => g.positionOf('n0'), places = () => r.captions.map((h) => [h.t, Math.round(h.x - c().x), Math.round(h.y - c().y)]), was = places();
      resize(g, el, 390, H + by, true); rest();
      assert.deepEqual(places(), was, `${n} names, ${H} px: they go along`);
      g.zoomTo(1.6); g.fitView(); rest();
      for (const h of r.captions) for (const [id, s] of g._shapes()) { const p = g.positionOf(id); assert.ok(gapBetween({ ...h, rr: 0 }, { ...s, x: p.x, y: p.y + s.dy }) > 0, `${n} names, ${H} px and ${by}: “${h.t}” lies on ${id}`); }
      g.destroy();
    }
    assert.ok(moved > 3, `${moved} pictures in which a heading made way`);
  } finally { coarse = false; }
});

test('headings go with the layout that has them', () => {
  const person = (id) => ({ id, label: `Person ${id}`, gender: 'M' }), data = { nodes: ['me', 'f', 'm', 'c', 'd', 's'].map(person), edges: [['f', 'me'], ['m', 'me'], ['me', 'c'], ['me', 'd'], ['me', 's']].map(([from, to], i) => ({ from, to, type: i < 4 ? 'parent' : 'spouse', family: i < 2 ? 'F2' : 'F3' })) };
  for (const [W, H] of [[1000, 700], [800, 600], [390, 664]]) for (const next of ['family', 'ownership', 'layered', 'rings', () => ({ me: { x: 300, y: 300 }, f: { x: 200, y: 200 } })]) {
    const { g } = make({ theme: 'names', layout: 'sectors', layoutOptions: { sectorLabels: { F2: 'Parents', F3: 'Children and partners' } }, data, centerId: 'me' }, W, H); rest();
    assert.equal(g.renderer.captions.length, 2);
    g.setLayout(next); rest(); g.fitView(); rest();
    assert.deepEqual([g.renderer.captions, g._headings], [[], null], `${next} ${W}`);
    g.setLayout('sectors', { sectorLabels: { F2: 'Parents' } }); rest();
    assert.equal(g.renderer.captions.length, 1);
    g.destroy();
  }
});

test('the rim of a heading has the colour of the ground', () => {
  for (const [theme, colorScheme, own] of [['mondonomo'], ['editorialLight'], ['names', 'light'], ['names', 'dark'], ['names', 'light', { background: 'transparent' }]]) {
    const { g } = make({ theme: own ? { base: theme, ...own } : theme, colorScheme, layout: 'sectors', layoutOptions: { sectorLabels: { F2: 'First' } }, data: STAR, centerId: 'n0' }), { ctx } = g.renderer, rims = new Set(); rest();
    ctx.strokeText = function () { rims.add(this.strokeStyle); };
    g.renderer._drawCaptions(ctx);
    assert.deepEqual([...rims], [own ? g.theme.labelBackground : g.theme.background], theme);
    g.destroy();
  }
});

test('a heading that would stand outside a narrow window goes to another place, or the picture gets a little smaller', () => {
  const words = { F1: 'Other spellings of it', F2: 'In other languages', F3: 'Same origin', F4: 'Names of the same meaning', F5: 'Short and pet forms', F6: 'Gender counterpart', F7: 'Where the name comes from', F8: 'Same reading' };
  for (const [W, H] of [[360, 640], [390, 664], [360, 560]]) for (const n of [17, 19, 21, 23]) {
    const { g } = make({ theme: 'names', layout: 'sectors', layoutOptions: { sectorLabels: words }, centerId: 'n0', data: { nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: ['Radovan', 'Ana', 'Frederick', 'Hilarius', 'Rado'][i % 5] })), edges: Array.from({ length: n - 1 }, (_, i) => ({ from: 'n0', to: `n${i + 1}`, family: `F${1 + (i % 8)}` })) } }, W, H), v = g.renderer.viewTarget; rest();
    for (const h of g.renderer.captions) assert.ok((h.x - h.hw) * v.scale + v.panX > -1 && (h.x + h.hw) * v.scale + v.panX < W + 1 && (h.y - h.hh) * v.scale + v.panY > -1 && (h.y + h.hh) * v.scale + v.panY < H + 1, `${n} names, ${W}x${H}: “${h.t}” is cut`);
    g.destroy();
  }
});

test('a view remembered for one window is not used for other data or after a branch opened', () => {
  const { g, el } = make({ layout: 'layered', theme: 'names' }, 1000, 640), at = (id) => { const p = g.positionOf(id); return g.toScreen(p.x, p.y); };
  g.setData(STAR, 'n0'); rest(); g.zoomTo(1.6, 300, 200); g.panBy(-40, 25); rest();
  g._resizedAt = 0; resize(g, el, 640, 1000, true); rest();
  g.setData({ nodes: [...STAR.nodes, ...Array.from({ length: 20 }, (_, i) => ({ id: `m${i}`, label: `Another name ${i}` }))], edges: [...STAR.edges.slice(0, 6), ...Array.from({ length: 20 }, (_, i) => ({ id: `f${i}`, from: `n${1 + (i % 6)}`, to: `m${i}`, family: 'F2' }))] }, 'n0'); rest();
  const was = Object.fromEntries(ids(g).map(id => [id, at(id)]));
  resize(g, el, 648, 1000, true); rest();
  assert.ok(Math.min(...Object.keys(was).map(id => Math.hypot(at(id).x - was[id].x - 4, at(id).y - was[id].y))) < 8, 'other data');
  const tree = make({ layout: 'family', theme: 'genealogy', nodeClick: 'select' }, 700, 640), here = (id) => { const p = tree.g.positionOf(id); return tree.g.toScreen(p.x, p.y); };
  tree.g.setData({ nodes: [...LINE.nodes, ...['s', 'c', 'd'].map(id => ({ id, label: id }))], edges: [...LINE.edges, parent('f', 's'), parent('m', 's'), parent('s', 'c'), parent('s', 'd')] }, 'me'); rest(); tree.g.zoomTo(1.7, 200, 300); rest();
  tree.g._resizedAt = 0; resize(tree.g, tree.el, 640, 700, true); rest();
  const more = tree.g.getScene().nodes.find(n => n.toggle && !n.open); tree.g.toggleBranch(more.id); rest();
  const held = here(more.of); resize(tree.g, tree.el, 648, 700, true); rest();
  assert.ok(Math.hypot(here(more.of).x - held.x - 4, here(more.of).y - held.y) < 8, 'a branch opened');
});

test('a move under way is not left half done when the address bar comes or goes', () => {
  coarse = true;
  try {
    const some = (n) => { while (n-- && frames.length) frames.shift()(now += 16.7); };
    const { g, el } = make({ layout: 'family', theme: 'genealogy', nodeClick: 'select' }, 390, 740);
    g.setData(LINE, 'me'); rest();
    g._resizedAt = 0; g.zoomTo(2.4, 195, 370, { animate: true }); some(5); assert.ok(g.view.scale < 2.3, 'still on its way');
    resize(g, el, 390, 684, true); rest(); near(g.view.scale, 2.4, 1e-9);
    g.fitView({ whole: true, animate: false }); g.zoomTo(1.6, 0, 0); rest();
    const far = ids(g).find(id => hidden(g, 390, 684).cut.includes(id));
    g.selectNode(far); g.reveal(far, { bottom: 260 }); some(5);
    resize(g, el, 390, 740, true); rest();
    const { cut, under } = hidden(g, 390, 740); assert.ok(!cut.includes(far) && !under.includes(far), `${far} is in view`);
  } finally { coarse = false; }
});

// ── Merging ────────────────────────────────────────────────────────────────

test('new neighbours get a place of their own beside the one they belong to', () => {
  for (const layout of ['similarity', 'rings', 'sectors']) for (const [W, H] of [[390, 844], [1200, 800]]) {
    const { g } = make({ layout, theme: 'names' }, W, H);
    g.setData(STAR, 'n0'); rest();
    const old = new Map(ids(g).map(id => [id, g.positionOf(id)]));
    g.addNeighbors('n0', { nodes: [{ id: 'x1', label: 'New one' }, { id: 'x2', label: 'New two' }, { id: 'x3', label: 'New three' }], edges: ['x1', 'x2', 'x3'].map(to => ({ from: 'n0', to, family: 'F2' })) });
    for (const [id, p] of old) assert.deepEqual(g.positionOf(id), p, `${id} stays`);
    const at = (id) => ({ ...g.positionOf(id), ...g.renderer.lookOf(g.getScene().nodes.find(n => n.id === id)) });
    for (const id of ['x1', 'x2', 'x3']) for (const other of ids(g)) if (other !== id) {
      assert.ok(gapBetween(at(id), at(other)) >= 7.9, `${layout} ${W}×${H}: ${id} too close to ${other}`);
    }
    for (const id of ['x1', 'x2', 'x3']) assert.ok(Math.hypot(at(id).x - at('n0').x, at(id).y - at('n0').y) < 330, `${layout} ${W}×${H}: ${id} is far from its name`);
  }
});

// ── The way to the centre ──────────────────────────────────────────────────

test('wayToCenter follows what is shown now, and a data field called "by" means nothing to it', () => {
  const { g } = make({ layout: 'sectors', theme: 'names', trace: true });
  g.setData({ nodes: [{ id: 'a' }, { id: 'b', by: 'parish register' }, { id: 'c', by: 'a', of: 'b', toggle: 'yes' }], edges: [{ id: 'ab', from: 'a', to: 'b', status: 'suppressed' }, { id: 'bc', from: 'b', to: 'c', status: 'suppressed' }] }, 'a');
  assert.equal(g.wayToCenter('b'), null);
  g.setShowSuppressed(true);
  assert.deepEqual(g.wayToCenter('c').nodes.map(n => n.id), ['c', 'b', 'a']);
  assert.doesNotThrow(() => { g.selectNode('b'); g._hover({ kind: 'node', id: 'c' }, 5, 5); g._activateNode('c', 'keyboard'); });
  g.setCenter('a');
  g.setShowSuppressed(false);
  assert.equal(g.wayToCenter('b'), null);
});

// ── The mouse ──────────────────────────────────────────────────────────────

test('the second half of a double click counts for the card of the first, also when the view has moved', () => {
  const { g, el } = make({ layout: 'sectors', theme: 'names', nodeClick: 'select', onSelect: (n) => n && g.panBy(-160, 0) }), canvas = el.querySelector('canvas');
  g.setData(STAR, 'n0'); rest();
  const p = g.positionOf('n4'), at = g.toScreen(p.x, p.y), click = (detail) => { const e = { pointerId: 1, clientX: at.x, clientY: at.y, detail, button: 0, buttons: 1 }; canvas.dispatch('pointerdown', e); canvas.dispatch('pointerup', { ...e, buttons: 0 }); canvas.dispatch('click', e); };
  click(1);
  assert.equal(g.selectedNode.id, 'n4'); assert.notEqual(g.pick(at.x, at.y)?.id, 'n4', 'it is no longer under the pointer');
  click(2); canvas.dispatch('dblclick', { clientX: at.x, clientY: at.y });
  assert.equal(g.centerId, 'n4');
});

test('a tooltip goes when the card is clicked', () => {
  const { g, el } = make({ layout: 'sectors', theme: 'names', renderTooltip: (n) => `About ${n.label}` }), canvas = el.querySelector('canvas'), tip = () => el.querySelectorAll('div').find(d => d.classList.contains('mg-tip'));
  g.setData(STAR, 'n0'); rest();
  const p = g.positionOf('n4'), at = g.toScreen(p.x, p.y), e = { pointerId: 1, clientX: at.x, clientY: at.y, detail: 1, button: 0 };
  canvas.dispatch('pointermove', { ...e, buttons: 0 }); g._tooltip.show?.('About Name 4', at.x, at.y);
  assert.ok(tip().classList.contains('mg-on'));
  canvas.dispatch('pointerdown', { ...e, buttons: 1 }); canvas.dispatch('pointerup', { ...e, buttons: 0 }); canvas.dispatch('click', e);
  assert.equal(g.centerId, 'n4'); assert.ok(!tip().classList.contains('mg-on'));
});

// ── Keys and screen readers ────────────────────────────────────────────────

test('only what stands beside the centre is counted there: no "+N" and no second card of somebody else', async () => {
  const says = async (g, live, id) => { g.focus(id); await tick(60); return /(\d+) of (\d+)\.?$/.exec(live()); };
  const own = (id, to, label = '1/2') => ({ from: id, to, type: 'owns', label });
  const more = { nodes: [...PARCEL.nodes, ...['q1', 'q2', 'q3', 'q4'].map(id => ({ id, type: 'parcel', label: id }))], edges: [...PARCEL.edges, own('o0', 'q1'), own('o1', 'q1'), own('o2', 'q2'), own('o2', 'q3'), own('o2', 'q4')] };
  for (const [W, H] of [[390, 740], [1280, 800]]) {
    const parcel = make({ layout: 'ownership', theme: 'estate' }, W, H); parcel.g.setData(more, 'p'); rest();
    assert.ok(parcel.g.getScene().nodes.length > 10);
    for (const id of ['o0', 'o7', 'b']) { const m = await says(parcel.g, parcel.live, id); assert.ok(m && +m[1] <= 9 && +m[2] === 9, `${id} at ${W}: ${m}`); }
    const tree = make({ layout: 'family', theme: 'genealogy' }, W, H), kids = [parent('f', 's'), parent('m', 's'), parent('s', 'n1'), parent('s', 'n2')];
    tree.g.setData({ nodes: [...LINE.nodes, ...['s', 'n1', 'n2'].map(id => ({ id, label: id }))], edges: [...LINE.edges, ...kids] }, 'me'); rest();
    assert.ok(tree.g.getScene().nodes.some(n => n.toggle));
    const m = await says(tree.g, tree.live, 'f'); assert.equal(+m[2], 2, `f at ${W}: ${m}`);
  }
});

test('a "+N" no line leads to can be reached with the arrows, and is named after its sector', async () => {
  const many = { nodes: Array.from({ length: 30 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), edges: Array.from({ length: 29 }, (_, i) => ({ from: 'n0', to: `n${i + 1}`, family: i < 20 ? 'F2' : 'F3' })) };
  for (const sectorLabels of [{ F2: 'Short forms', F3: 'Gender' }, (f) => (f === 'F2' ? 'Short forms' : 'Gender')]) {
    const { g, live } = make({ layout: 'sectors', theme: 'names', layoutOptions: { maxPerSector: 6, sectorLabels } });
    g.setData(many, 'n0'); g.focus('n0'); press('n0', 'ArrowRight');
    const seen = new Set(), all = ids(g).filter(id => id !== 'n0');
    for (let i = 0; i < all.length + 2; i++) { seen.add(document.activeElement.dataset.id); press('', 'ArrowRight'); }
    assert.deepEqual(all.filter(id => !seen.has(id)), []);
    const stub = g.getScene().nodes.find(n => n.type === 'stub' && n.family === 'F2');
    assert.ok(stub); g.focus('n0'); for (let i = 0; i < 40 && document.activeElement.dataset.id !== stub.id; i++) press('', 'ArrowRight');
    await tick(150);
    assert.match(live(), /Short forms/); assert.doesNotMatch(live(), /F2/);
  }
});

test('where a click selects, Enter does too, and Enter again puts it in the middle', () => {
  const log = [], { g } = make({ layout: 'sectors', theme: 'names', nodeClick: 'select', onSelect: n => log.push(n?.id), onCenterChange: (id, i) => log.push(`centre ${id} ${i.reason}`) });
  g.setData(STAR, 'n0'); log.length = 0;
  g.focus('n3');
  press('n3', 'Enter');
  assert.equal(g.centerId, 'n0'); assert.equal(g.selectedNode?.id ?? g._selectedId, 'n3');
  press('n3', 'Enter');
  assert.equal(g.centerId, 'n3');
  assert.deepEqual(log.slice(0, 1), ['n3']); assert.ok(log.includes('centre n3 keyboard'));
});

test('a screen reader’s own "activate" (a click) works like Enter', () => {
  const { g, el } = make({ layout: 'sectors', theme: 'names' });
  g.setData(STAR, 'n0');
  const b = el.querySelectorAll('button').find(x => x.dataset.id === 'n4' && x.classList.contains('mg-node'));
  b.dispatch('click');
  assert.equal(g.centerId, 'n4');
  assert.ok(el.querySelectorAll('button').filter(x => x.classList.contains('mg-node'))[0].dispatch('keyup', { key: ' ' }).defaultPrevented, 'and Space does not count twice');
});

test('inside a web component the focus is found and drawn', () => {
  const { g, el } = make({ layout: 'sectors', theme: 'names' }), shadow = new FakeElement('div'), host = new FakeElement('x-graph');
  shadow.appendChild(el);
  const focus = FakeElement.prototype.focus;
  FakeElement.prototype.getRootNode = function () { let n = this; while (n.parentElement) n = n.parentElement; return n === shadow ? shadow : document; };
  FakeElement.prototype.focus = function () { shadow.activeElement = this; document.activeElement = host; this.dispatch('focusin', { relatedTarget: null }); };      // the document only names the component
  try {
    g.setData(STAR, 'n0'); g.focus('n2');
    assert.equal(g.renderer.focusedId, 'n2');
    g.setCenter('n2'); assert.equal(shadow.activeElement.dataset.id, 'n2', 'it stays there when the picture changes');
    assert.ok(g._mirror.hasFocus);
  } finally { FakeElement.prototype.focus = focus; delete FakeElement.prototype.getRootNode; document.activeElement = null; }
});

test('two links between the same two are both read out', async () => {
  const { g, live } = make({ layout: 'ownership', theme: 'estate' });
  g.setData({ nodes: [{ id: 'p', type: 'parcel', label: '900/1' }, { id: 'o', label: 'Ana' }], edges: [{ from: 'o', to: 'p', type: 'owns', label: '1/4' }, { from: 'o', to: 'p', type: 'owns', label: '1/8' }] }, 'p');
  g.focus('p'); press('p', 'ArrowLeft'); if (document.activeElement.dataset.id !== 'o') press('p', 'ArrowRight');
  await tick(150);
  assert.match(live(), /^Ana.*1\/4.*1\/8/);
});

test('arrow keys: linked cards first, then the nearest in the way; every card can be reached', () => {
  const card = (id, x, y, of) => ({ id, x, y, hw: 50, hh: 20, of });
  const m = arrowMoves([card('c', 0, 0), card('l', -60, 100), card('r', 60, 100), card('far', 0, 200), card('side', 300, 0)], [['c', 'r'], ['c', 'l'], ['c', 'far']], { start: 'c' });
  assert.deepEqual(m.get('c'), ['l', 'side', null, 'l']);
  assert.equal(m.get('l')[1], 'r'); assert.equal(m.get('l')[3], 'far');
  assert.deepEqual(arrowMoves([], [], {}), new Map());

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 120; k++) {
    const n = 2 + Math.floor(rnd() * 30), items = Array.from({ length: n }, (_, i) => card(`i${i}`, rnd() * 900, rnd() * 700)), links = items.slice(1).filter(() => rnd() < 0.6).map(it => [it.id, `i${Math.floor(rnd() * n)}`]);
    const moves = arrowMoves(items, links, { flow: k % 2 ? 'x' : 'y', start: 'i0' }), seen = new Set(['i0']);
    for (const id of seen) for (const t of moves.get(id)) if (t) seen.add(t);
    assert.equal(seen.size, n);
  }
});

// ── Full screen ────────────────────────────────────────────────────────────

test('a double click on the full screen button leaves the page as it was', async () => {
  const root = document.documentElement = new FakeElement('html');
  Object.assign(document, { fullscreenEnabled: true, fullscreenElement: null, addEventListener() {}, removeEventListener() {} });
  try {
    const { g, el } = make({ layout: 'sectors', theme: 'names' }); let asked = 0;
    el.requestFullscreen = () => { asked++; return Promise.reject(new Error('no')); };          // as in a frame that may not
    g.setData(STAR, 'n0');
    g.toggleFullscreen(); g.toggleFullscreen(); await tick(5);
    assert.equal(asked, 1); assert.ok(g.isFullscreen);
    g.toggleFullscreen(); await tick(5);
    assert.ok(!g.isFullscreen); assert.ok(!root.style.overflow, 'the page scrolls again');
    g.toggleFullscreen(); g.destroy(); await tick(5);
    assert.ok(!root.style.overflow, 'also when the graph is taken away while it asks');
  } finally { delete document.documentElement; delete document.fullscreenEnabled; delete document.fullscreenElement; }
});

// ── Readable ───────────────────────────────────────────────────────────────

const rgb = (c) => { const h = c.replace('#', ''), f = h.length < 6 ? [...h].map(x => x + x).join('') : h; return [0, 2, 4, 6].map(i => (f.slice(i, i + 2) ? parseInt(f.slice(i, i + 2), 16) / (i === 6 ? 255 : 1) : 1)); };
const over = (top, under) => { const [r, g, b, a] = rgb(top), u = rgb(under); return '#' + [r, g, b].map((v, i) => Math.round(v * a + u[i] * (1 - a)).toString(16).padStart(2, '0')).join(''); };
const light = (c) => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('every text on a card has enough contrast: all themes, light and dark, all layouts with cards', () => {
  const family = { nodes: [...LINE.nodes, { id: 'k', label: 'Child', gender: 'F', birth: 1990 }, { id: 'u', label: 'Unknown' }], edges: [...LINE.edges, parent('me', 'k'), { from: 'me', to: 'u', type: 'spouse' }] };
  const estate = { nodes: [{ id: 'p', type: 'parcel', label: '1/1' }, { id: 'q', type: 'parcel', label: '2/2' }, { id: 'a', type: 'person', label: 'Ana' }, { id: 'c', type: 'company', label: 'Tvrtka' }, { id: 'b', type: 'bank', label: 'Banka' }, { id: 'h', type: 'person', label: 'Heir' }],
    edges: [{ from: 'a', to: 'p', type: 'owns', label: '1/2' }, { from: 'c', to: 'p', type: 'owns', label: '1/2' }, { from: 'a', to: 'q', type: 'owns', label: '1/3' }, { from: 'b', to: 'p', type: 'mortgage', label: '9 €' }, { from: 'h', to: 'a', type: 'heir', label: 'possible heir' }] };
  let texts = 0; const bad = new Set();
  for (const theme of ['mondonomo', 'editorialLight', 'names', 'genealogy', 'estate']) for (const colorScheme of ['light', 'dark']) for (const [layout, data, id] of [['family', family, 'me'], ['ownership', estate, 'p'], ['ownership', estate, 'a']]) for (const [W, H] of [[390, 844], [1200, 800]]) {
    const { g } = make({ layout, theme, colorScheme, layoutOptions: { showHeirs: true }, reducedMotion: true }, W, H);
    g.setData(data, id);
    for (const n of g.getScene().nodes) {
      const ops = g.renderer.lookOf(n).ops;
      if (!ops) continue;
      ops.forEach((o, i) => {
        if (o.k !== 'text') return;
        let under = g.theme.background;
        for (const b of ops.slice(0, i)) if (b.k === 'box' && b.fill && b.x <= o.x + 0.5 && b.x + b.w >= o.x - 0.5 && b.y <= o.y && b.y + b.h >= o.y - 4) under = over(b.fill, under);
        const c = contrast(over(o.fill, under), under);
        texts++;
        if (c < 4.5) bad.add(`${theme} ${colorScheme} ${layout}: "${o.t}" ${o.fill} on ${under} ${c.toFixed(2)}`);
      });
    }
  }
  assert.ok(texts > 500, String(texts));
  assert.deepEqual([...bad], []);
});

test('the text of a pale card, a root or a part of a name, has enough contrast, too', () => {
  const mix = (top, under, a) => { const [t, u] = [rgb(top), rgb(under)]; return '#' + [0, 1, 2].map((i) => Math.round(t[i] * a + u[i] * (1 - a)).toString(16).padStart(2, '0')).join(''); };
  for (const colorScheme of ['light', 'dark']) for (const theme of ['names', 'genealogy', 'estate']) {
    const { g } = make({ layout: 'sectors', theme, colorScheme, data: { nodes: [{ id: 'a', label: 'Friedrich' }, { id: 'e', label: 'ひろ', reading: 'hiro', lang: 'jpn', type: 'element' }], edges: [{ from: 'a', to: 'e', family: 'F8' }] }, centerId: 'a' }), look = g.renderer.lookOf(g.getScene().nodes[1]);
    assert.ok(look.alpha < 1 && look.lines.length === 3);
    for (const l of look.lines) { const on = mix(look.fill, g.theme.background, look.alpha), c = contrast(mix(l.fill, g.theme.background, look.alpha), on); assert.ok(c >= 4.5, `${theme} ${colorScheme}: ${l.t} ${c.toFixed(2)}`); }
    g.destroy();
  }
});

test('the main name is always readable in full up to a double surname; longer ones are cut, never drawn over the edge', () => {
  const { g } = make({ layout: 'sectors', theme: 'names' }, 390, 844);
  for (const label of ['Ana', 'Marko Kovačević', 'Maria Kovačević-Petrović', 'Ana Marija Kovačević-Petrović', 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch']) {
    g.setData({ nodes: [{ id: 'c', label }, { id: 'd', label: 'D' }], edges: [{ from: 'c', to: 'd' }] }, 'c');
    const look = g.renderer.lookOf(g.getScene().nodes[0]), l = look.lines[0], lp = g.renderer.labelPlacement.get('c'), t = lp?.text ?? l.t, px = lp?.size ?? l.size;
    if (label.length < 30) assert.equal(t, label); else assert.match(t, /…$/);
    assert.ok(t.length * px * 0.55 <= 2 * look.hw - 8, `${t}: ${t.length * px * 0.55} in ${2 * look.hw}`);
    assert.ok(px >= 11 && look.hw <= 160);
  }
});

test('the whole of a very large view can be fitted', () => {
  const { g } = make({ layout: 'ownership', theme: 'estate' }, 1200, 800), owners = Array.from({ length: 400 }, (_, i) => `o${i}`);
  g.setData({ nodes: [{ id: 'p', type: 'parcel' }, ...owners.map(id => ({ id }))], edges: owners.map(id => ({ from: id, to: 'p', type: 'owns', label: '1/400' })) }, 'p');
  rest(); g.fitView({ whole: true }); rest();
  for (const id of ids(g)) { const p = g.positionOf(id), s = g.toScreen(p.x, p.y); assert.ok(s.x >= 0 && s.x <= 1200 && s.y >= 0 && s.y <= 800, `${id} at ${s.x},${s.y}`); }
});

// ── Other screens and browsers ─────────────────────────────────────────────

test('the picture kept for panning fits every screen: never wider than 8192 px, and within what an iPad allows', () => {
  const nodes = Array.from({ length: 160 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), dpr = window.devicePixelRatio;
  try {
    window.devicePixelRatio = 2;
    for (const [say, W, H, most] of [['phone', 390, 844, 3], ['iPad 13″', 1032, 1376, 3], ['4K', 1920, 1080, 3], ['5K', 2560, 1440, 1.22], ['6K', 3008, 1692, 1.22], ['8K', 3840, 2160, 1.22]]) {
      const { g } = make({ perf: { layerMinMs: -1 }, fit: false }, W, H), r = g.renderer, own = 4 * W * H;
      g.setData({ nodes, edges: [] }, 'n0'); g.zoomTo(6); rest();
      const L = r._layer, px = L && L.canvas.width * L.canvas.height;
      assert.ok(L?.margin > 0.01, `${say}: there, with a margin`);
      assert.ok(L.canvas.width <= 8192 && L.canvas.height <= 8192 && px <= Math.max(4096 * 4096, most * own) && px <= 3 * own, `${say}: ${L.canvas.width}×${L.canvas.height}`);
      const builds = r.layerBuilds;
      for (let i = 0; i < 12; i++) { g.panBy(-12, 5); rest(); }
      assert.equal(r.layerBuilds, builds, `${say}: slides along`);
      g.destroy();
    }
  } finally { window.devicePixelRatio = dpr; }
});

test('a trackpad pinch in Safari zooms the graph at the pointer, not the page; fingers count once', () => {
  const { g, el } = make({}), canvas = el.querySelector('canvas');
  g.setData(STAR, 'n0'); rest();
  const at = (x, y) => { const v = g.view; return [(x - v.panX) / v.scale, (y - v.panY) / v.scale]; };
  const pinch = (type, scale) => canvas.dispatch(type, { clientX: 640, clientY: 380, scale });
  const s = g.view.scale, [x, y] = at(640, 380);
  assert.ok(pinch('gesturestart', 1).defaultPrevented);
  for (const k of [1.1, 1.3, 1.6]) assert.ok(pinch('gesturechange', k).defaultPrevented);
  pinch('gestureend', 1.6);
  near(g.view.scale, s * 1.6, 0.001); near(at(640, 380)[0], x, 1); near(at(640, 380)[1], y, 1);
  pinch('gesturechange', 3); near(g.view.scale, s * 1.6, 0.001, 'nothing after the end');
  const finger = (type, id, cx) => canvas.dispatch(type, { clientX: cx, clientY: 300, pointerId: id, pointerType: 'touch', button: 0, buttons: 1 });
  g.fitView({ animate: false }); rest();
  finger('pointerdown', 1, 500); finger('pointerdown', 2, 600);                      // an iPhone sends both kinds
  const z = g.view.scale; pinch('gesturestart', 1); finger('pointermove', 2, 700); pinch('gesturechange', 2);
  near(g.view.scale, z * 2, 0.01);
});

test('a click of the mouse wheel zooms as far in Firefox, which counts lines, as elsewhere', () => {
  const { g, el } = make({}), canvas = el.querySelector('canvas');
  g.setData(STAR, 'n0'); rest();
  const turn = (o) => { g.fitView({ animate: false }); rest(); const s = g.view.scale; canvas.dispatch('wheel', { deltaX: 0, deltaMode: 0, clientX: 600, clientY: 400, ...o }); assert.equal(g.view.scale, s, 'smoothly, not in one jump'); rest(); return g.view.scale / s; };
  for (const ctrlKey of [false, true]) near(turn({ deltaY: -3, deltaMode: 1, ctrlKey }), turn({ deltaY: -100, ctrlKey }), 0.001);
});

test('a possible heir who turns out to be a real relation gets a free place, also when only the link arrives', () => {
  for (const layout of ['sectors', 'rings']) {
    const nodes = [{ id: 'p', label: 'Parcel' }, ...Array.from({ length: 24 }, (_, i) => ({ id: `n${i}`, label: `Name number ${i}` })), { id: 'h', label: 'Not shown yet' }];
    const edges = [...Array.from({ length: 24 }, (_, i) => ({ from: 'p', to: `n${i}`, family: `F${i % 4}` })), { from: 'h', to: 'n1', type: 'heir' }];
    const { g } = make({ layout }, 900, 640);
    g.setData({ nodes, edges }, 'p'); rest();
    assert.ok(!ids(g).includes('h'));
    const was = new Map(ids(g).map(id => [id, g.positionOf(id)]));
    g.addNeighbors('n1', { edges: [{ from: 'h', to: 'n1', family: 'F1' }] }); rest();
    const box = (id) => { const { x, y } = g.positionOf(id), l = g.renderer.lookOf(g.getScene().nodes.find(n => n.id === id)); return { x, y, hw: l.hw, hh: l.hh, rr: l.rr }; };
    assert.ok(ids(g).includes('h'));
    for (const [id, p] of was) { assert.deepEqual(g.positionOf(id), p, 'nobody else moves'); assert.ok(gapBetween(box('h'), box(id)) > 4, `${layout}: clear of ${id}`); }
  }
});

// ── The picture that is kept ───────────────────────────────────────────────

/** Notes what each full drawing showed: whose chips, and which lines that only show in hand. */
function watched(g) {
  const r = g.renderer, base = r._drawBase, seen = [];
  r._drawBase = function (...a) { seen.push({ chips: [...new Set(r.chipBoxes.map(b => b.nodeId))].join(), lines: g.getScene().edges.filter(e => r.quiet?.has(e.id) && r.inHand(e)).map(e => e.id).join() }); return base.apply(this, a); };
  return seen;
}

test('chips shown only for the name in hand follow it from name to name', () => {
  const { g } = make({ layout: 'layered', chipsFor: 'focus', perf: { layerMinMs: -1 }, reducedMotion: true });
  g.setData({ nodes: STAR.nodes.map(n => ({ ...n, chips: [{ id: 'c', label: 'chip' }] })), edges: STAR.edges }, 'n0'); rest();
  const seen = watched(g);
  for (const id of ['n3', 'n5', 'n4']) { g.focus(id); rest(); assert.equal(seen.at(-1)?.chips, `n0,${id}`); assert.ok(g.renderer._layer, 'from the picture that is kept'); }
  const n = seen.length; g.panBy(20, 0); rest(); assert.equal(seen.length, n, 'moving the view draws nothing again');
});

test('a line that shows only in hand goes when the hand does', () => {
  const { g } = make({ layout: 'ownership', theme: 'estate', perf: { layerMinMs: -1 }, reducedMotion: true });
  const own = (a) => ({ id: `s${a}`, from: a, to: 'p', type: 'owns', label: '1/4' });
  g.setData({ nodes: [{ id: 'p', type: 'parcel', label: '1/1' }, ...['a', 'b', 'c', 'd'].map(id => ({ id, label: `Owner ${id}` }))], edges: [...['a', 'b', 'c', 'd'].map(own), { id: 'kin', from: 'a', to: 'c', type: 'cousin' }] }, 'p'); rest();
  assert.ok(g.renderer.quiet.has('kin'));
  const seen = watched(g), over = (id) => { g._hover(id && { kind: 'node', id }, 10, 10); rest(); };
  over('a'); assert.equal(seen.at(-1).lines, 'kin');
  over(null); assert.equal(seen.at(-1).lines, '');
  const n = seen.length; over('b'); assert.equal(seen.length, n, 'nothing to draw again for somebody without such a line');
});

test('at rest nothing is drawn, whatever the size of the window', async () => {
  const nodes = Array.from({ length: 160 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), dpr = window.devicePixelRatio;
  try {
    window.devicePixelRatio = 2;
    for (const [W, H] of [[2560, 1300], [4400, 1000]]) {                              // the second is wider than any one canvas may be
      const { g } = make({ perf: { layerMinMs: -1 }, fit: false }, W, H);
      g.setData({ nodes, edges: [] }, 'n0'); g.zoomTo(3); rest(); await tick(200); rest();
      let drawn = 0; g.renderer.onFrame = () => { drawn++; };
      for (let i = 0; i < 3; i++) { await tick(180); rest(); }
      assert.equal(drawn, 0, `${W}×${H}`);
      g.destroy();
    }
  } finally { window.devicePixelRatio = dpr; }
});

test('the picture that is kept lies on whole pixels, like the one it replaces, and holds lines that lead round outside', () => {
  const { g } = make({ layout: 'sectors', perf: { layerMinMs: -1 }, reducedMotion: true }, 1111, 777), r = g.renderer;
  g.setData(STAR, 'n0'); rest();
  for (const z of [1, 0.73, 2.9]) {
    g.zoomTo(z, 333.3, 222.2); r._layer = null; g.panBy(0.3, 0.7); rest();
    const L = r._layer, at = (pan, v) => (pan + v * r._scale) * r._dpr;
    for (const v of [at(r._panX, L.x0), at(r._panY, L.y0)]) near(v, Math.round(v), 1e-6, `zoom ${z}`);
  }
  const line = { x1: 0, y1: 0, x2: 10, y2: 0, pts: [[0, 0], [5, -900], [10, 0]], edge: STAR.edges[0] };
  r.edgeGeom.set('e1', line);
  assert.ok(r._sceneBounds().y0 <= -900);
});

test('after destroy() nothing arrives any more, not even what was still being fetched', async () => {
  const said = []; let answer;
  const { g } = make({ getNeighbors: () => new Promise((f) => { answer = f; }), onSelect: () => said.push('select'), onCenterChange: () => said.push('centre') });
  const done = g.setCenter('n0');
  g.destroy(); answer(STAR); await done; await tick(200);
  assert.deepEqual(said, []); assert.equal(g.renderer.loading, false);
});

// ── Fingers, keys and what is told ─────────────────────────────────────────

test('when one of three fingers lifts, the other two go on from where they are', () => {
  const { g } = make({}), canvas = g.renderer.canvas;
  g.setData(STAR, 'n0'); rest();
  const finger = (type, id, x, y) => canvas.dispatch(type, { clientX: x, clientY: y, pointerId: id, pointerType: 'touch', button: 0, buttons: 1 });
  finger('pointerdown', 1, 500, 300); finger('pointerdown', 2, 550, 340); finger('pointermove', 2, 570, 350); finger('pointerdown', 3, 900, 700);
  const before = g.view;
  finger('pointerup', 1, 500, 300); finger('pointermove', 2, 571, 350);
  near(g.view.scale, before.scale, 0.01, 'no jump');
  near(g.view.panX, before.panX, 3); near(g.view.panY, before.panY, 3);
  finger('pointermove', 3, 1000, 800);
  assert.ok(g.view.scale > before.scale * 1.1, 'and they still zoom');
  finger('pointerup', 2, 571, 350); finger('pointerup', 3, 1000, 800);
});

const REGISTER = {
  nodes: [{ id: 'p', type: 'parcel', label: '1204/3', sub: 'Selo · 940 m²' }, { id: 'q', type: 'parcel', label: '1198', sub: 'Selo · 620 m²' },
    ...['Ana Kos', 'Ivo Kos', 'Mara Kos', 'Petar Kos'].map((label, i) => ({ id: `o${i}`, label, note: `note ${i}` }))],
  edges: [...['1/2', '1/4', '1/8', '1/8'].map((label, i) => ({ id: `s${i}`, from: `o${i}`, to: 'p', type: 'owns', label })), { id: 'sq', from: 'o0', to: 'q', type: 'owns', label: '1/2' }, { id: 'sr', from: 'o1', to: 'q', type: 'owns', label: '1/2' }],
};
const estate = (o = {}) => { const m = make({ layout: 'ownership', theme: 'estate', reducedMotion: true, layoutOptions: { holdings: true }, ...o }); m.g.setData(REGISTER, 'p'); rest(); return m; };

test('the + key enlarges the card in hand, which stays in view', () => {
  const { g, el } = estate(), key = (k) => { g._mirror._key({ key: k, target: g._mirror.items.get('o3').btn, preventDefault() {} }); rest(); };
  g.focus('o3'); rest();
  const inside = () => { const { x, y } = g._targets.get('o3'), { hw, hh } = g.renderer.lookOf(g.renderer.nodes.find(n => n.id === 'o3')), v = g.view; return v.panX + (x - hw) * v.scale >= 0 && v.panX + (x + hw) * v.scale <= 1200 && v.panY + (y - hh) * v.scale >= 0 && v.panY + (y + hh) * v.scale <= 800; };
  const z = g.view.scale;
  for (let i = 1; i <= 4; i++) { key('+'); assert.ok(inside(), `pressed ${i} times, zoom ${g.view.scale.toFixed(2)}`); }
  assert.ok(g.view.scale > z * 2.5);
  for (let i = 0; i < 4; i++) { key('-'); assert.ok(inside()); }
  assert.ok(el);
});

test('a screen reader hears why a card is there, wherever the reader comes from', () => {
  const { g } = estate(), said = (id, from) => g._mirror._contextText(id, from);
  assert.equal(said('o1', 'o0'), 'Ivo Kos, note 1, holds 1/4 of 1204/3', 'from one owner to the next');
  assert.equal(said('o1', 'p'), 'Ivo Kos, note 1, holds 1/4 of 1204/3');
  assert.match(said('q', 'o2'), /^1198, Selo · 620 m², 1\/2 held by (Ana|Ivo) Kos$/);
  assert.equal(g._mirror.items.get('o2').btn.textContent, 'Mara Kos, note 2, holds 1/8 of 1204/3', 'in the list as well');
  assert.equal(g._mirror.items.get('p').btn.textContent, '1204/3, Selo · 940 m², centre');
  const tree = make({ layout: 'family', reducedMotion: true }).g;
  tree.setData({ nodes: ['a', 'b', 'c', 'd'].map(id => ({ id, label: id.toUpperCase() })), edges: [{ from: 'a', to: 'c', type: 'parent' }, { from: 'b', to: 'c', type: 'parent' }, { from: 'a', to: 'b', type: 'spouse' }, { from: 'a', to: 'd', type: 'parent' }, { from: 'b', to: 'd', type: 'parent' }] }, 'c'); rest();
  assert.equal(tree._mirror._contextText('a', 'd'), 'A, parent of D');
  assert.match(tree._mirror._contextText('a', null), /^A, parent of C/);
  assert.match(tree._mirror.items.get('d').btn.textContent, /^D, child of [AB]$/);
});

test('what has no room on a card is in its tooltip', () => {
  const family = { nodes: Array.from({ length: 14 }, (_, i) => ({ id: `n${i}`, label: `Ana Marija Kos ${i}`, birth: 1900 + i, sub: `from Selo ${i}`, note: `farmer ${i}` })), edges: Array.from({ length: 13 }, (_, i) => ({ from: `n${i >> 1}`, to: `n${i + 1}`, type: 'parent' })) };
  const flat = (t) => t.replace(/<[^>]*>|\s+/g, ''), only = { here: 0, there: 0, again: 0 };
  for (const [layout, data, centre] of [['ownership', REGISTER, 'p'], ['family', family, 'n0']]) for (const [W, H] of [[330, 700], [390, 844], [700, 800], [1200, 800]]) {
    const { g, el } = make({ layout, theme: 'estate', reducedMotion: true, layoutOptions: { holdings: true } }, W, H);
    g.setData(data, centre); rest();
    const box = el.querySelectorAll('div').find(d => /mg-tip/.test(d.className));
    for (const n of g.renderer.nodes) {
      const card = g._layoutResult.cards.get(n.id), face = card?.face ?? n;
      if (!card) continue;
      g._hover(null); g._hover({ kind: 'node', id: n.id }, 10, 10);
      const tip = /mg-on/.test(box.className) ? flat(box.innerHTML) : '', on = flat(g.renderer.lookOf(n).ops.filter(o => o.k === 'text').map(o => o.t).join(' '));
      if (card.face) { only.again++; assert.match(tip, /listedmorethanonce/); }
      for (const fact of [face.sub, face.note, face.birth].filter(Boolean).map(x => flat(String(x)))) {
        assert.ok(on.includes(fact) || tip.includes(fact), `${layout}, ${W} px, ${n.label} (${card.variant}): "${fact}" is neither in "${on}" nor in "${tip}"`);
        only[on.includes(fact) ? 'here' : 'there']++;
      }
      if (!tip) assert.ok(!g.renderer.lookOf(n).cut);
    }
    g.destroy();
  }
  assert.ok(only.here > 40 && only.there > 40 && only.again > 0, JSON.stringify(only));
});

test('a web font that comes in several files: names are measured again when the one for their letters arrives', async () => {
  const on = {}, here = new Set(['latin']), fonts = { status: 'loaded', ready: Promise.resolve(), addEventListener: (t, f) => { on[t] = f; }, removeEventListener: (t) => { delete on[t]; } };
  const had = Object.getOwnPropertyDescriptor(document, 'fonts');
  document.fonts = fonts;
  try {
    const { g } = make({ layout: 'rings', reducedMotion: true, theme: { base: 'names', font: '"Site Font", sans-serif' } }), r = g.renderer, plain = r.ctx.measureText;
    // The replacement font is narrow; the real one is half as wide again.
    r.ctx.measureText = (t) => ({ width: plain.call(r.ctx, t).width * (/[Ѐ-ӿ]/.test(t) && here.has('cyrillic') ? 1.5 : 1) });
    g.setData({ nodes: [{ id: 'a', label: 'Ana' }, { id: 'm', label: 'Мирослава' }, { id: 'j', label: 'Johanna' }], edges: [{ from: 'a', to: 'm' }, { from: 'a', to: 'j' }] }, 'a'); rest();
    const wide = (id) => r.lookOf(r.nodes.find(n => n.id === id)).hw, m = wide('m'), j = wide('j');
    let drawn = 0; r.onFrame = () => { drawn++; };
    await tick(5); rest(); assert.equal(drawn, 0, 'nothing was still loading: no extra frame');
    on.loadingdone({ fontfaces: [{ family: 'Other Font' }] }); rest(); assert.equal(drawn, 0, 'a font of the page that the graph does not use');
    here.add('cyrillic'); on.loadingdone({ fontfaces: [{ family: '"Site Font"' }] }); rest();
    assert.ok(wide('m') > m * 1.2, 'the pill grew with its name'); near(wide('j'), j, 0.01);
    drawn = 0; on.loadingdone({ fontfaces: [{ family: 'Site Font' }] }); rest();
    assert.ok(drawn > 0, 'letters of the same width still have to be drawn');
    g.destroy(); assert.equal(on.loadingdone, undefined); assert.equal(on.loading, undefined);
    // Safari says "loading", and nothing when it is done.
    here.delete('cyrillic');
    const { g: s } = make({ layout: 'rings', reducedMotion: true, theme: { base: 'names', font: '"Site Font", sans-serif' } }), q = s.renderer;
    q.ctx.measureText = r.ctx.measureText;
    s.setData({ nodes: [{ id: 'a', label: 'Ana' }, { id: 'm', label: 'Мирослава' }], edges: [{ from: 'a', to: 'm' }] }, 'a'); rest(); await tick(5); rest();
    const thin = q.lookOf(q.nodes[1]).hw;
    on.loading(); here.add('cyrillic'); await tick(5); rest();
    assert.ok(q.lookOf(q.nodes[1]).hw > thin * 1.2, `${thin} → ${q.lookOf(q.nodes[1]).hw}`);
  } finally { if (had) Object.defineProperty(document, 'fonts', had); else delete document.fonts; }
});

test('the page’s own words for a link are read out too', () => {
  const say = (e) => { const { g } = make({}); g.setData({ nodes: [{ id: 'a', label: 'Ana' }, { id: 'b', label: 'Bo' }], edges: [{ from: 'a', to: 'b', ...e }] }, 'b'); rest(); return g._mirror._contextText('a', 'b'); };
  assert.equal(say({ type: 'spouse', label: 'wed 1900' }), 'Ana, partner of Bo (wed 1900)');
  assert.equal(say({ type: 'spouse', label: 'wed 1900', certainty: 'uncertain' }), 'Ana, partner of Bo (wed 1900, uncertain)');
  assert.equal(say({ type: 'spouse', label: 'Partner' }), 'Ana, partner of Bo', 'not twice the same');
  assert.equal(say({ type: 'parent' }), 'Ana, parent of Bo');
  assert.equal(say({ type: 'share', label: 'shares a root' }), 'Ana, shares a root Bo', 'as in 0.2: names that share a root, not an owner');
  assert.equal(say({ type: 'share', label: '1/2' }), 'Ana, holds 1/2 of Bo');
});

test('a "+N" of the page’s own: its tooltip and its button say its label', () => {
  const { g, el } = make({});
  g.setData({ nodes: [{ id: 'a', label: 'Ana' }, { id: 's', type: 'stub', label: 'F4 forms' }, { id: 't', type: 'stub', label: '+12 more', count: 12 }], edges: [{ from: 'a', to: 's' }, { from: 'a', to: 't' }] }, 'a'); rest();
  const tip = (id) => { g._hover(null); g._hover({ kind: 'node', id }, 10, 10); return el.querySelectorAll('div').find(d => /mg-tip/.test(d.className)).innerHTML; };
  assert.match(tip('s'), /F4 forms/); assert.match(tip('t'), /\+12 more/);
  assert.equal(g._mirror.items.get('s').btn.textContent, 'F4 forms');
  assert.equal(g._mirror.items.get('t').btn.textContent, '12 more');
});

test('only what came into view is counted as shown', async () => {
  const { g, live } = make({ layout: 'ownership', theme: 'estate', layoutOptions: { holdings: false } });
  g.setData({ nodes: [{ id: 'p', type: 'parcel', label: '1' }, { id: 'o', label: 'Ana' }], edges: [{ from: 'o', to: 'p', type: 'owns', label: '1/1' }] }, 'p'); rest(); await tick(60);
  g._mirror.silence();
  g.addNeighbors('o', { nodes: ['q', 'r'].map(id => ({ id, type: 'parcel', label: id })), edges: ['q', 'r'].map(id => ({ from: 'o', to: id, type: 'owns', label: '1/2' })) }); rest(); await tick(60);
  assert.ok(g.getScene().nodes.some(n => n.toggle === 'holdings' && n.count === 2) && !g.getScene().nodes.some(n => n.id === 'q'));
  assert.equal(live(), '', 'they are behind a "+2"');
  g.addNeighbors('p', { nodes: [{ id: 'o2', label: 'Ivo' }], edges: [{ from: 'o2', to: 'p', type: 'owns', label: '1/3' }] }); rest(); await tick(60);
  assert.equal(live(), 'Showing 1 more: 1');
});

// ── Areas behind groups ────────────────────────────────────────────────────

const rim = (o) => [[o.x, o.y], ...Array.from({ length: 24 }, (_, i) => { const c = Math.cos(i / 12 * Math.PI), s = Math.sin(i / 12 * Math.PI); return [o.x + Math.sign(Math.round(c * 1e6)) * (o.hw - o.rr) + c * o.rr, o.y + Math.sign(Math.round(s * 1e6)) * (o.hh - o.rr) + s * o.rr]; })];
const shades = (area, [x, y]) => area.rings.filter(r => inside(r, x, y)).length % 2 === 1;
/** How far a point is from a closed line. */
const toLine = ([x, y], ring) => Math.min(...ring.map(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))); return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); }));
/** Everything shaded in the present picture that does not belong there, and members left out. */
function misplaced(g) {
  const r = g.renderer, areas = r.hullShapes(), wrong = [], { nodes, groups } = g.getScene();
  for (const { id, members, label } of groups) {
    const mine = areas.filter(a => a.group.id === id);
    for (const n of nodes) {
      const o = r.nodeState.get(n.id), all = n.type === 'stub' && n.members.every(m => members.includes(m));
      if (members.includes(n.id)) { if (mine.filter(a => rim(o).every(p => shades(a, p))).length !== 1) wrong.push(`${n.id} is ${label}`); }
      else if (!all && mine.some(a => rim(o).some(p => shades(a, p)))) wrong.push(`${n.id} is not ${label}`);
    }
  }
  return wrong;
}

test('an area goes round everybody in the group and nobody else, in every layout', () => {
  let plain = 0;
  for (const layout of ['rings', 'sectors', 'similarity', 'layered']) {
    const { g } = make({ layout, data: { ...STAR, groups: [{ id: 'g', label: 'Group', members: ['n1', 'n2', 'n3', 'n4'] }, { id: 'h', label: 'Other', members: ['n0', 'n7', 'n9'] }] }, centerId: 'n0' }); rest();
    for (const id of ['n5', 'n0', 'n2']) {
      g.setCenter(id); rest();
      assert.deepEqual(misplaced(g), [], `${layout} ${id}`);
      const r = g.renderer, own = ['n1', 'n2', 'n3', 'n4'], full = hullPolygon(own.flatMap(m => outlineCircles(r.nodeState.get(m))), 12), [h] = r.hullShapes();
      const text = (m) => { const b = r.labelPlacement.get(m), { foot } = r.lookOf(g._sceneNodeById.get(m)), o = r.nodeState.get(m); return [b?.box && !b.inside ? b.box : null, foot && { x0: o.x - foot.w / 2, x1: o.x + foot.w / 2, y0: o.y, y1: o.y + o.hh + foot.h }].filter(Boolean).map(q => ({ x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2, hw: (q.x1 - q.x0) / 2, hh: (q.y1 - q.y0) / 2, rr: 0 })); };
      if ([...r.nodeState].some(([m, o]) => !own.includes(m) && [o, ...text(m)].some(q => rim({ ...q, hw: q.hw + 6, hh: q.hh + 6, rr: q.rr + 6 }).some(([x, y]) => inside(full, x, y))))) continue;
      plain++;                                               // nobody in the way: the hull itself
      assert.equal(h.rings.length, 1);
      for (const [a, b] of [[h.rings[0], full], [full, h.rings[0]]]) for (const p of a) assert.ok(toLine(p, b) < 0.15, `${layout} ${id}: ${toLine(p, b)} px off the hull`);
    }
    g.destroy();
  }
  assert.ok(plain >= 3, `${plain}`);
});

test('no name is shaded as another language’s, in any view of the names demo', async () => {
  let beside = 0;
  const DATA = adapt(JSON.parse(readFileSync(new URL('../examples/ui_sample_network.json', import.meta.url), 'utf8'))), strayed = [];
  for (const [W, H] of [[360, 330], [390, 520], [720, 560], [844, 300], [1050, 720], [1900, 960]]) for (const { id } of DATA.nodes) {
    const { g } = make({ theme: 'names', layout: 'sectors', labels: 'inside', chipsFor: 'focus', maxChips: 6, getNeighbors: async (x) => picture(DATA, x), layoutOptions: arrangement(W, H) }, W, H);
    await g.setCenter(id); rest();
    assert.deepEqual(misplaced(g), [], `${id} ${W}x${H}`);
    // Each language is named, outside everybody else's area and off the names.
    const areas = g.renderer.hullShapes(), names = [...g.renderer.nodeState.values()];
    for (const gr of g.getScene().groups) assert.ok(areas.some(a => a.group.id === gr.id && a.at), `${id} ${W}x${H} ${gr.label}`);
    const labels = areas.filter(a => a.at).map(a => ({ ...a.at, hh: 7, rr: 0 }));
    labels.forEach((l, i) => { for (const o of [...g.renderer.captions, ...labels.slice(i + 1)]) assert.ok(gapBetween(l, { ...o, rr: 0 }) > 0, `${id} ${W}x${H}: a label lies on a heading or on another label`); });
    beside += labels.filter(l => g.renderer.captions.some(c => Math.abs(c.y - l.y) < c.hh + 7 && Math.abs(c.x - l.x) < c.hw + l.hw + 16)).length;
    for (const a of areas) if (a.at) {
      const box = { x: a.at.x, y: a.at.y, hw: a.at.hw, hh: 5, rr: 0 };
      assert.ok(!names.some(o => gapBetween(o, box) < 0), `${id} ${W}x${H}: ${a.group.label} lies on a name`);
      if (areas.some(b => b.group !== a.group && inside(b.rings[0], a.at.x, a.at.y))) strayed.push(`${id} ${W}x${H}: ${a.group.label}`);
      assert.ok(!a.rings[0].some(([x, y]) => Math.abs(x - box.x) < box.hw && Math.abs(y - box.y) < box.hh), `${id} ${W}x${H}: the outline runs through ${a.group.label}`);
    }
    g.destroy();
  }
  assert.ok(beside <= 4, `${beside} words stand beside a heading, as if they were part of it`);
  // On a phone the headings come first, and now and then no other place is left. The card says the language, too.
  assert.ok(strayed.length <= 4 && strayed.every(s => /360x330|390x520/.test(s)), `in another area: ${strayed}`);
});

test('areas come in as their members arrive, and an export shows them where they will be', () => {
  const groups = [{ id: 'g', label: 'Group', members: ['n1', 'n2', 'n3', 'n4'] }], { g } = make({ layout: 'sectors', data: { ...STAR, groups }, centerId: 'n0' }), r = g.renderer; rest();
  near(r.hullShapes()[0].alpha, 1, 0.001);
  g.setCenter('n7');
  const seen = [r.hullShapes()[0]?.alpha ?? 0], mid = r.snapshotScene({}).hulls;
  for (let n = 0; frames.length && n < 3000; n++) { frames.shift()(now += 16.7); seen.push(r.hullShapes()[0]?.alpha ?? 0); }
  assert.equal(seen[0], 0, 'gone while the names travel');
  const back = seen.slice(seen.findIndex(a => a > 0));
  assert.ok(back.some(a => a > 0.05 && a < 0.95) && back[back.length - 1] > 0.999, 'and back step by step');
  assert.deepEqual(mid, r.snapshotScene({}).hulls);
});

test('an export from any moment of a movement is complete, and leaves the movement as it is', () => {
  const start = now, groups = [{ id: 'g', label: 'Group', members: ['n1', 'n2', 'n3', 'n4'] }, { id: 'h', label: 'Other', members: ['n8', 'n9'] }];
  for (const layout of ['rings', 'sectors', 'similarity', 'layered']) {
    const film = (ask) => {
      now = start;
      const { g } = make({ layout, data: { ...STAR, groups }, centerId: 'n0' }), r = g.renderer, places = [], hulls = [];
      const shoot = () => { for (let n = 0; frames.length && n < 60; n++) { frames.shift()(now += 16.7); places.push([...r.springNodes.values()].map(s => [s.x, s.y, s.vx, s.vy, s.opacity])); if (ask) hulls.push(r.snapshotScene({}).hulls); } };
      shoot(); rest(); if (ask) { const still = r.snapshotScene({}).hulls; assert.ok(still.every(h => h.alpha > 0 && h.label)); for (const h of hulls.splice(0)) assert.deepEqual(h, still, `${layout}, just made`); }
      g.setCenter('n7'); shoot(); rest(); if (ask) { const still = r.snapshotScene({}).hulls; for (const h of hulls) assert.deepEqual(h, still, `${layout}, on the way`); }
      g.destroy(); return places;
    };
    assert.deepEqual(film(true), film(false), layout);
  }
});

test('a large scene leaves the areas out while it moves', () => {
  const big = { nodes: Array.from({ length: 200 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), edges: Array.from({ length: 199 }, (_, i) => ({ id: `e${i}`, from: 'n0', to: `n${i + 1}`, family: `F${2 + (i % 5)}` })), groups: [0, 1, 2].map(k => ({ id: `g${k}`, label: `Group ${k}`, members: Array.from({ length: 30 }, (_, i) => `n${1 + k * 7 + i * 6}`) })) };
  const { g } = make({ data: big, centerId: 'n0', layout: 'sectors' }), r = g.renderer; rest();
  assert.deepEqual(misplaced(g), []);
  let drawn = 0, done = 0; const draw = r._drawHulls, set = r._groupAreas, ready = [];
  r._drawHulls = function (ctx) { drawn++; assert.ok(!this._movingNow); ready.push(this._areas?.todo === null); draw.call(this, ctx); };
  r._groupAreas = function (steps) { const before = this._areas?.todo?.length ?? 0, out = set.call(this, steps); if (steps === 1 && this._areas.todo && before) done = Math.max(done, before - this._areas.todo.length); return out; };
  g.setCenter('n5'); rest();
  assert.ok(drawn > 0, 'and shows them at rest');
  assert.ok(ready.every(Boolean) && done === 1, 'worked out on the way, one group per frame');
  assert.deepEqual(misplaced(g), []);
  const spots = () => r.hullShapes().map(h => h.at), onTheWay = spots(); r._areas = null;
  assert.deepEqual(onTheWay, spots(), 'and named as if worked out at once');
  assert.ok(onTheWay.filter(Boolean).length > 3, 'some of the smaller areas too');
});

/** `n` names round one, in `k` groups that stand scattered among each other. */
const scattered = (n, k) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), edges: Array.from({ length: n - 1 }, (_, i) => ({ id: `e${i}`, from: 'n0', to: `n${i + 1}`, family: `F${2 + (i % 5)}` })), groups: Array.from({ length: k }, (_, g) => ({ id: `g${g}`, label: `Group ${g}`, members: Array.from({ length: n }, (_, i) => i).filter(i => (i * 7 + Math.floor(i / 3)) % k === g).map(i => `n${i}`) })) });

test('in a large scene the areas come back once, also if the reader takes hold of it on the way', () => {
  const { g } = make({ layout: 'sectors', theme: 'names', data: scattered(200, 3), centerId: 'n0' }, 1100, 760), r = g.renderer; rest();
  let shown = true; const draw = r._drawBase, film = [];
  r._drawBase = function (ctx, clip, lod) { shown = !lod; draw.call(this, ctx, clip, lod); };
  g.setCenter('n4');
  for (let i = 0; i < 300; i++) { r.interacting = i % 20 < 12; if (i % 20 === 12) r.invalidateOverlay(); if (frames.length) frames.shift()(now += 16.7); film.push(+shown); }      // as a wheel does, notch by notch
  assert.match(film.join(''), /^0+1+$/);
});

test('the labels of many areas are placed without going through every outline each time', () => {
  const { g } = make({ layout: 'sectors', theme: 'names', data: scattered(400, 8), centerId: 'n0' }, 1100, 760), r = g.renderer; rest();
  r._areas = null; while ((r._areas?.todo.length ?? 2) > 1) r._groupAreas(1);      // all but the last group, then the labels
  let reads = 0, points = 0;
  for (const a of [...r._areas.of.values()].flat()) { points += a.rings[0].length; a.rings[0] = new Proxy(a.rings[0], { get(t, k) { reads++; return t[k]; } }); }
  r._groupAreas();
  assert.ok(points > 3000 && reads < 40 * points, `${reads} times, of ${points} points`);
});

test('a "+N" stands in an area only if all it hides belongs there', () => {
  const nodes = [{ id: 'c', label: 'Centre' }, ...Array.from({ length: 12 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}`, popularity: 1 - i / 20 }))], edges = nodes.slice(1).map(n => ({ from: 'c', to: n.id, family: 'F2' }));
  const areaRound = (members) => { const { g } = make({ layout: 'sectors', layoutOptions: { maxPerSector: 6 }, data: { nodes, edges, groups: [{ id: 'g', members: ['c', ...members] }] }, centerId: 'c' }); rest(); const stub = g.getScene().nodes.find(n => n.type === 'stub'), o = g.renderer.nodeState.get(stub.id); return { stub, in: g.renderer.hullShapes().some(a => rim(o).some(p => shades(a, p))), wrong: misplaced(g) }; };
  const all = nodes.slice(1).map(n => n.id), mixed = areaRound(all.slice(0, -1)), same = areaRound(all);
  assert.ok(mixed.stub.members.includes(all[11]) && !mixed.in, 'one of the hidden is somebody else'); assert.deepEqual(mixed.wrong, []);
  assert.ok(same.in, 'all twelve are in it'); assert.deepEqual(same.wrong, []);
});

test('a "+N" that the page brings itself and lists in a group stands in its area', () => {
  const nodes = [...STAR.nodes, { id: 'more:F2', type: 'stub', label: '+4 more', count: 4, members: [] }], edges = [...STAR.edges, { id: 'm', from: 'n0', to: 'more:F2', family: 'F2' }];
  for (const layout of ['rings', 'sectors', 'similarity']) {
    const { g } = make({ layout, data: { nodes, edges, groups: [{ id: 'g', label: 'Group', members: ['n0', 'n1', 'n4', 'more:F2'] }] }, centerId: 'n0' }); rest();
    assert.deepEqual(misplaced(g), [], layout);
    g.destroy();
  }
});

/** The lines on the canvas while the areas are drawn, and how they are filled. */
function drawnAreas(r) {
  const was = r.ctx, paths = [], ctx = new Proxy(was, { get: (o, k) => (typeof o[k] !== 'function' ? o[k] : (...a) => {
    if (k === 'beginPath') paths.push({ rings: [], rule: null });
    const p = paths[paths.length - 1];
    if (k === 'moveTo') p.rings.push([a]); else if (k === 'lineTo') p.rings[p.rings.length - 1].push(a); else if (k === 'quadraticCurveTo') p.rings[p.rings.length - 1].push(a.slice(0, 2), a.slice(2));
    if (k === 'fill') p.rule = a[0] ?? 'nonzero';
    return o[k](...a); }), set: (o, k, v) => { o[k] = v; return true; } });
  r._drawHulls(ctx);
  return paths.filter(p => p.rule);
}

test('a clearing stays clear on the canvas and in an export', () => {
  const { g } = make({ layout: 'sectors', data: { ...STAR, groups: [{ id: 'g', label: 'Group', members: STAR.nodes.slice(1).map(n => n.id) }] }, centerId: 'n0' }), r = g.renderer; rest();
  const [area, more] = r.hullShapes(), [path] = drawnAreas(r), at = r.nodeState.get('n0');
  assert.equal(more, undefined); assert.equal(area.rings.length, 2);
  assert.equal(path.rule, 'evenodd'); assert.equal(path.rings.length, 2);
  assert.ok(!shades(path, [at.x, at.y]), 'the centre is not in the group');
  for (const n of STAR.nodes.slice(1)) { const o = r.nodeState.get(n.id); assert.ok(shades(path, [o.x, o.y]), n.id); }
  assert.equal(r.snapshotScene({}).hulls[0].d.match(/M/g).length, 2);
});

test('an area keeps clear of strangers’ names below or beside them, and of their other spellings', () => {
  const kinds = { foot: 0, beside: 0, chip: 0 };
  for (const layout of ['sectors', 'rings', 'similarity', 'layered']) for (const wide of [0, 400]) {
    const nodes = Array.from({ length: 22 }, (_, i) => ({ id: `n${i}`, label: `Longer name ${i}`, type: i % 4 ? 'form' : 'image', chips: [{ id: `c${i}`, label: `Ч${i}` }] })), mine = nodes.filter((_, i) => i % 3 !== 1).map(n => n.id);
    const { g } = make({ layout, perf: { widenMaxNodes: wide }, chipsFor: 'all', data: { nodes, edges: nodes.slice(1).map((n, i) => ({ from: i < 10 ? 'n0' : `n${i % 10}`, to: n.id, family: `F${2 + (i % 4)}` })), groups: [{ id: 'g', members: mine }] }, centerId: 'n0' }); rest();
    const r = g.renderer, areas = r.hullShapes();
    for (const n of g.getScene().nodes) if (!mine.includes(n.id)) {
      const o = r.nodeState.get(n.id), lp = r.labelPlacement.get(n.id), { foot } = r.lookOf(n), boxes = [];
      if (foot) boxes.push(['foot', o.x - foot.w / 2, o.y + o.hh, o.x + foot.w / 2, o.y + o.hh + foot.h]);
      if (lp?.box && !lp.inside) boxes.push(['beside', lp.box.x0, lp.box.y0, lp.box.x1, lp.box.y1]);
      for (const b of r.chipOffsets(n)) boxes.push(['chip', o.x + b.x, o.y + b.y, o.x + b.x + b.w, o.y + b.y + b.h]);
      for (const [kind, x0, y0, x1, y1] of boxes) { kinds[kind]++; assert.ok(![x0 + 2, (x0 + x1) / 2, x1 - 2].some(x => [y0 + 2, (y0 + y1) / 2, y1 - 2].some(y => areas.some(a => shades(a, [x, y])))), `${layout} ${wide}: ${kind} of ${n.id}`); }
    }
    g.destroy();
  }
  assert.ok(Object.values(kinds).every(Boolean), JSON.stringify(kinds));
});

test('the padding of a group is what the page asks for', () => {
  const width = (padding) => { const { g } = make({ layout: 'sectors', data: { ...STAR, groups: [{ id: 'g', members: ['n1'], padding }] }, centerId: 'n0' }); rest(); const xs = g.renderer.hullShapes()[0].rings[0].map(p => p[0]); g.destroy(); return Math.max(...xs) - Math.min(...xs); };
  near(width(30) - width(10), 40, 0.5);
});

test('areas come in once: names that only pass through their places do not bring them in', async () => {
  const DATA = adapt(JSON.parse(readFileSync(new URL('../examples/ui_sample_network.json', import.meta.url), 'utf8')));
  const { g } = make({ theme: 'names', layout: 'sectors', getNeighbors: async (x) => picture(DATA, x), layoutOptions: arrangement(1050, 720) }, 1050, 720), r = g.renderer;
  await g.setCenter('radovan-hr'); rest();
  for (const id of ['friedrich-de', 'radovan-hr', 'muhammad-ar']) {
    await g.setCenter(id);
    const seen = new Map();
    for (let n = 0; frames.length && n < 3000; n++) { frames.shift()(now += 16.7); for (const { id: k } of r.groups) seen.set(k, [...(seen.get(k) ?? []), Math.max(0, ...r.hullShapes().filter(h => h.group.id === k).map(h => h.alpha))]); }
    for (const [k, a] of seen) { let top = 0; for (const v of a) { assert.ok(v > top - 0.1, `${id}, ${k}: ${top} and then ${v}`); top = Math.max(top, v); } assert.ok(top > 0.99); }
  }
});

test('two groups with the same member: both names, side by side, next to it', () => {
  const groups = [{ id: 'g', label: 'First', members: ['n1'] }, { id: 'h', label: 'Second', members: ['n1'] }];
  for (const layout of ['rings', 'sectors', 'similarity', 'layered']) {
    const { g } = make({ layout, data: { ...STAR, groups }, centerId: 'n0' }), r = g.renderer; rest();
    const [a, b] = r.hullShapes().map(h => ({ ...h.at, hh: 7, rr: 0 })), all = [...r.nodeState].map(([id, o]) => [id, gapBetween(o, a), gapBetween(o, b)]);
    assert.ok(gapBetween(a, b) > 0, layout);
    for (const k of [1, 2]) assert.equal(all.sort((x, y) => x[k] - y[k])[0][0], 'n1', `${layout}: nearest to the name it is about`);
    g.destroy();
  }
});

/** Names at fixed places, all linked to the first. */
const placed = (places, groups, W, H) => make({ layout: (gr) => new Map(gr.nodes.map(n => [n.id, { x: n.x, y: n.y }])), data: { nodes: places.map(([id, x, y]) => ({ id, label: id, x, y })), edges: places.slice(1).map(([id]) => ({ from: places[0][0], to: id })), groups }, centerId: places[0][0] }, W, H).g;

test('the name of a group: in sight, at the largest of its areas first, at a small one only where it fits', () => {
  let g = placed([['c', 500, 300], ['far', 80, 80]], [{ id: 'g', label: 'A rather long name for a group', members: ['far'] }]), r = g.renderer; rest();
  let [{ at }] = r.hullShapes();
  assert.ok(at.x - at.hw >= r.nodeState.get('far').x - r.nodeState.get('far').hw - 12.5, 'does not stick out to the left of everything');

  // 'both' is a small area of the first group, but all there is of the second
  const wall = Array.from({ length: 9 }, (_, i) => [`w${i}`, 330, 40 * i - 160]);
  g = placed([['a', 0, 0], ['b', 110, 0], ...wall, ['both', 640, 0]], [{ id: 'g', label: 'First', members: ['a', 'b', 'both'] }, { id: 'h', label: 'Other', members: ['both'] }]); r = g.renderer; rest();
  let [, small, own] = r.hullShapes();
  assert.deepEqual([small.group.id, own.group.id], ['g', 'h']);
  assert.ok(own.at && (!small.at || small.at.y > own.at.y), 'the better place is for the group that has no other');

  // round the small area there is room for a name, but it would stand nearer to others
  const round = Array.from({ length: 8 }, (_, i) => [`s${i}`, 640 + 100 * Math.cos(i * Math.PI / 4), 72 * Math.sin(i * Math.PI / 4)]);
  g = placed([['a', 0, 0], ['b', 110, 0], ...wall, ['small', 640, 0], ...round], [{ id: 'g', label: 'First', members: ['a', 'b', 'small'] }]); r = g.renderer; rest();
  const areas = r.hullShapes();
  assert.equal(areas.length, 2); assert.ok(areas[0].at); assert.equal(areas[1].at, null);
});

test('the label of the topmost area stands right above it, whatever its padding', () => {
  for (const padding of [undefined, 0, 8, 16, 20, 30]) for (const n of [6, 9, 13]) {
    const { g } = make({ layout: 'sectors', theme: 'names', data: { nodes: STAR.nodes.slice(0, n), edges: STAR.edges.slice(0, n - 1), groups: [{ id: 'g', label: 'Group', padding, members: STAR.nodes.slice(0, n).map(x => x.id) }] }, centerId: 'n0' }); rest();
    const [h] = g.renderer.hullShapes(), top = Math.min(...h.rings[0].map(p => p[1]));
    assert.ok(h.at.y + 7 < top, `padding ${padding}, ${n} names: at ${h.at.y}, the area begins at ${top}`);
    g.destroy();
  }
  const { g } = make({ layout: 'family', theme: 'genealogy', data: { ...LINE, groups: [{ id: 'g', label: 'Born before 1900', members: ['f', 'ff', 'fff', 'ffm', 'mm'] }] }, centerId: 'me' }, 390, 700); rest();
  const { at } = g.renderer.hullShapes()[0], { panX, scale } = g.view;
  assert.ok((at.x - at.hw) * scale + panX > 0 && (at.x + at.hw) * scale + panX < 390, 'and on a phone within the window');
});

test('a label lies over something else only if no area of the group has a free place', () => {
  // two names in a crowd, where no label fits, and one that stands alone
  const crowd = []; for (let y = -132; y <= 132; y += 33) for (let x = -308; x <= 418; x += 66) if (y || x < -30 || x > 140) crowd.push([`s${crowd.length}`, x, y]);
  const areas = (members) => { const g = placed([['a', 22, 0], ['b', 88, 0], ...crowd, ['alone', 900, 0]], [{ id: 'g', label: 'First', members }]); rest(); return g.renderer.hullShapes(); };
  const [two, one] = areas(['a', 'b', 'alone']);
  assert.equal(two.own.size, 2); assert.equal(two.at, null); assert.ok(one.at, 'only the free one');
  assert.ok(areas(['a', 'b'])[0].at, 'better there than nowhere');
});

test('an area whose names a filter fades is faint too, but one label of the group stays readable', () => {
  const wall = Array.from({ length: 9 }, (_, i) => [`w${i}`, 330, 40 * i - 160]), g = placed([...wall, ['a', 0, 0], ['b', 110, 0], ['c', 640, 0]], [{ id: 'g', label: 'First', members: ['a', 'b', 'c'] }]), r = g.renderer; rest();
  const labels = () => (g.toSVG().match(/<text[^>]*>First</g) ?? []).map(t => +(t.match(/fill-opacity="([\d.]+)"/)?.[1] ?? 1)), of = () => r.hullShapes().map(h => [h.own.size, h.alpha > 0.9, h.labelAlpha > 0.9]);
  assert.deepEqual(of(), [[2, true, true], [1, true, true]]); assert.deepEqual(labels(), [1, 1]);
  g.setFilter({ node: n => n.id !== 'c' }); rest();
  assert.deepEqual(of(), [[2, true, true], [1, false, false]]); assert.ok(labels()[0] === 1 && labels()[1] < 0.5);
  g.setFilter({ node: n => n.id !== 'a' && n.id !== 'b' }); rest();
  assert.deepEqual(of(), [[2, false, false], [1, true, true]]); assert.ok(labels()[0] < 0.5 && labels()[1] === 1);
  g.setFilter(null); rest(); assert.deepEqual(labels(), [1, 1]);
});

test('the words of areas are whole in an export, and are placed again, not the areas, for another first view', () => {
  const area = (label) => { const { g } = make({ layout: 'sectors', theme: 'names', data: { ...STAR, groups: [{ id: 'g', label, members: ['n1', 'n4', 'n7'] }] }, centerId: 'n0' }, 700, 520); rest(); return g; };
  const long = area('A name for an area that is much longer than the names in it are wide, and than any page should have'), g = area('Croatian'), r = g.renderer;
  for (const one of [long, g]) {
    const [x0, y0, w, h] = one.toSVG().match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    for (const { at } of one.renderer.hullShapes()) assert.ok(at && at.x - at.hw >= x0 && at.x + at.hw <= x0 + w && at.y - 7 >= y0 && at.y + 7 <= y0 + h, `${JSON.stringify(at)} in ${x0} ${y0} ${w} ${h}`);
  }
  const of = () => r.hullShapes().map((q) => q.rings), areas = r._areas.of, rings = of(), { at } = r.hullShapes()[0], sight = r.sight;
  assert.ok(sight.window.x1 > sight.window.x0 && sight.buttons);
  g.resetView(); rest(); assert.equal(r.sight, sight, 'the same view is no other view');
  r.sight = { ...sight, buttons: { x0: at.x - at.hw - 4, y0: at.y - 9, x1: at.x + at.hw + 4, y1: at.y + 9 } }; r.invalidate(); rest();
  const next = r.hullShapes()[0].at;
  assert.ok(Math.abs(next.x - at.x) >= 2 * at.hw || Math.abs(next.y - at.y) >= 14, 'away from the buttons');
  assert.ok(r._areas.of === areas && of().every((q, i) => q === rings[i]), 'the areas are the same ones');
});

test('who has zoomed in and opens a "+N" finds the words of areas where they stand in the whole picture', () => {
  for (const seed of [0, 13, 37]) {                                        // here they went astray while the view before still counted
    let q = seed * 7919 + 13;
    const next = (n) => { q = (q * 1103515245 + 12345) % 2147483648; return Math.floor(q / 2147483648 * n); }, N = 18 + next(30), G = 2 + next(3), nodes = [{ id: 'c', label: 'Radovan' }], edges = [];
    for (let i = 0; i < N; i++) {
      nodes.push({ id: `n${i}`, label: ['Ana', 'Friedrich', 'Johannes', 'Mira', 'Ulf', 'Konstantin'][next(6)] + i, popularity: next(100) / 100 });
      edges.push({ from: 'c', to: `n${i}`, family: ['F2', 'F3', 'F4', 'F5', 'F7'][next(3 + seed % 3)] });
    }
    const groups = ['Slavic', 'Germanic', 'Semitic', 'Romance'].slice(0, G).map((label, j) => ({ id: label, label, members: nodes.filter((n, i) => i && (i * 7 + Math.floor(i / 3)) % G === j).map((n) => n.id) }));
    const { g } = make({ layout: 'sectors', theme: 'names', layoutOptions: { maxPerSector: 4 }, data: { nodes, edges, groups }, centerId: 'c' }, 390, 664); rest();
    const words = () => g.renderer.hullShapes().filter((h) => h.at).map((h) => [h.group.label, Math.round(h.at.x), Math.round(h.at.y)]);
    g.zoomTo(g.view.scale * 1.7); rest();
    g.expandStub(g.getScene().nodes.find((n) => n.type === 'stub').id); rest();
    const there = words();
    assert.ok(there.length);
    g.fitView(); rest(); assert.ok(g.renderer.sight);
    const whole = words();
    for (const w of there) assert.ok(whole.some((x) => String(x) === String(w)), `${seed}: ${w}, later ${whole.join(' ')}`);
    g.destroy();
  }
});

test('headings of two lines and the words of areas are inside what an export and the layer are cut to', () => {
  for (const [n, W, H] of [[4, 390, 600], [7, 390, 600], [13, 390, 700], [13, 1000, 700]]) for (const areas of [true, false]) {
    const data = { nodes: STAR.nodes.slice(0, n), edges: STAR.edges.slice(0, n - 1), groups: areas ? [{ id: 'g', label: 'A name for an area that is longer than the names in it are wide', members: ['n1', 'n2'] }] : [] };
    const { g } = make({ layout: 'sectors', theme: 'names', layoutOptions: { sectorLabels: { F2: 'In other languages', F3: 'Names of the same origin', F4: 'Short and pet forms' } }, data, centerId: 'n0' }, W, H), r = g.renderer; rest();
    const b = r._sceneBounds(), words = r.hullShapes().filter((h) => h.at).map((h) => ({ ...h.at, hh: 7, t: h.group.label }));
    assert.ok(r.captions.length === 3 && words.length > 0 === areas);
    for (const c of [...r.captions, ...words]) assert.ok(c.y - c.hh >= b.y0 && c.y + c.hh <= b.y1 && c.x - c.hw >= b.x0 && c.x + c.hw <= b.x1, `${n} names, ${W}x${H}: ${c.t}`);
    g.destroy();
  }
});

test('a heading whose names a filter fades is as faint in an export as on the screen', () => {
  const { g } = make({ layout: 'sectors', theme: 'names', layoutOptions: { sectorLabels: { F2: 'First', F3: 'Second' } }, data: STAR, centerId: 'n0' }); rest();
  const say = () => ['First', 'Second'].map((t) => +(g.toSVG().match(new RegExp(`<text[^>]*>${t}<`))[0].match(/fill-opacity="([\d.]+)"/)?.[1] ?? 1));
  assert.deepEqual(say(), [1, 1]);
  g.setFilter({ edge: (e) => e.family !== 'F2' }); rest();
  assert.deepEqual(say(), [g.theme.fadeAlpha, 1]);
});

test('areas keep their shape when a phone’s address bar comes and goes', () => {
  coarse = true;
  try {
    const { g, el } = make({ layout: 'sectors', perf: { widenMaxNodes: 0 }, data: { ...STAR, groups: [{ id: 'g', label: 'Group', members: ['n1', 'n2', 'n3', 'n5', 'n8'] }] }, centerId: 'n0' }, 390, 760), r = g.renderer; rest();
    assert.ok([...r.labelPlacement.values()].some(p => p.box && !p.inside), 'some names stand beside or below their discs');
    const shape = () => { const c = g.positionOf('n0'); return r.hullShapes().map(h => h.rings.map(q => q.map(([x, y]) => [Math.round(x - c.x), Math.round(y - c.y)]))); }, was = shape();
    for (const H of [704, 760]) { resize(g, el, 390, H, true); rest(); assert.deepEqual(shape(), was, `${H} px`); }
  } finally { coarse = false; }
});

test('areas and the marks of a layout: a card shown again belongs, a button is in nobody’s way', () => {
  const nodes = [{ id: 'p', type: 'parcel', label: '1204/3' }, { id: 'q', type: 'parcel', label: '88/1' }, { id: 'o', type: 'person', label: 'Ana' }, { id: 'u', type: 'person', label: 'Ivo' }], owns = (a, b) => ({ from: a, to: b, type: 'owns', label: '1/2' });
  const { g } = make({ layout: 'ownership', layoutOptions: { holdings: true }, theme: 'estate', data: { nodes, edges: [owns('o', 'p'), owns('u', 'p'), owns('o', 'q'), owns('u', 'q')], groups: [{ id: 'g', members: ['q'] }] }, centerId: 'p' }); rest();
  const cards = g.getScene().nodes, again = cards.find(n => n.toggle === 'also'), areas = g.renderer.hullShapes(), whole = (id) => areas.filter(a => rim(g.renderer.nodeState.get(id)).every(p => shades(a, p))).length;
  assert.equal(again?.of, 'q');
  assert.deepEqual(cards.map(n => [n.id, whole(n.id)]), cards.map(n => [n.id, +(n.id === 'q' || n === again)]));

  // everybody is in the group: the area is the plain hull, whatever buttons stand on it
  let buttons = 0;
  for (const id of ['me', 'f', 'ff']) {
    const { g } = make({ layout: 'family', theme: 'genealogy', data: { ...LINE, groups: [{ id: 'g', members: LINE.nodes.map(n => n.id) }] }, centerId: id }, 800, 700); rest();
    buttons += g.getScene().nodes.filter(n => n.toggle && n.toggle !== 'also').length;
    assert.deepEqual(g.renderer.hullShapes().map(h => h.rings.length), [1], id);
    const [{ rings: [ring] }] = g.renderer.hullShapes(), own = g.getScene().nodes.filter(n => n.type !== 'stub').flatMap(n => outlineCircles(g.renderer.nodeState.get(n.id)));
    for (const p of hullPolygon(own, 12)) assert.ok(toLine(p, ring) < 0.5, `${id}: ${toLine(p, ring)}`);
  }
  assert.ok(buttons > 0);
});

test('a device that falls behind gets hairlines while a large scene moves, and full lines at rest', () => {
  const big = { nodes: Array.from({ length: 200 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` })), edges: Array.from({ length: 199 }, (_, i) => ({ id: `e${i}`, from: 'n0', to: `n${i + 1}`, family: 'F2' })) };
  const { g } = make({ data: big, centerId: 'n0', layout: 'rings' }), r = g.renderer; rest();
  const widths = []; Object.defineProperty(r.ctx, 'lineWidth', { set: (v) => widths.push(v), configurable: true });
  const go = (id, ms) => { g.setCenter(id); const seen = []; for (let n = 0; frames.length && n < 400; n++) { widths.length = 0; frames.shift()(now += ms); if (widths.length) seen.push([r._movingNow, widths.some(w => Math.abs(w - 0.99 / r._scale / r._dpr) < 1e-9)]); } return seen; };
  const fast = go('n5', 16.7);
  assert.ok(fast.length > 10 && fast.every(([, thin]) => !thin), 'a fast one never does');
  const slow = go('n9', 100);
  assert.deepEqual(slow.slice(0, 2).map(q => q[1]), [false, false]);
  assert.ok(slow.filter(q => q[0]).length > 3 && slow.slice(3).every(([moving, thin]) => moving === thin), 'from the third slow frame on, until it rests');
  assert.ok(go('n0', 100).every(([moving, thin]) => moving === thin), 'the next time from the start');
  go('n3', 16.7);
  assert.ok(go('n8', 16.7).every(([, thin]) => !thin), 'it has caught up');
});

test('a graph without headings fits as well as the same one with them: a little smaller before a name starts cut or under the buttons', () => {
  coarse = true;
  try {
    const names = (n) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Radoslava ${i}` })), edges: Array.from({ length: n - 1 }, (_, i) => ({ from: 'n0', to: `n${i + 1}`, family: `F${2 + (i % 4)}` })) });
    let tight = 0;
    for (const n of [8, 11, 14, 17]) for (const W of [360, 390]) for (let H = 340; H <= 480; H += 20) {
      const at = [undefined, (f) => `Heading ${f}`].map((sectorLabels) => { const { g } = make({ layout: 'sectors', theme: 'names', layoutOptions: { sectorLabels } }, W, H); g.setData(names(n), 'n0'); rest(); const o = { ...hidden(g, W, H), scale: g.view.scale }; g.destroy(); return o; });
      if (at[1].cut.length || at[1].under.length) continue;
      assert.deepEqual([at[0].cut, at[0].under], [[], []], `${n} names, ${W}×${H}`);
      if (at[0].scale < 0.86 * 0.88 - 1e-6) tight++;
    }
    assert.ok(tight, 'one that fits only with the last step');
  } finally { coarse = false; }
});
