// Names and how they are related: the family of one name in sectors, its
// lineage in layers, and the way from any name to the one in the middle.
import { MondoGraph } from '../../dist/mondograph.esm.js';
import { adapt, ways } from '../family/adapt.js';
import { STARTS, RELATIONS, around, picture, shown, labels, arrangement, quieten } from './picture.js';
import { $, esc, asked, scheme, schemeSwitch, detailsPanel, tabs, table } from '../shared/demo.js';

const DATA = adapt(await (await fetch('../ui_sample_network.json')).json());
const offered = [...STARTS];                                            // in the picker: these, and whoever was in the middle
const GENDER = { M: 'masculine', F: 'feminine', U: 'both genders' };
const touch = matchMedia('(pointer: coarse)').matches;

const nameOf = (id) => DATA.nodes.find((n) => n.id === id);
/** A name in its own letters, with its reading, and the language it is to be read in. */
const name = (n) => `<bdi${n.tag ? ` lang="${n.tag}"` : ''}>${esc(n.label)}</bdi>${n.latin ? ` (<bdi lang="${n.tag}-Latn">${esc(n.latin)}</bdi>)` : ''}`;
/** The same as plain text for the pickers, the reading first: in a narrow one the end is cut off. */
const listed = (n) => (n.latin ? `${n.latin} (${n.label})` : n.label);
/** What a link says, with the names standing out. */
const sentence = (e) => `${e.say.map((p) => (typeof p === 'string' ? esc(p) : `<b>${name(p)}</b>`)).join('')}.`;

let view = asked('view', ['family', 'lineage', 'list'], 'family'), centre = asked('name', DATA.nodes.map((n) => n.id), 'radovan-hr'), graph = null;
const on = new Set(RELATIONS);
const details = detailsPanel($('#panel'), { graph: () => graph, onClose: () => { graph.selectNode(null); graph.selectEdge(null); away(); } });
/** Nobody is chosen: the details are those of the middle name again. The picture had made room for them: it goes back, unless the visitor has moved it. */
const away = () => { showName({ id: graph.centerId }); if (!graph._moved) graph.fitView(); };

const near = (id) => around(DATA, id, view === 'lineage'), left = () => shown(DATA, centre, view === 'lineage', on);
const label = (f) => labels(DATA, graph?.centerId ?? centre)[f];

/** An idea belongs to "Same meaning", so it wears that colour. */
const theme = (mode) => ({ base: 'names', nodeTypes: { concept: { stroke: mode === 'dark' ? '#9a80ee' : '#7446d6' } } });

/** The ring for the window as it is now; `shape` tells one from another. */
let shape = '';
function arrange() {
  const { clientWidth, clientHeight } = $('#graph'), ring = arrangement(clientWidth, clientHeight, label);
  shape = JSON.stringify(ring);
  return ring;
}

function build() {
  graph = graph?.destroy();
  paintRelations();
  describePage();                                     // the head as high as it will be: the ring goes by what is left
  const lineage = view === 'lineage', ring = arrange();
  graph = window.graph = new MondoGraph({
    container: '#graph', theme: theme(scheme()), colorScheme: scheme(),
    getNeighbors: async (id) => picture(DATA, id, lineage),
    layout: lineage ? 'layered' : 'sectors',
    layoutOptions: lineage ? { direction: 'TB', layerGap: 96, nodeGap: 120 } : ring,
    labels: 'inside', chipsFor: 'focus', maxChips: 6,
    edgeFocus: lineage ? false : 0.45,                // the lines of the name in the middle, or in hand, stand out
    nodeClick: 'select', trace: true,                 // a click selects and shows the way to the middle
    controls: { back: true },
    ariaLabel: 'Names and how they are related', drawerId: 'panel',
    describeEdge: (e) => e.sentence.slice(0, -1),     // more may follow: ", 1 of 5"
    renderTooltip: more, renderEdgeTooltip: (e) => sentence(e),
    onFullscreenChange: (on) => details.fullscreen(on),
    onSelect: (n) => { if (n) showName(n); else away(); },
    onEdgeSelect: (e) => (e ? details.show(`<h2>${label(e.family)}</h2><p>${sentence(e)}</p>`) : away()),
    onChipSelect: (n, chip) => details.show(chip.overflow
      ? `<h2>More spellings of ${name(n)}</h2><p>${chip.hidden.map((c) => name(c)).join(', ')}</p>`
      : `<h2>${name(chip)}</h2><p>${sentence(chip)}</p>`),
    onStubSelect: (stub) => { graph.expandStub(stub.id); filter(); },
    onCenterChange: (id) => { centre = id; paintRelations(); filter(); describePage(); },
  });
  graph.setCenter(centre);
}

function describePage() {
  const c = nameOf(centre), all = near(centre), is = left(), others = all.nodes.filter((n) => n.id !== centre && is.node(n)), had = new Set();
  const close = new Set([centre, ...all.edges.filter(direct).flatMap((e) => [e.from, e.to])]);
  /** Whom a link is about: the one farther from the middle, else the one its sentence begins with. */
  const about = (e) => { const [a, b] = e.family === 'F8' ? [e.to, e.from] : [e.from, e.to]; return a === centre || (close.has(a) && !close.has(b)) ? b : a; };
  $('#who').innerHTML = name(c);
  $('#means').innerHTML = c.meaning ? `<span class="more">Meaning:</span><span class="short">Means</span> “${esc(c.meaning)}”. ` : '';
  if (!offered.includes(centre)) offered.push(centre);
  $('#name').innerHTML = offered.map(nameOf).map((n) => `<option value="${n.id}" lang="${(!n.latin && n.tag) || 'en'}"${n.id === centre ? ' selected' : ''}>${esc(listed(n))}</option>`).join('');
  $('#other').innerHTML = `<option value="">Compare with</option>${others.map((n) => `<option value="${n.id}">${esc([listed(n), ...n.langs].join(', '))}</option>`).join('')}`;
  $('#other').disabled = !others.length;
  $('#other').value = others.find((n) => n.id === graph?.selectedNode?.id)?.id ?? '';
  /** A name whose link to the middle is in the list needs no second row for the same relation to somebody else. */
  const again = (e) => { const key = `${about(e)} ${e.family}`, twice = !direct(e) && had.has(key); had.add(key); return twice; };
  $('#list').innerHTML = table(`Names related to ${name(c)}`, ['Name', 'Language', 'Meaning', 'Relation', 'How'],
    all.edges.filter(is.edge).sort((a, b) => direct(b) - direct(a)).filter((e) => !again(e)).map((e) => {
      const n = nameOf(about(e));
      return [name(n), esc(n.langs.join(', ')), n.meaning ? `“${esc(n.meaning)}”` : '', label(e.family), sentence(e)];
    }));
  // A name without a lineage says so, and leads on to the nearest one that has it.
  const next = view === 'lineage' && !all.edges.length ? [...ways(DATA, centre).keys()].find((id) => near(id).edges.length) : null;
  $('#none').innerHTML = next ? `No lineage is recorded for ${name(c)}. The nearest name that has one is ${name(nameOf(next))}. <button type="button" class="act" data-centre="${next}">Show it</button>` : '';
}

const direct = (e) => +(e.from === centre || e.to === centre);

/** What a card has no room for: the reading, all its languages, the meaning; and who is behind a "+2". Nothing to add, no box. */
function more(n) {
  if (n.type === 'stub') return n.members.map((id) => name(nameOf(id))).join('<br>');
  const { latin, langs, meaning } = nameOf(n.id);
  return [esc(latin), langs.length > 1 && esc(langs.join(', ')), meaning && `“${esc(meaning)}”`].filter(Boolean).join('<br>');
}

/** Details of a name; for any but the middle one, how it is related to it. */
function showName({ id }) {
  const n = nameOf(id), c = nameOf(graph.centerId), middle = id === c.id, way = middle ? null : graph.wayToCenter(id);
  const spellings = n.chips.filter((x) => x.label !== n.latin).map((x) => name(x)).join(', '), said = n.said.map(([lang, ipa]) => `<span class="ipa">/${esc(ipa)}/</span>${n.langs.length > 1 ? ` in ${esc(lang)}` : ''}`).join(', ');
  details.show(`<h2>${name(n)}</h2>
    <p class="meta">${[esc(n.langs.join(', ')), GENDER[n.gender]].filter(Boolean).join(' · ')}</p>
    ${n.meaning ? `<p>Meaning: “${esc(n.meaning)}”</p>` : ''}
    ${said ? `<p>Pronounced ${said}</p>` : ''}
    ${spellings ? `<p>Also written ${spellings}</p>` : ''}
    ${n.label.startsWith('*') ? '<p class="note">The star marks a word that was never found in writing: scholars worked it out from later languages.</p>' : ''}
    ${middle ? `<p class="note hint">${touch ? 'Tap' : 'Click'} any other name to see how the two are related. ${touch ? 'Use the button there' : 'Double-click, or use the button there,'} to put it in the middle.</p>` : ''}
    ${way ? `<h3>How it is related to ${name(c)}</h3><ol class="way">${way.edges.map((e) => `<li style="--c:var(--${e.family})">${sentence(e)}<small>${label(e.family)}</small></li>`).join('')}</ol>` : ''}
    ${middle ? '' : `<button type="button" class="act" data-centre="${n.id}">Put ${name(n)} in the middle</button>`}`,
  graph.selectedNode?.id === n.id);
  $('#other').value = middle ? '' : n.id;
  if (graph.selectedNode) graph.reveal(n.id, details.inset());
}

function filter() {
  if (view !== 'lineage') quieten(graph);
  graph.setFilter(view === 'lineage' || on.size === RELATIONS.length ? null : left());
}

/** A name behind a "+2" comes out. */
function unfold(id) {
  const folded = graph.getScene().nodes.find((n) => n.type === 'stub' && n.members?.includes(id));
  if (folded) { graph.expandStub(folded.id, 99); filter(); }
}

let turned = 0;
const later = () => { clearTimeout(turned); turned = setTimeout(filter, 200); };
new ResizeObserver(([{ contentRect: { width } }]) => {
  const was = shape, ring = width && arrange(), chosen = graph.selectedNode?.id;
  if (ring && shape !== was && view !== 'lineage') {      // a phone was turned
    graph.setLayout('sectors', ring);
    if (chosen) { unfold(chosen); graph.selectNode(chosen); }
  }
  later();
}).observe($('#graph'));
// The web font may come after the first picture: the cards are of another size then, and other lines run behind them.
document.fonts?.ready.then(later);
for (const news of ['loading', 'loadingdone']) document.fonts?.addEventListener(news, () => document.fonts.ready.then(later));

/** Buttons for the relations that are in the picture. They are its colour key, too. */
function paintRelations() {
  const there = new Set(near(centre).edges.map((e) => e.family));
  $('#relations').innerHTML = RELATIONS.filter((f) => there.has(f)).map((f) => `<button type="button" aria-pressed="${on.has(f)}" data-f="${f}" style="--c:var(--${f})"><i></i>${label(f)}</button>`).join('');
}

function paintColours() {
  for (const f of RELATIONS) document.documentElement.style.setProperty(`--${f}`, graph.theme.edgeFamilies[f].stroke);
}

$('#relations').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const f = b.dataset.f;
  if (on.has(f)) on.delete(f); else on.add(f);
  b.setAttribute('aria-pressed', String(on.has(f)));
  filter();
  if (graph.selectedNode && !left().node(graph.selectedNode)) graph.selectNode(null);
  describePage();
};
$('#name').onchange = (e) => { details.hide(); graph.setCenter(e.target.value); };
$('#other').onchange = (e) => {
  const id = e.target.value;
  if (!id) { graph.selectNode(null); details.hide(); return; }
  unfold(id);
  graph.selectNode(id);
  showName(nameOf(id));
};
$('main').addEventListener('click', (e) => {
  const id = e.target.closest('[data-centre]')?.dataset.centre;
  if (!id) return;
  graph.selectNode(null);
  details.hide();
  graph.setCenter(id);
  if (!e.detail) graph.focus();              // chosen with a key: its button is gone
});
tabs($('#view'), view, (v) => {
  const was = view;
  view = v;
  $('#list').hidden = v !== 'list';
  $('#relations').hidden = v === 'lineage';
  if (v !== was && (v !== 'list' || was === 'lineage')) { details.hide(); build(); }      // the list goes with the family
});
schemeSwitch($('#scheme'), (mode) => { graph.setColorScheme(mode); graph.setTheme(theme(mode)); paintColours(); });

if (view === 'list') $('#list').hidden = false;
$('#relations').hidden = view === 'lineage';
if (!touch) for (const el of [$('.hint'), $('#graph')]) { if (el.dataset.made) el.dataset.made = el.dataset.made.replace('Tap', 'Click'); else el.textContent = el.textContent.replace('Tap', 'Click'); }
build();
paintColours();
