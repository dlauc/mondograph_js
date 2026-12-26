import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pointSegmentDistance, hitTestEdges, computeEdgeGeometry, resolveEdgeStyle } from '../src/edges.js';
import { layoutChips, hitTestChips } from '../src/chips.js';
import { placeLabels, truncateToWidth } from '../src/labels.js';
import { convexHull, hullPolygon, outlineCircles, groupAreas, inside, roundCorners, curveD, hullLabelSpot } from '../src/hulls.js';
import { gapBetween } from '../src/shapes.js';
import { readThemeTokens, resolveTheme } from '../src/theme.js';
import { sceneToSVG } from '../src/svg.js';

const ns = (pts) => new Map(Object.entries(pts).map(([id, [x, y, r = 10]]) => [id, { x, y, opacity: 1, visualRadius: r }]));

// ── Edges ──────────────────────────────────────────────────────────────────
test('pointSegmentDistance: perpendicular, endpoint and degenerate cases', () => {
  assert.equal(pointSegmentDistance(5, 3, 0, 0, 10, 0), 3);
  assert.equal(pointSegmentDistance(13, 4, 0, 0, 10, 0), 5);
  assert.equal(pointSegmentDistance(3, 4, 0, 0, 0, 0), 5);
});

test('computeEdgeGeometry clips both ends to node radii', () => {
  const g = computeEdgeGeometry([{ id: 'e', from: 'a', to: 'b' }], ns({ a: [0, 0, 10], b: [100, 0, 20] }));
  const e = g.get('e');
  assert.equal(e.x1, 10); assert.equal(e.x2, 80);
  assert.equal(e.mx, 45);
});

test('computeEdgeGeometry offsets parallel edges so each stays hittable', () => {
  const edges = [{ id: 'p1', from: 'a', to: 'b' }, { id: 'p2', from: 'b', to: 'a' }];
  const g = computeEdgeGeometry(edges, ns({ a: [0, 0], b: [100, 0] }));
  assert.notEqual(g.get('p1').y1, g.get('p2').y1);
  assert.equal(hitTestEdges(50, g.get('p1').y1, g, 2), 'p1');
  assert.equal(hitTestEdges(50, g.get('p2').y1, g, 2), 'p2');
});

test('hitTestEdges: nearest edge within tolerance, null outside, accept filter', () => {
  const edges = [{ id: 'h', from: 'a', to: 'b' }, { id: 'v', from: 'c', to: 'd' }];
  const g = computeEdgeGeometry(edges, ns({ a: [0, 0], b: [200, 0], c: [100, -100], d: [100, 100] }));
  assert.equal(hitTestEdges(50, 4, g, 6), 'h');
  assert.equal(hitTestEdges(50, 9, g, 6), null);
  assert.equal(hitTestEdges(50, 9, g, 14), 'h', 'touch tolerance');
  assert.equal(hitTestEdges(103, 50, g, 6), 'v');
  assert.equal(hitTestEdges(50, 4, g, 6, (id) => id !== 'h'), null);
  assert.equal(hitTestEdges(50, 4, [...g.entries()].map(([id, x]) => ({ id, ...x })), 6), 'h', 'array form');
});

test('resolveEdgeStyle: provenance × status × certainty × direction', () => {
  const t = resolveTheme('editorialLight');
  const base = { id: 'e', from: 'a', to: 'b', family: 'F2' };
  assert.deepEqual(resolveEdgeStyle({ ...base, provenance: 'recorded' }, t).dash, []);
  assert.deepEqual(resolveEdgeStyle({ ...base, provenance: 'modelled' }, t).dash, [6, 4]);
  const com = resolveEdgeStyle({ ...base, provenance: 'community' }, t);
  assert.deepEqual(com.dash, []); assert.equal(com.mark, 'community');
  assert.deepEqual(resolveEdgeStyle({ ...base, provenance: 'unknown' }, t).dash, [1.5, 3.5]);
  assert.equal(resolveEdgeStyle({ ...base, status: 'disputed' }, t).strike, true);
  assert.equal(resolveEdgeStyle({ ...base, status: 'suppressed' }, t).hidden, true);
  assert.equal(resolveEdgeStyle({ ...base, status: 'suppressed' }, t, { showSuppressed: true }).hidden, false);
  assert.equal(resolveEdgeStyle({ ...base, certainty: 'uncertain' }, t).uncertain, true);
  assert.equal(resolveEdgeStyle({ ...base, directed: true }, t).arrow, true);
  assert.equal(resolveEdgeStyle({ ...base, directed: true }, t, { backEdges: new Set(['e']) }).arrow, false);
  assert.equal(resolveEdgeStyle(base, t).stroke, t.edgeFamilies.F2.stroke);
  assert.equal(resolveEdgeStyle({ ...base, family: 'nope' }, t).stroke, t.edgeFamilies._default.stroke);
});

// ── Chips ──────────────────────────────────────────────────────────────────
const measure = (s) => s.length * 5;

test('layoutChips: max visible + "+k" overflow chip; suppressed hidden unless asked', () => {
  const chips = ['Иван', 'Ivan', 'Iwan', 'Yvan', 'Ivann', 'Ivane'].map((l, i) => ({ id: `c${i}`, label: l, assertionId: `a${i}` }));
  const boxes = layoutChips(chips, 100, 100, 20, { max: 4, measure });
  assert.equal(boxes.length, 4);
  const over = boxes[3].chip;
  assert.equal(over.overflow, true); assert.equal(over.count, 3); assert.equal(over.label, '+3');
  assert.ok(boxes.every(b => b.y >= 100 + 20), 'below the node');
  const sup = [{ id: 's', label: 'x', status: 'suppressed' }, { id: 'o', label: 'y' }];
  assert.equal(layoutChips(sup, 0, 0, 10, { measure }).length, 1);
  assert.equal(layoutChips(sup, 0, 0, 10, { measure, showSuppressed: true }).length, 2);
});

test('layoutChips: chips never overlap each other', () => {
  const chips = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, label: 'Spelling' + i }));
  const b = layoutChips(chips, 0, 0, 20, { max: 8, measure });
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const o = b[i].x < b[j].x + b[j].w && b[i].x + b[i].w > b[j].x && b[i].y < b[j].y + b[j].h && b[i].y + b[i].h > b[j].y;
    assert.ok(!o, `chips ${i} and ${j} overlap`);
  }
});

test('hitTestChips: returns node + chip, honours touch padding', () => {
  const chips = [{ id: 'c1', label: 'Ivan' }, { id: 'c2', label: 'Iwan' }];
  const boxes = layoutChips(chips, 100, 100, 20, { measure }).map(b => ({ ...b, nodeId: 'n' }));
  const b = boxes[1];
  assert.deepEqual(hitTestChips(b.x + 2, b.y + 2, boxes), { nodeId: 'n', chip: chips[1] });
  assert.equal(hitTestChips(b.x + b.w + 3, b.y + 2, boxes), null);
  assert.equal(hitTestChips(b.x + b.w + 3, b.y + 2, boxes, 6).chip.id, 'c2');
});

// ── Labels ─────────────────────────────────────────────────────────────────
const lm = (text, size) => text.length * size * 0.55;
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

test('placeLabels: isolated labels stay inside, full length', () => {
  const m = placeLabels([{ id: 'a', x: 0, y: 0, r: 22, text: 'Ivan', size: 12 }, { id: 'b', x: 300, y: 0, r: 22, text: 'Juan', size: 12 }], { measure: lm });
  assert.deepEqual([m.get('a').inside, m.get('a').text, m.get('a').truncated], [true, 'Ivan', false]);
});

test('placeLabels: a long label that would hit a neighbour moves or truncates, never overlaps', () => {
  const items = [
    { id: 'c', x: 0, y: 0, r: 30, text: 'Muhammad', size: 19, fixed: true },
    { id: 'n1', x: 70, y: 0, r: 20, text: 'Mohammed al-Something', size: 12, priority: 0.9 },
    { id: 'n2', x: 70, y: 40, r: 20, text: 'Mehmet', size: 12, priority: 0.5 },
    { id: 'n3', x: 70, y: -40, r: 20, text: 'Mamadou', size: 12, priority: 0.1 },
  ];
  const m = placeLabels(items, { measure: lm });
  assert.equal(m.get('c').text, 'Muhammad');
  const boxes = [...m.values()].filter(p => !p.hidden).map(p => p.box);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlap(boxes[i], boxes[j]));
  const n1 = m.get('n1');
  assert.ok(!n1.inside || n1.truncated || n1.hidden, 'n1 cannot stay inside at full length');
});

test('placeLabels: truncation uses an ellipsis; fully blocked labels hide', () => {
  assert.equal(truncateToWidth('Alexandrina', 30, (s) => s.length * 5), 'Alexa…');
  assert.equal(truncateToWidth('Al', 30, (s) => s.length * 5), 'Al');
  const items = [
    { id: 'big', x: 0, y: 0, r: 40, text: 'WWWWWWWWWW', size: 20, fixed: true },
    { id: 'under', x: 0, y: 0, r: 12, text: 'Hidden', size: 12 },
  ];
  const m = placeLabels(items, { measure: lm, obstacles: [{ x0: -500, x1: 500, y0: -500, y1: -20 }, { x0: -500, x1: 500, y0: 20, y1: 500 }] });
  assert.equal(m.get('under').hidden, true);
});

// ── Hulls ──────────────────────────────────────────────────────────────────
test('convexHull / hullPolygon: hull contains every padded circle', () => {
  assert.equal(convexHull([[0, 0], [1, 1], [2, 0], [1, 0.2], [1, -1]]).length, 4);
  const circles = [{ x: 0, y: 0, r: 10 }, { x: 100, y: 0, r: 10 }, { x: 50, y: 60, r: 10 }];
  const poly = hullPolygon(circles, 12);
  const inside = (px, py) => {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) < -1e-6) return false;
    }
    return true;
  };
  for (const c of circles) { assert.ok(inside(c.x, c.y)); assert.ok(inside(c.x + 20, c.y)); }
  assert.ok(!inside(50, -40));
});

/** Points on an outline, and its middle. */
const rim = (o) => [[o.x, o.y], ...Array.from({ length: 32 }, (_, i) => { const c = Math.cos(i / 16 * Math.PI), s = Math.sin(i / 16 * Math.PI); return [o.x + Math.sign(Math.round(c * 1e6)) * (o.hw - o.rr) + c * o.rr, o.y + Math.sign(Math.round(s * 1e6)) * (o.hh - o.rr) + s * o.rr]; })];
/** An area's lines as they are drawn, with the curves at their corners. */
const drawn = (a) => a.rings.map(r => roundCorners(r).flatMap(([s, p, e]) => [0, 0.25, 0.5, 0.75, 1].map(t => [0, 1].map(k => (1 - t) ** 2 * s[k] + 2 * t * (1 - t) * p[k] + t * t * e[k]))));
const shaded = (lines, [x, y]) => lines.filter(r => inside(r, x, y)).length % 2 === 1;
/** Nobody but the members is shaded, not even in part; each member is, by one area. */
function checkAreas(own, others, areas, say = '') {
  const lines = areas.map(drawn);
  for (const o of own) assert.ok(!rim(o).some(p => lines.filter(l => shaded(l, p)).length > 1), `${say}: ${o.id ?? `${o.x}, ${o.y}`} is shaded twice`);
  for (const o of others) assert.ok(!rim(o).some(p => lines.some(l => shaded(l, p))), `${say}: ${o.id ?? `${o.x}, ${o.y}`} is not in the group`);
  for (const o of own) assert.equal(lines.filter(l => rim(o).every(p => shaded(l, p))).length, 1, `${say}: ${o.id ?? `${o.x}, ${o.y}`} is`);
  assert.deepEqual(new Set(areas.flatMap(a => a.own)), new Set(own));
}
const pill = (x, y, hw = 40, hh = 16) => ({ x, y, hw, hh, rr: hh });

test('groupAreas: the plain hull where nobody else stands among the members', () => {
  const own = [pill(0, 0), pill(200, 20), pill(90, 150)], [area, more] = groupAreas(own, [pill(300, 200), pill(-120, 0)]);
  assert.equal(more, undefined);
  assert.deepEqual(area, { own, rings: [hullPolygon(own.flatMap(outlineCircles), 12)] });
  assert.deepEqual(groupAreas([], [pill(0, 0)]), []);
});

test('groupAreas: others stand in a clearing or a bay, or keep the members apart', () => {
  const ring = Array.from({ length: 8 }, (_, i) => pill(300 + 220 * Math.cos(i * Math.PI / 4), 300 + 220 * Math.sin(i * Math.PI / 4)));
  const middle = groupAreas(ring, [pill(300, 300)]);
  assert.deepEqual(middle.map(a => a.rings.length), [2], 'one area with a clearing'); checkAreas(ring, [pill(300, 300)], middle, 'middle');
  const side = groupAreas(ring, [pill(300, 95)]);
  assert.equal(side.length, 1); checkAreas(ring.filter(o => gapBetween(o, pill(300, 95)) > 0), [pill(300, 95)], groupAreas(ring.filter(o => gapBetween(o, pill(300, 95)) > 0), [pill(300, 95)]), 'side');
  const row = [pill(0, 0), pill(100, 0), pill(400, 0)], wall = [pill(250, -40, 30, 30), pill(250, 30, 30, 30)], split = groupAreas(row, wall);
  assert.deepEqual(split.map(a => a.own.map(o => o.x)), [[0, 100], [400]], 'the larger first'); checkAreas(row, wall, split, 'apart');
});

test('groupAreas: the area of some members keeps clear of the others in the group', () => {
  const card = (x, y) => ({ x, y, hw: 93, hh: 33, rr: 6 });          // rows of cards, 6 px apart
  const own = [card(1356, 0), card(0, 148), card(616, 222), card(1001, 222), card(811, 296), card(1195, 296)], others = [card(585, 74), card(577, 148), card(424, 222), card(808, 222), card(618, 296), card(1003, 296)];
  const areas = groupAreas(own, others);
  assert.deepEqual(areas.map(a => a.own.length), [4, 1, 1]);
  checkAreas(own, others, areas, 'cards');
});

test('groupAreas: right in any arrangement', () => {
  let seed = 4711; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let cut = 0;
  for (let n = 0; n < 160; n++) {
    const all = [], gap = n % 4 ? 8 : 16, want = 4 + rnd() * 50;
    for (let k = 0; k < 400 && all.length < want; k++) { const hh = 7 + rnd() * 22, o = pill(rnd() * 900, rnd() * 700, hh + (rnd() < 0.3 ? 0 : rnd() * 80), hh); if (all.every(q => gapBetween(o, q) >= gap)) all.push(o); }
    const at = pill(rnd() * 900, rnd() * 700), list = n % 2 ? all : all.sort((a, b) => gapBetween(a, at) - gapBetween(b, at)), k = 1 + Math.floor(rnd() * all.length);
    const areas = groupAreas(list.slice(0, k), list.slice(k), n % 5 ? 12 : 30);
    checkAreas(list.slice(0, k), list.slice(k), areas, `arrangement ${n}`);
    if (areas.length > 1 || areas[0].rings.length > 1) cut++;
  }
  assert.ok(cut > 50, `${cut} of them had somebody in the way`);
});

test('groupAreas: names that touch or lie on top of each other do no harm', () => {
  const own = [pill(0, 0), pill(60, 10), pill(300, 0)];
  for (const others of [[pill(0, 0)], [pill(150, 0, 90, 16)], [pill(5, 5, 200, 100)], own]) for (const a of groupAreas(own, others)) assert.ok(a.own.length && a.rings[0].length > 2);
  assert.equal(groupAreas([{ x: 0, y: 0, hw: 3, hh: 3, rr: 3 }], [{ x: 9, y: 0, hw: 3, hh: 3, rr: 3 }]).length, 1, 'a dot next to a dot');
});

test('groupAreas: very large and very wide scenes do not take for ever', () => {
  const crowd = Array.from({ length: 3000 }, (_, i) => pill((i % 60) * 110, Math.floor(i / 60) * 60)), own = crowd.filter((_, i) => i % 7 === 0), others = crowd.filter((_, i) => i % 7);
  const ends = [pill(0, 0), pill(400000, 0)], between = [pill(200000, 0)], t0 = performance.now();
  const areas = groupAreas(own, others), wide = groupAreas(ends, between), far = groupAreas([pill(0, 0), pill(3e6, 3e6)], [pill(1.5e6, 1.5e6)]), ms = performance.now() - t0;
  assert.ok(ms < 3000, `${ms} ms`);
  checkAreas(ends, between, wide, 'wide');
  assert.ok(far.length <= 2);
  assert.equal(areas.flatMap(a => a.own).length, own.length);
  for (const a of areas.slice(0, 40)) checkAreas(a.own, others.filter(o => a.own.some(m => Math.abs(o.x - m.x) < 200 && Math.abs(o.y - m.y) < 150)), [a], 'crowd');
});

test('the corners of an area are rounded off within 12 px of them', () => {
  const box = [[0, 0], [400, 0], [400, 10], [0, 300]], c = roundCorners(box);
  assert.deepEqual(c[0], [[0, 12], [0, 0], [12, 0]]);
  assert.deepEqual(c[1][2], [400, 5], 'half-way along a short side');
  assert.equal(curveD(c.slice(0, 2)), 'M0 12Q0 0 12 0L388 0Q400 0 400 5Z');
  assert.deepEqual(roundCorners([[0, 0], [1, 1]]), []);
});

test('hullLabelSpot: the best free place, then the highest', () => {
  const box = [[0, 0], [100, 0], [100, 50], [0, 50]], above = { x: 50, y: -10, hw: 90, hh: 12 };
  assert.ok(hullLabelSpot(box, 30).y < 0);
  assert.ok(hullLabelSpot(box, 30, [above]).y > 0, 'something is in the way');
  assert.ok(hullLabelSpot(box, 30, [], ({ y }) => (y > 20 ? 0 : 1)).y > 20);
  assert.ok(hullLabelSpot(box, 30, [], ({ y }) => (y > 20 ? 2 : 1)).y < 0, 'none is good: the least bad one');
  assert.equal(hullLabelSpot(box, 30, [], () => Infinity), null, 'none will do');
  assert.equal(hullLabelSpot(box, 30, [{ x: 50, y: 50, hw: 200, hh: 200 }]), null, 'or none is free');
  const wide = [[0, 0], [400, 0], [400, 50], [0, 50]], ends = [0, 400].map(x => ({ x, y: 0, hw: 60, hh: 90 }));
  assert.ok(hullLabelSpot(wide, 30, ends).y < 0, 'also half-way along a long side');
  assert.deepEqual(hullLabelSpot(box, 30), { x: 50, y: -11, hw: 15 }, 'in the middle if nothing is in the way');
});

test('hullLabelSpot: no place it considers touches the hull', () => {
  let s = 5, places = 0; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) {
    const poly = convexHull(Array.from({ length: 4 + Math.floor(rnd() * 12) }, () => [rnd() * 400, rnd() * 200])), w = 10 + rnd() * 500, ys = poly.map(p => p[1]);
    hullLabelSpot(poly, w, [], at => {
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [at.x + a * at.hw, at.y + b * 7]);
      const beyond = poly.some((p, i) => { const q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return corners.every(([x, y]) => ((x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0])) / l > 1.5); });
      assert.ok(beyond || at.y + 7 < Math.min(...ys) - 1.5 || at.y - 7 > Math.max(...ys) + 1.5, `${JSON.stringify(at)} of ${JSON.stringify(poly)}`); places++; return 1;
    });
  }
  assert.ok(places > 2000, `${places}`);
});

// ── Theme tokens ───────────────────────────────────────────────────────────
test('readThemeTokens: maps --mg-* properties and skips unset ones', () => {
  const vars = { '--mg-background': ' #111 ', '--mg-accent': '#0af', '--mg-edge-f2': 'red', '--mg-hull-alpha': '0.2', '--mg-lang-hrv': '#123' };
  const t = readThemeTokens((n) => vars[n] ?? '', { families: ['F2', 'F3'], langs: ['hrv'] });
  assert.equal(t.background, '#111');
  assert.equal(t.accent, '#0af'); assert.equal(t.centerGlow, '#0af');
  assert.deepEqual(t.edgeFamilies, { F2: { stroke: 'red' } });
  assert.equal(t.hullAlpha, 0.2);
  assert.deepEqual(t.langColors, { hrv: '#123' });
  assert.equal(t.nodeLabel, undefined);
  assert.deepEqual(readThemeTokens(() => ''), {});
});

// ── SVG ────────────────────────────────────────────────────────────────────
test('sceneToSVG: emits hulls, edges (dash, arrow, ?), nodes, chips; escapes text', () => {
  const svg = sceneToSVG({
    W: 200, H: 100, background: '#fff', font: 'Noto Sans', ink: '#000',
    hulls: [{ d: 'M0 0Q1 1 2 2Z', color: '#0a0', alpha: 0.1, label: 'Slavic', lx: 10, ly: 10 }],
    edges: [{ x1: 0, y1: 0, x2: 100, y2: 0, stroke: '#00f', width: 1, dash: [6, 4], alpha: 1, arrow: true, uncertain: true, strike: true }],
    nodes: [{ id: 'n<1>', x: 50, y: 50, r: 20, fill: '#fff', stroke: '#333', ink: '#000', label: 'A & B', labelSize: 12, sub: 'HRV' }],
    chips: [{ x: 0, y: 80, w: 30, h: 15, label: 'Иван', fill: '#fff', stroke: '#ccc', ink: '#000' }],
  });
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg, /stroke-dasharray="6 4"/);
  assert.match(svg, /<path d="M0 0Q1 1 2 2Z"[^>]* fill-rule="evenodd"/, 'clearings in an area stay clear');
  assert.match(svg, /<polygon /);
  assert.match(svg, />\?<\/text>/);
  assert.match(svg, /A &amp; B/);
  assert.match(svg, /data-id="n&lt;1&gt;"/);
  assert.match(svg, /Иван/);
  assert.match(svg, /Slavic/);
  assert.match(svg, /<\/svg>$/);
});

test('placeLabels: a label wider than its disc (fitW) moves outside instead of spilling over the ring', () => {
  const m = placeLabels([{ id: 'a', x: 0, y: 0, r: 18, text: 'Radoslava', size: 11, fitW: 32 }], { measure: lm });
  const p = m.get('a');
  assert.equal(p.inside, false);
  assert.equal(p.text, 'Radoslava');
  assert.ok(p.dy > 18, 'below the disc');
});

test('placeLabels insideOnly: every label stays in its own disc, shrunk then truncated, never hidden', () => {
  const items = [
    { id: 'c', x: 0, y: 0, r: 40, text: 'Ivan', size: 19, fixed: true },
    { id: 'a', x: 60, y: 0, r: 20, text: 'Jo', size: 12, fitW: 36 },
    { id: 'b', x: 64, y: 4, r: 20, text: 'Giovanni', size: 12, fitW: 36 },          // overlaps a: still inside
    { id: 'd', x: 200, y: 0, r: 20, text: 'Gianniccolo di Vittorio', size: 12, fitW: 36 },
  ];
  const m = placeLabels(items, { measure: lm, insideOnly: true });
  for (const id of ['a', 'b', 'd']) {
    const p = m.get(id);
    assert.equal(p.inside, true, id);
    assert.equal(p.dx, 0, id);
    assert.equal(p.hidden, false, id);
    assert.ok(lm(p.text, p.size) <= 36 + 1e-9, id);
  }
  assert.equal(m.get('a').text, 'Jo');
  assert.equal(m.get('a').size, 12);
  assert.ok(m.get('b').size < 12, 'shrinks before truncating');
  assert.ok(m.get('d').text.endsWith('…'));
  assert.ok(m.get('d').size >= 7);
  assert.equal(m.get('c').text, 'Ivan');
});
