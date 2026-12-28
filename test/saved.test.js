// Saved pictures: the colours as they are written, and the word of a line in hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeContainer } from './helpers/fakedom.js';
import { ink } from '../src/ops.js';
import { sceneToSVG } from '../src/svg.js';

installFakeDom();
let frames = [], now = 0;
globalThis.requestAnimationFrame = (fn) => frames.push(fn);
globalThis.cancelAnimationFrame = () => { frames = []; };
globalThis.window.addEventListener = globalThis.window.removeEventListener = () => {};
const { MondoGraph } = await import('../src/index.js');
const rest = () => { for (let n = 0; frames.length && n < 3000; n++) frames.shift()(now += 16.7); };
const make = (o, W = 800, H = 600) => { const el = makeContainer(); Object.assign(el, { offsetWidth: W, offsetHeight: H }); return new MondoGraph({ container: el, ...o }); };

test('sceneToSVG: beside the colour of every mark stands how transparent it is; the word of a line on its plate', () => {
  const c = '#AABBCC80', k = 'RGBA(1, 2, 3, 0.5)', svg = sceneToSVG({
    W: 200, H: 100, background: k, ink: k, plate: c, accent: k,
    hulls: [{ d: 'M0 0H9V9Z', color: c, alpha: 0.1, label: 'Area', labelAlpha: 0.5, lx: 10, ly: 10 }],
    edges: [{ x1: 0, y1: 50, x2: 100, y2: 50, stroke: c, width: 1, alpha: 0.5, arrow: true, uncertain: true, strike: true, label: 'word', labelW: 40 }],
    nodes: [{ id: 'a', x: 50, y: 50, r: 20, fill: c, stroke: k, ink: c, label: 'A', sub: 'B' }, { id: 'p', shape: 'pill', x: 50, y: 50, w: 20, h: 9, fill: c, stroke: k },
      { id: 'o', x: 9, y: 9, ops: [{ k: 'text', x: 0, y: 0, t: 'T', size: 9, family: 'x', fill: c }] }],
    captions: [{ x: 1, y: 1, t: 'Heading', fill: c, alpha: 0.5 }], chips: [{ x: 0, y: 80, w: 30, h: 15, label: 'Chip', fill: c, stroke: k, ink: c }],
  });
  assert.ok(!/"#[\da-f]{8}"|rgba\(/i.test(svg), svg);
  assert.match(svg, /<rect x="30" y="24" width="40" height="20" rx="10" fill="#AABBCC" fill-opacity="0.502" stroke="rgb\(1, 2, 3\)" stroke-opacity="0.5"\/>\s*<text x="50" y="38" [^>]*>word</);
});

test('a saved picture: rgba() with three values is a colour like any other', () => {
  assert.equal(ink('fill', 'rgba(200, 120, 0)'), 'fill="rgb(200, 120, 0)"');
  for (const c of ['rgba(10 20 30 / 0.5)', 'rgba(1,2,3,50%)', 'rgba(1,2)', 'rgba(1,2,3,.5,.6)']) assert.equal(ink('fill', c), `fill="${c}"`, 'what it does not know stays as it is');
});

test('a saved picture: a line in hand has the colour and strength it has on screen, a pale one too, and its plate is as wide as there', () => {
  const at = { a: { x: 400, y: 300 }, b: { x: 100, y: 300 } }, label = 'a longer word';
  const g = make({ theme: 'names', showSuppressed: true, layout: () => at, data: { nodes: [{ id: 'a' }, { id: 'b' }], edges: [{ id: 'ab', from: 'a', to: 'b', label, status: 'suppressed' }] }, centerId: 'a' }); rest();
  const line = () => g.toSVG().match(/<line [^>]*? stroke="([^"]+)" stroke-opacity="([\d.]+)"/).slice(1);
  assert.equal(line()[1], '0.4');
  g.selectEdge('ab');
  assert.deepEqual(line(), [g.theme.accent, '0.95']);
  const w = +g.toSVG().match(/width="([\d.]+)" height="20" rx="10"/)[1];
  assert.ok(Math.abs(w - 14 - g.renderer.measure(label, `600 11px ${g.theme.font}`)) < 0.06, `${w}`);
  g.destroy();
});

test('a saved picture: the word of a line in hand is whole on its plate, on whichever side it sticks out, and gets no more room than it needs', () => {
  const nodes = ['a', 'b', 'c'].map((id) => ({ id, label: `Name ${id}` }));
  const places = { left: [[100, 100], [100, 320], [330, 210]], right: [[330, 100], [330, 320], [100, 210]], top: [[100, 300], [700, 300], [400, 420]], none: [[100, 100], [100, 320], [330, 210]] };
  for (const [side, [a, b, c]] of Object.entries(places)) {
    const layout = () => Object.assign(new Map(Object.entries({ a, b, c }).map(([id, [x, y]]) => [id, { x, y }])), side === 'top' ? { routes: new Map([['ab', { t: 'arc', a: 'b', b: 'a' }]]) } : {});
    const g = make({ theme: 'names', layout, data: { nodes, edges: [{ id: 'ab', from: 'a', to: 'b', label: side === 'none' ? 'short' : 'a word that is much wider than the names at both ends' }, { id: 'ac', from: 'a', to: 'c' }] }, centerId: 'c' }); rest();
    const frame = () => g.toSVG().match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), plain = frame(), [x0, y0, w0, h0] = plain;
    g.selectEdge('ab');
    const [x, y, w, h] = frame(), [px, py, pw] = g.toSVG().match(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="20" rx="10"/).slice(1).map(Number);
    assert.ok(px > x && px + pw < x + w && py > y && py + 20 < y + h, `${side}: ${[px, py, pw]} in ${[x, y, w, h]}`);
    assert.deepEqual([x < x0, x + w > x0 + w0 + 0.2, y < y0, y + h > y0 + h0 + 0.2], [side === 'left', side === 'right', side === 'top', false], `${side}: ${plain} ${[x, y, w, h]}`);
    g.selectEdge(null);
    assert.deepEqual(frame(), plain);
    g.destroy();
  }
});
