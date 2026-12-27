// The component as a whole: rest, view, buttons, gestures, selection, colour scheme.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { FakeElement, installFakeDom, makeContainer } from './helpers/fakedom.js';
import { fromFamilyChart } from '../src/adapters/family-chart.js';
import { people } from '../examples/genealogy/data.js';

installFakeDom();
let frames = [], dark = false, darkListeners = [], scrolls = false;
globalThis.requestAnimationFrame = (fn) => frames.push(fn);
globalThis.cancelAnimationFrame = () => { frames = []; };
globalThis.window.matchMedia = (q) => ({
  get matches() { return /dark/.test(q) && dark; },
  addEventListener: (t, fn) => { if (/dark/.test(q)) darkListeners.push(fn); }, removeEventListener() {},
});
const { MondoGraph } = await import('../src/index.js');

const NAMES = {
  nodes: [{ id: 'a', label: 'Radovan' }, ...['Radek', 'Radko', 'Rado', 'Rade', 'Radoslav', 'Radosława', 'Радован', 'Hilarius'].map((label, i) => ({ id: `n${i}`, label, lang: 'hrv' })), { id: 'far', label: 'Joy' }],
  edges: [...Array.from({ length: 8 }, (_, i) => ({ id: `e${i}`, from: 'a', to: `n${i}`, family: `F${2 + (i % 4)}` })), { id: 'x', from: 'n3', to: 'far', family: 'F8' }],
};
const TREE = fromFamilyChart(people);

let g, el, log;
function make(opts = {}, data = NAMES, centre = 'a') {
  frames = []; darkListeners = []; log = [];
  el = makeContainer();
  if (scrolls) {
    const box = new FakeElement('div');
    Object.assign(box, { scrollHeight: 3000, clientHeight: 600 });
    box.appendChild(el);
  }
  g = new MondoGraph({
    container: el, layout: 'sectors', theme: 'names',
    onSelect: (n) => log.push(['select', n?.id ?? null]), onCenterChange: (id, i) => log.push(['centre', id, i.reason]), onToggle: (s, open) => log.push(['toggle', s.id, open]), ...opts,
  });
  g.setData(data, centre);
  log.length = 0;
  return g;
}
let now = 0;
/** Let the browser draw until nothing is asked for any more; returns the number of frames. */
function rest(max = 2000) {
  let n = 0;
  while (frames.length && n < max) { const f = frames.shift(); now += 16.7; f(now); n++; }
  return n;
}
const canvas = () => el.querySelector('canvas');
const button = (label) => el.querySelectorAll('button').find(b => b.getAttribute('aria-label') === label);
const onScreen = (id) => { const p = g.positionOf(id), s = g.toScreen(p.x, p.y); return s.x >= 0 && s.x <= 800 && s.y >= 0 && s.y <= 600; };
const near = (a, b, e = 0.5) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);

const style = globalThis.getComputedStyle;
globalThis.getComputedStyle = (e) => Object.assign(style(e), { overflowY: e.scrollHeight ? 'auto' : 'visible' });
beforeEach(() => { scrolls = false; dark = false; make(); });

test('a settled graph asks for no more frames, and wakes when something changes', () => {
  const n = rest();
  assert.ok(n > 5 && n < 400, `${n} frames until rest`);
  assert.equal(frames.length, 0);
  g.selectNode('n1');
  assert.ok(frames.length > 0);
  assert.ok(rest() < 10, 'a selection is one or two frames');
});

test('a large scene is simplified while it moves and drawn in full once it rests', () => {
  const n = 200, nodes = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Name ${i}`, lang: 'hrv', chips: [{ id: 'c', label: 'chip' }] }));
  make({}, { nodes, edges: nodes.slice(1).map((x, i) => ({ id: `e${i}`, from: 'n0', to: x.id, family: 'F2' })) }, 'n0');
  const r = g.renderer, base = r._drawBase, drawn = [];
  r._drawBase = function (ctx, clip, lod) { drawn.push(!!lod); base.call(this, ctx, clip, lod); };
  rest();
  assert.ok(drawn.length > 5 && drawn[0] === true && drawn.at(-1) === false, drawn.slice(-4).join());
  g.setCenter('n7'); drawn.length = 0; rest();
  assert.equal(drawn[2], true); assert.equal(drawn.at(-1), false);
});

test('the picture kept for panning is ready at rest, slides along, and is centred again afterwards', async () => {
  const n = 160, nodes = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Name ${i}` }));
  make({ perf: { layerMinMs: -1 }, fit: false }, { nodes, edges: [] }, 'n0');
  g.zoomTo(3); rest();
  const r = g.renderer, L = r._layer, inside = (m) => { const v = r.viewRect(m); return L.x0 <= v.x0 + 0.5 && L.x1 >= v.x1 - 0.5 && L.y0 <= v.y0 + 0.5 && L.y1 >= v.y1 - 0.5; };
  assert.ok(L?.margin > 0.3 && inside(L.margin), 'built at the last frame, with a margin');
  const builds = r.layerBuilds;
  for (let i = 0; i < 40; i++) { g.panBy(-15, i % 3 ? 4 : -2); rest(); assert.ok(r._layer === L && inside(0), `step ${i}`); }
  assert.equal(r.layerBuilds, builds, 'never drawn again as a whole'); assert.ok(r.layerSlides >= 1 && r.layerSlides <= 4, `${r.layerSlides} strips`);
  await new Promise(f => setTimeout(f, 200)); rest();
  assert.ok(inside(L.margin - 0.01), 'room on every side for the next drag');
  assert.equal(frames.length, 0);
  g.panBy(5000, 0); rest(); assert.ok(r.layerBuilds === builds + 1 || !r._layer, 'a jump to another place starts afresh');
  g.destroy(); assert.equal(r._layer, null);
});

test('the older themes rest too, after a few seconds of drift', () => {
  make({ theme: 'mondonomo' });
  assert.ok(rest() < 600);
  assert.equal(frames.length, 0);
});

test('names never overlap once they have settled', async () => {
  const { gapBetween } = await import('../src/shapes.js');
  for (const layout of ['sectors', 'rings', 'similarity', 'layered']) {
    make({ layout });
    rest();
    const s = [...g.renderer.nodeState.values()];
    s.forEach((a, i) => s.slice(i + 1).forEach((b) => assert.ok(gapBetween(a, b) > -0.5, layout)));
  }
});

test('the first view shows everything when that is readable', () => {
  for (const n of NAMES.nodes) assert.ok(onScreen(n.id), n.id);
});

test('fit: false keeps the picture as it was before 0.3', () => {
  make({ fit: false });
  assert.deepEqual(g.view, { scale: 1, panX: 0, panY: 0 });
});

test('the 0.2 picture can be kept: positions come straight from the layout', async () => {
  const { layouts } = await import('../src/index.js');
  for (const layout of ['sectors', 'similarity', 'layered']) {
    make({ layout, theme: 'editorialLight', fit: false, perf: { widenMaxNodes: 0 }, layoutOptions: { declutter: false } });
    const plain = layouts[layout]({ nodes: g.getScene().nodes, edges: g.getScene().edges, groups: [] }, { W: 800, H: 600, centerId: 'a' });
    for (const n of NAMES.nodes) assert.deepEqual(g.positionOf(n.id), { x: plain.get(n.id).x, y: plain.get(n.id).y }, `${layout} ${n.id}`);
    assert.deepEqual(g.view, { scale: 1, panX: 0, panY: 0 });
  }
});

test("a caller's own positions are neither moved nor fitted", async () => {
  make({ layoutOptions: { layoutAdapter: () => new Map(NAMES.nodes.map((n, i) => [n.id, { x: i * 5, y: 7 }])) } });
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(g.positionOf('n2'), { x: 15, y: 7 });
  assert.deepEqual(g.view, { scale: 1, panX: 0, panY: 0 });
});

test('the view is the reader’s once they have moved it; the fit button gives it back', () => {
  rest();
  const start = { ...g.view };
  g.panBy(60, 40);
  const mine = { ...g.view };
  g.addNeighbors('n1', { nodes: [{ id: 'new', label: 'Neu' }], edges: [{ id: 'en', from: 'n1', to: 'new' }] });
  rest();
  assert.deepEqual(g.view, mine);
  make(); rest(); g.panBy(60, 40);
  button('Fit to view').dispatch('click'); rest();
  near(g.view.panX, start.panX); near(g.view.scale, start.scale, 0.01);
});

test('buttons: named, zooming, and off where they can do nothing', () => {
  make({ controls: { back: true } });
  assert.equal(button('Back').disabled, true);
  const before = g.view.scale;
  button('Zoom in').dispatch('click'); rest();
  near(g.view.scale, before * 1.4, 0.01);
  for (let i = 0; i < 12; i++) { button('Zoom in').dispatch('click'); rest(); }
  assert.equal(button('Zoom in').disabled, true);
  g.setCenter('n1'); rest();
  assert.equal(button('Back').disabled, false);
  button('Back').dispatch('click');
  assert.equal(g.centerId, 'a');
});

test('buttons can be left out, chosen, and speak the page’s language', () => {
  make({ controls: false });
  assert.equal(el.querySelectorAll('.mg-controls').length, 0);
  make({ controls: { zoom: false }, locale: 'hr' });
  assert.deepEqual(el.querySelector('.mg-controls').querySelectorAll('button').map(b => b.getAttribute('aria-label')), ['Prikaži sve', 'Cijeli zaslon']);
  make({ strings: { fit: 'All' } });
  assert.ok(button('All'));
});

test('destroy takes everything away and stops drawing', () => {
  g.destroy();
  assert.equal(el.children.length, 0);
  rest();
  assert.equal(frames.length, 0);
});

const wheel = (o = {}) => canvas().dispatch('wheel', { deltaY: -120, deltaX: 0, deltaMode: 0, clientX: 400, clientY: 300, ...o });

test('the wheel zooms where the page does not scroll', () => {
  rest();
  const s = g.view.scale, e = wheel();
  assert.ok(e.defaultPrevented);
  rest();
  assert.ok(g.view.scale > s);
});

test('on a page that scrolls, the wheel stays with the page and a hint says how to zoom', () => {
  scrolls = true; make(); rest();
  const s = g.view.scale, e = wheel();
  assert.ok(!e.defaultPrevented);
  assert.equal(g.view.scale, s);
  assert.match(el.querySelector('.mg-hint').textContent, /Ctrl|⌘/);
  assert.equal(canvas().style.touchAction, 'pan-y');
  assert.ok(wheel({ ctrlKey: true }).defaultPrevented);
  rest();
  assert.ok(g.view.scale > s);
  make({ gestures: 'greedy' }); rest();
  assert.ok(wheel().defaultPrevented, 'opt-out');
  assert.equal(canvas().style.touchAction, 'none');
  g.destroy();
});

const click = (id) => {
  const p = g.positionOf(id), s = g.toScreen(p.x, p.y), at = { clientX: s.x, clientY: s.y, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 };
  canvas().dispatch('pointerdown', at); canvas().dispatch('pointerup', { ...at, buttons: 0 }); canvas().dispatch('click', at);
  return at;
};

test('a click re-centres by default; with nodeClick "select" it selects and a double click re-centres', () => {
  rest(); click('n1');
  assert.equal(g.centerId, 'n1');
  make({ nodeClick: 'select' }); rest();
  click('n1');
  assert.equal(g.centerId, 'a');
  assert.equal(g.selectedNode.id, 'n1');
  assert.deepEqual(log, [['select', 'n1']]);
  const at = click('n1'); canvas().dispatch('dblclick', at);
  assert.equal(g.centerId, 'n1');
  assert.deepEqual(log.at(-1), ['centre', 'n1', 'dblclick']);
});

test('a drag moves the picture and is not a click', () => {
  rest();
  const v = { ...g.view }, at = { clientX: 400, clientY: 300, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 };
  canvas().dispatch('pointerdown', at); canvas().dispatch('pointermove', { ...at, clientX: 430 }); canvas().dispatch('pointerup', { ...at, clientX: 430, buttons: 0 }); canvas().dispatch('click', { ...at, clientX: 430 });
  assert.equal(g.centerId, 'a');
  near(g.view.panX, v.panX + 30);
});

test('two fingers zoom around their middle', () => {
  rest();
  const s = g.view.scale, t = (id, x, type) => canvas().dispatch(type, { clientX: x, clientY: 300, pointerId: id, pointerType: 'touch', button: 0, buttons: 1 });
  t(1, 350, 'pointerdown'); t(2, 450, 'pointerdown'); t(1, 300, 'pointermove'); t(2, 500, 'pointermove');
  near(g.view.scale, Math.min(4, s * 2), 0.01);
  t(1, 300, 'pointerup'); t(2, 500, 'pointerup');
});

test('one finger up or down scrolls the page and leaves the picture alone; sideways, or where the page does not scroll, it moves the picture', () => {
  const move = (path, o) => {
    make(o); rest(); g.zoomTo(3, 400, 300); rest();
    const v = { ...g.view }, t = (type, [x, y]) => canvas().dispatch(type, { clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', button: 0, buttons: 1 });
    t('pointerdown', path[0]); for (const p of path.slice(1)) t('pointermove', p);
    t('pointercancel', path.at(-1));
    return [Math.round(g.view.panX - v.panX), Math.round(g.view.panY - v.panY)];
  };
  scrolls = true;
  assert.deepEqual(move([[400, 300], [402, 318], [403, 340]]), [0, 0]);
  assert.match(el.querySelector('.mg-hint').textContent, /two fingers/);
  assert.deepEqual(move([[400, 300], [430, 305], [460, 310]]), [60, 10]);
  assert.deepEqual(move([[400, 300], [420, 312], [440, 324]]), [40, 24], 'more sideways than down');
  assert.deepEqual(move([[400, 300], [402, 318], [403, 340]], { gestures: 'greedy' }), [3, 40]);
  scrolls = false;
  assert.deepEqual(move([[400, 300], [402, 318], [403, 340]]), [3, 40]);
});

test('wayToCenter: every step between a node and the centre, over what is shown', () => {
  const w = g.wayToCenter('far');
  assert.deepEqual([w.nodes.map(n => n.id), w.edges.map(e => e.id)], [['far', 'n3', 'a'], ['x', 'e3']]);
  assert.deepEqual(g.wayToCenter('a'), { nodes: [g.getScene().nodes.find(n => n.id === 'a')], edges: [] });
  g.setFilter({ edge: e => e.id !== 'x' });
  assert.equal(g.wayToCenter('far'), null);
  assert.equal(g.wayToCenter('nobody'), null);
});

test('reveal brings a node clear of what covers the graph', () => {
  rest();
  g.reveal('n1', { bottom: 420 }); rest();
  const p = g.positionOf('n1'), s = g.toScreen(p.x, p.y);
  assert.ok(s.y > 0 && s.y < 180, String(s.y));
});

test('colour scheme: light, dark, or the system’s', () => {
  const light = g.theme.background;
  g.setColorScheme('dark');
  assert.equal(g.colorScheme, 'dark');
  assert.notEqual(g.theme.background, light);
  g.setTheme({ accent: '#123456' });
  g.setColorScheme('light');
  assert.equal(g.theme.background, light);
  assert.equal(g.theme.accent, '#123456', 'own colours stay');
  make({ colorScheme: 'auto' });
  assert.equal(g.colorScheme, 'light');
  dark = true; darkListeners.forEach(fn => fn());
  assert.equal(g.colorScheme, 'dark');
  assert.notEqual(g.theme.background, light);
});

test('a page’s CSS tokens win over the theme in both schemes', () => {
  el.cssVars['--mg-accent'] = '#abcdef';
  g.refreshTheme();
  assert.equal(g.theme.accent, '#abcdef');
  g.setColorScheme('dark');
  assert.equal(g.theme.accent, '#abcdef');
});

test('a tree branch opens and closes in place and remembers it', () => {
  make({ layout: 'family', theme: 'genealogy' }, TREE, 'ante'); rest();
  const stub = g.getScene().nodes.find(n => n.toggle && !n.open), at = () => { const p = g.positionOf(stub.of); return g.toScreen(p.x, p.y); };
  g.panBy(-1, 0); rest();                                               // the view is the reader's now
  const was = at(), n = g.getScene().nodes.length;
  assert.ok(g.toggleBranch(stub.id));
  near(at().x, was.x); near(at().y, was.y);
  assert.ok(g.getScene().nodes.length > n);
  assert.deepEqual(log.at(-1), ['toggle', stub.id, true]);
  g.setCenter('luka2'); g.back();
  assert.ok(g.getScene().nodes.find(x => x.id === stub.id).open, 'still open after going away and back');
  g.toggleBranch(stub.id);
  assert.deepEqual(log.at(-1), ['toggle', stub.id, false]);
});

test('arrow keys in a tree follow the picture', () => {
  make({ layout: 'family', theme: 'genealogy' }, TREE, 'ante'); rest();
  const go = (id, key) => g._toward(id, key), y = (id) => g.positionOf(id).y;
  assert.ok(y(go('ante', 'ArrowUp')) < y('ante'));
  assert.ok(y(go('ante', 'ArrowDown')) > y('ante'));
  assert.equal(go('ante', 'ArrowRight'), 'tona');
  assert.equal(go('ante', 'ArrowLeft'), 'jela');
});

test('a tree speaks of parents, children and partners', async () => {
  make({ layout: 'family', theme: 'genealogy' }, TREE, 'ante');
  const links = el.querySelectorAll('button.mg-edge').map(b => b.textContent);
  assert.ok(links.includes('Link: Ante Zorić – Luka Zorić: child of Luka Zorić'), links.join('\n'));
  assert.ok(links.includes('Link: Ante Zorić – Luka Zorić: parent of Luka Zorić'));
  assert.ok(links.includes('Link: Ante Zorić – Antonija Karlić: partner of Antonija Karlić'));
  g.focus('ante');
  document.activeElement.dispatch('keydown', { key: 'ArrowRight' });
  await new Promise(r => setTimeout(r, 150));
  assert.match(el.querySelectorAll('div').find(d => d.getAttribute('aria-live')).textContent, /^Antonija Karlić, 1878–1962, partner of Ante Zorić/);
});

test('an export shows the finished picture, also in the middle of a movement', () => {
  const svg = g.toSVG(), at = () => [...g.renderer.springNodes.values()].map(s => [s.x, s.y, s.opacity]), before = at();
  for (const n of NAMES.nodes) assert.ok(svg.includes(`>${n.label}<`), `${n.label}, before the first frame`);
  assert.ok(!/ opacity="/.test(svg.slice(svg.indexOf('mg-nodes'))), 'nobody half faded in');
  assert.deepEqual(at(), before, 'and the movement goes on where it was');
  rest();
  assert.equal(g.toSVG(), svg, 'the same picture as at rest');
  g.setCenter('n1');
  for (let i = 0; i < 6; i++) frames.shift()(now += 16.7);
  const moving = g.toSVG();
  rest();
  assert.equal(g.toSVG(), moving);
});

test('the SVG holds every name and no raw markup', () => {
  make({}, { nodes: [{ id: 'a', label: 'A <script>' }, { id: 'b', label: 'B & C' }], edges: [{ id: 'e', from: 'a', to: 'b' }] });
  rest();
  const s = g.toSVG();
  assert.ok(!s.includes('<script') && s.includes('A &lt;script&gt;') && s.includes('B &amp; C'));
});

test('odd data does not break the page', () => {
  for (const layout of ['rings', 'sectors', 'similarity', 'layered', 'family', 'ownership']) {
    for (const data of [{ nodes: [], edges: [] }, {}, { nodes: [{ id: 1 }], edges: [{ from: 1, to: 2 }] }, { nodes: [{ id: 'a', label: '' }, { id: 'a' }], edges: [{ from: 'a', to: 'a' }] }]) {
      assert.doesNotThrow(() => { make({ layout }, data, data.nodes?.[0]?.id); rest(); g.fitView(); g.toSVG(); g.destroy(); }, layout);
    }
  }
});

test('what is kept between frames is renewed when a node or a link changes', () => {
  rest();
  const r = g._renderer, look = () => r.lookOf(g._sceneNodeById.get('n1')), entry = () => el.querySelectorAll('button').find(b => b.dataset.id === 'n1');
  const before = look();
  g.setLayout('sectors', { sectorGap: 0.2 });
  assert.equal(look(), before, 'nothing about this node changed: its look is kept');
  rest();
  const straight = { ...r.edgeGeom.get('e1') };
  g.addNeighbors('a', { nodes: [{ id: 'n1', label: 'Radoslava' }], edges: [{ id: 'second', from: 'n1', to: 'a', family: 'F3' }] });
  rest();
  assert.equal(look().lines[0].t, 'Radoslava');
  assert.ok(look().hw > before.hw, 'the longer name has more room');
  assert.match(entry().textContent, /Radoslava/);
  const one = r.edgeGeom.get('e1'), two = r.edgeGeom.get('second');
  assert.ok(Math.hypot(one.mx - two.mx, one.my - two.my) > 3, 'two links between the same names run side by side');
  assert.ok(Math.hypot(one.mx - straight.mx, one.my - straight.my) > 1);
  g.setCenter('n1');
  assert.equal(entry().getAttribute('aria-current'), 'true');
  assert.equal(el.querySelectorAll('button').filter(b => b.getAttribute('aria-current') === 'true').length, 1);
});

test('names below flags, pictures and source pins are inside the cached picture and the export', () => {
  const long = 'United Kingdom of Great Britain and Northern Ireland';
  for (const type of ['flag', 'image', 'attestation']) {
    make({}, { nodes: [{ id: 'a', label: 'A' }, { id: 'x', type, label: long, iso2: 'GB' }], edges: [{ id: 'e', from: 'a', to: 'x' }] });
    rest();
    const r = g._renderer, o = r.nodeState.get('x'), half = r.lookOf(g._sceneNodeById.get('x')).foot.w / 2, b = r._sceneBounds();
    assert.ok(half > 60, `${type}: a wide name (${half})`);
    assert.ok(b.x0 <= o.x - half && b.x1 >= o.x + half, `${type}: cut in the cached picture`);
    const [x, , w] = g.toSVG({ fit: true }).match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    assert.ok(x <= o.x - half && x + w >= o.x + half, `${type}: cut in the export`);
  }
});
