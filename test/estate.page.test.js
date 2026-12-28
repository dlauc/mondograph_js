// The parcel page itself, with its main.js, in the stand-in for a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helpers/page.js';
import { heirs, owners } from '../examples/estate/data.js';

const { $, rest, isOpen, close, text, press, click, tell } = openPage(390, 480, { sheet: 300 });
await import('../examples/estate/main.js');
await rest();
const at = (id) => { const g = window.graph, p = g.positionOf(id); return g.toScreen(p.x, p.y); };
const same = (v, w) => ['panX', 'panY', 'scale'].every((k) => Math.abs(v[k] - w[k]) < 0.01);

test('the parcel page: a card that is tapped comes clear of the details, and once they are closed the picture goes back', async () => {
  const g = window.graph, start = { ...g.view }, low = g.getScene().nodes.filter((n) => n.type !== 'stub' && g._isClear(n.id, 390, 480)).map((n) => n.id).sort((a, b) => at(b).y - at(a).y)[0];
  assert.ok(at(low).y > 180, 'the details would cover it');
  for (const leave of [close, async () => { g.renderer.canvas.dispatch('click', { clientX: 2, clientY: 478 }); await rest(); }]) {
    await click(g.positionOf(low).x, g.positionOf(low).y);
    assert.ok(isOpen() && text().startsWith(owners.find((o) => o.id === low).name), text());
    assert.ok(at(low).y < 180 && !same(g.view, start));
    await leave();
    assert.ok(!isOpen() && !g.selectedNode && same(g.view, start), JSON.stringify([isOpen(), g.view, start]));
  }
});

test('the parcel page: two languages, and possible heirs only when they are asked for', async () => {
  assert.match($('#who').textContent, /^Čestica 1204\/3$/);
  await press('#lang', { view: 'en' });
  assert.deepEqual([$('#who').textContent, $('#made').textContent], ['Parcel 1204/3', 'Made-up data.']);
  const shown = () => heirs.filter((h) => window.graph.getScene().nodes.some((n) => n.id === h.id)).length;
  assert.equal(shown(), 0);
  $('#legend').onchange({ target: { checked: true } }); await rest();
  assert.ok(shown() > 0);
  $('#legend').onchange({ target: { checked: false } }); await rest();
  assert.equal(shown(), 0);
});

test('the parcel page: back on it, the controls say what is shown, whatever the browser has filled in', async () => {
  $('#centre').value = 'p3'; $('#heirs').checked = true;
  await tell('pageshow');
  assert.deepEqual([$('#centre').value, $('#heirs').checked], [window.graph.centerId, false]);
});
