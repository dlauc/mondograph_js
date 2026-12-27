// The names page itself, with its main.js, in the stand-in for a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom, FakeElement } from './helpers/fakedom.js';

const RAW = readFileSync(new URL('../examples/ui_sample_network.json', import.meta.url), 'utf8');
const document = installFakeDom(), parts = {}, el = (tag, o = {}) => Object.assign(new FakeElement(tag), o), $ = (sel) => (parts[sel] ??= el('div'));
let frames = [], now = 0;
document.querySelector = $;
document.documentElement = el('html');
document.documentElement.style.setProperty = () => {};
document.documentElement.dataset.theme = 'light';
Object.assign($('#graph'), { offsetWidth: 950, offsetHeight: 694, clientWidth: 950, clientHeight: 694, cssVars: {} }).dataset.made = 'Sample data. Tap a name.';
const panel = $('#panel'), classes = new Set();
for (const [tag, o] of [['button', { className: 'close' }], ['div', {}]]) panel.appendChild(el(tag, o));
panel.classList = { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) };
window.addEventListener = window.removeEventListener = () => {};
const watching = new Set();
Object.assign(globalThis, {
  ResizeObserver: class { constructor(fn) { this.fn = fn; } observe() { watching.add(this.fn); } disconnect() { watching.delete(this.fn); } },
  matchMedia: window.matchMedia, location: { search: '' }, parent: window, addEventListener() {}, fetch: async () => ({ json: async () => JSON.parse(RAW) }),
  requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() { frames = []; },
});
const rest = async () => { for (let n = 0; n < 400; n++) { await null; frames.shift()?.(now += 16.7); } };
const press = async (sel, data) => { $(sel).onclick({ target: { closest: () => ({ dataset: data, setAttribute() {} }) } }); await rest(); };
const go = async (id) => { await window.graph.setCenter(id); await rest(); };
const click = async (x, y) => {
  const c = window.graph.renderer.canvas, s = window.graph.toScreen(x, y), at = { clientX: s.x, clientY: s.y };
  c.dispatch('pointerdown', { pointerId: 1, ...at }); c.dispatch('pointerup', { pointerId: 1 }); c.dispatch('click', at);
  await rest();
};
/** The window has another size. */
const turn = async (W, H) => {
  for (const e of [$('#graph'), window.graph.renderer.canvas]) Object.assign(e, { offsetWidth: W, offsetHeight: H, clientWidth: W, clientHeight: H });
  for (const fn of watching) fn([{ contentRect: { width: W, height: H } }]);
  await rest();
};
const text = () => panel.children[1].innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const picker = () => [...$('#other').innerHTML.matchAll(/value="([^"]+)"/g)].map((m) => m[1]), rows = () => [...$('#list').innerHTML.matchAll(/data-label="How">(.*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
// The web font is on its way when the page starts and, as in Safari, nobody says when it is there.
let arrive;
document.fonts = { status: 'loading', ready: new Promise((ok) => { arrive = ok; }), addEventListener() {}, removeEventListener() {} };
await import('../examples/names/main.js');
await rest();

test('the page of Radovan: its meaning, a button for each relation in the picture, outer lines paler, those behind a card faint', () => {
  assert.match($('#who').innerHTML, /Radovan/);
  assert.match($('#means').innerHTML, /joyful, gladdened/);
  assert.deepEqual([...$('#relations').innerHTML.matchAll(/data-f="(F\d)"/g)].map((m) => m[1]), ['F2', 'F3', 'F4', 'F5', 'F6', 'F8']);
  const g = window.graph, at = (e) => g.renderer.edgeAlpha(e) * (e.weight ?? 1), [own, outer] = [0, 1].map((k) => g.getScene().edges.filter((e) => +(e.from !== g.centerId && e.to !== g.centerId) === k));
  assert.ok(own.every((e) => at(e) === 1));
  assert.ok(outer.some((e) => at(e) === 0.45) && outer.some((e) => at(e) < 0.2) && outer.every((e) => at(e) <= 0.45), `${outer.map(at)}`);
});

test('the page: a web font that comes late moves the cards, and the lines behind them are looked for again', async () => {
  const g = window.graph, outer = g.getScene().edges.filter((e) => e.from !== g.centerId && e.to !== g.centerId), strength = () => outer.map((e) => g.renderer.edgeAlpha(e) * (e.weight ?? 1)), right = strength();
  await new Promise((ok) => setTimeout(ok, 250));                            // what the page does at the start is over
  for (const e of outer) e.weight = undefined;
  arrive();
  await new Promise((ok) => setTimeout(ok, 250)); await rest();
  assert.deepEqual(strength(), right);
});

test('the page: details of a name and of a line say each thing once', async () => {
  const g = window.graph, at = g.positionOf('radek-cz'), line = g.renderer.edgeGeom.get('radek-cz|hypocorism-of|radovan-hr'), start = { ...g.view };
  await click(at.x, at.y);
  assert.match(text(), /^Radek Czech · masculine .*How it is related to Radovan Radek is a Czech pet form of Radovan and of other names\. Short and pet forms Put Radek in the middle$/);
  assert.ok(classes.has('open'));
  g.reveal('radek-cz', { bottom: 500 }); await rest();                       // as if the details covered it
  assert.notDeepEqual(g.view, start);
  panel.children[0].onclick({}); await rest();
  assert.ok(!classes.has('open') && !g.selectedNode);
  for (const k of ['panX', 'panY', 'scale']) assert.ok(Math.abs(g.view[k] - start[k]) < 0.01, 'the picture stays aside');
  assert.match(text(), /^Radovan Croatian, Czech, Slovak · masculine Meaning: “joyful, gladdened” Pronounced \/râdoʋaːn\/ in Croatian, .* in Slovak .*Click any other name/, 'beside the graph, the middle name again');
  await click(line.mx, line.my);
  assert.equal(text(), 'Short and pet forms Radek is a Czech pet form of Radovan and of other names.');
  $('#other').onchange({ target: { value: 'radovan-sr' } }); await rest();
  assert.match(text(), /^Радован \( Radovan \) Serbian, Bulgarian, Macedonian · masculine .*Pronounced \/râdoʋaːn\/ in Serbian/);
  panel.children[0].onclick({}); await rest();
});

test('the page: a relation switched off leaves the picture, the picker and the list', async () => {
  const g = window.graph, faded = () => g.getScene().nodes.filter((n) => g.renderer.nodeAlpha(n.id) < 1).map((n) => n.id).sort();
  assert.ok(picker().includes('radek-cz') && rows().some((s) => s.startsWith('Radek ')));
  await press('#relations', { f: 'F5' });
  assert.deepEqual(faded(), ['rade-hr', 'radek-cz', 'rado-hr']);
  assert.ok(!picker().includes('radek-cz') && !rows().some((s) => s.startsWith('Radek ')) && picker().includes('radovana-cz'));
  await press('#relations', { f: 'F5' });
  assert.deepEqual(faded(), []);
  assert.equal(new Set(rows()).size, rows().length);
  $('#other').onchange({ target: { value: 'rade-hr' } }); await rest();
  await press('#relations', { f: 'F3' });
  assert.equal($('#other').value, 'rade-hr', 'the picker shows whom the picture shows');
  await press('#relations', { f: 'F5' });
  assert.deepEqual([$('#other').value, g.selectedNode], ['', null], 'gone with its relation');
  for (const f of ['F3', 'F5']) await press('#relations', { f });
});

test('the page: a phone is turned, and who was chosen stays in the picture', async () => {
  const g = window.graph, W = 950, H = 694;
  await go('muhammad-ar');
  await turn(390, 465);
  const id = g.getScene().nodes.find((n) => n.type === 'stub').members[0], chosen = () => [g.selectedNode?.id, g.getScene().nodes.some((n) => n.id === id), $('#other').value];
  $('#other').onchange({ target: { value: id } }); await rest();
  assert.deepEqual(chosen(), [id, true, id]);
  await turn(844, 321);
  assert.deepEqual(chosen(), [id, true, id]);
  await turn(390, 465);
  assert.deepEqual(chosen(), [id, true, id]);
  g.selectNode(null);
  await turn(W, H);
});

test('the page: a name without a lineage says so and names the nearest that has one, which is drawn from top to bottom', async () => {
  await go('radek-cz');
  await press('#view', { view: 'lineage' });
  assert.match($('#none').innerHTML, /No lineage is recorded for .*Radek.*nearest name that has one is .*Radovan.*data-centre="radovan-hr"/);
  await go('radovan-hr');
  assert.equal($('#none').innerHTML, '');
  assert.ok(window.graph.positionOf('etym-rad-psl').y < window.graph.positionOf('radovan-hr').y);
});
