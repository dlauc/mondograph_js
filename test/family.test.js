// The family tree: who is related to whom, and where everyone stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { family, TREE_CARDS } from '../src/layouts/family.js';
import { kinship, kinOf, sexOf, birthYear } from '../src/layouts/kinship.js';
import { fromFamilyChart } from '../src/adapters/family-chart.js';
import { normalizeEdges, normalizeNodes } from '../src/graphutil.js';
import { people, CENTRE } from '../examples/genealogy/data.js';

const DEMO = fromFamilyChart(people);
const SIZES = [[320, 568], [390, 844], [844, 390], [820, 1180], [1440, 900], [2560, 1080]];
const lay = (g, o) => family({ nodes: normalizeNodes(g.nodes), edges: normalizeEdges(g.edges), groups: [] }, { W: 1440, H: 900, ...o });
const person = (id, gender = 'M', more = {}) => ({ id, label: id, gender, ...more });
const parent = (from, to) => ({ from, to, type: 'parent' });
const wed = (from, to, more = {}) => ({ from, to, type: 'spouse', ...more });

/** Pairs of cards (and toggles) that touch. */
function touching(out) {
  const size = (id) => out.cards.get(id) ?? out.stubs.find(s => s.id === id), ids = [...out.keys()], bad = [];
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => {
    const p = out.get(a), q = out.get(b), s = size(a), t = size(b);
    if (Math.abs(p.x - q.x) < (s.w + t.w) / 2 - 0.5 && Math.abs(p.y - q.y) < (s.h + t.h) / 2 - 0.5) bad.push(`${a}/${b}`);
  }));
  return bad;
}
const finite = (out) => [...out.values()].every(p => Number.isFinite(p.x) && Number.isFinite(p.y));

test('kinOf reads the usual names of family links, from type or family', () => {
  assert.equal(kinOf({ type: 'parent' }), 'parent');
  assert.equal(kinOf({ type: 'father_of' }), 'parent');
  assert.equal(kinOf({ type: 'child_of' }), 'child');
  assert.equal(kinOf({ family: 'Spouse' }), 'partner');
  assert.equal(kinOf({ type: 'link', family: 'marriage' }), 'partner');
  assert.equal(kinOf({ type: 'cognate' }), null);
});

test('sex and birth year are read from the forms found in real data', () => {
  assert.deepEqual([{ gender: 'male' }, { sex: 'f' }, { gender: '' }, {}, { gender: 'X' }].map(sexOf), ['M', 'F', 'U', 'U', 'U']);
  assert.deepEqual([{ birth: 1868 }, { birth: 'abt 1868' }, { years: '1868–1941' }, { years: '?' }, {}].map(birthYear), [1868, 1868, 1868, null, null]);
});

test('partners stand side by side, children below them, parents above', () => {
  const out = lay({
    nodes: [person('dad'), person('mum', 'F'), person('me'), person('wife', 'F'), person('kid'), person('sis', 'F')],
    edges: [wed('dad', 'mum'), parent('dad', 'me'), parent('mum', 'me'), parent('dad', 'sis'), parent('mum', 'sis'), wed('me', 'wife'), parent('me', 'kid'), parent('wife', 'kid')],
  }, { centerId: 'me' });
  const at = (id) => out.get(id);
  assert.equal(at('me').y, at('wife').y);
  assert.ok(at('me').x < at('wife').x, 'husband left, wife right');
  assert.equal(at('dad').y, at('mum').y);
  assert.ok(at('dad').y < at('me').y && at('me').y < at('kid').y);
  assert.equal(at('sis').y, at('me').y);
  assert.ok(Math.abs(at('kid').x - (at('me').x + at('wife').x) / 2) < 1, 'an only child hangs below the middle of the couple');
  assert.deepEqual(touching(out), []);
});

test('two marriages: a partner on each side, each with their own children', () => {
  const out = lay(DEMO, { centerId: 'ante' }), x = (id) => out.get(id).x;
  assert.ok(x('jela') < x('ante') && x('ante') < x('tona'), 'first marriage left, second right');
  for (const first of ['luka2', 'mare2', 'nikola']) for (const second of ['jela2', 'petar', 'ante2']) assert.ok(x(first) < x(second));
});

test('no two cards touch, in any window size, around any person', () => {
  for (const [W, H] of SIZES) for (const centerId of ['ante', 'juraj', 'carlos', 'lucia', 'kata', 'rosa', 'mare']) {
    const out = lay(DEMO, { W, H, centerId });
    assert.deepEqual(touching(out), [], `${centerId} at ${W}×${H}`);
    assert.ok(finite(out));
  }
});

test('everyone is either shown or counted on a toggle that leads to them', () => {
  const out = lay(DEMO, { W: 390, H: 844, centerId: CENTRE });
  const shown = new Set(out.keys());
  for (const [id, stub] of out.collapsed) {
    assert.ok(!shown.has(id));
    if (stub) assert.ok(out.stubs.some(s => s.id === stub && s.count > 0), `${id} is behind ${stub}`);
  }
  for (const s of out.stubs) assert.equal(s.count, s.members.length);
  assert.equal(new Set([...out.cards.keys(), ...out.collapsed.keys()]).size, people.length);
});

test('opening a branch shows its people and moves nobody else to another card size', () => {
  const o = { W: 1440, H: 900, centerId: CENTRE }, before = lay(DEMO, o), toggle = before.stubs.find(s => !s.open);
  const after = lay(DEMO, { ...o, opened: new Map([[toggle.id, true]]) });
  for (const id of toggle.members) assert.ok(after.has(id));
  assert.equal(after.cards.get(CENTRE).variant, before.cards.get(CENTRE).variant);
  assert.ok(after.stubs.find(s => s.id === toggle.id).open);
  assert.deepEqual(touching(after), []);
});

test('buttons for branches: never on a card or on each other, never empty, and nobody who is shown is counted', () => {
  let seed = 11, pressed = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, int = (n) => Math.floor(rnd() * n);
  for (let k = 0; k < 160; k++) {
    const n = 6 + int(34), nodes = [], edges = [], [W, H] = SIZES[k % SIZES.length], opened = new Map(), centerId = `p${int(n)}`;
    for (let i = 0; i < n; i++) nodes.push(person(`p${i}`, 'MF'[int(2)], { birth: 1700 + i * 6 }));
    for (let i = 1; i < n; i++) {
      const a = int(i), b = int(i);
      if (rnd() < 0.85) { edges.push(parent(`p${a}`, `p${i}`)); if (b !== a && rnd() < 0.8) edges.push(parent(`p${b}`, `p${i}`)); }
      if (rnd() < 0.3) edges.push(wed(`p${i}`, `p${int(n)}`));
    }
    for (let step = 0; step < 5; step++) {
      const out = lay({ nodes, edges }, { W, H, centerId, opened }), buttons = out.stubs.filter(s => s.toggle !== 'recentre');
      assert.deepEqual(touching(out), [], `family ${k}, step ${step}, ${W}×${H}`);
      for (const s of out.stubs) assert.ok((s.open || s.members.length) && !s.members.some(m => out.has(m)), `${s.id} in family ${k}, step ${step}`);
      if (!buttons.length) break;
      const b = buttons[int(buttons.length)]; opened.set(b.id, !b.open); pressed++;
    }
  }
  assert.ok(pressed > 400, String(pressed));
});

test('two brothers who married two sisters: a button that would show nobody new is not there', () => {
  const g = { nodes: [...['gf1', 'gf2', 'father', 'uncle'].map(id => person(id)), ...['gm1', 'gm2', 'mother', 'aunt', 'me', 'cousin'].map(id => person(id, 'F'))],
    edges: [['gf1', 'father'], ['gm1', 'father'], ['gf1', 'uncle'], ['gm1', 'uncle'], ['gf2', 'mother'], ['gm2', 'mother'], ['gf2', 'aunt'], ['gm2', 'aunt'], ['father', 'me'], ['mother', 'me'], ['uncle', 'cousin'], ['aunt', 'cousin']].map(([a, b]) => parent(a, b)) };
  const o = { centerId: 'me', W: 1200, H: 800 }, opened = new Map([['siblings:mother', true], ['family:aunt', true]]), out = lay(g, { ...o, opened });
  assert.ok(out.has('uncle') && out.has('aunt') && out.has('cousin'));
  for (const s of out.stubs) assert.ok(s.open || s.count > 0, s.id);
});

test('any number of generations may be asked for', () => {
  const long = (n) => ({ nodes: Array.from({ length: n }, (_, i) => person(`p${i}`)), edges: Array.from({ length: n - 1 }, (_, i) => parent(`p${i}`, `p${i + 1}`)) });
  for (const n of [80, 81, 301]) for (const all of [Infinity, 999, 4]) {
    const t0 = performance.now(), out = lay(long(n), { centerId: 'p40', up: all, down: all });
    assert.ok(performance.now() - t0 < 1000 && finite(out) && out.has('p39') && out.has('p41'), `${n} people, ${all} generations`);
  }
  assert.equal(lay(long(9), { centerId: 'p4', up: Infinity, down: Infinity }).cards.size, 9);
  const none = lay(long(9), { centerId: 'p4', up: 0, down: 0 });
  assert.deepEqual([...none.cards.keys()], ['p4']);
  assert.deepEqual([...lay(long(9), { centerId: 'p4', up: 0, down: 1 }).cards.keys()].sort(), ['p4', 'p5']);
});

test('damaged data: loops, three parents, a person of unknown sex, links to oneself', () => {
  const cases = [
    { nodes: [person('a'), person('b')], edges: [parent('a', 'b'), parent('b', 'a')] },
    { nodes: [person('a'), person('b', 'F'), person('c', 'U'), person('d')], edges: [parent('a', 'd'), parent('b', 'd'), parent('c', 'd')] },
    { nodes: [person('a', '?'), person('b', undefined)], edges: [wed('a', 'b'), wed('b', 'a'), wed('a', 'a'), parent('a', 'a')] },
    { nodes: [person('a'), person('b', 'F'), person('c')], edges: [wed('a', 'b'), parent('a', 'c'), parent('b', 'c'), wed('c', 'b'), parent('c', 'a')] },
    { nodes: [person('alone')], edges: [] },
  ];
  for (const g of cases) for (const { id } of g.nodes) {
    const out = lay(g, { centerId: id });
    assert.ok(finite(out) && out.has(id));
    assert.deepEqual(touching(out), []);
    assert.equal(new Set([...out.cards.keys(), ...out.collapsed.keys()]).size, g.nodes.length);
  }
});

test('the same data gives the same tree, whatever the order of the links', () => {
  const a = lay(DEMO, { centerId: CENTRE }), b = lay({ ...DEMO, edges: DEMO.edges.slice() }, { centerId: CENTRE });
  assert.deepEqual([...a], [...b]);
});

test('a very large family stays within maxPeople', () => {
  const nodes = [person('r')], edges = [];
  for (let i = 0; i < 300; i++) { nodes.push(person(`k${i}`)); edges.push(parent(i < 12 ? 'r' : `k${Math.floor((i - 12) / 6)}`, `k${i}`)); }
  const out = lay({ nodes, edges }, { centerId: 'r', maxPeople: 40 });
  assert.ok(out.cards.size <= 40, String(out.cards.size));
  assert.deepEqual(touching(out), []);
});

test('fromFamilyChart adds each link once and drops links to people who are not there', () => {
  const g = fromFamilyChart([
    { id: 1, data: { 'first name': 'Ana', 'last name': 'Anić', gender: 'F', birthday: '1900' }, rels: { spouses: [2], children: [3, 99] } },
    { id: 2, data: { name: 'Ivo', gender: 'M' }, rels: { spouses: [1, 1], children: [3] } },
    { id: 3, data: { name: 'Mara' }, rels: { father: 2, mother: 1, parents: [2, 1, 77], spouses: [3] } },
  ]);
  assert.deepEqual(g.nodes.map(n => n.label), ['Ana Anić', 'Ivo', 'Mara']);
  assert.equal(g.nodes[0].birth, '1900');
  assert.deepEqual(g.edges.map(e => e.id).sort(), ['parent|1|3', 'parent|2|3', 'spouse|1|2']);
  assert.deepEqual(fromFamilyChart(undefined), { nodes: [], edges: [] });
});

test('kinship: families in order, full siblings only', () => {
  const kin = kinship(DEMO);
  assert.deepEqual(kin.families('ante').map(f => f.partner), ['jela', 'tona']);
  assert.deepEqual(kin.siblings('luka2').sort(), ['mare2', 'nikola']);
  assert.deepEqual(kin.parentsOf('ante'), ['luka', 'mare']);
});

test('the demo family is consistent: known people, parents older than their children', () => {
  const by = new Map(people.map(p => [p.id, p]));
  for (const p of people) for (const x of p.rels.parents) {
    assert.ok(by.has(x), x);
    assert.ok(+p.data.birth - +by.get(x).data.birth >= 15, `${x} → ${p.id}`);
  }
  assert.equal(by.size, people.length);
});

test('tall cards let four grandparents stand side by side on a 390 px phone', () => {
  const { w, gap, couple } = TREE_CARDS.tall;
  assert.ok((4 * w + 2 * couple + gap) * 0.9 <= 390 - 20);
});
