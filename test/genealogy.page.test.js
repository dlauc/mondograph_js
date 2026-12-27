// The family tree page itself, with its main.js, in the stand-in for a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helpers/page.js';

const { $, rest, isOpen, close, text, click } = openPage(390, 480, { sheet: 300 });
$('#panel').addEventListener = (type, fn) => { $('#panel').tapped = fn; };
await import('../examples/genealogy/main.js');
await rest();
const g = window.graph, at = (id) => g.toScreen(g.positionOf(id).x, g.positionOf(id).y), label = (id) => g.getScene().nodes.find((n) => n.id === id).label;
const same = (v, w) => ['panX', 'panY', 'scale'].every((k) => Math.abs(v[k] - w[k]) < 0.01);
/** People who are whole in the window, the lowest first. */
const seen = () => g.getScene().nodes.filter((n) => n.type !== 'stub' && g._isClear(n.id, 390, 480)).map((n) => n.id).sort((a, b) => at(b).y - at(a).y);
const start = { ...g.view };

test('the family tree page: who is tapped comes clear of the details, and once they are closed the tree goes back', async () => {
  const [low] = seen(), empty = () => { for (let y = 4; y < 480; y += 8) for (let x = 4; x < 390; x += 8) if (!g.hitTest?.(x, y) && [...g._shapes()].every(([id, s]) => Math.abs(at(id).x - x) > s.hw + 8 || Math.abs(at(id).y - y) > s.hh + 30)) return [(x - g.view.panX) / g.view.scale, (y - g.view.panY) / g.view.scale]; };
  assert.ok(at(low).y > 180, 'the details would cover it');
  for (const leave of [close, async () => click(...empty())]) {
    await click(g.positionOf(low).x, g.positionOf(low).y);
    assert.ok(isOpen() && text().startsWith(label(low)), text());
    assert.ok(at(low).y < 180 && !same(g.view, start));
    await leave();
    assert.ok(!isOpen() && !g.selectedNode && same(g.view, start), JSON.stringify([isOpen(), g.view, start]));
  }
});

test('the family tree page: the details say how somebody is related, and lead on', async () => {
  const child = g.getScene().edges.find((e) => e.type === 'parent' && e.from === g.centerId).to;
  await click(g.positionOf(child).x, g.positionOf(child).y);
  assert.match(text(), new RegExp(`^${label(child)} .*(Son|Daughter) of ${label(g.centerId)} Show the tree around `));
  $('#panel').tapped({ target: { closest: () => ({ dataset: { centre: child } }) } }); await rest();
  assert.equal(g.centerId, child); assert.ok(!isOpen());
  const box = { value: 'KARLIC', said: null, setCustomValidity(t) { this.said = t; }, blur() {} };
  $('#find').onchange({ target: box }); await rest();
  assert.match(label(g.centerId), /Karlić$/); assert.deepEqual([box.value, box.said], ['', '']);
  $('#find').onchange({ target: Object.assign(box, { value: 'nobody' }) });
  assert.match(box.said, /^Nobody/);
});
