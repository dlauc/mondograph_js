// The ownership view: one parcel, its owners and their shares, charges, other holdings, and heirs only on request.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeContainer } from './helpers/fakedom.js';
import { ownership, shareOf, shareText, tieOf, withoutHeirs } from '../src/layouts/ownership.js';
import { normalizeEdges, normalizeNodes } from '../src/graphutil.js';
import { ink, opsToSVG } from '../src/ops.js';
import { cardFace } from '../src/renderers/card.js';
import { resolveTheme } from '../src/theme.js';
import * as demo from '../examples/estate/data.js';

installFakeDom();
const { MondoGraph } = await import('../src/index.js');

const DATA = {
  nodes: [...demo.parcels.map(p => ({ id: p.id, type: 'parcel', label: p.number })), ...demo.owners.map(o => ({ id: o.id, type: o.type, label: o.name })),
    ...demo.banks.map(b => ({ id: b.id, type: 'bank', label: b.name })), ...demo.heirs.map(h => ({ id: h.id, type: 'person', label: h.name }))],
  edges: [...demo.shares.map(([o, p, s]) => ({ id: `${o}-${p}`, from: o, to: p, type: 'owns', label: s })), ...demo.charges.map(([b, p]) => ({ id: `${b}-${p}`, from: b, to: p, type: 'mortgage', label: 'mortgage' })),
    ...demo.heirs.map(h => ({ id: `${h.id}-heir`, from: h.id, to: h.of, type: 'heir', label: 'possible heir' }))],
};
const lay = (o = {}, g = DATA) => ownership({ nodes: normalizeNodes(g.nodes), edges: normalizeEdges(g.edges), groups: [] }, { W: 1440, H: 900, centerId: 'p1', ...o });
const ownershipGraph = (nodes, edges) => withoutHeirs({ nodes: normalizeNodes(nodes), edges: normalizeEdges(edges), groups: [] }).graph.nodes.map(n => n.id);
const SIZES = [[320, 568], [390, 844], [568, 260], [600, 390], [600, 700], [667, 319], [740, 304], [844, 390], [820, 1180], [1024, 768], [1440, 900], [2560, 1080]];
function touching(out) {
  const size = (id) => out.cards.get(id) ?? out.stubs.find(s => s.id === id), ids = [...out.keys()], bad = [];
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => {
    const p = out.get(a), q = out.get(b), s = size(a), t = size(b);
    if (Math.abs(p.x - q.x) < (s.w + t.w) / 2 - 0.5 && Math.abs(p.y - q.y) < (s.h + t.h) / 2 - 0.5) bad.push(`${a}/${b}`);
  }));
  return bad;
}

let g;
const open = (W = 800, H = 600) => { const container = Object.assign(makeContainer(), { offsetWidth: W, offsetHeight: H }); g = new MondoGraph({ container, layout: 'ownership', theme: 'estate', locale: 'hr' }); };
beforeEach(() => open());

test('links are read from type or family', () => {
  assert.equal(tieOf({ type: 'owns' }), 'holds');
  assert.equal(tieOf({ type: 'x', family: 'Mortgage' }), 'charge');
  assert.equal(tieOf({ type: 'possible_heir' }), 'heir');
  assert.equal(tieOf({ type: 'neighbour' }), null);
});

test('a share is only sized when it is a plain fraction', () => {
  assert.equal(shareOf({ label: '12/240' }), 0.05);
  assert.equal(shareOf({ label: '1/4', share: 0.3 }), 0.3);
  for (const label of ['1/2 of 3/8', 'joint', '', '3/0', '5/4', undefined]) assert.equal(shareOf({ label }), null, String(label));
  assert.equal(shareOf({ label: '1/4', share: 7 }), null);
});

test('a card shows the share as recorded, and a percentage only when it is known', () => {
  const texts = (edge) => cardFace({ id: 'o', type: 'person', label: 'Ana' }, { variant: 'side', role: 'owner', tie: 'holds', links: [edge], w: 226, h: 62 },
    { theme: resolveTheme('estate'), measure: (t) => t.length * 6 }).ops.filter(o => o.k === 'text').map(o => o.t);
  assert.deepEqual(texts({ label: '12/240' }), ['12/240', '5 %', 'Ana']);
  assert.deepEqual(texts({ label: '1/2 of 3/8' }), ['1/2 of 3/8', 'Ana']);
});

test('no two cards touch, in any window size, around a parcel or an owner', () => {
  for (const [W, H] of SIZES) for (const centerId of ['p1', 'p6', 'o5', 'o2', 'b1']) for (const showHeirs of [false, true]) {
    assert.deepEqual(touching(lay({ W, H, centerId, showHeirs })), [], `${centerId} at ${W}×${H}, heirs ${showHeirs}`);
  }
});

test('phones held sideways: every owner and every "+N" is on screen', () => {
  for (const [W, H] of [[640, 310], [667, 319], [740, 304], [780, 330], [844, 334], [915, 356]]) {
    const out = lay({ W, H }), k = 0.83;                                             // the smallest scale the view starts with
    assert.equal(out.variant, 'columns');
    for (const [id, p] of out) {
      const c = out.cards.get(id) ?? out.stubs.find(s => s.id === id);
      assert.ok((Math.abs(p.x - W / 2) + c.w / 2) * k <= W / 2 && (Math.abs(p.y - H / 2) + c.h / 2) * k <= H / 2 + 8, `${id} at ${W}×${H}`);
    }
  }
});

test('possible heirs are left out of the layout unless asked for', () => {
  const out = lay();
  for (const h of demo.heirs) assert.ok(!out.has(h.id) && !out.stubs.some(s => s.members.includes(h.id)));
  assert.deepEqual([...out.omit].sort(), ['h1-heir', 'h2-heir']);
  for (const [W, H] of SIZES) {
    const asked = lay({ W, H, showHeirs: true });
    for (const h of demo.heirs) assert.equal(asked.cards.get(h.id)?.role, 'heir', `${W}×${H}`);
    assert.equal(asked.omit.size, 0);
  }
});

test('possible heirs leak nowhere: scene, counts, screen reader text, SVG', () => {
  g.setData(DATA, 'p1');
  const everything = () => JSON.stringify(g.getScene()) + g.toSVG() + JSON.stringify([...g._container.walk()].map(x => [x.textContent, x.attributes]));
  const seen = (s) => demo.heirs.some(h => s.includes(h.name) || s.includes(`"${h.id}"`)) || /nasljed|heir/i.test(s);
  assert.ok(g.toSVG().includes(demo.owners[0].name) && !seen(everything()));
  for (const s of g.getScene().nodes.filter(n => n.toggle === 'holdings')) g.toggleBranch(s.id);      // nor when everything is open
  assert.ok(!seen(everything()));
  g.setCenter('o4');
  assert.ok(!seen(everything()));
  g.setLayout('ownership', { showHeirs: true });
  assert.ok(demo.heirs.every(h => g.toSVG().includes(h.name)));
});

test('a possible heir cannot get into the middle uninvited, whatever the way there', () => {
  const N = { heir: 'Zvonimir Nasljednik', owner: 'Ana Kos' };
  const nodes = [{ id: 'h', type: 'person', label: N.heir }, { id: 'p', type: 'parcel', label: '1/1' }, { id: 'q', type: 'parcel', label: '2/2' }, { id: 'o', type: 'person', label: N.owner }];
  const edges = [{ from: 'o', to: 'p', type: 'owns', label: '1/2' }, { id: 'lead', from: 'h', to: 'o', type: 'heir', label: 'heir' }], groups = [{ id: 'fam', label: 'Family', members: ['o', 'h'] }, { id: 'leads', members: ['h'] }];
  const el = g._container, texts = () => JSON.stringify(g.getScene()) + g.toSVG() + JSON.stringify([...el.walk()].map(x => [x.textContent, x.innerHTML, x.attributes, x.dataset]));
  const gone = (say) => { const t = texts(); assert.ok(!t.includes(N.heir) && !t.includes('"h"') && !t.includes('lead'), say); };
  const fresh = (centre, o = {}) => { g._history.length = 0; g._centerId = null; g.setLayout('ownership', o); g.setData({ nodes, edges, groups }, centre); };

  fresh(); gone('listed first, no centre given'); assert.equal(g.centerId, 'p');
  fresh('nobody'); gone('unknown centre');
  fresh('h'); gone('named as the centre'); assert.equal(g.centerId, 'p');
  fresh('q'); g.setCenter('h'); gone('setCenter'); assert.equal(g.centerId, 'q', 'stays where it was'); assert.deepEqual(g.history, []);

  const centres = []; g._opts.onCenterChange = (id) => centres.push(id);
  fresh('q', { showHeirs: true }); g.setCenter('h'); assert.ok(texts().includes(N.heir));
  g.setLayout('ownership', { showHeirs: false }); gone('switched off while in the middle');
  assert.equal(g.centerId, 'q', 'back to where the reader came from'); assert.equal(centres.at(-1), 'q', 'and the page is told');
  fresh('p', { showHeirs: true }); g.setCenter('h'); g.setCenter('o'); g.setLayout('ownership'); assert.deepEqual(g.history, ['p']);
  g.back(); gone('back()'); assert.equal(g.centerId, 'p');

  fresh('p', { showHeirs: true }); g.selectNode('h'); g.focus('h'); g._hover({ kind: 'node', id: 'h' }, 10, 10); g._mirror.live.textContent = N.heir;
  g.setLayout('ownership'); gone('tooltip, selection, focus and what was read out'); assert.equal(g.selectedNode, null);
  fresh('p', { showHeirs: true }); g.selectEdge('lead'); g.setLayout('ownership'); assert.equal(g.selectedEdge, null);

  for (const layout of ['rings', 'sectors', 'layered', 'similarity', 'family', (graph) => new Map(graph.nodes.map((n, i) => [n.id, { x: 50 + i * 90, y: 90 }]))]) {
    g.setLayout(layout); gone(`in the layout ${layout}`);
    g.addNeighbors('o', { nodes: [{ id: 'h', label: N.heir }], edges: [{ id: 'lead', from: 'h', to: 'o', type: 'heir' }] }); gone(`merged into ${layout}`);
    g.setLayout(layout, { showHeirs: true }); if (layout !== 'family') assert.ok(g.toSVG().includes(N.heir), `asked for in ${layout}`);       // a tree shows relatives only
  }
  fresh('h'); g.setData({ nodes: [nodes[0]], edges: [], groups: [] }, 'h'); assert.equal(g.centerId, 'h', 'somebody without any heir link is nobody’s heir');
  g.setData({ nodes: [nodes[0], { id: 'x', label: 'X' }], edges: [{ from: 'h', to: 'x', type: 'heir' }] }, 'h'); gone('only a lead'); assert.equal(g.centerId, 'x');
});

test('an heir who is also on record stays, without the lead; links written the other way round count too', () => {
  const nodes = ['p', 'q', 'o', 'h'].map(id => ({ id })), owns = (a, b) => ({ from: a, to: b, type: 'owns' });
  const both = lay({ centerId: 'p' }, { nodes, edges: [owns('o', 'p'), owns('h', 'p'), { id: 'x', from: 'h', to: 'o', type: 'heir' }] });
  assert.ok(both.has('h') && both.omit.has('x'));
  assert.ok(!lay({ centerId: 'h' }, { nodes, edges: [owns('o', 'p'), { id: 'x', from: 'o', to: 'h', type: 'heir' }] }).has('h'));
  const hidden = [owns('o', 'p'), { ...owns('h', 'q'), status: 'suppressed' }, { id: 'x', from: 'h', to: 'o', type: 'heir' }];
  assert.ok(!lay({ centerId: 'h' }, { nodes, edges: hidden }).has('h'), 'a suppressed share is no reason to show somebody');
  assert.ok(lay({ centerId: 'h', showSuppressed: true }, { nodes, edges: hidden }).has('h'));
});

test('an heir does not come back through their family: only a holding of their own puts them on record', () => {
  const base = ['p', 'o', 'a'].map(id => ({ id, label: id === 'p' ? '1/1' : `Owner ${id}` })), owns = (a, b) => ({ from: a, to: b, type: 'owns' });
  const kin = (a, b, type = 'spouse') => ({ from: a, to: b, type }), lead = (a, b) => ({ from: a, to: b, type: 'heir' }), register = [owns('o', 'p'), owns('a', 'p')];
  const cases = {
    'two heirs married to each other': [lead('h1', 'o'), lead('h2', 'o'), kin('h1', 'h2')],
    'an heir and a child nobody called an heir': [lead('h1', 'o'), kin('h1', 'h2', 'parent')],
    'the owner’s widow, linked as such': [lead('h1', 'o'), kin('h1', 'o'), lead('h2', 'h1')],
    'the owner’s brother, by a type the library does not know': [lead('h1', 'o'), kin('h1', 'o', 'sibling'), kin('h2', 'h1', 'godparent')],
    'an heir of an heir': [lead('h1', 'o'), lead('h2', 'h1')],
    'the same, written the other way round': [lead('o', 'h1'), lead('h1', 'h2')],
    'a circle': [lead('h1', 'h2'), lead('h2', 'h1')],
    'a chain of relatives': [lead('h1', 'o'), kin('h1', 'x', 'parent'), kin('x', 'h2', 'parent')],
  };
  const N = { h1: 'Petra Nasljednik', h2: 'Luka Nasljednik', x: 'Mara Nasljednik' };
  for (const [say, edges] of Object.entries(cases)) for (const layout of ['ownership', 'rings', 'sectors', 'similarity', 'layered', 'family']) {
    const nodes = [...base, ...Object.entries(N).filter(([id]) => edges.some(e => e.from === id || e.to === id)).map(([id, label]) => ({ id, label }))];
    const texts = () => JSON.stringify(g.getScene()) + g.toSVG() + JSON.stringify([...g._container.walk()].map(x => [x.textContent, x.innerHTML, x.attributes, x.dataset]));
    open(); g.setLayout(layout); g.setData({ nodes, edges: [...register, ...edges] }, 'p');
    assert.ok(!texts().includes('Nasljednik') && g.getScene().nodes.length === (layout === 'family' ? 1 : 3), `${say}, ${layout}`);
    g.setCenter('h2'); assert.equal(g.centerId, 'p', `${say}, ${layout}: in the middle`);
    g.setLayout(layout, { showHeirs: true }); g.setCenter('h1'); assert.ok(texts().includes(N.h1)); g.setLayout(layout); assert.ok(!texts().includes('Nasljednik') && g.centerId === 'p', `${say}, ${layout}: switched off`);
  }
});

test('heirs by a link type of the page’s own stay hidden when the layout changes', () => {
  const tieOf = (e) => (e.type === 'moguci_nasljednik' ? 'heir' : e.type === 'ima' ? 'holds' : null);
  const data = { nodes: [{ id: 'p', type: 'parcel', label: '1204/3' }, { id: 'a', label: 'Ana Kos' }, { id: 'h', label: 'Petra Nasljednik' }], edges: [{ from: 'a', to: 'p', type: 'ima', label: '1/2' }, { from: 'h', to: 'a', type: 'moguci_nasljednik' }] };
  const texts = () => JSON.stringify(g.getScene()) + g.toSVG() + JSON.stringify([...g._container.walk()].map(x => [x.textContent, x.innerHTML]));
  for (const first of ['ownership', 'rings']) {
    const container = makeContainer(); g = new MondoGraph({ container, layout: first, layoutOptions: { tieOf }, theme: 'estate', data, centerId: 'p' });
    for (const [i, [layout, o]] of [[first], ['rings'], ['sectors', { maxPerSector: 5 }], ['similarity'], ['layered'], ['family'], ['ownership']].entries()) {
      if (i) g.setLayout(layout, o);
      assert.ok(!texts().includes('Petra'), `${first}, then ${layout}`);
      g.setCenter('h'); assert.equal(g.centerId, 'p');
    }
    assert.deepEqual(g.getScene().nodes.map(n => n.id).sort(), ['a', 'p'], 'the ownership view still reads the page’s own types');
    g.setLayout('ownership', { showHeirs: true });
    assert.ok(texts().includes('Petra'));
    assert.match(g._mirror.items.get('h').btn.textContent, /possible heir of Ana Kos/);
    g.setLayout('rings', { tieOf: () => null }); assert.ok(texts().includes('Petra'), 'another way of reading replaces it');
  }
});

test('who stays when heirs are left out: owners, their relatives, and a whole family tree', () => {
  const nodes = ['p', 'o', 'w', 'c', 'h', 'x'].map(id => ({ id, label: id })), left = (edges, all = nodes) => [...ownershipGraph(all, edges)].sort().join('');
  const owns = { from: 'o', to: 'p', type: 'owns' }, lead = (a, b) => ({ from: a, to: b, type: 'heir' }), kin = (a, b, type = 'parent') => ({ from: a, to: b, type });
  assert.equal(left([owns, kin('o', 'w', 'spouse'), kin('o', 'c'), kin('w', 'c'), lead('h', 'o'), kin('w', 'h')]), 'cowp'.split('').concat('x').sort().join(''), 'the wife and a child nobody called an heir are the owner’s family; x has nothing to do with it');
  assert.equal(left([owns, lead('h', 'o'), { from: 'h', to: 'p', type: 'mortgage' }, kin('h', 'c')]), 'chopwx', 'whoever lends is on record, with their family');
  assert.equal(left([kin('o', 'c'), kin('o', 'h'), kin('w', 'h'), lead('h', 'o'), lead('c', 'o')]), 'chopwx', 'no holding anywhere: a family tree stays whole');
  assert.equal(left([lead('h', 'o'), lead('w', 'o'), kin('h', 'w', 'spouse'), kin('h', 'c')]), 'opx', 'the heirs’ own family is no tree of the person who died');
});

test('switched off, nothing of an heir link stays behind, also when both ends are owners', () => {
  g.setData({ nodes: [{ id: 'p', type: 'parcel', label: '1/1' }, { id: 'a', label: 'Ana Kos' }, { id: 'b', label: 'Ivo Kos' }], edges: [{ from: 'a', to: 'p', type: 'owns' }, { from: 'b', to: 'p', type: 'owns' }, { id: 'lead', from: 'a', to: 'b', type: 'heir', label: 'moguće nasljedstvo' }] }, 'p');
  g.selectEdge('lead'); assert.equal(g.selectedEdge, null, 'cannot be selected while left out');
  g.setLayout('ownership', { showHeirs: true }); g.selectEdge('lead'); assert.equal(g.selectedEdge.id, 'lead');
  g._mirror.live.textContent = 'Ana Kos, mogući nasljednik'; g._opts.renderEdgeTooltip = (e) => e.label; g._hover({ kind: 'edge', id: 'lead' }, 10, 10);
  assert.ok([...g._container.walk()].some(x => /nasljed/.test(x.innerHTML ?? '')));
  g.setLayout('ownership'); assert.equal(g.selectedEdge, null);
  assert.ok(![...g._container.walk()].some(x => /nasljed/.test(`${x.innerHTML ?? ''}${x.textContent ?? ''}`)), 'neither read out nor left in a hidden tooltip');
  g.setData({ nodes: [{ id: 'p', label: '1/1' }, { id: 'a', label: 'Ana' }, { id: 'h', label: 'Petra' }], edges: [{ from: 'a', to: 'p', type: 'owns' }, { from: 'h', to: 'a', type: 'heir' }] }, 'p');
  g.selectNode('h'); assert.equal(g.selectedNode, null);
});

const env = { theme: resolveTheme('estate'), measure: (t, f) => t.length * parseFloat(/([\d.]+)px/.exec(f)[1]) * 0.6 };
const face = (links, card = {}, node = {}) => {
  const f = cardFace({ id: 'o', type: 'person', label: 'Ana Horvat', ...node }, { variant: 'side', role: 'owner', tie: 'holds', w: 226, h: 62, links, ...card }, env);
  return { ...f, texts: f.ops.filter(o => o.k === 'text').map(o => o.t), bar: f.ops.filter(o => o.k === 'box' && o.h === 3).map(o => o.w) };
};
const CARDS = [{ w: 226, h: 62 }, { w: 196, h: 58 }, { variant: 'narrow', w: 171, h: 66 }, { variant: 'narrow', w: 136, h: 66 }, { variant: 'row', role: 'holds', w: 172, h: 46 }, { variant: 'line', role: 'holds', w: 153, h: 36 }, { variant: 'line', role: 'also', w: 118, h: 36 }];

test('a share never disappears from a card, however long it is', () => {
  for (const label of ['1/2', '1234/10000', '6789/100000', '12500/100000', '1/2 of 1/3 of 1/4', 'zajedničko vlasništvo supružnika bez određenih dijelova']) for (const card of CARDS) {
    const f = face([{ type: 'owns', label }], card), all = f.texts.join('|');
    assert.ok(all.includes(label) || (f.cut && f.texts.some(t => t.endsWith('…') && label.startsWith(t.slice(0, -1)))), `${label} on ${card.variant ?? 'side'} ${card.w}: ${all}`);
    assert.ok(all.includes('Ana'), all);
    for (const o of f.ops.filter(x => x.k === 'text')) { const w = env.measure(o.t, `${o.size}px`), x = o.align === 'right' ? o.x - w : o.align === 'center' ? o.x - w / 2 : o.x; assert.ok(x >= -card.w / 2 && x + w <= card.w / 2 + 0.5, `${o.t} stays on the card`); }
  }
});

test('the name of an owner comes before a share at the edge: it moves below instead of cutting the name', () => {
  const f = face([{ type: 'owns', label: '1/2 of 3/8 of 1/2' }], { w: 196, h: 58 }, { label: 'Primjer Gradnja d.o.o.' });
  assert.ok(!f.cut, f.texts.join('|')); assert.ok(f.texts.includes('1/2 of 3/8 of 1/2'));
  const late = face([{ type: 'owns', label: '1/8' }], { w: 196, h: 58 }, { label: 'Ivan Perković', sub: 'deceased' });
  assert.ok(late.texts.includes('deceased') && !late.cut, late.texts.join('|'));
});

test('a share that is only a number is shown as a percentage, with its bar', () => {
  for (const card of CARDS) assert.ok(face([{ type: 'owns', share: 0.25 }], card).texts.includes('25 %'), card.variant);
  assert.deepEqual(face([{ type: 'owns', share: 0.25 }]).bar, [206, 51.5]);
});

test('several shares of one owner add up; entries of another kind and impossible sums do not', () => {
  const one = (label, type = 'owns') => ({ type, label });
  assert.deepEqual(face([one('1/4'), one('1/8')]).texts.slice(0, 2), ['1/4 + 1/8', '37.5 %']);
  assert.equal(shareText([one('1/4'), one('joint')]).size, null);
  assert.equal(shareText([one('3/4'), one('1/2')]).size, null);
  const mixed = face([one('1/2'), one('1/2', 'holder')]);
  assert.ok(mixed.texts.includes('50 %') && mixed.cut, 'the rest is in the tooltip');
  // and in the layout: one card, one line, sorted by the sum
  const out = lay({ centerId: 'p' }, { nodes: ['p', 'a', 'b'].map(id => ({ id })), edges: [{ from: 'a', to: 'p', type: 'owns', label: '1/3' }, { from: 'b', to: 'p', type: 'owns', label: '1/4' }, { from: 'b', to: 'p', type: 'owns', label: '1/4', id: 'second' }] });
  assert.deepEqual(out.cards.get('b').links.map(e => e.label), ['1/4', '1/4']);
  assert.ok(out.routes.get('second').twin && !out.quiet.has('second'));
  assert.ok([...out.keys()].indexOf('b') < [...out.keys()].indexOf('a'));
});

test('who has a charge is not shown as an owner', () => {
  const nodes = [{ id: 'p', type: 'parcel' }, { id: 'b', type: 'bank' }, { id: 'o' }, { id: 'h' }, { id: 'q', type: 'parcel' }], lien = { from: 'b', to: 'p', type: 'mortgage', label: '85.000 €' }, heir = { from: 'h', to: 'o', type: 'heir' };
  for (const [W, H] of SIZES) for (const edges of [[lien], [lien, heir], [lien, { from: 'o', to: 'p', type: 'owns', label: '1/1' }]]) {
    const out = lay({ centerId: 'p', W, H }, { nodes, edges });
    assert.equal(out.cards.get('b').role, 'charge');
    if (out.variant === 'columns') assert.equal(out.get('b').x, out.get('p').x, 'under the parcel');
    else assert.ok(out.get('b').y < out.get('p').y, 'above it on a phone');
  }
  const bank = lay({ centerId: 'b' }, { nodes, edges: [lien, { ...lien, to: 'q', label: '9 €' }] });
  assert.ok(['p', 'q'].every(id => bank.cards.get(id).role === 'charge' && bank.get(id).x !== bank.get('b').x), 'what a bank has charges on stands beside it');
  const f = cardFace(nodes[0], bank.cards.get('p'), env);
  assert.ok(f.ops.some(o => o.t === '85.000 €' && o.fill === env.theme.danger));
});

test('every charge is listed: two of one bank, and one that an owner has', () => {
  const nodes = [{ id: 'p', type: 'parcel' }, { id: 'b', type: 'bank', label: 'Banka' }, { id: 'o', type: 'person', label: 'Ana' }], owns = { from: 'o', to: 'p', type: 'owns', label: '1/1' };
  const two = lay({ centerId: 'p' }, { nodes, edges: [owns, { from: 'b', to: 'p', type: 'mortgage', label: 'Hipoteka 85.000 €' }, { from: 'b', to: 'p', type: 'mortgage', label: 'Hipoteka 1.200.000 €' }] });
  const f = cardFace(nodes[1], two.cards.get('b'), env);
  assert.ok(f.ops.some(o => o.t === 'Hipoteka 85.000 € +1') && f.cut);
  const own = lay({ centerId: 'p' }, { nodes, edges: [owns, { id: 'c', from: 'o', to: 'p', type: 'easement', label: 'Plodouživanje' }] }), again = own.stubs.find(s => s.toggle === 'also');
  assert.deepEqual([again.of, again.share, own.cards.get(again.id).role, own.routes.get('c').b], ['o', 'Plodouživanje', 'charge', again.id]);
  assert.equal(own.cards.get('o').role, 'owner');
  assert.deepEqual(touching(own), []);
});

test('a name that is empty does not break the page', () => {
  for (const [W, H] of SIZES) for (const label of ['', ' ', undefined]) {
    open(W, H);
    g.setData({ nodes: [{ id: 'p', type: 'parcel', label }, { id: 'o', label }, { id: 'q', type: 'parcel', label }, { id: 'b', type: 'bank', label }],
      edges: [{ from: 'o', to: 'p', type: 'owns', label: '1/1' }, { from: 'o', to: 'q', type: 'owns', label: '1/2' }, { from: 'b', to: 'q', type: 'lien', label }, { from: 'b', to: 'p', type: 'lien' }] }, 'p');
    assert.ok(g.toSVG().includes(label == null ? '>p<' : '>?<'));
  }
});

test('a holding that several owners share is listed with each of them, with the share of that owner, and no line crosses from one to the other', () => {
  for (const [W, H] of SIZES) {
    const out = lay({ W, H, holdings: true, maxOwners: 99 }), again = out.stubs.filter(s => s.toggle === 'also');
    assert.ok(again.some(s => s.of === 'p2'), 'p2 belongs to two owners');
    for (const s of again) { assert.ok(out.has(s.of), s.of); assert.equal(out.cards.get(s.id).role, 'also'); }
    // Every share on record is on a card beside its owner, once.
    const listed = [...out.cards].filter(([, c]) => /^(holds|also)$/.test(c.role)).map(([id, c]) => `${c.links[0].from} ${id.replace(/^also:[^:]+:/, '')} ${c.links[0].label}`).sort();
    const owners = new Set([...out.cards].filter(([, c]) => c.role === 'owner').map(([id]) => id));
    assert.deepEqual(listed, demo.shares.filter(([o, p]) => owners.has(o) && p !== 'p1').map(([o, p, s]) => `${o} ${p} ${s}`).sort(), `${W}×${H}`);
    // A holding has one line at most: the others are listed again.
    const lines = [...out.routes].filter(([id]) => !out.quiet.has(id)).map(([, r]) => r.b);
    for (const p of demo.parcels) assert.ok(lines.filter(b => b === p.id).length <= 1, `${p.id} at ${W}×${H}`);
  }
});

test('a parcel with a charge of its own is marked', () => {
  const out = lay({ holdings: true });
  assert.ok(out.cards.get('p5').charged);
  assert.ok(!out.cards.get('p2').charged);
});

test('many owners: the first twelve by share, the rest behind one button that opens in place', async () => {
  const nodes = [{ id: 'p', type: 'parcel' }], edges = [];
  for (let i = 1; i <= 40; i++) { nodes.push({ id: `o${i}`, type: 'person' }); edges.push({ id: `e${i}`, from: `o${i}`, to: 'p', type: 'owns', label: `${i}/820` }); }
  g.setData({ nodes, edges }, 'p');
  const shown = () => g.getScene().nodes.filter(n => n.type === 'person').map(n => n.id);
  assert.equal(shown().length, 12);
  assert.ok(shown().includes('o40') && !shown().includes('o1'), 'largest shares first');
  assert.ok(g.expandStub('more:holds', 10));
  assert.equal(shown().length, 22);
});

test('unusual data: nothing linked, only charges, an unknown centre', () => {
  assert.equal(lay({ centerId: 'x' }, { nodes: [{ id: 'x' }], edges: [] }).size, 1);
  assert.equal(lay({ centerId: 'x' }, { nodes: [], edges: [] }).size, 0);
  assert.ok(lay({ centerId: 'nobody' }).has('p1'));
  const out = lay({ centerId: 'x' }, { nodes: [{ id: 'x' }, { id: 'b' }], edges: [{ id: 'c', from: 'b', to: 'x', type: 'lien' }] });
  assert.ok(out.has('b'));
});

test('the demo register adds up: the shares of every parcel make one', () => {
  for (const p of demo.parcels) {
    const sum = demo.shares.filter(s => s[1] === p.id).reduce((t, s) => t + shareOf({ label: s[2] }), 0);
    assert.ok(Math.abs(sum - 1) < 1e-9, `${p.number}: ${sum}`);
  }
});

test('a saved picture says how transparent a colour is beside it: programs that ignore #rrggbbaa and rgba() would draw every share as a whole', () => {
  assert.equal(opsToSVG([{ k: 'box', x: 0, y: 0, w: 10, h: 4, fill: '#2c5fc433', stroke: 'rgba(22, 24, 28, .5)' }]), '<rect x="0" y="0" width="10" height="4" rx="0" fill="#2c5fc4" fill-opacity="0.2" stroke="rgb(22, 24, 28)" stroke-opacity="0.5" stroke-width="1"/>');
  assert.match(opsToSVG([{ k: 'box', x: 0, y: 0, w: 10, h: 4, fill: 'rgb(1, 2, 3)' }, { k: 'box', x: 0, y: 0, w: 10, h: 4, stroke: '#abcdef' }]), /fill="rgb\(1, 2, 3\)".*fill="none" stroke="#abcdef" stroke-width="1"/);
  assert.deepEqual([ink('fill', '#abcdef', 0.5), ink('stroke', '#abcdef80', 0.5), ink('fill', 'rgba(1,2,3,0.5)', 0.1), ink('fill', 'rgba(1,2,3,1)'), ink('fill', 'transparent'), ink('fill', 'rgba("><script>,1)')],
    ['fill="#abcdef" fill-opacity="0.5"', 'stroke="#abcdef" stroke-opacity="0.251"', 'fill="rgb(1,2,3)" fill-opacity="0.05"', 'fill="rgb(1,2,3)"', 'fill="none"', 'fill="rgba(&quot;&gt;&lt;script&gt;,1)"']);
  for (const mode of ['light', 'dark']) {
    g.setData(DATA, 'p1'); g.setColorScheme(mode);
    assert.ok(/ fill-opacity="0\.\d+"/.test(g.toSVG()) && !/"#[\da-f]{8}"|rgba\(/i.test(g.toSVG()), mode);
  }
});
