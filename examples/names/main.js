// Names and how they are related: the family of one name in sectors, its
// lineage in layers, and the way from any name to the one in the middle.
import { MondoGraph } from '../../dist/mondograph.esm.js';
import { adapt, neighbourhood, FAMILY_LABEL } from '../family/adapt.js';
import { $, esc, asked, scheme, schemeSwitch, detailsPanel, tabs, table } from '../shared/demo.js';

const DATA = adapt(await (await fetch('../ui_sample_network.json')).json());
for (const e of DATA.edges) if (e.status === 'suppressed') e.status = 'open';      // a made-up mark; here every name says how it is related
const STARTS = [['radovan-hr', 'Radovan'], ['friedrich-de', 'Friedrich'], ['muhammad-ar', 'Muhammad'], ['hiroshi-ja-kanji-kan', '寛 (Hiroshi)']];
const RELATIONS = ['F2', 'F3', 'F4', 'F7', 'F5', 'F6', 'F8'];          // clockwise from the top
// Made up, like "uncertain" and "disputed", and the page says so wherever it shows them.
const SOURCE = { recorded: 'recorded', community: 'added by readers', modelled: 'suggested by a model', unknown: 'source unknown' };
const GENDER = { M: 'masculine', F: 'feminine', U: 'both genders' };
const OLD = { 'sla-pro': 'Proto-Slavic', 'gem-pro': 'Proto-Germanic', goh: 'Old High German' };

const langs = new Intl.DisplayNames('en', { type: 'language' });
const language = (code) => (!code ? '' : OLD[code] ?? langs.of(code));
const name = (n) => `<bdi>${esc(n.label)}</bdi>`;
const nameOf = (id) => DATA.nodes.find((n) => n.id === id);
/** "Rade — short form of — Radovan" with the names standing out. */
const sentence = (e) => { const [a, how, b] = e.label.split(' — '); return `<b><bdi>${esc(a)}</bdi></b> ${esc(how)} <b><bdi>${esc(b)}</bdi></b>`; };

let view = asked('view', ['family', 'lineage', 'list'], 'family'), centre = asked('name', DATA.nodes.map((n) => n.id), 'radovan-hr'), graph = null;
const on = new Set(RELATIONS);
const details = detailsPanel($('#panel'), { graph: () => graph, onClose: () => { graph.selectNode(null); graph.selectEdge(null); $('#other').value = ''; } });

const near = (id) => (view === 'lineage' ? neighbourhood(DATA, id, 3, (e) => e.family === 'F8') : neighbourhood(DATA, id, 2));

function build() {
  graph?.destroy();
  const lineage = view === 'lineage', phone = $('#graph').clientWidth < 640;
  graph = window.graph = new MondoGraph({
    container: '#graph', theme: 'names', colorScheme: scheme(),
    getNeighbors: async (id) => near(id),
    layout: lineage ? 'layered' : 'sectors',
    layoutOptions: lineage ? { direction: 'TB', layerGap: 96, nodeGap: 120 } : {
      sectorOrder: RELATIONS, sectorLabels: FAMILY_LABEL, maxRing: 3,
      ...(phone ? { maxPerSector: 4, minLabelGap: 60, margin: 56 } : { minLabelGap: 74, maxRows: 2, rowStep: 30 }),
    },
    labels: 'inside', chipsFor: 'focus', maxChips: 6,
    edgeFocus: lineage ? false : 0.1,                 // only the lines of the name in the middle, or in hand, at full strength
    nodeClick: 'select', trace: true,                 // a click selects and shows the way to the middle
    controls: { back: true },
    ariaLabel: 'Names and how they are related', drawerId: 'panel',
    describeEdge: (e) => e.label.replaceAll(' — ', ' '),
    renderEdgeTooltip: (e) => sentence(e),
    onFullscreenChange: (on) => details.fullscreen(on),
    onSelect: (n) => { if (n) showName(n); else { details.hide(); $('#other').value = ''; } },
    onEdgeSelect: (e) => (!e ? details.hide() : details.show(`<h2>${esc(FAMILY_LABEL[e.family])}</h2><p>${sentence(e)}</p>
      <p class="meta">${SOURCE[e.provenance]}${e.certainty === 'uncertain' ? ', uncertain' : ''}${e.status === 'disputed' ? ', disputed' : ''} (made up)</p>`)),
    onChipSelect: (n, chip) => details.show(chip.overflow
      ? `<h2>More spellings of ${name(n)}</h2><p>${chip.hidden.map((c) => name(c)).join(', ')}</p>`
      : `<h2>${name(chip)}</h2><p>Another spelling of ${name(n)}.</p>`),
    onCenterChange: (id) => { centre = id; filter(); describePage(); },
  });
  graph.setCenter(centre);
  filter();
}

function describePage() {
  const c = nameOf(centre), around = near(centre), others = around.nodes.filter((n) => n.id !== centre);
  const close = new Set([centre, ...around.edges.filter(direct).flatMap((e) => [e.from, e.to])]);
  /** Whom a link is about: the one farther from the middle, else the one its sentence begins with. */
  const about = (e) => { const [a, b] = e.family === 'F8' ? [e.to, e.from] : [e.from, e.to]; return a === centre || (close.has(a) && !close.has(b)) ? b : a; };
  $('#who').textContent = c.label;
  if (!STARTS.some(([id]) => id === centre)) STARTS.push([centre, c.label]);
  $('#name').innerHTML = STARTS.map(([id, label]) => `<option value="${id}"${id === centre ? ' selected' : ''}>${esc(label)}</option>`).join('');
  $('#other').innerHTML = `<option value="">Compare with</option>${others.map((n) => `<option value="${n.id}">${esc(n.label)}${n.lang ? ` (${esc(language(n.lang))})` : ''}</option>`).join('')}`;
  $('#list').innerHTML = table(`Names related to ${name(c)}`, ['Name', 'Language', 'Relation', 'How', 'Source (made up)'],
    around.edges.filter((e) => on.has(e.family)).sort((a, b) => direct(b) - direct(a)).map((e) => {
      const n = nameOf(about(e));
      return [name(n), esc(language(n.lang)), FAMILY_LABEL[e.family], sentence(e), SOURCE[e.provenance]];
    }));
}

const direct = (e) => +(e.from === centre || e.to === centre);

/** Details of a name; for any but the middle one, how it is related to it. */
function showName(n) {
  const c = nameOf(graph.centerId), middle = n.id === c.id, way = middle ? null : graph.wayToCenter(n.id);
  const spellings = (n.chips ?? []).map((x) => name(x)).join(', ');
  details.show(`<h2>${name(n)}</h2>
    <p class="meta">${[language(n.lang), GENDER[n.gender], n.ipa ? `/${esc(n.ipa)}/` : ''].filter(Boolean).join(' · ')}</p>
    ${spellings ? `<p>Also written ${spellings}</p>` : ''}
    ${middle ? '<p class="note">Pick any other name to see how the two are related. ' + (matchMedia('(pointer: coarse)').matches ? 'Use the button there' : 'Double-click, or use the button there,') + ' to put it in the middle.</p>' : ''}
    ${way ? `<h3>How it is related to ${name(c)}</h3><ol class="way">${way.edges.map((e) => `<li style="--c:var(--${e.family})">${sentence(e)}<small>${FAMILY_LABEL[e.family]}, ${SOURCE[e.provenance]}</small></li>`).join('')}</ol><p class="note">The sources are made up.</p>` : ''}
    ${middle ? '' : `<button type="button" class="act" data-centre="${n.id}">Put ${name(n)} in the middle</button>`}`,
  graph.selectedNode?.id === n.id);
  $('#other').value = middle ? '' : n.id;
  if (graph.selectedNode) graph.reveal(n.id, details.inset());
}

function filter() {
  const all = view === 'lineage' || on.size === RELATIONS.length, linked = new Set();
  for (const e of near(centre).edges) if (on.has(e.family)) linked.add(e.from).add(e.to);
  graph.setFilter(all ? null : { edge: (e) => on.has(e.family), node: (n) => n.type === 'stub' || linked.has(n.id) });
}

function paintLegend() {
  const colours = graph.theme.edgeFamilies;
  for (const f of RELATIONS) document.documentElement.style.setProperty(`--${f}`, colours[f].stroke);
}

$('#relations').innerHTML = RELATIONS.map((f) => `<button type="button" aria-pressed="true" data-f="${f}" style="--c:var(--${f})"><i></i>${FAMILY_LABEL[f]}</button>`).join('');
$('#relations').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const f = b.dataset.f;
  if (on.has(f)) on.delete(f); else on.add(f);
  b.setAttribute('aria-pressed', String(on.has(f)));
  filter();
  describePage();
};
$('#name').onchange = (e) => { details.hide(); graph.setCenter(e.target.value); };
$('#other').onchange = (e) => {
  const id = e.target.value;
  if (!id) { graph.selectNode(null); details.hide(); return; }
  const folded = graph.getScene().nodes.find((n) => n.type === 'stub' && n.members?.includes(id));
  if (folded) graph.expandStub(folded.id, 99);
  graph.selectNode(id);
  showName(nameOf(id));
};
$('#panel').addEventListener('click', (e) => {
  const id = e.target.closest('[data-centre]')?.dataset.centre;
  if (id) { graph.selectNode(null); details.hide(); graph.setCenter(id); }
});
tabs($('#view'), view, (v) => {
  const was = view;
  view = v;
  $('#list').hidden = v !== 'list';
  $('#relations').hidden = v === 'lineage';
  if (v !== was && (v !== 'list' || was === 'lineage')) { details.hide(); build(); }      // the list goes with the family
});
schemeSwitch($('#scheme'), (mode) => { graph.setColorScheme(mode); paintLegend(); });

if (view === 'list') $('#list').hidden = false;
$('#relations').hidden = view === 'lineage';
build();
paintLegend();
