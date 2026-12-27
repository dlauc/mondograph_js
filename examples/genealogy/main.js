// A family tree from family-chart data: couples side by side, several
// marriages, generations in rows, branches that open in place.
import { MondoGraph, fromFamilyChart, kinship, kinOf } from '../../dist/mondograph.esm.js';
import { $, esc, asked, scheme, schemeSwitch, detailsPanel, tabs, table } from '../shared/demo.js';
import { people, CENTRE } from './data.js';

const family = fromFamilyChart(people, (p) => ({ note: p.data.note }));
const kin = kinship(family);
const byId = kin.byId;
const years = (p) => (p.birth && p.death ? `${p.birth}–${p.death}` : p.birth ? `born ${p.birth}` : '');
const title = (p) => `${p.label} (${years(p)})`;
/** Children of one of their parents with somebody else. */
const halves = (id) => [...new Set(kin.parentsOf(id).flatMap((p) => kin.families(p).flatMap((f) => f.kids)))].filter((k) => k !== id && !kin.siblings(id).includes(k));
/** Without accents, for a search from any keyboard. */
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Nobody is chosen: the picture, which had made room for the details, goes back. */
const away = () => { details.hide(); graph.reveal(null); };
const details = detailsPanel($('#panel'), { graph: () => graph, onClose: () => { graph.selectNode(null); away(); } });
const graph = window.graph = new MondoGraph({
  container: '#graph', theme: 'genealogy', colorScheme: scheme(), layout: 'family',
  nodeClick: 'select', controls: { back: true },
  ariaLabel: 'Family tree', drawerId: 'panel',
  onFullscreenChange: (on) => details.fullscreen(on),
  onSelect: (p) => (p ? showPerson(p) : away()),
});

/** What a person is to the one in the middle, from the way between them: "granddaughter". */
function relation(id) {
  const way = graph.wayToCenter(id);
  if (!way?.edges.length) return '';
  // From the middle outwards: p = to a parent, c = to a child, s = to a partner.
  const nodes = way.nodes.map((n) => n.id).reverse(), steps = way.edges.slice().reverse().map((e, i) => {
    const kind = kinOf(e);
    return kind === 'partner' ? 's' : (kind === 'parent') === (e.from === nodes[i]) ? 'c' : 'p';
  }).join('');
  const sex = kin.sex(id), say = (m, f, u) => (sex === 'M' ? m : sex === 'F' ? f : u);
  const great = (n) => 'great-'.repeat(Math.max(0, n));
  const m = /^(p*)(c*)$/.exec(steps);
  if (steps === 's') return say('husband', 'wife', 'partner');
  if (steps === 'ps') return say('stepfather', 'stepmother', 'step-parent');
  if (steps === 'cs') return say('son-in-law', 'daughter-in-law', 'child-in-law');
  if (!m) return '';
  const up = m[1].length, down = m[2].length;
  if (!up) return down === 1 ? say('son', 'daughter', 'child') : great(down - 2) + say('grandson', 'granddaughter', 'grandchild');
  if (!down) return up === 1 ? say('father', 'mother', 'parent') : great(up - 2) + say('grandfather', 'grandmother', 'grandparent');
  if (up === 1 && down === 1) return (halves(id).includes(graph.centerId) ? 'half-' : '') + say('brother', 'sister', 'sibling');
  if (down === 1) return great(up - 2) + say('uncle', 'aunt', 'aunt or uncle');
  if (up === 1) return great(down - 2) + say('nephew', 'niece', 'nephew or niece');
  return 'cousin';
}

function showPerson(p) {
  const row = (id) => `<li><button type="button" class="row" data-go="${id}"><b>${esc(byId.get(id).label)}</b><span>${years(byId.get(id))}</span></button></li>`;
  const block = (head, ids) => (ids.length ? `<h3>${head}</h3><ul>${ids.map(row).join('')}</ul>` : '');
  const middle = p.id === graph.centerId, what = middle ? '' : relation(p.id), fams = kin.families(p.id);
  details.show(`<h2>${esc(p.label)}</h2>
    <p class="meta">${[years(p), esc(p.note)].filter(Boolean).join(' · ')}</p>
    ${what ? `<p>${what[0].toUpperCase() + what.slice(1)} of ${esc(byId.get(graph.centerId).label)}</p>` : ''}
    ${middle ? '' : `<button type="button" class="act" data-centre="${p.id}">Show the tree around ${esc(p.label.split(' ')[0])}</button>`}
    ${block('Parents', kin.parentsOf(p.id))}
    ${fams.map((f) => (f.partner ? block('Partner', [f.partner]) : '') + block(f.partner ? `Children with ${esc(byId.get(f.partner).label)}` : 'Children', f.kids)).join('')}
    ${block('Brothers and sisters', kin.siblings(p.id))}
    ${block('Half-brothers and half-sisters', halves(p.id))}`,
  graph.selectedNode?.id === p.id);
  if (graph.selectedNode) graph.reveal(p.id, details.inset());
}

/** Go to a person: select them where they are, or build the tree around them if their branch is folded. */
function go(id) {
  if (graph.getScene().nodes.some((n) => n.id === id)) { graph.selectNode(id); showPerson(byId.get(id)); } else centreOn(id);
}
function centreOn(id) { graph.selectNode(null); details.hide(); graph.setCenter(id); }

$('#panel').addEventListener('click', (e) => {
  const b = e.target.closest('[data-go],[data-centre]');
  if (b?.dataset.go) go(b.dataset.go); else if (b) centreOn(b.dataset.centre);
});
$('#people').innerHTML = family.nodes.map((p) => `<option value="${esc(title(p))}"></option>`).join('');
$('#find').onchange = (e) => {
  const q = plain(e.target.value), p = q && family.nodes.find((x) => plain(title(x)).includes(q));
  e.target.setCustomValidity(p || !q ? '' : 'Nobody by that name in this family');
  if (p) { e.target.value = ''; e.target.blur(); showView('tree'); centreOn(p.id); }
};
$('#find').oninput = (e) => e.target.setCustomValidity('');
$('#find').onkeyup = (e) => { if (e.key === 'Enter') { e.target.onchange(e); e.target.reportValidity(); } };      // Safari keeps the first Enter for its suggestions

const names = (ids) => ids.map((id) => esc(byId.get(id).label)).join(', ');
$('#list').innerHTML = table('Everyone in this family, by year of birth', ['Name', 'Years', 'Parents', 'Partners', 'Children', 'Note'],
  family.nodes.slice().sort((a, b) => a.birth - b.birth).map((p) => [esc(p.label), years(p), names(kin.parentsOf(p.id)),
    names(kin.families(p.id).map((f) => f.partner).filter(Boolean)), names(kin.families(p.id).flatMap((f) => f.kids)), esc(p.note)]));

function showView(v) { $('#list').hidden = v !== 'list'; tabs($('#view'), v, showView); }
showView(asked('view', ['tree', 'list'], 'tree'));
schemeSwitch($('#scheme'), (mode) => graph.setColorScheme(mode));
graph.setData(family, asked('person', byId.keys(), CENTRE));
