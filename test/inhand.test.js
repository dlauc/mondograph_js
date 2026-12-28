// A line in hand, the lines behind a name, and the view while something covers the graph.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeContainer } from './helpers/fakedom.js';
import { crosses, insideOutline, linesThrough } from '../src/shapes.js';

installFakeDom();
let frames = [], now = 0;
globalThis.requestAnimationFrame = (fn) => frames.push(fn);
globalThis.cancelAnimationFrame = () => { frames = []; };
globalThis.window.addEventListener = globalThis.window.removeEventListener = () => {};
const { MondoGraph } = await import('../src/index.js');
const rest = () => { for (let n = 0; frames.length && n < 3000; n++) frames.shift()(now += 16.7); };
const make = (o, W = 800, H = 600) => { const el = makeContainer(); Object.assign(el, { offsetWidth: W, offsetHeight: H }); return new MondoGraph({ container: el, ...o }); };
const fixed = (at) => () => Object.fromEntries(Object.entries(at).map(([id, [x, y]]) => [id, { x, y }]));

/** What is written after the first stroke in the colour of the way, in one frame; null without one. */
const above = (g) => {
  const { ctx } = g.renderer, { stroke, fillText } = ctx, log = [];
  ctx.stroke = () => log.push(ctx.strokeStyle); ctx.fillText = (t) => log.push(t);
  g.renderer.invalidate(); rest();
  Object.assign(ctx, { stroke, fillText });
  const way = log.indexOf(g.theme.path ?? g.theme.accent);
  return way < 0 ? null : log.slice(way + 1).filter((t) => !/^(#|rgb)/.test(t));
};

test('whether a straight line runs through an outline', () => {
  const card = { x: 100, y: 100, hw: 40, hh: 20, rr: 20 };
  assert.ok(crosses(card, 0, 100, 200, 100) && crosses(card, 100, 0, 100, 200) && crosses(card, 0, 40, 200, 160) && crosses(card, 100, 100, 300, 300), 'through, and out of, the middle');
  assert.ok(!crosses(card, 0, 70, 200, 70) && !crosses(card, 0, 0, 50, 200) && !crosses(card, 0, 100, 50, 100), 'beside it, and ending before it');
  assert.ok(!crosses(card, 30, 100, 62, 60) && !crosses({ ...card, rr: 20 }, 55, 85, 65, 79), 'past a round corner');
  let seed = 3; const rnd = (a, b) => a + (b - a) * ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 2000; i++) {
    const [ax, ay, bx, by] = [rnd(0, 200), rnd(40, 160), rnd(0, 200), rnd(40, 160)], deep = (pad) => Array.from({ length: 401 }, (_, k) => k / 400).some((t) => insideOutline(card, ax + t * (bx - ax), ay + t * (by - ay), pad));
    if (deep(-1)) assert.ok(crosses(card, ax, ay, bx, by), `${[ax, ay, bx, by]}`);
    if (!deep(1)) assert.ok(!crosses(card, ax, ay, bx, by), `${[ax, ay, bx, by]}`);
  }
});

test('which lines run through an outline is found without trying each line against each outline', () => {
  let seed = 5, reads = 0; const rnd = (a, b) => a + (b - a) * ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (const [n, size] of [[40, 500], [400, 6000]]) {
    const cards = Array.from({ length: n }, (_, i) => { const hw = rnd(12, 80), hh = rnd(12, 30); return { id: i, x: rnd(-size, size), y: rnd(-size, size), get hw() { reads++; return hw; }, hh, rr: hh }; });
    const lines = Array.from({ length: 2 * n }, (_, i) => { const a = cards[Math.floor(rnd(0, n))], b = cards[Math.floor(rnd(0, n))]; return { id: i, from: a.id, to: b.id, ax: a.x, ay: a.y, bx: i % 9 ? b.x : a.x, by: b.y }; });
    const all = lines.filter((l) => cards.some((c) => c.id !== l.from && c.id !== l.to && crosses(c, l.ax, l.ay, l.bx, l.by))).map((l) => l.id), tried = reads;
    reads = 0;
    assert.deepEqual([...linesThrough(lines, cards)], all, `${n}`);
    assert.ok(all.length > n / 4 && all.length < 2 * n, 'some do, some do not');
    if (n > 100) assert.ok(reads < tried / 8, `${reads} of ${tried}`);
    reads = 0;
  }
  assert.deepEqual([...linesThrough([{ id: 1, from: 'a', to: 'b', ax: 0, ay: 0, bx: Infinity, by: 0 }], [{ id: 'c', x: NaN, y: 0, hw: 9, hh: 9, rr: 9 }])], [], 'a place that is none does no harm');
});

test('a line in hand passes behind the names and spellings it runs into', () => {
  const g = make({ theme: 'names', labels: 'inside', trace: true, chipsFor: 'all', perf: { layerCache: false }, layout: fixed({ a: [400, 300], b: [250, 300], c: [100, 300], d: [400, 480] }) });
  g.setData({ nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: `Name ${id}`, chips: id === 'a' ? [{ id: 'k', label: 'Spelling' }] : [] })), edges: ['b', 'c', 'd'].map((to) => ({ id: to, from: 'a', to, family: 'F2' })) }, 'a'); rest();
  assert.equal(above(g), null, 'nothing is in hand');
  g.selectNode('c');
  assert.deepEqual(above(g), ['Name b'], 'not the names at its ends, nor what lies beside it');
  g.selectNode('b');
  assert.deepEqual(above(g), []);
  g.selectNode('d');
  assert.deepEqual(above(g), ['Spelling'], 'the spellings hang below the name');
  g.selectNode(null);
  const count = () => { const { ctx } = g.renderer, { fillText } = ctx, log = []; ctx.fillText = (t) => log.push(t); g.renderer.invalidate(); rest(); ctx.fillText = fillText; return log.filter((t) => t === 'Name b').length; };
  assert.equal(count(), 1);
  g.selectEdge('c');
  assert.equal(count(), 2, 'a chosen line, too');
  g.setFilter({ node: (n) => n.id !== 'b' });
  assert.equal(count(), 1, 'a pale name stays as pale as it is');
  g.setFilter(null); g.highlight(['c']);
  assert.equal(count(), 1);
  g.destroy();
});

test('the word on a line in hand is written over the names, whole, and once', () => {
  const at = { a: [400, 300], b: [250, 300], c: [100, 300] };
  const g = make({ theme: 'names', labels: 'inside', trace: true, perf: { layerCache: false }, layout: fixed(at) });
  g.setData({ nodes: Object.keys(at).map((id) => ({ id, label: `Name ${id}` })), edges: [{ id: 'ab', from: 'a', to: 'b', label: 'one word' }, { id: 'ac', from: 'a', to: 'c', label: 'a longer word' }] }, 'a'); rest();
  g.selectEdge('ac');
  assert.deepEqual(above(g), ['Name b', 'a longer word']);
  const svg = g.toSVG();
  assert.equal(svg.split('a longer word').length, 2);
  assert.ok(svg.indexOf('a longer word') > svg.lastIndexOf('Name '), 'in a saved picture, too');
  g.renderer.hoveredEdgeId = 'ab';
  assert.deepEqual(above(g).slice(-2).sort(), ['a longer word', 'one word'], 'both, one pointed at and one chosen');
  g.selectEdge(null); g.renderer.focusedEdgeId = 'ab';
  assert.deepEqual(above(g), ['one word'], 'once, also for a line that is in hand in two ways');
  g.renderer.focusedEdgeId = null; g.renderer.hoveredEdgeId = 'ac';
  assert.deepEqual(above(g), ['Name b', 'a longer word'], 'one that is only pointed at, too');
  g.destroy();
});

test('a line in hand that goes round a name leaves it alone', () => {
  const at = { a: [650, 300], b: [400, 300], c: [150, 300] }, round = () => Object.assign(new Map(Object.entries(at).map(([id, [x, y]]) => [id, { x, y }])), { routes: new Map([['ac', { t: 'arc', a: 'a', b: 'c' }]]) });
  const g = make({ theme: 'names', labels: 'inside', trace: true, perf: { layerCache: false }, layout: round, data: { nodes: Object.keys(at).map((id) => ({ id, label: `Name ${id}` })), edges: [{ id: 'ac', from: 'a', to: 'c' }] }, centerId: 'a' }); rest();
  g.selectEdge('ac');
  assert.deepEqual(above(g), []);
  g.destroy();
});

test('a line in hand passes behind a heading and the button of a branch', () => {
  const names = make({ theme: 'names', labels: 'inside', trace: true, perf: { layerCache: false }, layout: 'sectors', layoutOptions: { sectorLabels: { F2: 'In other languages' } } });
  names.setData({ nodes: ['a', 'b', 'c'].map((id) => ({ id, label: `Name ${id}` })), edges: [['a', 'b'], ['b', 'c']].map(([from, to]) => ({ from, to, family: 'F2' })) }, 'a'); rest();
  const h = names.renderer.captions[0], [p, q] = ['a', 'b'].map((id) => names.positionOf(id));
  names.selectNode('b');
  assert.ok(!above(names).includes(h.t));
  Object.assign(h, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  assert.ok(above(names).includes(h.t));
  names.setFilter({ node: (n) => n.id === 'a' });
  assert.ok(!above(names)?.includes(h.t), 'not a pale one');
  names.destroy();

  const kin = [['f', 'me'], ['m', 'me'], ['ff', 'f'], ['fm', 'f'], ['fff', 'ff'], ['ffm', 'ff']];
  const tree = make({ layout: 'family', theme: 'genealogy', trace: true, reducedMotion: true, perf: { layerCache: false } }, 390, 844);
  tree.setData({ nodes: ['me', 'f', 'm', 'ff', 'fm', 'fff', 'ffm'].map((id) => ({ id, label: `Person ${id}`, gender: /f$/.test(id) ? 'M' : 'F' })), edges: kin.map(([from, to]) => ({ from, to, type: 'parent' })) }, 'me'); rest();
  const shut = tree.getScene().nodes.find((n) => n.toggle && !n.open);
  tree.toggleBranch(shut.id); rest();
  const open = tree.getScene().nodes.find((n) => n.id === shut.id);
  tree.selectNode('fff');
  const o = tree.renderer.nodeState.get(open.id), on = [...tree.renderer.trail.edges].some((id) => { const { pts } = tree.renderer.edgeGeom.get(id); return pts.some((b, i) => i && crosses({ ...o, hw: o.hw + 2, hh: o.hh + 2 }, ...pts[i - 1], ...b)); });
  assert.ok(on, 'the way runs through the button');
  assert.ok(above(tree).length > 0 && above(tree).every((t) => t === open.label || !/^\+/.test(t)), 'which is drawn in front of it');
  tree.destroy();
});

test('edgeFocus: a line behind any card is faint, and it is worked out again when the cards move', () => {
  const at = { c: [400, 520], l: [150, 300], m: [400, 300], r: [650, 300], t: [150, 60], u: [650, 60] };
  const g = make({ theme: 'names', labels: 'inside', edgeFocus: 0.45, layout: fixed(at) });
  g.setData({ nodes: Object.keys(at).map((id) => ({ id, label: `Name ${id}` })), edges: [['l', 'r'], ['t', 'u'], ['l', 't'], ['c', 'm']].map(([from, to]) => ({ id: from + to, from, to })) }, 'c'); rest();
  const alpha = (id) => g._edgeAlphaOf(g.getScene().edges.find((e) => e.id === id));
  assert.deepEqual(['lr', 'tu', 'lt', 'cm'].map(alpha), [0.12, 0.45, 0.45, 1], 'behind m; past everybody; between two of them; of the middle');
  g.renderer.hoveredId = 'r';
  assert.equal(alpha('lr'), 1, 'in hand it is as strong as any');
  g.renderer.hoveredId = null;
  at.m = [400, 180]; g.setLayout(fixed(at)); rest();
  assert.equal(alpha('lr'), 0.45);
  g.setData({ nodes: Object.keys(at).map((id) => ({ id, label: id === 'l' ? 'Name l, much longer than it was before' : `Name ${id}` })), edges: [{ id: 'tu', from: 't', to: 'u' }, { id: 'cm', from: 'c', to: 'm' }, { id: 'lr', from: 'l', to: 'r' }] }, 'c'); rest();
  assert.equal(alpha('lr'), 0.45);
  g.destroy();
  const own = make({ theme: 'names', labels: 'inside', edgeFocus: true, layout: fixed(at) });
  own.setData({ nodes: Object.keys(at).map((id) => ({ id, label: id })), edges: [{ id: 'lr', from: 'l', to: 'r' }] }, 'c'); rest();
  assert.equal(own._edgeAlphaOf(own.getScene().edges[0]), 0.12);
  own.destroy();
  const less = make({ theme: 'names', labels: 'inside', edgeFocus: 0.05, layout: fixed({ ...at, m: [400, 300] }), data: { nodes: Object.keys(at).map((id) => ({ id, label: id })), edges: [{ id: 'lr', from: 'l', to: 'r' }] }, centerId: 'c' }); rest();
  assert.equal(less._edgeAlphaOf(less.getScene().edges[0]), 0.05, 'not stronger than the page wants it');
  less.destroy();
});

test('edgeFocus: a line that the layout leads round the cards is as strong as the page wants', () => {
  const at = { c: [400, 520], l: [150, 300], m: [400, 300], r: [650, 300] }, round = () => Object.assign(new Map(Object.entries(at).map(([id, [x, y]]) => [id, { x, y }])), { routes: new Map([['lr', { t: 'arc', a: 'l', b: 'r' }]]) });
  const g = make({ theme: 'names', labels: 'inside', edgeFocus: 0.45, layout: round, data: { nodes: Object.keys(at).map((id) => ({ id, label: `Name ${id}` })), edges: [{ id: 'lr', from: 'l', to: 'r' }] }, centerId: 'c' }); rest();
  assert.ok(g.renderer.edgeGeom.get('lr').pts?.length > 2, 'it goes round');
  assert.equal(g._edgeAlphaOf(g.getScene().edges[0]), 0.45);
  g.destroy();
});

test('reveal(null): what covered the graph is gone, and the picture goes back', () => {
  const at = { a: [400, 300], b: [400, 520], c: [400, 1400] }, same = (v, w) => ['panX', 'panY', 'scale'].every((k) => Math.abs(v[k] - w[k]) < 0.01);
  const g = make({ theme: 'names', layout: 'sectors', data: { nodes: [{ id: 'a', label: 'Middle' }, ...Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` }))], edges: Array.from({ length: 9 }, (_, i) => ({ from: 'a', to: `n${i}`, family: 'F2' })) }, centerId: 'a' });
  rest();
  const start = { ...g.view }, low = g.getScene().nodes.reduce((x, y) => (g.positionOf(y.id).y > g.positionOf(x.id).y ? y : x)).id;
  g.reveal(null); rest();
  assert.ok(same(g.view, start), 'nothing was covered');
  g.reveal(['nobody', low], { bottom: 420 }); rest(); g.reveal(null); rest();
  assert.ok(same(g.view, start), 'an id that is not in the picture does no harm');
  g.reveal(low, { bottom: 420 }); rest();
  assert.ok(!same(g.view, start));
  g.reveal('a', { bottom: 420 }); rest();                                   // another one while it is covered
  g.reveal(null); rest();
  assert.ok(same(g.view, start), 'back to where it was before the first');
  assert.ok(g._viewAuto, 'and it follows its content again');
  g.reveal(null); rest();
  assert.ok(same(g.view, start), 'once is enough');
  g.reveal(low, { bottom: 420 }); rest();
  g.panBy(-30, 0); rest();
  const theirs = { ...g.view };
  g.reveal(null); rest();
  assert.ok(same(g.view, theirs), 'the reader has moved it: it stays');
  g.fitView({ animate: false }); g.zoomTo(1.7); rest();
  const near = { ...g.view };
  g.reveal(low, { bottom: 420 }); rest(); g.reveal(null); rest();
  const back = g.view, p = g.toScreen(g.positionOf(low).x, g.positionOf(low).y), seen = p.y > 0 && p.y < 600 && p.x > 0 && p.x < 800;
  assert.ok(seen && (same(back, near) || !same(back, start)), 'what was found stays in sight, and the zoom of the reader is kept');
  assert.equal(back.scale, near.scale);
  g.destroy();

  const far = make({ theme: 'names', layout: fixed(at), data: { nodes: Object.keys(at).map((id) => ({ id, label: id })), edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }] }, centerId: 'a' });
  rest();
  far.reveal('c', { bottom: 300 }); rest();
  const found = { ...far.view };
  far.reveal(null); rest();
  assert.ok(same(far.view, found), 'found far away: it would be out of sight again');
  far.setCenter('b'); rest();
  const next = { ...far.view };
  far.reveal(null); rest();
  assert.ok(same(far.view, next), 'another picture has a view of its own');
  far.destroy();
});

// ── What covered the graph is gone, and meanwhile something has happened ───

const star = (n, more = 0) => ({ nodes: [{ id: 'a', label: 'Middle' }, ...Array.from({ length: n + more }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` }))], edges: Array.from({ length: n + more }, (_, i) => ({ from: 'a', to: `n${i}`, family: `F${2 + (i % 3)}` })) });
const lowest = (g) => g.getScene().nodes.reduce((x, y) => (g.positionOf(y.id).y > g.positionOf(x.id).y ? y : x)).id;
/** Names that are not whole in the window. */
const cut = (g) => { const { W, H } = g.renderer.containerSize, v = g.view; return [...g._shapes()].filter(([id, s]) => { const p = g.positionOf(id), x = p.x * v.scale + v.panX, y = (p.y + s.dy) * v.scale + v.panY; return x - s.hw * v.scale < -1 || x + s.hw * v.scale > W + 1 || y - s.hh * v.scale < -1 || y + s.hh * v.scale > H + 1; }).map(([id]) => id); };
const size = (g, W, H) => { Object.assign(g.renderer.canvas, { offsetWidth: W, offsetHeight: H }); g.renderer._resize(); };
const same = (a, b) => ['panX', 'panY', 'scale'].every((k) => Math.abs(a[k] - b[k]) < 0.01);

test('reveal(null) goes back to the starting view with whatever has come since: other names, a folded one, another focus', async () => {
  const open = (o = {}) => { const g = make({ theme: 'names', layout: 'sectors', data: star(9), centerId: 'a', ...o }, 390, 600); rest(); const low = lowest(g); g.reveal(low, { bottom: 380 }); rest(); assert.ok(cut(g).length, 'pushed up'); return [g, low]; };
  const home = (g, say) => { g.reveal(null); rest(); assert.deepEqual(cut(g), [], say); const v = { ...g.view }; g.fitView({ animate: false }); rest(); for (const k of ['panX', 'panY', 'scale']) assert.ok(Math.abs(v[k] - g.view[k]) < 0.01, `${say}: ${k}`); assert.ok(g._viewAuto, say); g.destroy(); };
  {
    const [g] = open();
    g.addNeighbors('n3', { nodes: Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, label: `More ${i}` })), edges: Array.from({ length: 5 }, (_, i) => ({ from: 'n3', to: `m${i}`, family: 'F5' })) }); rest();
    home(g, 'neighbours have come');
  }
  { const [g] = open(); g.setData(star(9, 4), 'a'); rest(); home(g, 'more names'); }
  { const [g, low] = open(); const { nodes, edges } = star(9); g.setData({ nodes: nodes.filter((n) => n.id !== low), edges: edges.filter((e) => e.to !== low) }, 'a'); rest(); home(g, 'the chosen name is gone'); }
  {
    const [g] = open({ layoutOptions: { maxPerSector: 2 } }), more = g.getScene().nodes.find((n) => n.type === 'stub');
    assert.ok(more); g.expandStub(more.id); rest(); home(g, 'a folded name');
  }
  {
    const [g, low] = open(), next = g.getScene().nodes.map((n) => n.id).find((id) => id !== low && cut(g).includes(id));
    g._mirror.focusNode(next, { move: false }); g._reveal([next]); rest(); g.reveal(next, { bottom: 380 }); rest(); home(g, 'the keyboard went on');
  }
  {
    const [g] = open(); g.setCenter('n1'); rest(); await null; rest();
    const v = { ...g.view }; g.reveal(null); rest(); assert.deepEqual({ ...g.view }, v, 'another picture has a view of its own'); g.destroy();
  }
});

test('reveal(null) after the page has emptied the graph: no fault, and what comes next is shown as at the start', () => {
  const { nodes, edges } = star(9);
  for (const [say, steps] of Object.entries({
    'closed while it is empty': (g) => { g.reveal(null); rest(); g.setData(star(9), 'a'); },
    'closed after other names have come': (g, low) => { g.setData({ nodes: nodes.filter((n) => n.id !== low), edges: edges.filter((e) => e.to !== low) }, 'a'); rest(); g.reveal(null); },
  })) {
    const g = make({ theme: 'names', layout: 'sectors', data: star(9), centerId: 'a' }, 390, 560); rest();
    const low = lowest(g);
    g._mirror.focusNode(low, { move: false }); g.reveal(low, { bottom: 380 }); rest();
    g.setData({ nodes: [], edges: [] }); rest();
    g.renderer.focusedId = low;                                                    // a browser that does not say that the focus is gone
    steps(g, low); rest();
    assert.deepEqual(cut(g), [], say); assert.ok(g._viewAuto, say);
    g.destroy();
  }
});

test('reveal(null) where the page has its own places: also after another middle, layout or window', () => {
  for (const [say, change] of Object.entries({ middle: (g) => g.setCenter('n1'), layout: (g) => g.setLayout('rings'), window: (g) => size(g, 560, 390), nothing() {} })) {
    const g = make({ theme: 'names', layout: 'sectors', fit: false, data: star(9), centerId: 'a' }, 390, 560); rest();
    const low = lowest(g), start = { ...g.view };
    g.reveal(low, { bottom: 380 }); rest(); assert.ok(!same(g.view, start));
    change(g); rest(); const p = g.positionOf(low), at = g.toScreen(p.x, p.y);
    if (say === 'nothing') assert.ok(at.y < 180, 'clear of what covers it');
    g.reveal(null); rest();
    assert.ok(same(g.view, start), `${say}: ${JSON.stringify(g.view)}`);
    g.destroy();
  }
});

test('reveal(null) after a phone’s address bar came or went: the starting view, or the reader’s own where it was', () => {
  const media = globalThis.window.matchMedia, handlers = [], { addEventListener } = globalThis.window;
  globalThis.window.matchMedia = (q) => ({ matches: /coarse/.test(q), addEventListener() {}, removeEventListener() {} });
  globalThis.window.addEventListener = (t, fn) => { if (t === 'resize') handlers.push(fn); };
  try {
    for (const theirs of [false, true]) {
      const g = make({ theme: 'names', layout: 'sectors', data: star(theirs ? 9 : 14), centerId: 'a' }, 390, 640), bar = (H) => { for (const f of handlers) f(); size(g, 390, H); rest(); };
      rest();
      if (theirs) { g.zoomTo(0.8); rest(); }
      const seen = () => { const p = g.positionOf('a'); return g.toScreen(p.x, p.y); }, was = seen(), low = lowest(g);
      assert.ok(Math.abs(g.view.scale - 1) > 0.02);
      g.reveal(low, { bottom: 420 }); rest(); bar(696); g.reveal(null); rest();
      if (!theirs) assert.deepEqual(cut(g), []);
      else assert.ok(Math.abs(seen().x - was.x) < 0.5 && Math.abs(seen().y - was.y - 28) < 0.5, 'its middle is in the middle of the window');
      g.destroy(); handlers.length = 0;
    }
  } finally { Object.assign(globalThis.window, { matchMedia: media, addEventListener }); }
});

test('a branch opened while something covers the graph: all of the tree later if it fits, else what was opened stays in sight', () => {
  let smaller = 0;
  const kin = ['f', 'm'].flatMap((a) => [a, ...['f', 'm'].flatMap((b) => [a + b, `${a + b}f`, `${a + b}m`])]).concat('ffff', 'fffm').map((id) => [id, id.slice(0, -1) || 'me']), who = [...new Set(kin.flat())];
  for (const [W, H, up, all] of [[900, 760, 1, true], [390, 640, 1, true], [390, 640, 3, false], ...[300, 320, 340, 350, 360, 370, 380].map((w) => [w, 640, 2, null])]) {
    const g = make({ layout: 'family', theme: 'genealogy', data: { nodes: who.map((id) => ({ id, label: `Person ${id}`, gender: /f$/.test(id) ? 'M' : 'F' })), edges: kin.map(([from, to]) => ({ from, to, type: 'parent' })) }, centerId: 'me', layoutOptions: { up } }, W, H); rest();
    g.reveal('me', { bottom: H * 0.7 }); rest();
    const shut = g.getScene().nodes.find((n) => n.toggle === 'parents' && !n.open), before = new Set(g.getScene().nodes.map((n) => n.id));
    assert.ok(shut, 'there is a branch to open');
    g.toggleBranch(shut.id); rest();
    if (all === null) { const later = g._aside?.opened; g.reveal(null); rest(); if (later) { assert.deepEqual(cut(g), [], `${W}`); smaller += g.view.scale < 0.84; } g.destroy(); continue; }
    const fresh = g.getScene().nodes.map((n) => n.id).filter((id) => !before.has(id)), there = { ...g.view };
    g.reveal(null); rest();
    assert.ok(fresh.length && !cut(g).some((id) => fresh.includes(id)), `whom the reader has opened, ${W} px, ${up}`);
    if (all) assert.deepEqual(cut(g), [], 'everybody'); else { assert.ok(cut(g).length); assert.deepEqual({ ...g.view }, there); }
    g.destroy();
  }
  assert.ok(smaller, 'one of them only fits a little smaller than at the start');
});

/** 24 names in a row, in a window that shows only a part of them. */
const row = Array.from({ length: 24 }, (_, i) => `k${i}`), linked = (ids) => ({ nodes: ids.map((id) => ({ id, label: `Name ${id}` })), edges: ids.slice(1).map((id, i) => ({ from: ids[i], to: id })) });
const inRow = (layout = 'layered') => { const g = make({ theme: 'names', layout, data: linked(row), centerId: 'k0' }, 500, 420); rest(); return g; };

test('reveal(null) where the starting view shows only a part: what was chosen stays in sight', () => {
  const g = inRow();
  assert.ok(cut(g).includes('k20'), 'it does not fit');
  g.reveal('k20', { bottom: 200 }); rest(); g.reveal(null); rest();
  assert.ok(!cut(g).includes('k20') && cut(g).length);
  g.destroy();
});

test('reveal(null): what the page had brought into view before the details were opened stays in sight, however often they are', () => {
  const g = inRow(), start = { ...g.view };
  assert.ok(cut(g).includes('k20'));
  g.reveal('k9'); rest(); g.reveal(['k19', 'k20']); rest();           // of two searches the last
  for (const id of ['k17', 'k18', 'k17']) {
    g.reveal(id, { bottom: 200 }); rest(); g.reveal(null); rest();
    for (const k of ['k19', 'k20', id]) assert.ok(!cut(g).includes(k), `${k} after ${id}`);
  }
  g.reveal('k0', { bottom: 200 }); rest(); g.reveal(null); rest();
  assert.ok(!cut(g).includes('k0'), 'there is no room for both ends: the one the reader has just looked at');
  g.fitView({ animate: false }); rest(); g.reveal('k0', { bottom: 200 }); rest(); g.reveal(null); rest();
  assert.ok(cut(g).includes('k20') && same(g.view, start), 'not once the picture has started afresh');
  g.reveal('k20'); rest(); g.reveal('k0', { bottom: 200 }); rest(); g.reveal(null); rest();
  assert.ok(!cut(g).includes('k0'), 'the same where the search was the last thing before');
  g.fitView({ animate: false }); rest(); g.reveal('k20'); rest(); g.setData(linked(row.slice(0, 5)), 'k0'); rest();
  g.reveal('k2', { bottom: 200 }); rest(); g.reveal(null); rest();
  assert.deepEqual(cut(g), [], 'other names since: all of them');
  g.destroy();
});

test('reveal(null) after details beside the graph: with {} for every card, what the page had brought into view before stays there', () => {
  const g = inRow();
  g.reveal('k20'); rest();
  const before = { ...g.view };
  for (const id of ['k18', 'k17', 'k19']) { g.reveal(id, {}); rest(); }
  g.reveal(null); rest();
  assert.ok(!cut(g).includes('k20') && same(before, g.view));
  g.destroy();
});

test('reveal(null) in a picture the reader or the page has placed: back to where it was before the details, with what the page had brought into view', () => {
  const own = () => Object.fromEntries(row.map((id, i) => [id, { x: 110 + 190 * (i % 4), y: 60 + 95 * Math.floor(i / 4) }]));
  for (const [who, layout, act] of [['the reader', 'layered', (g) => g.panBy(-60, 10)], ['the page', own, () => {}]]) {
    let aside = 0;
    for (const id of row) {
      const g = inRow(layout); act(g); rest();
      const theirs = { ...g.view }, found = cut(g).at(-1);
      g.reveal(found); rest();                                        // a search, say
      const before = { ...g.view };
      assert.ok(!same(theirs, before), who);
      if (id !== found && !cut(g).includes(id)) for (const card of [id, found, id]) {
        g.reveal(card, { bottom: 220 }); rest(); aside += !same(before, g.view);
        g.reveal(null); rest();
        assert.ok(same(before, g.view) && !cut(g).includes(found), `${who}: ${found} after ${card}`);
      }
      g.destroy();
    }
    assert.ok(aside, 'the details had pushed it aside');
  }
});

test('reveal(null) in a picture the reader has moved: what the page brought into view while the details were open is there after the next ones too', () => {
  for (const [found, next] of [['k0', 'k3'], ['k7', 'k2'], ['k11', 'k6']]) {
    const g = inRow(), out = () => [found, next].map((id) => cut(g).includes(id)); g.panBy(-60, 10); rest();
    assert.deepEqual(out(), [true, false]);
    g.reveal('k1', { bottom: 220 }); rest(); g.reveal(found); rest();
    assert.deepEqual(out(), [false, false]);
    g.reveal(next, { bottom: 220 }); rest(); g.reveal(null); rest();
    assert.deepEqual(out(), [false, false], `${found}, then ${next}`);
    g.destroy();
  }
});

test('a saved picture: a line in hand and its word look as on screen, the word on its plate', () => {
  const at = { a: [400, 300], b: [250, 300], c: [100, 300] };
  for (const theme of [undefined, 'names', { base: 'names', background: 'transparent' }]) {
    const g = make({ ...(theme && { theme }), layout: fixed(at) }), line = () => +g.toSVG().match(/<line [^>]*stroke-width="([\d.]+)"/)[1];
    g.setData({ nodes: Object.keys(at).map((id) => ({ id, label: `Name ${id}` })), edges: [{ id: 'ac', from: 'a', to: 'c', label: 'a longer word' }] }, 'a'); rest();
    const thin = line();
    assert.ok(!g.toSVG().includes('a longer word'));
    g.selectEdge('ac');
    const svg = g.toSVG(), [, w, plate, rim, ink] = svg.match(/<rect [^>]*width="([\d.]+)" height="20" rx="10" fill="([^"]+)" stroke="([^"]+)"\/>\s*<text [^>]*fill="([^"]+)">a longer word</) ?? [];
    assert.deepEqual([plate, rim, ink], [g.theme.labelBackground, g.theme.accent ?? g.theme.centerGlow, g.theme.nodeLabel ?? '#22202b']);
    assert.ok(w > 14 && line() - thin > 1.5);
    assert.ok(!svg.includes('paint-order'), 'many programs do not know it, and paint a rim over the letters');
    g.destroy();
  }
});
