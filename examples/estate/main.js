// A parcel, its co-owners with their shares, what is charged on it, and what
// else those owners hold. Possible heirs stay out unless they are asked for.
import { MondoGraph } from '../../dist/mondograph.esm.js';
import { $, esc, params, asked, scheme, schemeSwitch, detailsPanel, tabs, table } from '../shared/demo.js';
import { CENTRE, parcels, owners, shares, banks, charges, heirs } from './data.js';

const TEXT = {
  hr: {
    parcel: 'Čestica', owner: 'Vlasnik', person: 'Osoba', company: 'Tvrtka', institution: 'Javno tijelo', late: 'umro', charge: 'Hipoteka', bank: 'Banka',
    title: (x) => (x.number ? `Čestica ${x.number}` : x.name), made: 'Izmišljeni podaci.', sub: 'Odaberite karticu za pojedinosti, „+2” za ostalo.',
    graph: 'Graf', list: 'Popis', dark: 'Tamni prikaz', pick: 'U središtu', details: 'Pojedinosti', close: 'Zatvori',
    legend: { parcel: 'čestica', person: 'osoba', company: 'tvrtka ili javno tijelo', charge: 'teret' }, heirs: 'Mogući nasljednici (neprovjereno)',
    coowners: 'Suvlasnici', holds: 'Vlasništvo', burdens: 'Tereti', leads: 'Mogući nasljednici', heir: 'moguće nasljedstvo', lead: 'Trag, a ne podatak iz zemljišne knjige.', centre: (x) => `Prikaži u središtu: ${x}`, share: 'Udio', also: 'Druge čestice', note: 'Napomena',
  },
  en: {
    parcel: 'Parcel', owner: 'Owner', person: 'Person', company: 'Company', institution: 'Public body', late: 'deceased', charge: 'Mortgage', bank: 'Bank',
    title: (x) => (x.number ? `Parcel ${x.number}` : x.name), made: 'Made-up data.', sub: 'Pick a card for details, “+2” for the rest.',
    graph: 'Graph', list: 'List', dark: 'Dark mode', pick: 'In the middle', details: 'Details', close: 'Close',
    legend: { parcel: 'parcel', person: 'person', company: 'company or public body', charge: 'charge' }, heirs: 'Possible heirs (unverified)',
    coowners: 'Co-owners', holds: 'Holds', burdens: 'Charges', leads: 'Possible heirs', heir: 'possible heir', lead: 'A lead, not an entry in the land register.', centre: (x) => `Put ${x} in the middle`, share: 'Share', also: 'Other parcels', note: 'Note',
  },
};
const ICONS = { parcel: 'M4 8 13 4 20 9 17 19 7 20ZM13 4 11 13 4 8M11 13 17 19', person: 'M12 4.2a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2ZM5 20c0-3.9 3.1-6.2 7-6.2s7 2.3 7 6.2',
  company: 'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 12.5h3M8 16h3', charge: 'M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.6v2' };

const all = new Map([...parcels, ...owners, ...banks, ...heirs].map((x) => [x.id, x]));
let lang = asked('lang', ['hr', 'en'], 'hr'), view = asked('view', ['graph', 'list'], 'graph'), centre = asked('centre', all.keys(), CENTRE), showHeirs = params.has('heirs');
let graph = null, details = null, about = null;      // about: whom the details panel shows
const t = () => TEXT[lang];
const nameOf = (id) => all.get(id).number ?? all.get(id).name;
const area = (p) => `${new Intl.NumberFormat(lang).format(p.area)} m²`;
const euros = (n) => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n);
const part = (s) => { const [a, b] = s.split('/'); return a / b; };
const percent = (s) => new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 }).format(part(s));

/** The register as nodes and links. Shares and amounts are on the links. */
const data = () => ({
  nodes: [
    ...parcels.map((p) => ({ id: p.id, type: 'parcel', label: p.number, sub: `${p.place} · ${area(p)}` })),
    ...owners.map((o) => ({ id: o.id, type: o.type, label: o.name, sub: o.late ? t().late : undefined })),
    ...banks.map((b) => ({ id: b.id, type: 'bank', label: b.name })),
    ...heirs.map((h) => ({ id: h.id, type: 'person', label: h.name })),
  ],
  edges: [
    ...shares.map(([o, p, s]) => ({ from: o, to: p, type: 'owns', label: s, share: part(s) })),
    ...charges.map(([b, p, sum]) => ({ from: b, to: p, type: 'mortgage', label: `${t().charge} ${euros(sum)}` })),
    ...heirs.map((h) => ({ from: h.id, to: h.of, type: 'heir', label: t().heir })),
  ],
});

function build() {
  graph?.destroy();
  graph = window.graph = new MondoGraph({
    container: '#graph', theme: 'estate', colorScheme: scheme(), locale: lang,
    layout: 'ownership', layoutOptions: { showHeirs },
    data: data(), centerId: centre,
    nodeClick: 'select', controls: { back: true },
    ariaLabel: t().details, drawerId: 'panel',
    onFullscreenChange: (on) => details.fullscreen(on),
    onSelect: (n) => (n ? showDetails(n.id) : away()),
    onCenterChange: (id) => { centre = id; describePage(); },
  });
  centre = graph.centerId;                              // a possible heir cannot be in the middle uninvited
  if (!details.filled) showDetails(centre);
}

function showDetails(id) {
  const x = all.get(id), row = (to, right) => `<li><button type="button" class="row" data-go="${to}"><b>${esc(nameOf(to))}</b><span>${right}</span></button></li>`;
  const block = (head, rows) => (rows.length ? `<h3>${head}</h3><ul>${rows.join('')}</ul>` : '');
  const held = shares.filter(([o]) => o === id), by = shares.filter(([, p]) => p === id), heir = heirs.find((h) => h.id === id);
  const size = (s) => `${s} · ${percent(s)}`;
  about = id;
  const kind = x.number ? `${x.place} · ${area(x)}` : heir ? t().lead : x.type ? `${t()[x.type]}${x.late ? `, ${t().late}` : ''}` : t().bank;
  details.filled = true;
  details.show(`<h2>${esc(t().title(x))}</h2><p class="meta">${esc(kind)}</p>
    ${graph && id !== graph.centerId ? `<button type="button" class="act" data-centre="${id}">${esc(t().centre(nameOf(id)))}</button>` : ''}
    ${block(by.length > 1 ? t().coowners : t().owner, by.map(([o, , s]) => row(o, size(s))))}
    ${block(t().holds, held.map(([, p, s]) => row(p, size(s))))}
    ${block(t().burdens, charges.filter((c) => c[1] === id || c[0] === id).map(([b, p, sum]) => row(b === id ? p : b, euros(sum))))}
    ${showHeirs ? block(t().leads, heirs.filter((h) => h.of === id).map((h) => row(h.id, ''))) : ''}
    ${heir ? block(t().owner, [row(heir.of, '')]) : ''}`,
  !!graph?.selectedNode);
  if (graph?.selectedNode) graph.reveal(id, details.inset());
}

function describePage() {
  const c = all.get(centre), l = t();
  document.documentElement.lang = lang;
  $('#who').textContent = l.title(c);
  $('#made').textContent = $('#graph').dataset.made = l.made;
  $('#sub').textContent = l.sub;
  $('#centre').innerHTML = [[l.parcel, parcels], [l.owner, owners], [l.bank, banks], ...(showHeirs ? [[l.leads, heirs]] : [])].map(([head, list]) => `<optgroup label="${head}">${list.map((x) =>
    `<option value="${x.id}"${x.id === centre ? ' selected' : ''}>${esc(l.title(x))}</option>`).join('')}</optgroup>`).join('');
  const label = (el, text) => { el.setAttribute('aria-label', text); el.title = text; };
  label($('#centre'), l.pick); label($('#scheme'), l.dark); label($('#panel'), l.details);
  $('#view [data-view=graph]').textContent = l.graph;
  $('#view [data-view=list]').textContent = l.list;
  $('#list').innerHTML = lists(c, l);
}

/** What the graph shows around the one in the middle, in rows: shares, charges, and possible heirs if they are asked for. */
function lists(c, l) {
  const parcel = !!c.number, name = (id) => esc(nameOf(id)), rest = (list, i) => list.map((x) => `${name(x[i])} (${x[2]})`).join(', ');
  const leads = showHeirs ? heirs.filter((h) => [h.id, h.of].includes(centre) || shares.some(([o, p]) => o === h.of && p === centre)) : [];
  return [
    [l.title(c), parcel ? [l.owner, l.share, '%', l.also] : [l.parcel, l.share, '%', l.coowners], shares.filter((x) => x[parcel ? 1 : 0] === centre).map(([o, p, s]) => (parcel
      ? [name(o), s, percent(s), rest(shares.filter((x) => x[0] === o && x[1] !== p), 1)] : [name(p), s, percent(s), rest(shares.filter((x) => x[1] === p && x[0] !== o), 0)]))],
    [parcel ? l.burdens : l.title(c), [parcel ? l.bank : l.parcel, l.charge], charges.filter((x) => x[parcel ? 1 : 0] === centre).map(([b, p, sum]) => [name(parcel ? b : p), euros(sum)])],
    [l.leads, [l.person, l.owner, l.note], leads.map((h) => [name(h.id), name(h.of), l.lead])],
  ].filter(([, , rows]) => rows.length).map(([head, cols, rows]) => table(esc(head), cols, rows)).join('');
}

function paintLegend() {
  const c = graph?.theme.typeColors;
  if (!c) return;
  $('#legend').innerHTML = `${Object.entries(t().legend).map(([k, label]) => `<span style="--c:${c[k]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>${label}</span>`).join('')}
    <label><input type="checkbox" id="heirs"${showHeirs ? ' checked' : ''}><i class="dashed"></i>${t().heirs}</label>`;
}

/** Nothing is chosen: the picture, which had made room for the details, goes back. */
function away() { details.hide(); graph.reveal(null); }
function centreOn(id) { graph.selectNode(null); details.hide(); graph.setCenter(id); }
/** Go to someone or something: where it is shown, or with it in the middle. */
function go(id) {
  if (graph.getScene().nodes.some((n) => n.id === id)) { graph.selectNode(id); showDetails(id); } else centreOn(id);
}

function start() {
  details = detailsPanel($('#panel'), { graph: () => graph, closeLabel: t().close, onClose: () => { graph.selectNode(null); away(); } });
  build();
  describePage();
  paintLegend();
}

$('#panel').addEventListener('click', (e) => {
  const b = e.target.closest('[data-go],[data-centre]');
  if (b?.dataset.go) go(b.dataset.go); else if (b) centreOn(b.dataset.centre);
});
$('#centre').onchange = (e) => centreOn(e.target.value);
$('#legend').onchange = (e) => {
  showHeirs = e.target.checked;
  graph.setLayout('ownership', { showHeirs });
  const gone = !showHeirs && heirs.some((h) => h.id === about);
  if (gone) details.hide();                             // the panel must not go on showing them either
  if (showHeirs) graph.reveal(heirs.map((h) => h.id));
  showDetails(gone ? centre : about);
  describePage();
};
tabs($('#view'), view, (v) => { view = v; $('#list').hidden = v !== 'list'; });
tabs($('#lang'), lang, (v) => { lang = v; start(); });
schemeSwitch($('#scheme'), (mode) => { graph.setColorScheme(mode); paintLegend(); });
$('#list').hidden = view !== 'list';
start();
// Back on this page, Chrome may fill in what was chosen before, while the picture starts afresh: the controls say what is shown.
addEventListener('pageshow', () => { $('#centre').value = centre; $('#heirs').checked = showHeirs; });
