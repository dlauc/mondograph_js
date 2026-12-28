// Names in their own language: what is written on a card, and what a screen reader is told.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeContainer } from './helpers/fakedom.js';
installFakeDom();
const { MondoGraph } = await import('../src/index.js');
const { resolveStrings, langTag, namesIn, LOCALES } = await import('../src/strings.js');
const { defaultDescribeNode, defaultDescribeEdge } = await import('../src/a11y.js');
const { defaultTooltip } = await import('../src/tooltip.js');

const DATA = {
  nodes: [
    { id: 'hr', label: 'Radovan', lang: ['hrv', 'ces', 'slk'], type: 'given' }, { id: 'sr', label: 'Радован', reading: 'Radovan', lang: ['srp', 'bul', 'mkd'], type: 'given' },
    { id: 'west', label: 'Mamadou', lang: 'fra', langLabel: 'West African', type: 'given' },
    { id: 'psl', label: '*radъ', lang: 'sla-pro', type: 'etymon' }, { id: 'rado', label: 'Rado', lang: 'hrv', type: 'given', chips: [{ id: 'c', label: 'Радо', lang: 'srp' }] },
  ],
  edges: [
    { from: 'sr', to: 'hr', family: 'F2', label: 'Радован (Radovan) is the Serbian form of Radovan' }, { from: 'psl', to: 'hr', family: 'F8', label: 'Radovan comes from *radъ' },
    { from: 'rado', to: 'hr', family: 'F5', label: 'Rado is short for Radovan' }, { from: 'west', to: 'hr', family: 'F2', label: 'as Mamadou' },
  ],
};
const make = (o = {}) => new MondoGraph({ container: makeContainer(), theme: 'names', layout: 'sectors', data: DATA, centerId: 'hr', describeEdge: (e) => e.label, ...o });
const buttons = (g, c = 'mg-node') => g._mirror.root.querySelectorAll(`button.${c}`);
const marked = (el) => (el.children[0]?.children ?? []).filter((s) => s.lang).map((s) => [s.textContent, s.lang]);
const lines = (g, id) => g.renderer.lookOf(g.getScene().nodes.find((n) => n.id === id)).lines.map((l) => l.t);

test('the name of a language: the page’s word, else the browser’s, else what the data says', () => {
  const s = resolveStrings('en', { language: (c) => ({ 'sla-pro': 'Proto-Slavic' })[c] });
  assert.deepEqual(['hrv', 'hr', 'sla-pro', 'gem-pro', 'Old High German', 'English'].map(s.language), ['Croatian', 'Croatian', 'Proto-Slavic', 'gem-pro', 'Old High German', 'English']);
  assert.equal(resolveStrings('hr').language('hrv'), 'hrvatski');
  assert.equal(resolveStrings('hr_HR').language('hrv'), 'hrvatski');
  for (const l of ['hr_HR.UTF-8', 'hr_HR@euro', 'HR']) assert.deepEqual([resolveStrings(l).centre, resolveStrings(l).language('hrv')], ['u središtu', 'hrvatski'], l);
  assert.equal(resolveStrings('zh_Hant_TW').language('en'), '英文', 'every part of a locale counts');
  for (const odd of ['xx', 'no such thing', undefined]) assert.equal(resolveStrings(odd).language('hrv'), 'Croatian', String(odd));
  assert.deepEqual(['hrv', 'hr', 'pt_BR', 'ja-Latn', 'sla-x-proto', 'sla-pro', 'English', undefined, ''].map(langTag), ['hr', 'hr', 'pt-BR', 'ja-Latn', 'sla-x-proto', '', '', '', '']);
});

test('Serbo-Croatian and Montenegrin are called by their names, not a kind of Serbian', () => {
  const codes = ['sh', 'hbs', 'SH', 'sh-Cyrl', 'sh_Latn', 'cnr', 'srp', 'sr-Latn'], say = (l, o) => codes.map(resolveStrings(l, o).language);
  assert.deepEqual(say('en'), [...Array(5).fill('Serbo-Croatian'), 'Montenegrin', 'Serbian', 'Serbian (Latin)']);
  assert.deepEqual(say('hr').slice(0, 7), [...Array(5).fill('srpskohrvatski'), 'crnogorski', 'srpski']);
  assert.deepEqual(say('de').slice(0, 7), [...Array(5).fill('Serbo-Croatian'), 'Montenegrin', 'Serbisch'], 'the English word where there is no other');
  assert.equal(say('en', { language: (c) => (c === 'sh' ? 'BCMS' : '') })[0], 'BCMS', 'the page’s word goes first');
});

test('the built-in texts, taken as they are, say languages too; a set of the page’s own says the code', () => {
  const ana = { id: 'a', label: 'Ana', lang: 'hrv' }, say = (strings, node = ana) => defaultDescribeNode(node, { strings, isCenter: true });
  assert.equal(say(LOCALES.en), 'Ana, centre, Croatian');
  assert.equal(say(LOCALES.hr), 'Ana, u središtu, hrvatski');
  assert.equal(say(LOCALES.hr, { id: 'a', label: 'Ana' }), 'Ana, u središtu');
  assert.equal(say({ ...LOCALES.hr, centre: 'ovdje' }), 'Ana, ovdje, hrv');
  assert.equal(say(resolveStrings('de', { ...LOCALES.en, centre: 'Mitte' })), 'Ana, Mitte, Kroatisch', 'no English words in another language');
  const { related, uncertain, graph, language, ...old } = resolveStrings('en');
  assert.equal(defaultDescribeEdge({ from: 'a', to: 'b', certainty: 'uncertain' }, { strings: old, anchor: { id: 'b', label: 'Eva' } }), 'related to Eva (uncertain)', 'a set from before 0.4');
});

test('names in a text: whole names only, the longer one first, two alike take turns', () => {
  const hr = { label: 'Radovan', lang: 'hrv' }, cs = { label: 'Radovan', lang: 'ces' }, rado = { label: 'Rado', lang: 'hrv' };
  assert.deepEqual(namesIn('Radovan is a form of Radovan', [cs, hr]), [{ t: 'Radovan', lang: 'cs' }, ' is a form of ', { t: 'Radovan', lang: 'hr' }]);
  assert.deepEqual(namesIn('Rado is short for Radovan', [rado, hr]).filter((p) => p.t).map((p) => p.t), ['Rado', 'Radovan']);
  assert.deepEqual(namesIn('寛子 begins with 寛', [{ label: '寛', lang: 'jpn' }, { label: '寛子', lang: 'jpn' }]).filter((p) => p.t).map((p) => p.t), ['寛子', '寛']);
  assert.deepEqual(namesIn('寛 (Hiroshi)', [{ label: '寛', reading: 'Hiroshi', lang: 'jpn' }]), [{ t: '寛', lang: 'ja' }, ' (', { t: 'Hiroshi', lang: 'ja-Latn' }, ')']);
  assert.deepEqual(namesIn('Radovana', [hr]), ['Radovana']);
  assert.deepEqual([namesIn('', [hr]), namesIn('x', [undefined, { label: '', lang: 'hrv' }, { label: 'x', lang: 'sla-pro' }, { label: 'x' }])], [[], ['x']]);
});

test('a reading that is spelled like another name: each keeps its own language', () => {
  const sr = { label: 'Радован', reading: 'Radovan', lang: 'srp' }, hr = { label: 'Radovan', lang: 'hrv' }, langs = (t, ...who) => namesIn(t, who).filter((p) => p.t).map((p) => p.lang).join(' ');
  assert.equal(langs('Радован, Radovan, Радован (Radovan) is the Serbian form of Radovan', sr, hr), 'sr sr-Latn sr sr-Latn hr');
  assert.equal(langs('Radovan and Радован (Radovan)', sr, hr), 'hr sr sr-Latn');
  assert.equal(langs('Link: Радован – Radovan: Радован (Radovan) is the Serbian form of Radovan', sr, hr), 'sr hr sr sr-Latn hr');
  assert.equal(langs('Link: Radovan – Радован: Радован (Radovan) is the Serbian form of Radovan', hr, sr), 'hr sr sr sr-Latn hr');
  assert.equal(langs('it is read Radovan', sr), 'sr-Latn', 'also far from its name, where nobody else is meant');
  assert.equal(langs('Радован, Radovan', { ...sr, lang: 'sr-Cyrl' }), 'sr-Cyrl sr-Latn', 'in Latin letters, whatever the letters of the name are');
  const ar = { label: 'مُحَمَّد', reading: 'Muhammad', lang: 'ara' }, en = { label: 'Muhammad', lang: 'eng' };
  assert.equal(langs('مُحَمَّد, Muhammad is an English spelling of مُحَمَّد (Muhammad), 1 of 3', ar, en), 'ar en ar ar-Latn', 'a sentence that begins with the other name');
  assert.equal(langs('مُحَمَّد, Muhammad, Muhammad is an English spelling of مُحَمَّد (Muhammad)', ar, en), 'ar ar-Latn en ar ar-Latn');
});

test('a name whose language is not known is not marked as another one', () => {
  const langs = (t, ...who) => namesIn(t, who).filter((p) => p.t).map((p) => `${p.t} ${p.lang}`), fr = { label: 'Robert', lang: 'fra' }, old = { label: 'Robert', lang: 'gem-pro' };
  assert.deepEqual([langs('Robert, gem-pro', old, fr), langs('Robert is a form of Robert', fr, old), langs('Robert is a form of Robert', { label: 'Robert' }, fr)], [[], ['Robert fr'], ['Robert fr']]);
  assert.deepEqual(namesIn('Robert is a form of Robert', [old, fr]), ['Robert', ' is a form of ', { t: 'Robert', lang: 'fr' }]);
  assert.deepEqual([langs('Ana Marija, beside Ana', { label: 'Ana Marija' }, { label: 'Ana', lang: 'hrv' }), langs('寛, Hiroshi', { label: '寛', reading: 'Hiroshi' }, { label: 'Hiroshi', lang: 'eng' })], [['Ana hr'], []]);
  const g = make({ describeEdge: undefined, centerId: 'a', data: { nodes: [{ id: 'a', label: 'German', lang: 'rus' }, { id: 'b', label: 'Otto', lang: 'deu' }, { id: 'c', label: 'Hermann', lang: 'fra', note: 'beside German' }], edges: [{ from: 'b', to: 'a' }, { from: 'c', to: 'a' }] } });
  assert.deepEqual(buttons(g).map((b) => [b.textContent, marked(b)]), [
    ['German, centre, Russian', [['German', 'ru']]], ['Otto, German', [['Otto', 'de']]], ['Hermann, beside German, French', [['Hermann', 'fr'], ['German', 'ru']]],
  ], 'a language that is called like the name in the middle');
  g.destroy();
});

test('two names that are spelled alike in two languages: each keeps its own in the text of a link', () => {
  const g = make({ describeEdge: undefined, centerId: 'de', data: { nodes: [{ id: 'de', label: 'Robert', lang: 'deu' }, { id: 'en', label: 'Robert', lang: 'eng' }], edges: [{ from: 'en', to: 'de', label: 'form of' }] } });
  const link = (id) => { g._mirror.focusNode(id); const b = buttons(g, 'mg-edge').at(-1); return [b.textContent, marked(b).map(([, l]) => l).join(' ')]; };
  assert.deepEqual(link('de'), ['Link: Robert – Robert: Robert form of Robert', 'de en en de']);
  assert.deepEqual(link('en'), ['Link: Robert – Robert: form of Robert', 'en de de']);
  g.destroy();
});

test('a page that has no text for a link or for the one in the middle', async () => {
  const g = make({ describeEdge: () => undefined, describeNode: () => null });
  assert.equal(buttons(g, 'mg-edge')[0].textContent, 'Link: Radovan – Радован: ');
  await g.setCenter('rado'); await new Promise((r) => setTimeout(r, 40));
  assert.equal(g._mirror.live.textContent, '1 linked');
  g.destroy();
});

test('a number as a name, a reading or a spelling is a text like any other', () => {
  assert.deepEqual(namesIn('1868, centre', [{ label: 1868, lang: 'hrv' }]), [{ t: '1868', lang: 'hr' }, ', centre']);
  assert.deepEqual(namesIn('Ana', [{ label: ' Ana ', lang: 'hrv' }]), [{ t: 'Ana', lang: 'hr' }]);
  const g = make({ data: { nodes: [{ id: 'a', label: 1868, reading: 5, lang: 'hrv', chips: [{ id: 'k', label: 7 }] }, { id: 'b', label: 9, lang: 'hrv' }], edges: [{ from: 'a', to: 'b' }] }, centerId: 'a' });
  assert.equal(buttons(g)[0].textContent, '1868, 5, centre, Croatian');
  assert.deepEqual(marked(buttons(g, 'mg-chip')[0]), [['7', 'hr']]);
  g.destroy();
});

test('the mirror says languages by name and marks each name with its own', async () => {
  const g = make(), [mid] = buttons(g), of = (id) => buttons(g).find((b) => b.dataset.id === id);
  assert.equal(mid.textContent, 'Radovan, centre, Croatian, Czech, Slovak');
  assert.deepEqual(marked(mid), [['Radovan', 'hr']]);
  assert.equal(of('sr').textContent, 'Радован, Radovan, Serbian, Bulgarian, Macedonian');
  assert.deepEqual(marked(of('sr')), [['Радован', 'sr'], ['Radovan', 'sr-Latn']]);
  assert.equal(of('west').textContent, 'Mamadou, West African');
  assert.deepEqual([marked(of('west')), marked(of('psl'))], [[['Mamadou', 'fr']], []], 'no mark for a language without a code');
  assert.deepEqual(marked(buttons(g, 'mg-edge').find((b) => /short/.test(b.textContent))), [['Radovan', 'hr'], ['Rado', 'hr'], ['Rado', 'hr'], ['Radovan', 'hr']]);
  g._mirror.focusNode('rado');
  assert.deepEqual(marked(buttons(g, 'mg-chip')[0]), [['Радо', 'sr']]);
  await new Promise((r) => setTimeout(r, 40));
  assert.match(g._mirror.live.textContent, /^Rado, Rado is short for Radovan/);
  assert.deepEqual(marked(g._mirror.live), [['Rado', 'hr'], ['Rado', 'hr'], ['Radovan', 'hr']], 'also in what is announced');
  g.destroy();
  const own = make({ describeNode: (n) => (n.id === 'west' ? null : `Name: ${n.label}, beside Radovan`) });
  assert.deepEqual([0, 4].map((i) => marked(buttons(own)[i])), [[['Radovan', 'hr'], ['Radovan', 'hr']], [['Rado', 'hr'], ['Radovan', 'hr']]], 'also in the page’s own text, and who is in the middle');
  assert.equal(buttons(own)[2].textContent, '', 'no text is no text');
  own.destroy();
  const croatian = make({ locale: 'hr', data: { nodes: [{ id: 'hr', label: 'Radovan', lang: 'ces' }], edges: [] } });
  assert.equal(buttons(croatian)[0].textContent, 'Radovan, u središtu, češki');
  croatian.destroy();
});

test('a neighbour whose link says how it is read is not read twice', async () => {
  const g = make(), live = async (id) => { g._mirror.focusNode(id); await new Promise((r) => setTimeout(r, 40)); return g._mirror.live.textContent; };
  assert.equal(await live('sr'), 'Радован, Радован (Radovan) is the Serbian form of Radovan, 4 of 4');
  g.destroy();
  const plain = make({ describeEdge: () => 'the same name' });
  plain._mirror.focusNode('sr'); await new Promise((r) => setTimeout(r, 40));
  assert.equal(plain._mirror.live.textContent, 'Радован, Radovan, the same name, 4 of 4');
  plain.destroy();
  const alike = make({ data: { nodes: [{ id: 'hr', label: '寛', reading: 'Hiroshi', lang: 'jpn' }, { id: 'b', label: '浩', reading: 'Hiroshi', lang: 'jpn' }], edges: [{ from: 'b', to: 'hr', label: 'sounds like 寛 (Hiroshi)' }] } });
  alike._mirror.focusNode('b'); await new Promise((r) => setTimeout(r, 40));
  assert.equal(alike._mirror.live.textContent, '浩, Hiroshi, sounds like 寛 (Hiroshi), 1 of 1', 'the link says it of the other one only');
  alike.destroy();
});

test('a link is said in its own direction from both of its ends', () => {
  const rade = { id: 'rade', label: 'Rade' }, radovan = { id: 'radovan', label: 'Radovan' }, say = (e, node, anchor) => defaultDescribeEdge({ from: 'rade', to: 'radovan', ...e }, { node, anchor });
  assert.deepEqual([say({ label: 'short for' }, rade, radovan), say({ label: 'short for' }, radovan, rade)], ['short for Radovan', 'Rade short for Radovan']);
  assert.deepEqual([say({ type: 'derives_from' }, rade, radovan), say({ type: 'derives_from' }, radovan, rade)], ['derives from Radovan', 'Rade derives from Radovan']);
  assert.deepEqual([say({ family: 'F5', type: 'short' }, radovan, rade), say({ family: 'same_origin' }, radovan, rade)], ['F5 Rade', 'same origin Rade'], 'a family has no direction');
  assert.deepEqual([say({}, rade, radovan), say({}, radovan, rade)], ['related to Radovan', 'related to Rade']);
  assert.deepEqual([say({ label: 'friend', directed: false }, rade, radovan), say({ label: 'friend', directed: false }, radovan, rade)], ['friend Radovan', 'friend Rade'], 'one without a direction');
  for (const label of ['', '  ']) assert.deepEqual([say({ label }, radovan, rade), say({ label, type: 'cousin_of' }, rade, radovan), say({ label, family: 'F2' }, radovan, rade)], ['related to Rade', 'cousin of Radovan', 'F2 Rade'], 'an empty label is none');
  assert.deepEqual([say({ type: 'parent' }, rade, radovan), say({ type: 'parent' }, radovan, rade)], ['parent of Radovan', 'child of Rade']);
  const whole = 'Rade is short for Radovan';
  assert.deepEqual([say({ label: whole }, rade, radovan), say({ label: whole, certainty: 'uncertain' }, radovan, rade), say({ label: 'Rade i Radovan imaju isti korijen', directed: false }, radovan, rade)],
    [whole, `${whole} (uncertain)`, 'Rade i Radovan imaju isti korijen'], 'a whole sentence names both already');
  const ana = { id: 'rade', label: 'Ana' }, long = { id: 'radovan', label: 'Anamarija' }, half = { label: 'short for Anamarija' };
  assert.deepEqual([say(half, long, ana), say(half, ana, long)], ['Ana short for Anamarija Anamarija', 'short for Anamarija'], 'a name that is only a part of the other one is not named');
  assert.deepEqual([say({ label: 'Ana is short for Anamarija' }, long, ana), say({ label: 'Anamarija, in short Ana' }, long, ana)], ['Ana is short for Anamarija', 'Anamarija, in short Ana']);
  const robert = (id) => ({ id, label: 'Robert' }), lease = { label: 'lease until 2012' };
  assert.equal(say({ label: 'Robert is the German form of Robert' }, robert('radovan'), robert('rade')), 'Robert is the German form of Robert', 'two alike');
  assert.equal(say(lease, ana, { id: 'radovan', label: '12' }), 'lease until 2012 12', 'a name that only happens to be in the label');
  assert.equal(say({ label: 'short for' }, undefined, radovan), 'short for Radovan', 'said of no node');
});

test('in a tree each name is marked, also in the text of a button and of an arrow', async () => {
  const person = (id, gender) => ({ id, label: `Osoba ${id}`, lang: 'hrv', gender }), g = make({ layout: 'family', theme: 'genealogy', describeEdge: undefined, centerId: 'me', data: {
    nodes: [person('me', 'M'), person('sis', 'F'), person('f', 'M'), person('m', 'F'), person('ff', 'M'), person('fm', 'F'), person('fff', 'M'), person('ffm', 'F'), person('unc', 'M')],
    edges: [['f', 'me'], ['m', 'me'], ['f', 'sis'], ['m', 'sis'], ['ff', 'f'], ['fm', 'f'], ['ff', 'unc'], ['fm', 'unc'], ['fff', 'ff'], ['ffm', 'ff']].map(([from, to]) => ({ from, to, type: 'parent' })) } });
  const bare = (el) => (el.textContent.match(/Osoba \w+/g)?.length ?? 0) - marked(el).length, wait = () => new Promise((r) => setTimeout(r, 40));
  assert.ok(buttons(g).some((b) => /^Show .* of Osoba/.test(b.textContent)), 'there is a button of a branch');
  assert.deepEqual(buttons(g).filter(bare).map((b) => b.textContent), []);
  for (const from of ['me', 'f', 'm']) for (const { id } of g.getScene().nodes) {
    g._mirror.anchorId = from; g._mirror.focusNode(id, { from });
    await wait();
    assert.equal(bare(g._mirror.live), 0, `from ${from}: ${g._mirror.live.textContent}`);
  }
  g.destroy();
  const names = make();
  names.setCenter('rado');
  await wait();
  assert.deepEqual([/, 1 linked/.test(names._mirror.live.textContent), marked(names._mirror.live)], [true, [['Rado', 'hr']]], names._mirror.live.textContent);
  names.setData(DATA, 'hr');
  names._mirror.focusNode('west');
  document.activeElement.dispatch('keydown', { key: 'ArrowDown' });
  await wait();
  assert.deepEqual([names._mirror.live.textContent, marked(names._mirror.live)], ['Mamadou, as Mamadou, 1 of 4; no further links', [['Mamadou', 'fr'], ['Mamadou', 'fr']]]);
  names.addNeighbors('rado', { nodes: [{ id: 'r2', label: 'Radko', lang: 'hrv' }], edges: [{ from: 'r2', to: 'rado', family: 'F5' }] });
  await wait();
  assert.deepEqual([names._mirror.live.textContent, marked(names._mirror.live)], ['Showing 1 more: Rado', [['Rado', 'hr']]]);
  names.destroy();
});

test('in Croatian: the card, the tooltip, and every word of the library’s own', () => {
  const g = make({ locale: 'hr', describeEdge: undefined, data: { nodes: [{ id: 'hr', label: 'Radovan', lang: 'hrv' }, { id: 'b', label: 'Rade', lang: 'srp' }], edges: [{ from: 'b', to: 'hr', certainty: 'uncertain' }] } });
  assert.deepEqual(lines(g, 'b'), ['Rade', 'srpski']);
  assert.match(defaultTooltip(g.getScene().nodes[1], [], g._strings), /srpski/);
  g._tooltip.show(g.getScene().nodes[1], 10, 10);
  assert.match(g._tooltip._html, /srpski/);
  assert.equal(buttons(g, 'mg-edge')[0].textContent, 'Veza: Radovan – Rade: povezano: Rade (nesigurno)');
  assert.deepEqual(['aria-label', 'aria-roledescription'].map((a) => g._mirror.root.getAttribute(a)), ['Graf', 'graf']);
  g.destroy();
});

test('on a card: the name, its reading, the language by name; the one in the middle says all there is', () => {
  const g = make(), full = make({ centerId: 'sr', data: { nodes: [{ id: 'sr', label: 'مُحَمَّد', reading: 'Muhammad', lang: 'ara', ipa: 'mu.ħam.mad', type: 'given' }], edges: [] } });
  for (const popularity of [0, 0.3, 0.6, 1]) { full.setData({ nodes: [{ ...full.getScene().nodes[0], popularity }], edges: [] }, 'sr'); assert.deepEqual(lines(full, 'sr'), ['مُحَمَّد', 'Muhammad', 'Arabic', '/mu.ħam.mad/'], `${popularity}`); }
  full.destroy();
  assert.deepEqual(lines(g, 'hr'), ['Radovan', 'Croatian, Czech, Slovak']);
  assert.deepEqual(lines(g, 'sr'), ['Радован', 'Radovan', 'Serbian +2']);
  assert.deepEqual(lines(g, 'west'), ['Mamadou', 'West African']);
  assert.deepEqual(lines(g, 'psl'), ['*radъ', 'sla-pro']);
  const drawn = g.renderer.nodes.map((n) => g.renderer.lookOf(n));
  for (const o of drawn) for (const l of o.lines) {                // every line stays inside the outline, also near its round ends
    const y = Math.max(0, Math.abs(l.mid) + l.size * 0.35 - o.hh + o.rr), room = o.hw - o.rr + Math.sqrt(Math.max(0, o.rr ** 2 - y ** 2));
    assert.ok(l.w / 2 <= room + 0.5, `${l.t}: ${l.w / 2} in ${room}`);
  }
  g.destroy();
});

test('a name of many languages: as many as fit in the middle, and how many more', () => {
  const lang = ['hrv', 'ces', 'slk', 'slv', 'srp', 'bul', 'mkd', 'pol', 'deu', 'eng', 'fra', 'ita'], g = make({ data: { nodes: [{ id: 'hr', label: 'Radovan', lang, type: 'given' }], edges: [] } });
  const [, said] = lines(g, 'hr'), n = +said.match(/ \+(\d+)$/)[1];
  assert.equal(said.split(', ').length + n, 12);
  assert.ok(n > 2 && n < 10 && g.renderer.lookOf(g.getScene().nodes[0]).hw <= 150, said);
  assert.equal(buttons(g)[0].textContent.split(', ').length, 14, 'a screen reader hears them all');
  g.destroy();
});

test('a list of languages: the first one gives the colour; a long word is cut to the card', () => {
  const g = make({ theme: { base: 'mondonomo', langColors: { hrv: '#123456', ces: '#654321' } } }), ring = (id) => g.renderer.lookOf(g.getScene().nodes.find((n) => n.id === id)).ring;
  assert.deepEqual([ring('hr'), ring('rado')], ['#123456', '#123456']);
  g.destroy();
  const { getComputedStyle: was } = globalThis;
  globalThis.getComputedStyle = () => ({ position: 'relative', overflowY: 'auto', getPropertyValue: (name) => (name === '--mg-lang-ces' ? '#abcdef' : '') });
  try { const css = make({ theme: 'mondonomo', data: { nodes: [{ id: 'a', label: 'Radek', lang: ['ces', 'slk'] }], edges: [] }, centerId: 'a' }); assert.equal(css.theme.langColors.ces, '#abcdef'); css.destroy(); } finally { if (was) globalThis.getComputedStyle = was; else delete globalThis.getComputedStyle; }
  const long = make({ data: { nodes: [{ id: 'a', label: 'Ana', langLabel: 'spoken by nobody who would ever write down a word as long as this one' }], edges: [] }, centerId: 'a' });
  assert.match(lines(long, 'a')[1], /^spoken by .*…$/);
  assert.ok(long.renderer.lookOf(long.getScene().nodes[0]).hw < 160);
  long.destroy();
  const said = make({ data: { nodes: ['a', 'b', 'c'].map((id) => ({ id, label: 'Ana', ipa: id === 'c' ? 'ana' : 'ˈanama'.repeat(20) })), edges: [{ from: 'b', to: 'a' }, { from: 'c', to: 'a' }] }, centerId: 'a' });
  for (const n of said.getScene().nodes) { const look = said.renderer.lookOf(n), ipa = look.lines.at(-1); assert.match(ipa.t, n.id === 'c' ? /^\/ana\/$/ : /^\/ˈanama.*…\/$/); assert.ok(ipa.w <= 2 * look.hw, `${n.id}: ${ipa.w} on a card of ${2 * look.hw}`); }
  said.destroy();
});

test('a reading that has no line on a card of a tree is in its tooltip', () => {
  const g = make({ layout: 'family', theme: 'genealogy', data: { nodes: [{ id: 'a', label: '山田花子', reading: 'Yamada Hanako', birth: 1930 }, { id: 'b', label: 'Ana', birth: 1901 }], edges: [{ from: 'b', to: 'a', type: 'parent' }] }, centerId: 'a' }), node = (id) => g.getScene().nodes.find((n) => n.id === id);
  assert.deepEqual(['a', 'b'].map((id) => !!g.renderer.lookOf(node(id)).cut), [true, false]);
  assert.match(defaultTooltip(node('a')), /Yamada Hanako/);
  g.destroy();
});

test('where discs cannot grow, a code has to do', () => {
  const nodes = Array.from({ length: 420 }, (_, i) => ({ id: `n${i}`, label: `N${i}`, lang: 'hrv', type: 'given' })), g = make({ data: { nodes, edges: nodes.slice(1).map((n) => ({ from: 'n0', to: n.id, family: 'F2' })) }, centerId: 'n0', layoutOptions: { maxPerSector: 500 } });
  assert.equal(g.renderer.widen, false);
  assert.deepEqual(lines(g, 'n7'), ['N7', 'HRV']);
  Object.assign(g.getScene().nodes.find((n) => n.id === 'n8'), { label: '寛', reading: 'Hiroshi', lang: 'jpn' }); g.renderer.forgetLook('n8');
  assert.deepEqual(lines(g, 'n8'), ['寛', 'JPN'], 'rather than nothing, where its reading has no room');
  g.destroy();
});

test('the tooltip: a name in its language and direction, the language by name', () => {
  assert.equal(defaultTooltip({ id: 'a', label: 'أحمد', lang: 'ara', reading: 'Ahmad' }), '<strong dir="auto" lang="ar">أحمد</strong><div class="mg-dim">Ahmad · Arabic</div>');
  assert.equal(defaultTooltip({ id: 'a', label: '<b>' }), '<strong dir="auto">&lt;b&gt;</strong>');
  assert.equal(defaultDescribeNode({ id: 'a', label: 'Ana', lang: 'hrv', langLabel: '' }, { isCenter: true }), 'Ana, centre', 'the page may leave the language out');
});

test('a page language the browser has no words in (Bosnian in Chrome) gets the English ones', () => {
  const { DisplayNames } = Intl;
  Intl.DisplayNames = class { constructor([l], o) { this.own = l === 'bs' ? null : new DisplayNames([l], o); } of(code) { return this.own?.of(code); } };
  try {
    assert.deepEqual(['hrv', 'ces', 'sla-pro'].map(resolveStrings('bs').language), ['Croatian', 'Czech', 'sla-pro']);
    assert.equal(resolveStrings('hr').language('hrv'), 'hrvatski');
    assert.equal(resolveStrings('bs', { language: (c) => (c === 'hrv' ? 'hrvatski' : '') }).language('hrv'), 'hrvatski');
  } finally { Intl.DisplayNames = DisplayNames; }
});
