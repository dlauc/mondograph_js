// The camera, and keeping nodes apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeContainer } from './helpers/fakedom.js';
import { fitTo, nudge, clampPan, mixView } from '../src/view.js';
import { declutter, seat, spreadRows, placeCaptions } from '../src/layouts/declutter.js';
import { gapBetween, reach, insideOutline, crosses } from '../src/shapes.js';
import { wrapText, inTwo } from '../src/textfit.js';

installFakeDom();
const { MondoGraph } = await import('../src/index.js');

const pad = { l: 10, t: 10, r: 10, b: 10 }, anchor = { x: 0, y: 0 };
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);

test('fitTo shows everything, centred, no larger than max', () => {
  const v = fitTo({ x0: -50, y0: -20, x1: 50, y1: 20 }, { W: 800, H: 600, pad, min: 0.8, max: 1.2, anchor });
  assert.equal(v.scale, 1.2);
  assert.ok(v.whole);
  near(v.panX, 400); near(v.panY, 300);
});

test('fitTo keeps text readable: what does not fit starts at the anchor, without empty space', () => {
  const box = { x0: -2000, y0: -100, x1: 300, y1: 100 }, o = { W: 800, H: 600, pad, min: 0.8, max: 1.2, anchor };
  const v = fitTo(box, o);
  assert.equal(v.scale, 0.8);
  assert.ok(!v.whole);
  near(300 * v.scale + v.panX, 790);                                   // the right end of the content is at the right edge
  assert.equal(fitTo(box, { ...o, part: 0.95 }).scale, 0.95);
});

test('nudge moves a view aside as little as it takes, and only within the room that is left', () => {
  const box = { x0: 0, y0: 0, x1: 100, y1: 100 }, o = { W: 200, H: 400, pad }, v = { scale: 1, panX: 50, panY: 150 };
  assert.equal(nudge(v, box, o, () => true), v);
  assert.deepEqual(nudge(v, box, o, (x) => x.panY <= 100), { scale: 1, panX: 50, panY: 97.5 });       // up, 3 of 8 steps of the 140 there are
  assert.deepEqual(nudge(v, box, o, (x) => x.panX >= 85), { scale: 1, panX: 85, panY: 150 });
  assert.equal(nudge(v, box, o, (x) => x.panY < 9), undefined);
});

test('names get out of the way of the view buttons, and the headings stay, too: the picture moves aside, and shrinks no further than it must', () => {
  let aside = 0;
  const names = (n) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Radoslava ${i}` })), edges: Array.from({ length: n - 1 }, (_, i) => ({ from: 'n0', to: `n${i + 1}`, family: `F${2 + (i % 4)}` })) });
  for (const [W, H, ...counts] of [[390, 465, 6, 9, 12, 14], [360, 441, 6, 12, 15, 16], [390, 418, 7, 14], [844, 390, 12], [1000, 640, 14]]) for (const n of counts) {
    const el = makeContainer(), create = document.createElement;
    Object.assign(el, { offsetWidth: W, offsetHeight: H });
    document.createElement = (t) => Object.assign(create(t), t === 'canvas' ? { offsetWidth: W, offsetHeight: H } : {});
    const g = new MondoGraph({ container: el, theme: 'names', layout: 'sectors', layoutOptions: { sectorLabels: (f) => `Heading ${f}` }, data: names(n), centerId: 'n0' }), r = g.renderer, v = r.viewTarget, c = g._controls.box(W, H);
    document.createElement = create;
    const covered = [...g._shapes()].map(([id, s]) => ({ ...s, ...g._targets.get(id) })).concat(r.captions)
      .filter((s) => (s.x + s.hw) * v.scale + v.panX > c.x0 && (s.x - s.hw) * v.scale + v.panX < c.x1 && (s.y + (s.dy ?? 0) + s.hh) * v.scale + v.panY > c.y0 && (s.y + (s.dy ?? 0) - s.hh) * v.scale + v.panY < c.y1);
    assert.deepEqual(covered.map((s) => s.t ?? s.x), [], `${n} names, ${W}x${H}`);
    // The largest size at which there is a free place at all, found by trying.
    const b = g._bounds(), p = W < 560 || H < 460 ? 10 : 18, o = { W, H, pad: { l: p, t: p, r: p, b: p } }, sized = (max) => fitTo(b, { ...o, min: 0, max, anchor });
    const free = (q) => ![...g._shapes()].map(([id, s]) => ({ ...s, ...g._targets.get(id) })).concat(r.captions).some((s) => (s.x + s.hw) * q.scale + q.panX > c.x0 && (s.x - s.hw) * q.scale + q.panX < c.x1 && (s.y + (s.dy ?? 0) + s.hh) * q.scale + q.panY > c.y0 && (s.y + (s.dy ?? 0) - s.hh) * q.scale + q.panY < c.y1);
    let best = sized(1.4).scale; while (!nudge(sized(best), b, o, free)) best *= 0.995;
    assert.ok(v.scale > best * 0.97, `${n} names, ${W}x${H}: ${v.scale} instead of ${best}`);
    if (!free(sized(v.scale)) && v.scale > sized(1.4).scale * 0.999) aside++;
    assert.equal(r.captions.length, 4, `${n} names, ${W}x${H}`);
    const at = JSON.stringify([v, r.captions]);
    g.resetView();
    assert.equal(JSON.stringify([r.viewTarget, r.captions]), at, 'the same again');
    g.destroy();
  }
  assert.ok(aside, 'one that only had to move');
});

test('the content cannot be pushed out of sight', () => {
  const b = { x0: 0, y0: 0, x1: 400, y1: 300 };
  const v = clampPan({ scale: 1, panX: 5000, panY: -5000 }, b, 800, 600);
  assert.ok(v.panX <= 800 - 80 && 300 + v.panY >= 80);
});

test('mixView starts and ends exactly at the two views', () => {
  const a = { scale: 1, panX: 0, panY: 0 }, b = { scale: 2, panX: -400, panY: -300 };
  assert.deepEqual(mixView(a, b, 0), a);
  const e = mixView(a, b, 1);
  near(e.scale, 2); near(e.panX, -400); near(e.panY, -300);
});

const disc = (r) => ({ hw: r, hh: r, rr: r }), pill = (hw, hh) => ({ hw, hh, rr: hh });

test('outlines: distance between them, reach along a direction, inside', () => {
  near(gapBetween({ x: 0, y: 0, ...disc(10) }, { x: 30, y: 0, ...disc(10) }), 10);
  near(gapBetween({ x: 0, y: 0, ...pill(40, 10) }, { x: 70, y: 0, ...disc(10) }), 20);
  assert.ok(gapBetween({ x: 0, y: 0, ...pill(40, 10) }, { x: 45, y: 0, ...disc(10) }) < 0);
  near(reach(pill(40, 10), 1, 0), 40); near(reach(pill(40, 10), 0, 1), 10);
  assert.ok(insideOutline({ x: 0, y: 0, ...pill(40, 10) }, 38, 0) && !insideOutline({ x: 0, y: 0, ...pill(40, 10) }, 38, 9));
});

/** A crowded, repeatable set of names around a centre. */
function crowd(n) {
  const targets = new Map([['c', { x: 400, y: 300 }]]), shapes = new Map([['c', { ...pill(60, 24), fixed: true }]]);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399963, r = 60 + (i % 7) * 22;
    targets.set(`n${i}`, { x: 400 + Math.cos(a) * r, y: 300 + Math.sin(a) * r });
    shapes.set(`n${i}`, i % 3 ? pill(26 + (i % 5) * 8, 17) : disc(16));
  }
  return [targets, shapes];
}
const closest = (targets, shapes) => {
  const l = [...targets].map(([id, p]) => ({ ...p, ...shapes.get(id) }));
  let g = Infinity;
  l.forEach((a, i) => l.slice(i + 1).forEach((b) => { g = Math.min(g, gapBetween(a, b)); }));
  return g;
};

test('declutter leaves no overlap, keeps the fixed node, and is repeatable', () => {
  for (const n of [5, 24, 60, 120]) {
    const [t, s] = crowd(n), [t2, s2] = crowd(n);
    declutter(t, s, { W: 800, H: 600, gap: 8 });
    declutter(t2, s2, { W: 800, H: 600, gap: 8 });
    assert.ok(closest(t, s) > 0, `${n} nodes: ${closest(t, s)}`);
    assert.deepEqual(t.get('c'), { x: 400, y: 300 });
    assert.deepEqual([...t], [...t2]);
  }
});

test('declutter does not move what is already apart', () => {
  const t = new Map([['a', { x: 100, y: 100 }], ['b', { x: 300, y: 100 }]]), s = new Map([['a', disc(20)], ['b', disc(20)]]);
  declutter(t, s, { W: 800, H: 600, gap: 8 });
  assert.deepEqual([...t.values()], [{ x: 100, y: 100 }, { x: 300, y: 100 }]);
});

test('spreadRows keeps the order in each row and separates neighbours', () => {
  const t = new Map(['a', 'b', 'c'].map((id, i) => [id, { x: 100 + i * 10, y: 50 }])), s = new Map(['a', 'b', 'c'].map(id => [id, pill(40, 16)]));
  t.set('d', { x: 110, y: 60 }); s.set('d', pill(40, 16));
  spreadRows(t, s, new Map([['a', 0], ['b', 0], ['c', 0], ['d', 1]]), { gap: 10, rowGap: 20 });
  assert.ok(t.get('a').x < t.get('b').x && t.get('b').x < t.get('c').x);
  assert.ok(closest(t, s) >= 9.9);
});

test('captions stand clear of nodes and of each other', () => {
  const [t, s] = crowd(20);
  declutter(t, s, { W: 800, H: 600, gap: 8 });
  const familyOf = (id) => (id === 'c' ? null : `F${+id.slice(1) % 4}`);
  const caps = placeCaptions([0, 1, 2, 3].map(i => ({ family: `F${i}`, start: i * 1.5, end: i * 1.5 + 1.5 })), t, s, { cx: 400, cy: 300, sx: 1, sy: 1, familyOf, text: (f) => ({ t: `Sector ${f}`, w: 70 }) });
  assert.ok(caps.length >= 3);
  caps.forEach((c, i) => {
    for (const [id, p] of t) assert.ok(gapBetween({ ...c, rr: 0 }, { ...p, ...s.get(id) }) > -1, `${c.t} on ${id}`);
    for (const d of caps.slice(i + 1)) assert.ok(gapBetween({ ...c, rr: 0 }, { ...d, rr: 0 }) > -1);
  });
});

test('a heading goes where the drawing, as shown in the window, gets least smaller; those under the buttons go elsewhere', () => {
  const t = new Map([['c', { x: 0, y: 0 }], ['a', { x: -100, y: 0 }]]), s = new Map([['c', { hw: 40, hh: 34, rr: 34, dy: 0 }], ['a', { hw: 40, hh: 20, rr: 20, dy: 0 }]]);
  const o = { cx: 0, cy: 0, sx: 1, sy: 1, familyOf: (id) => (id === 'a' ? 'F' : null), text: () => ({ t: 'Some words', w: 90 }) }, place = (more) => placeCaptions([{ family: 'F' }], t, s, { ...o, ...more });
  assert.ok(Math.abs(place({ W: 300, H: 700 })[0].y) > 20, 'above or below, in a narrow window');
  const [wide] = place({ W: 1200, H: 300 });
  assert.ok(wide.x < -140 && wide.y === 0, 'beside, in a low one');
  const window = { x: -60, y: 0, hw: 100, hh: 100 }, buttons = { x: -100, y: -60, hw: 60, hh: 40, rr: 0 };
  assert.ok(place({ W: 300, H: 700, window, buttons })[0].y > 20);
  assert.deepEqual(place({ window: { ...window, hh: 21 }, buttons }), [], 'no room at all');
});

test('a heading keeps off the lines of the name it stands beside, if there is another place', () => {
  const t = new Map([['c', { x: 0, y: 0 }], ['a', { x: 0, y: -120 }], ['b', { x: 0, y: -260 }], ['l', { x: -200, y: 0 }], ['r', { x: 200, y: 0 }]]), s = new Map([...t.keys()].map((id) => [id, { hw: 30, hh: 18, rr: 18 }]));
  const place = (edges) => placeCaptions([{ family: 'F' }], t, s, { cx: 0, cy: 0, sx: 1, sy: 1, W: 600, H: 700, familyOf: (id) => (id === 'a' ? 'F' : null), text: () => ({ t: 'Some words', w: 70 }), edges })[0];
  assert.ok(place().x === 0 && place().y < -130, 'above its name, away from the middle');
  const on = place([{ from: 'a', to: 'b' }]);
  assert.ok(!crosses({ ...on, rr: 0 }, 0, -120, 0, -260) && !crosses({ ...on, rr: 0 }, 0, -120, 0, 0), JSON.stringify(on));
  assert.deepEqual(place([{ from: 'b', to: 'c' }, { from: 'a', to: 'gone' }]), place(), 'the lines of others do not count');
});

test('sector headings: one line where there is room, at most two on a phone, never cut', () => {
  const m = (t) => t.length * 6;
  assert.deepEqual(['Lineage', 'Same origin', 'In other languages', 'Short and pet forms'].map((t) => inTwo(t, m)), [['Lineage'], ['Same origin'], ['In other', 'languages'], ['Short and', 'pet forms']]);
  assert.deepEqual(inTwo('Donaudampfschifffahrt', m), ['Donaudampfschifffahrt']);
  const data = { nodes: ['c', 'a', 'b', 'd', 'e'].map((id) => ({ id, label: `Name ${id}` })), edges: ['a', 'b'].map((id) => ({ from: 'c', to: id, family: 'F2' })).concat(['d', 'e'].map((id) => ({ from: 'c', to: id, family: 'F5' }))) };
  for (const [W, H, most] of [[390, 465, 2], [360, 440, 2], [900, 700, 1]]) {
    const el = makeContainer(), create = document.createElement;
    Object.assign(el, { offsetWidth: W, offsetHeight: H });
    document.createElement = (t) => Object.assign(create(t), t === 'canvas' ? { offsetWidth: W, offsetHeight: H } : {});
    const g = new MondoGraph({ container: el, theme: 'names', layout: 'sectors', layoutOptions: { sectorLabels: { F2: 'In other languages', F5: 'Short and pet forms' } }, data, centerId: 'c' }), { captions } = g.renderer;
    document.createElement = create;
    assert.deepEqual(captions.map((c) => c.lines.join(' ')).sort(), ['In other languages', 'Short and pet forms'], `${W}`);
    assert.equal(Math.max(...captions.map((c) => c.lines.length)), most, `${W}`);
    for (const line of captions.flatMap((c) => c.lines)) assert.ok(g.toSVG().includes(`>${line}</text>`), line);
    g.destroy();
  }
});

test('text wraps at spaces and hyphens, and is cut only when no line is left', () => {
  const m = (t) => t.length * 10;
  assert.deepEqual(wrapText('Carlos Zorić Vidal', 120, 2, m), ['Carlos Zorić', 'Vidal']);
  assert.deepEqual(wrapText('Marija-Magdalena', 100, 2, m), ['Marija-', 'Magdalena']);
  assert.deepEqual(wrapText('one two three four', 80, 2, m), ['one two', 'three f…']);
  assert.deepEqual(wrapText('', 80, 2, m), []);
});

// ── Hundreds of names ──────────────────────────────────────────────────────

const FAMS = ['F2', 'F3', 'F5', 'F6'];
/** `n` names around one, every fourth of the same family, with scores in no particular order. */
const many = (n) => ({
  nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, type: 'form', label: `Name ${i}`, family: FAMS[i % 4], score: 1 - ((i * 37) % n) / n })),
  edges: Array.from({ length: n - 1 }, (_, i) => ({ id: `e${i}`, from: 'n0', to: `n${i + 1}`, family: FAMS[(i + 1) % 4] })),
});
function shown(layout, n, W, H, o = {}) {
  const container = Object.assign(makeContainer(), { offsetWidth: W, offsetHeight: H });
  const g = new MondoGraph({ container, layout, data: many(n), centerId: 'n0', reducedMotion: true, ...o });
  const list = [...g._shapes()].map(([id, s]) => ({ id, ...s, ...g._targets.get(id) }));
  g.destroy();
  return list;
}

test('names never lie on top of each other, not even 400 of them on a small screen', () => {
  const discs = { perf: { widenMaxNodes: 0 } };
  for (const layout of ['sectors', 'rings', 'similarity']) for (const [n, o] of [[151], [400], [400, discs]]) for (const [W, H] of [[320, 480], [390, 844], [844, 390], [1200, 800]]) {
    const list = shown(layout, n, W, H, o);
    assert.equal(list.length, n);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert.ok(gapBetween(list[i], list[j]) > 2.9, `${layout}, ${n} names, ${W}×${H}: ${list[i].id} and ${list[j].id}`);
  }
});

test('in a crowd a family stays together, and closer still means more similar', () => {
  const W = 1200, H = 800, list = shown('sectors', 400, W, H).filter(p => p.id !== 'n0'), family = (p) => +p.id.slice(1) % 4;
  const kin = list.map((p) => {
    const around = list.filter(q => q !== p).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 6);
    return around.filter(q => family(q) === family(p)).length / 6;
  });
  const share = kin.reduce((a, b) => a + b, 0) / kin.length;
  assert.ok(share > 0.75, `${Math.round(share * 100)}% of a name's six neighbours are of its family (25% if they were mixed)`);
  const { nodes } = many(400), score = new Map(nodes.map(x => [x.id, x.score])), near = shown('similarity', 400, W, H).filter(p => p.id !== 'n0');
  near.sort((a, b) => Math.hypot((a.x - W / 2) / 1.5, a.y - H / 2) - Math.hypot((b.x - W / 2) / 1.5, b.y - H / 2));
  const mean = (from, to) => near.slice(from, to).reduce((s, p) => s + score.get(p.id), 0) / (to - from);
  const fifths = [0, 1, 2, 3, 4].map(k => mean(k * 80, Math.min(399, (k + 1) * 80)));
  for (let k = 1; k < 5; k++) assert.ok(fifths[k] < fifths[k - 1] - 0.1, `mean score by distance: ${fifths.map(v => v.toFixed(2)).join(', ')}`);
});

test('nor do names of different sizes with chips below them; the same input gives the same places', () => {
  const place = () => new Map(Array.from({ length: 300 }, (_, i) => [`n${i}`, { x: 400 + (i ? Math.cos(i) * (60 + i / 2) : 0), y: 300 + (i ? Math.sin(i) * (60 + i / 2) : 0) }]));
  const shapes = new Map([...place().keys()].map((id, i) => [id, !i ? { hw: 60, hh: 70, rr: 6, dy: 20, fixed: true } : i % 4 ? { hw: 15 + i % 15, hh: 15 + i % 15, rr: 15 + i % 15 } : { hw: 50 + i % 35, hh: 30, rr: 6, dy: 12 }]));
  const a = place(), b = place(), o = { W: 800, H: 600, gap: 3 };
  seat(a, shapes, o); seat(b, shapes, o);
  assert.deepEqual([...a], [...b]);
  assert.deepEqual(a.get('n0'), { x: 400, y: 300 }, 'the one in the middle stays there');
  const list = [...a].map(([id, p]) => ({ id, ...shapes.get(id), x: p.x, y: p.y + (shapes.get(id).dy ?? 0) }));
  list.forEach((p, i) => list.slice(i + 1).forEach((q) => assert.ok(gapBetween(p, q) > 2.9, `${p.id} and ${q.id}`)));
  // Each kept its direction, more or less, and nobody had to go further out than the crowd reaches.
  const off = [...place()].slice(1).map(([id, p]) => { const q = a.get(id), d = Math.atan2(p.y - 300, p.x - 400) - Math.atan2(q.y - 300, q.x - 400); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); });
  assert.ok(off.reduce((x, y) => x + y, 0) / off.length < 0.5);
  assert.ok(Math.max(...list.map(p => Math.hypot(p.x - 400, p.y - 300))) < 1300);
});

test('a crowd that is all in one spot gets a place each', () => {
  for (const hw of [22, 60]) {
    const t = new Map(Array.from({ length: 200 }, (_, i) => [`n${i}`, { x: 400, y: 300 }])), s = new Map([...t.keys()].map((id, i) => [id, i % 5 ? { hw: 22, hh: 22, rr: 22 } : { hw, hh: 22, rr: 22 }]));
    seat(t, s, { W: 800, H: 600 });
    assert.ok(closest(t, s) > 2.9, `${hw}: ${closest(t, s)}`);
    assert.ok([...t.values()].every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
  seat(new Map(), new Map(), { W: 800, H: 600 });
});
