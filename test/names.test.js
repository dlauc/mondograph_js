// The names demo: its sample data, what it says about them, and the pictures it hands to the graph.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom, makeContainer, inNoto } from './helpers/fakedom.js';
import { adapt, FAMILY_OF, FAMILY_LABEL } from '../examples/family/adapt.js';
import { STARTS, RELATIONS, picture, shown, labels, arrangement } from '../examples/names/picture.js';
import { gapBetween, crosses } from '../src/shapes.js';

installFakeDom();
let frames = [], now = 0;
globalThis.requestAnimationFrame = (fn) => frames.push(fn);
globalThis.cancelAnimationFrame = () => { frames = []; };
globalThis.window.addEventListener = globalThis.window.removeEventListener = () => {};
let coarse = false;                                              // a finger: larger buttons
globalThis.window.matchMedia = (q) => ({ matches: /coarse/.test(q) && coarse, addEventListener() {}, removeEventListener() {} });
const { MondoGraph } = await import('../src/index.js');

const file = (path) => readFileSync(new URL(`../examples/${path}`, import.meta.url), 'utf8');
const RAW = JSON.parse(file('ui_sample_network.json')), DATA = adapt(RAW), NAMES = DATA.nodes.map((n) => n.id);
const everything = [...DATA.edges, ...DATA.nodes.flatMap((n) => n.chips)];

let wide = 1;                                                    // without the web font, letters are up to 1.12 times as wide
/** The demo's picture of one name in a graph of W × H px, at rest. */
async function draw(id, W, H, lineage) {
  frames = [];
  const el = makeContainer(), create = document.createElement;
  Object.assign(el, { offsetWidth: W, offsetHeight: H });
  document.createElement = (t) => {
    const e = Object.assign(create(t), t === 'canvas' ? { offsetWidth: W, offsetHeight: H } : {});
    if (e._ctx) e._ctx.measureText = function (text) { return { width: wide * inNoto(text) * parseFloat(/[\d.]+(?=px)/.exec(this.font)) }; };
    return e;
  };
  const g = new MondoGraph({ container: el, theme: 'names', labels: 'inside', chipsFor: 'focus', maxChips: 6, edgeFocus: 0.45, controls: { back: true }, getNeighbors: async (x) => picture(DATA, x, lineage), layout: lineage ? 'layered' : 'sectors', layoutOptions: lineage ? { direction: 'TB', layerGap: 96, nodeGap: 120 } : arrangement(W, H) });
  document.createElement = create;
  await g.setCenter(id);
  for (let n = 0; frames.length && n < 3000; n++) frames.shift()(now += 16.7);
  return g;
}

test('every name of the sample is in one of the four starting pictures', () => {
  const there = new Set();
  for (const id of STARTS) for (const n of picture(DATA, id).nodes) {
    there.add(n.id);
    assert.ok(!n.chips.some((c) => c.label === n.reading), `${n.label}: a spelling says again how it is read`);
    for (const c of DATA.nodes.find((x) => x.id === n.id).chips) if (c.label === n.reading || n.chips.some((x) => x.id === c.id)) there.add(c.id.split('|')[0]);
  }
  assert.deepEqual(RAW.nodes.filter((n) => n.type !== 'referent' && !there.has(n.id)).map((n) => n.id), []);
});

test('the sample: one entry per spelling, no real people in the picture, a source for every name', () => {
  const forms = RAW.nodes.filter((n) => n.form).map((n) => n.form), known = new Set(RAW.nodes.map((n) => n.id));
  assert.deepEqual(forms.filter((f, i) => forms.indexOf(f) < i), []);
  assert.ok(!DATA.nodes.some((n) => n.type === 'referent'));
  assert.doesNotMatch(JSON.stringify(RAW), /wikidata/i);
  for (const n of RAW.nodes) if (!/concept|referent/.test(n.type)) assert.ok(RAW.sources[n.id]?.length && RAW.sources[n.id].every((u) => /^https:\/\/\S+$/.test(u)), `${n.id} has no source`);
  for (const id of Object.keys(RAW.sources)) assert.ok(known.has(id), `a source for ${id}, which is not there`);
  for (const n of RAW.nodes) if (n.script && n.script !== 'Latn') assert.match(n.latin ?? '', /^[\p{Script=Latin}\p{M}\s-]+$/u, `${n.form} has no reading`);
});

test('every link is of a known kind, and no link is in doubt', () => {
  assert.deepEqual([...RAW.predicates_used].sort(), [...new Set(RAW.edges.map((e) => e.predicate))].sort());
  for (const p of RAW.predicates_used) assert.ok(p in FAMILY_OF, `${p} has no family`);
  const links = [...RAW.edges.map((e) => [`${e.src} ${e.dst}`, { ...e, ...e.attrs }]), ...everything.map((e) => [e.id, e])];
  for (const [id, e] of links) for (const k of ['provenance', 'status', 'certainty', 'confidence']) assert.equal(e[k], undefined, `${id}: ${k}`);
  for (const page of ['index.html', 'names/index.html', 'names/main.js', 'names/picture.js', 'family/index.html', 'family/adapt.js', 'shared/demo.js']) assert.doesNotMatch(file(page), /made.?up|disputed|uncertain|modelled/i, page);
  assert.equal(file('names/index.html').match(/Sample data\./g)?.length, 2, 'in the head, and for full screen');
});

test('every link joins two entries of the sample, and is filed by the rule of its relation', () => {
  const by = new Map(RAW.nodes.map((n) => [n.id, n])), langs = (n) => n.attrs?.langs ?? [n.lang];
  for (const e of RAW.edges) {
    const a = by.get(e.src), b = by.get(e.dst), f = FAMILY_OF[e.predicate], what = `${e.src} ${e.predicate} ${e.dst}`;
    assert.ok(a && b, `${what}: no such entry`);
    const together = langs(a).some((c) => langs(b).includes(c));
    if (f === 'F1') assert.ok(together, `${what}: in another language it is a name of its own`);
    if (f === 'F2') assert.ok(!together, `${what}: both are in one language`);
    if (f === 'F5') assert.ok(together, `${what}: no language in common`);
    if (e.predicate === 'feminine-of') assert.deepEqual([a.attrs.gender, b.attrs.gender], ['f', 'm'], what);
    if (f === 'F7') assert.equal(a.latin, b.latin, what);
    if (f === 'F8') assert.ok(['etymon', 'element'].includes(b.type) || e.predicate === 'patronymic-of', `${what}: not a root`);
  }
  const filed = (id) => {
    const o = {};
    for (const e of DATA.edges) if (e.from === id || e.to === id) (o[e.family] ??= []).push(e.from === id ? e.to : e.from);
    for (const ids of Object.values(o)) ids.sort();
    return o;
  };
  assert.deepEqual(filed('radovan-hr'), { F2: ['radovan-sr'], F3: ['radoslav-hr'], F4: ['hilarius-la'], F5: ['rade-hr', 'radek-cz', 'rado-hr'], F6: ['radovana-cz'], F8: ['etym-rad-psl'] });
  assert.deepEqual(filed('friedrich-de'), { F2: ['federico-it', 'frederic-fr', 'frederick-en', 'fridrih-ru'], F4: ['mirko-hr'], F5: ['fritz-de'], F6: ['frederika-de'], F8: ['elem-frid-ohg', 'elem-rih-ohg'] });
});

test('every link says in words what it is, and names a language', () => {
  const tongues = [...new Set(DATA.nodes.flatMap((n) => n.langs))];
  for (const e of everything) {
    assert.match(e.sentence, /^\S.*[^.\s]\.$/);
    assert.doesNotMatch(e.sentence, /undefined|null|\[object|  /, e.sentence);
    assert.ok(tongues.some((t) => e.sentence.replace('Latin letters', '').includes(t)), `no language: ${e.sentence}`);
    assert.equal(e.sentence, `${e.say.map((p) => (typeof p === 'string' ? p : p.reading ? `${p.label} (${p.reading})` : p.label)).join('')}.`);
    if (e.family) assert.equal(e.label, FAMILY_LABEL[e.family], 'the sentence stands in the details, once');
    if (e.from) for (const id of [e.from, e.to]) assert.ok(e.say.some((p) => p.id === id), `${e.sentence} leaves out ${id}`);
  }
  assert.equal(new Set(everything.map((e) => e.sentence)).size, everything.length, 'two links say the same');
});

test('what is said, one of each kind, word for word', () => {
  const says = new Map(everything.map((e) => [e.id, e.sentence]));
  for (const [id, s] of Object.entries({
    'frederick-en|interlingual-equivalent-of|friedrich-de': 'Frederick is the English form of Friedrich.',
    'radovan-sr|interlingual-equivalent-of|radovan-hr': 'Радован (Radovan) is the Serbian, Bulgarian and Macedonian form of Radovan.',
    'muhamed-bs|interlingual-equivalent-of|muhammad-ar': 'Muhamed is a Bosnian form of مُحَمَّد (Muhammad).',
    'muhammad-en|interlingual-equivalent-of|muhammad-ar': 'Muhammad is an English spelling of مُحَمَّد (Muhammad).',
    'mohammed-en|spelling-variant-of|muhammad-en': 'Mohammed is another English spelling of Muhammad.',
    'hiroshi-rom|transliteration-of|hiroshi-ja-kanji-kan': 'Hiroshi is Japanese 寛 in Latin letters.',
    'radoslav-hr|cognate-of|radovan-hr': 'Radoslav is a Croatian name from the same root as Radovan.',
    'hiroko-ja|cognate-of|hiroshi-ja-kanji-kan': '寛子 (Hiroko) is a Japanese name that begins with the character of 寛 (Hiroshi).',
    'hilarius-la|translation-of|radovan-hr': 'Hilarius is a Latin name that means much the same as Radovan.',
    'mirko-hr|translation-of|friedrich-de': 'Mirko is a Croatian name that shares only the meaning “peace” with Friedrich.',
    'fritz-de|hypocorism-of|friedrich-de': 'Fritz is a German pet form of Friedrich.',
    'fred-en|hypocorism-of|frederick-en': 'Fred is an English short form of Frederick and of other names.',
    'radovana-cz|feminine-of|radovan-hr': 'Radovana is the Czech feminine form of Radovan.',
    'hiroshi-ja-hira|same-reading-as|hiroshi-ja-kanji-kan': 'ひろし is Japanese Hiroshi in hiragana, and 寛 can be read the same way.',
    'hiroshi-ja-kanji-koh|same-reading-as|hiroshi-ja-kanji-kan': 'In Japanese, 浩 and 寛 can both be read Hiroshi.',
    'radovan-hr|derived-from|etym-rad-psl': 'Radovan comes from Proto-Slavic *radъ, “glad, willing”.',
    'friedrich-de|compound-of|elem-frid-ohg': 'Friedrich is built with Old High German fridu, “peace”.',
    'muhammad-ar|contains-element|etym-hmd-root': 'مُحَمَّد (Muhammad) is built on the Arabic root ح م د (h-m-d), “to praise”.',
    'radovanovic-sr|patronymic-of|radovan-sr': 'Радовановић (Radovanović) is a Serbian surname made from Радован (Radovan).',
    'etym-rad-psl|meaning|concept-joy': 'Proto-Slavic *radъ carries the idea of gladness.',
  })) assert.equal(says.get(id), s, id);
  for (const n of DATA.nodes) for (const l of n.langs) assert.match(l, /^[A-Z]/, `${n.id}: ${l} is not the name of a language`);
});

test('a card says its languages in words, and how its name is read', async () => {
  const card = async (middle, id) => { const g = await draw(middle, 1050, 720), n = g.getScene().nodes.find((x) => x.id === id), lines = g.renderer.lookOf(n).lines.map((l) => l.t); g.destroy(); return lines; };
  assert.deepEqual(await card('radovan-hr', 'radovan-hr'), ['Radovan', 'Croatian, Czech, Slovak']);
  assert.deepEqual(await card('radovan-hr', 'radovan-sr'), ['Радован', 'Radovan', 'Serbian +2']);
  assert.deepEqual((await card('radovan-hr', 'radek-cz')).slice(0, 2), ['Radek', 'Czech']);
  assert.deepEqual((await card('hiroshi-ja-kanji-kan', 'hiroshi-ja-kanji-kan')).slice(0, 3), ['寛', 'Hiroshi', 'Japanese']);
});

test('a card of several languages has no pronunciation, and the details say whose each one is', () => {
  const several = DATA.nodes.filter((n) => n.langs.length > 1);
  assert.deepEqual(several.map((n) => n.id), ['radovan-hr', 'radovan-sr']);
  for (const id of NAMES) for (const n of picture(DATA, id).nodes) assert.equal(n.ipa, several.some((x) => x.id === n.id) ? undefined : DATA.nodes.find((x) => x.id === n.id).ipa);
  assert.deepEqual(several.map((n) => n.said.map(([lang]) => lang)), [['Croatian', 'Czech', 'Slovak'], ['Serbian']]);
});

test('each name has the colour and the place of its own relation to the middle', async () => {
  for (const id of NAMES) {
    const g = await draw(id, 1050, 720), own = new Map(g.getScene().nodes.map((n) => [n.id, n.family]));
    for (const n of g.getScene().nodes) if (n.id !== id && n.type !== 'stub') {
      const link = g.wayToCenter(n.id).edges[0];
      assert.equal(own.get(n.id), link.family, `${n.id} beside ${id}`);
      assert.equal(g._layoutResult.family.get(n.id), link.family, `${n.id} beside ${id}: its place`);
      assert.equal(g.renderer.lookOf(n).ring, g.theme.edgeFamilies[link.family].stroke, `${n.id} beside ${id}: its colour`);
      assert.ok(RELATIONS.includes(link.family) && FAMILY_LABEL[link.family], link.family);
    }
    g.destroy();
  }
});

test('on a phone no name is under the buttons, all can be read, and each relation has its heading', async (t) => {
  coarse = true; t.after(() => { coarse = false; });
  let onLine = 0, words = 0;
  for (const [W, H, lineage] of [[390, 465], [390, 413], [360, 441], [390, 645], [375, 354], [375, 336], [360, 361], [844, 321], [390, 519, true], [390, 467, true], [375, 408, true], [375, 484, true], [360, 495, true]]) for (const id of NAMES) {
    const g = await draw(id, W, H, lineage), r = g.renderer, v = g.view, c = g._controls.box(W, H);
    for (const n of g.getScene().nodes) {
      const s = r.nodeState.get(n.id), x = s.x * v.scale + v.panX, y = s.y * v.scale + v.panY, hw = s.hw * v.scale, hh = s.hh * v.scale;
      assert.ok(x - hw > -1 && x + hw < W + 1 && y - hh > -1 && y + hh < H + 1, `${id} ${W}x${H}: ${n.label} is cut off`);
      const under = Math.min(x + hw - c.x0, c.x1 - x + hw, y + hh - c.y0, c.y1 - y + hh);
      assert.ok(under < 2, `${id} ${W}x${H}: ${n.label} is ${under.toFixed(1)} px under a button`);
      const px = n.type === 'stub' ? Infinity : r.lookOf(n).lines[0].size * v.scale;
      assert.ok(px >= (H === 465 ? 9.5 : H === 336 ? 8.9 : 9), `${id} ${W}x${H}: ${n.label} has ${px.toFixed(1)} px`);
    }
    for (const h of r.captions) {
      const x = h.x * v.scale + v.panX, y = h.y * v.scale + v.panY, hw = h.hw * v.scale, hh = h.hh * v.scale;
      assert.ok(x - hw > -1 && x + hw < W + 1 && y - hh > -1 && y + hh < H + 1 && (x + hw <= c.x0 || x - hw >= c.x1 || y + hh <= c.y0 || y - hh >= c.y1), `${id} ${W}x${H}: “${h.t}” is hidden`);
      // A line that runs into a heading beside its own name would seem to end there.
      const by = g.getScene().nodes.filter((n) => n.family === h.family).map((n) => ({ id: n.id, ...r.nodeState.get(n.id) })).sort((a, b) => gapBetween(a, { ...h, rr: 0 }) - gapBetween(b, { ...h, rr: 0 }))[0];
      if (by && g.getScene().edges.some((e) => { const q = [e.from, e.to].includes(by.id) && r.edgeGeom.get(e.id); return q && crosses({ ...h, rr: 0 }, q.x1, q.y1, q.x2, q.y2); })) onLine++;
    }
    for (const { at, group } of r.hullShapes()) if (at) {
      const x = at.x * v.scale + v.panX, y = at.y * v.scale + v.panY, hw = at.hw * v.scale, hh = 6 * v.scale;
      words++;
      assert.ok(x - hw > -1 && x + hw < W + 1 && y - hh > -1 && y + hh < H + 1, `${id} ${W}x${H}: the word “${group.label}” is cut`);
      assert.ok(x + hw <= c.x0 + 1 || x - hw >= c.x1 - 1 || y + hh <= c.y0 + 1 || y - hh >= c.y1 - 1, `${id} ${W}x${H}: the word “${group.label}” is under the buttons`);
    }
    const count = new Map();
    if (!lineage) for (const n of g.getScene().nodes) if (n.id !== id) count.set(n.family, (count.get(n.family) ?? 0) + (n.count ?? 1));
    for (const [f, n] of count) if (n > 1) assert.ok(r.captions.some((h) => h.family === f), `${id} ${W}x${H}: no heading for ${n} names under “${FAMILY_LABEL[f]}”`);
    g.destroy();
  }
  assert.ok(words > 500, `${words}`);
  assert.ok(onLine <= 20, `${onLine} headings lie on a line of the name they stand beside`);        // there were 57 before this was looked at
});

test('the word of an area is in sight as soon as every name is, also where the headings are not or the outline reaches out of the window', async (t) => {
  coarse = true; t.after(() => { coarse = false; wide = 1; });
  for (const [f, id, W, H] of [[1.06, 'radovan-hr', 360, 441], [1.06, 'radovan-hr', 390, 413], [1.12, 'radovan-hr', 360, 441], [1.12, 'etym-rad-psl', 390, 361], [1.12, 'frederick-en', 375, 336]]) {
    wide = f;
    const g = await draw(id, W, H), v = g.view, words = g.renderer.hullShapes().filter((h) => h.at);
    assert.ok(words.length);
    for (const { at, group } of words) {
      const x = at.x * v.scale + v.panX, y = at.y * v.scale + v.panY, hw = at.hw * v.scale;
      assert.ok(x - hw > -1 && x + hw < W + 1 && y - 6 * v.scale > -1 && y + 6 * v.scale < H + 1, `${id} ${W}x${H}, ${f}: “${group.label}” is at ${x.toFixed()},${y.toFixed()}`);
    }
    g.destroy();
  }
});

test('a line that runs behind another card is faint, the others are not', async () => {
  let faint = 0, plain = 0;
  for (const [W, H] of [[390, 465], [1050, 720]]) for (const id of NAMES) {
    const g = await draw(id, W, H), r = g.renderer;
    for (const e of g.getScene().edges) if (r.edgeGeom.has(e.id)) {
      if (e.from === id || e.to === id) { assert.equal(g._edgeAlphaOf(e), 1, `${id} ${W}: ${e.sentence}`); continue; }
      const q = r.edgeGeom.get(e.id), off = Math.min(...g.getScene().nodes.filter((n) => n.id !== e.from && n.id !== e.to).flatMap((n) => {
        const c = r.nodeState.get(n.id);
        return Array.from({ length: 201 }, (_, i) => i / 200).map((t) => {
          const x = Math.abs(q.x1 + t * (q.x2 - q.x1) - c.x), y = Math.abs(q.y1 + t * (q.y2 - q.y1) - c.y);
          return Math.hypot(Math.max(0, x - c.hw + c.rr), Math.max(0, y - c.hh + c.rr)) - c.rr;
        });
      }));
      if (off < -3) { faint++; assert.equal(g._edgeAlphaOf(e), 0.12, `${id} ${W}: ${e.sentence}`); }
      if (off > 1) { plain++; assert.equal(g._edgeAlphaOf(e), 0.45, `${id} ${W}: ${e.sentence}`); }
    }
    g.destroy();
  }
  assert.ok(faint > 20 && plain > 200, `${faint} faint, ${plain} plain`);
});

test('a relation switched off: its names go, and those that hang on them', () => {
  const without = (id, ...off) => {
    const is = shown(DATA, id, false, new Set(RELATIONS.filter((f) => !off.includes(f)))), all = picture(DATA, id);
    return { gone: all.nodes.filter((n) => !is.node(n)).map((n) => n.id), edges: all.edges.filter(is.edge), all };
  };
  for (const id of NAMES) {
    assert.deepEqual(without(id).gone, []);
    for (const f of new Set(picture(DATA, id).edges.map((e) => e.family))) {
      const { gone, edges, all } = without(id, f), way = (n, by = all.edges) => { const seen = new Set([id]); for (const x of seen) for (const e of by) for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) if (a === x) seen.add(b); return seen.has(n); };
      assert.ok(!gone.includes(id));
      for (const n of all.nodes) if (n.id !== id && n.family === f) assert.ok(gone.includes(n.id), `${n.id} stays beside ${id} without ${f}`);
      for (const e of edges) assert.ok(e.family !== f && !gone.includes(e.from) && !gone.includes(e.to), e.sentence);
      for (const n of all.nodes) if (!gone.includes(n.id)) assert.ok(way(n.id, edges), `${n.id} hangs on nothing beside ${id} without ${f}`);
    }
  }
});

test('around a short form, its full name is not called short', () => {
  for (const id of NAMES) {
    const full = DATA.edges.some((e) => e.family === 'F5' && e.from === id);
    assert.equal(labels(DATA, id).F5, full ? 'Short and full forms' : FAMILY_LABEL.F5, id);
  }
  assert.ok(labels(DATA, 'fred-en').F5 !== labels(DATA, 'friedrich-de').F5);
});

test('the lineage of a name: its sources above it, and a name without one is alone', async () => {
  const alone = NAMES.filter((id) => picture(DATA, id, true).edges.length === 0);
  assert.ok(alone.includes('radek-cz') && !alone.includes('radovan-hr'));
  const g = await draw('radovan-hr', 1050, 720, true), y = (id) => g.positionOf(id).y;
  const rows = RAW.edges.filter((e) => FAMILY_OF[e.predicate] === 'F8' && g.positionOf(e.src) && g.positionOf(e.dst));
  assert.ok(rows.length > 2);
  for (const e of rows) assert.ok(y(e.dst) < y(e.src), `${e.dst} is not above ${e.src}`);
  g.destroy();
});
