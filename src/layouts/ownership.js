// Ownership view: one parcel (or one owner) in the middle, who holds it and
// how much, what is charged on it, and what else those owners hold.

const HOLDS  = new Set(['owns', 'owner', 'owner_of', 'holds', 'holder', 'co_owner', 'shareholder', 'share']);
const CHARGE = new Set(['lien', 'charge', 'mortgage', 'hipoteka', 'easement', 'encumbrance', 'pledge']);
const HEIR   = new Set(['heir', 'heir_of', 'possible_heir']);

/** 'holds' | 'charge' | 'heir' | null, from an edge's type or family. */
export function tieOf(edge) {
  for (const key of [edge.type, edge.family]) {
    const k = key == null ? '' : String(key).toLowerCase();
    if (HOLDS.has(k)) return 'holds';
    if (CHARGE.has(k)) return 'charge';
    if (HEIR.has(k)) return 'heir';
  }
  return null;
}

/**
 * Size of a share, 0..1: `edge.share`, else a label that is a plain fraction.
 * Anything else ("1/2 of 3/8", "joint") gives null: no size is guessed.
 */
export function shareOf(edge) {
  if (edge == null) return null;
  if (Number.isFinite(edge.share)) return edge.share >= 0 && edge.share <= 1 ? edge.share : null;
  const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(String(edge.label ?? ''));
  return m && +m[2] > 0 && +m[1] <= +m[2] ? +m[1] / +m[2] : null;
}

/** Entries of one kind add up; owning and, say, possessing the same thing do not. */
const alike = (edges) => edges.filter(e => e.type === edges[0].type);

/** Size of all the shares one owner has in the same thing; null when one of them is unknown or they make more than the whole. */
function sizeOf(edges) {
  let sum = 0;
  for (const e of alike(edges)) { const v = shareOf(e); if (v == null) return null; sum += v; }
  return sum <= 1 + 1e-9 ? Math.min(1, sum) : null;
}

const plainPercent = (v) => `${Math.round(v * 1000) / 10} %`;

/**
 * The shares one owner has in the same thing, as recorded ("1/4 + 1/8"), and
 * their size where it is known. `all` is false when links of another type are left out.
 * @param {object[]} edges  at least one
 */
export function shareText(edges, percent = plainPercent) {
  const list = alike(edges);
  const text = list.map((e) => String(e.label ?? '').trim() || (shareOf(e) == null ? '' : percent(shareOf(e)))).filter(Boolean).join(' + ');
  return { text, size: sizeOf(edges), all: list.length === edges.length };
}

const off = (e, opts) => !opts.showSuppressed && (e.status === 'suppressed' || e.status === 'excluded');

/** Everybody who can be reached from `start` over `links`, passing only those who are `open`. */
function reach(start, links, open = () => true) {
  const seen = new Set(start), queue = [...seen];
  while (queue.length) for (const id of links.get(queue.pop()) ?? []) if (!seen.has(id) && open(id)) { seen.add(id); queue.push(id); }
  return seen;
}

/**
 * The graph without possible heirs: no heir link, no heir, and nobody who is
 * only known through one. An heir is a lead, not a fact of the register, so
 * every layout leaves them out until `showHeirs` asks for them.
 *
 * An heir stays when they are on record themselves, that is, when they hold or
 * lend something. Being married to an owner or related to another heir is not
 * enough. Data without any holding, such as a family tree, has no register:
 * there an heir stays who is also linked to the person they may inherit from.
 * @param {{nodes:object[], edges:object[], groups?:object[]}} graph
 * @param {{tieOf?:Function, showSuppressed?:boolean}} [opts]
 * @returns {{graph:object, omit:Set<string>, withheld:Set<string>}}  ids of the links and of the people left out
 */
export function withoutHeirs(graph, opts = {}) {
  const tie = opts.tieOf ?? tieOf, leads = graph.edges.filter(e => tie(e) === 'heir');
  const omit = new Set(leads.map(e => e.id)), withheld = new Set();
  if (!leads.length) return { graph, omit, withheld };
  const ids = new Set(graph.nodes.map(n => n.id)), near = new Map(), led = new Map(), held = new Set(), heirs = new Set(leads.map(e => e.from));
  const join = (m, { from: a, to: b }) => { for (const [x, y] of [[a, b], [b, a]]) { const l = m.get(x); if (l) l.push(y); else m.set(x, [y]); } };
  for (const e of graph.edges) {
    if (e.from === e.to || !ids.has(e.from) || !ids.has(e.to)) continue;
    if (omit.has(e.id)) join(led, e);
    else if (!off(e, opts)) { join(near, e); if (tie(e)) held.add(e.from).add(e.to); }
  }
  const record = held.size ? held : reach(leads.map(e => e.to).filter(id => !heirs.has(id)), near);
  const chain = reach(record, led);                          // heirs, their heirs, and so on, whichever way the links are written
  for (const id of chain) if (!record.has(id)) withheld.add(id);
  for (const id of heirs) if (!chain.has(id)) withheld.add(id);
  const firm = reach([...record, ...leads.map(e => e.to).filter(id => !withheld.has(id))], near, (id) => !withheld.has(id));
  for (const id of reach(withheld, near, (x) => !firm.has(x))) withheld.add(id);
  for (const e of graph.edges) if (withheld.has(e.from) || withheld.has(e.to)) omit.add(e.id);
  const groups = (graph.groups ?? []).map(g => ({ g, members: (g.members ?? []).filter(id => !withheld.has(id)) }))
    .filter(({ g, members }) => members.length || !g.members?.length)
    .map(({ g, members }) => (members.length === (g.members ?? []).length ? g : { ...g, members }));
  return { graph: { ...graph, nodes: graph.nodes.filter(n => !withheld.has(n.id)), edges: graph.edges.filter(e => !omit.has(e.id)), groups }, omit, withheld };
}

/** Whom to put in the middle when nobody was named: the first with a share or a charge, else the first. */
export function firstCentre(graph, opts = {}) {
  const tie = opts.tieOf ?? tieOf, tied = new Set();
  for (const e of graph.edges) if (e.from !== e.to && !off(e, opts) && ['holds', 'charge'].includes(tie(e))) tied.add(e.from).add(e.to);
  return (graph.nodes.find(n => tied.has(n.id)) ?? graph.nodes[0])?.id ?? null;
}

/**
 * Wide view: owners in columns left and right of the middle, their other
 * holdings further out. Card sizes run from roomy (0) to tight (1), so every
 * window width gets the largest cards that fit.
 */
const ROOMY = { hero: [256, 92], own: [226, 62], out: [196, 48], charge: [226, 52], gapA: 64, gapB: 44, v: 12, vo: 8 };
const TIGHT = { hero: [208, 84], own: [196, 58], out: [172, 46], charge: [208, 50], gapA: 28, gapB: 36, v: 10, vo: 6 };
const COLUMNS = [0, 0.25, 0.5, 0.75, 1];
/** The "+N" beside or below an owner. */
const TOGGLE = { w: 32, h: 20, gap: 6, below: 14 };
const between = (a, b, t) => (Array.isArray(a) ? a.map((x, i) => between(x, b[i], t)) : Math.round(a + (b - a) * t));
const columns = (t) => Object.fromEntries(Object.keys(ROOMY).map(k => [k, between(ROOMY[k], TIGHT[k], t)]));

const ORDER = ['heir', 'holds', 'charge'];
const ROLE = { heir: 'heir', holds: 'owner', charge: 'charge' };

/** What hangs on the middle, and what hangs on that. */
function read(graph, opts, center) {
  const at = new Map(graph.nodes.map((n, i) => [n.id, i]));
  const tie = opts.tieOf ?? tieOf;
  const ties = new Map(graph.nodes.map(n => [n.id, []]));
  const charged = new Set();
  for (const e of graph.edges) {
    if (e.from === e.to || !at.has(e.from) || !at.has(e.to) || off(e, opts)) continue;
    const kind = tie(e);
    ties.get(e.from).push({ id: e.to, e, kind });
    ties.get(e.to).push({ id: e.from, e, kind });
    if (kind === 'charge') charged.add(e.from).add(e.to);
  }
  // One entry per neighbour; several links to the same one (two shares, two mortgages) stay together in `all`.
  const once = (list) => {
    const seen = new Map();
    for (const t of list) {
      const had = seen.get(t.id);
      if (!had) seen.set(t.id, { ...t, all: [t.e] }); else if (had.kind === t.kind) had.all.push(t.e);
    }
    return [...seen.values()];
  };
  const size = (t) => (t.kind === 'holds' ? sizeOf(t.all) ?? -1 : -1);
  const sorted = (list) => once(list.slice().sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || size(b) - size(a) || at.get(a.id) - at.get(b.id));
  const mine = ties.get(center);
  let main = sorted(mine.filter(t => t.kind === 'heir' || t.kind === 'holds')), charges = once(mine.filter(t => t.kind === 'charge'));
  if (!main.length) {
    // Nobody is on record as an owner. A charge on the middle is still a charge;
    // beside it stands whatever else is linked, such as what a bank has charges on.
    charges = once(mine.filter(t => t.kind === 'charge' && t.e.to === center));
    main = once(mine.filter(t => !charges.some(c => c.id === t.id)));
  }
  const inner = new Set([center, ...main.map(t => t.id), ...charges.map(t => t.id)]);
  // Second ring: possible heirs (when asked for) and what else each owner holds.
  const outer = new Map(main.map(m => [m.id, sorted(ties.get(m.id).filter(t => !inner.has(t.id) && t.kind))]));
  return { main, charges, outer, charged };
}

/** Owners who share another holding stay together, so its lines are short. */
function clusters(main, outer) {
  const group = new Map(main.map((m, i) => [m.id, i]));
  const root = (i) => { while (group.get(main[i].id) !== i) i = group.get(main[i].id); return i; };
  const first = new Map();
  main.forEach((m, i) => { for (const t of outer.get(m.id)) { if (first.has(t.id)) group.set(main[Math.max(root(i), root(first.get(t.id)))].id, Math.min(root(i), root(first.get(t.id)))); else first.set(t.id, i); } });
  const out = new Map();
  main.forEach((m, i) => { const r = root(i); if (!out.has(r)) out.set(r, []); out.get(r).push(m); });
  return [...out.values()];
}

function arrange(data, o) {
  const { center, form, open, opened, limit, W, keep } = o;
  const side = new Map();                                    // owner → -1 (left) or 1; `keep` holds those of the first arrangement
  const pos = new Map(), cards = new Map(), routes = new Map(), toggles = [], again = [];
  const S = form === 'stack' ? null : columns(form);
  const main = data.main.slice(0, limit), rest = data.main.slice(limit);
  // Folded holdings wait behind a "+N" outside each owner; where the window is too narrow for that, below the card.
  const below = !!S && !open && W - 18 < 0.94 * (S.hero[0] + 2 * (S.gapA + S.own[0] + TOGGLE.gap + TOGGLE.w));
  const some = S ? 3 : 2;                                    // holdings shown per owner before "+N"
  const first = new Map();                                   // holding → column its card is in
  const size = (n, h, gap) => (n ? n * h + (n - 1) * gap : 0);
  const count = (m) => {
    const all = data.outer.get(m.id), heirs = all.filter(t => t.kind === 'heir').length;      // asked for, so never behind a "+N"
    const start = open ? Math.min(all.length, Math.max(some, heirs)) : heirs, wish = opened.get(`holdings:${m.id}`);
    return wish ? all.length : wish === false && start === all.length ? heirs : start;        // closing leads back to the start
  };
  /** Links between the same two cards run along one line. */
  const along = (t, route) => t.all.forEach((e, i) => routes.set(e.id, i ? { ...route, twin: true } : route));

  /**
   * What is drawn with an owner in column `col`. A holding shared with an
   * owner before is linked when it stands in the same column; otherwise it is
   * listed again, which is easier to follow than a line across the picture.
   */
  const holdingsOf = (m, col) => {
    const all = data.outer.get(m.id), n = count(m), list = [];
    for (const t of all.slice(0, n)) {
      if (!first.has(t.id)) { first.set(t.id, col); list.push({ id: t.id, t }); }
      else if (!S || first.get(t.id) !== col) { const id = `also:${m.id}:${t.id}`; list.push({ id, t, also: true }); again.push({ id, t, by: m.id }); }
    }
    toggles.push({ id: `holdings:${m.id}`, of: m.id, col, all, n, opened: opened.get(`holdings:${m.id}`) === true });
    return list;
  };
  const put = (id, x, y, w, h, variant, role, t) => {
    pos.set(id, { x, y });
    cards.set(id, { variant, role, w, h, edge: t?.e.id, links: t?.all, tie: t && (t.kind ?? 'link'), main: id === center });
  };
  const putHolding = (x, y, w, h, variant, it) => {
    put(it.id, x, y, w, h, it.t.kind === 'charge' && S ? 'charge' : variant, it.also ? 'also' : it.t.kind, it.t);
    if (it.t.kind === 'holds' && data.charged.has(it.t.id)) cards.get(it.id).charged = true;
  };
  // An owner may also have a charge here (a right to live there, say): it is listed with the other charges.
  const charges = data.charges.map((t) => {
    if (!data.main.some(m => m.id === t.id)) return { id: t.id, t };
    const id = `also:${center}:${t.id}`;
    again.push({ id, t, by: center });
    return { id, t };
  });
  const spots = new Map();                                   // where an owner's toggle goes

  if (S) {
    const [hw, hh] = S.hero, [ow, oh] = S.own, [tw, th] = S.out, [cw, ch] = S.charge;
    put(center, 0, 0, hw, hh, 'hero', 'hero');
    const sides = [{ s: -1, h: 0, list: [] }, { s: 1, h: 0, list: [] }];
    const under = (m, n) => (below && !n && data.outer.get(m.id).length ? TOGGLE.below : 0);
    const tall = (m, n) => Math.max(oh, size(n, th, S.vo)) + under(m, n);
    for (const c of clusters(main, data.outer)) {
      // Heirs who hold everything together may be the whole list: use both sides all the same.
      const half = Math.ceil(c.length / 2), parts = c.length > Math.max(3, main.length * 0.6) ? [c.slice(0, half), c.slice(half)] : [c];
      for (const part of parts) {
        const d = keep?.has(part[0].id) ? sides[keep.get(part[0].id) < 0 ? 0 : 1] : main.length === part.length ? sides[1] : sides[0].h <= sides[1].h ? sides[0] : sides[1];
        for (const m of part) { d.list.push(m); side.set(m.id, d.s); d.h += tall(m, count(m)) + S.v; }
      }
    }
    for (const d of sides) {
      d.rows = d.list.map((m) => { const list = holdingsOf(m, d.s); return { m, list, h: tall(m, list.length) }; });
      d.h = d.rows.reduce((h, r) => h + r.h + S.v, 0);
    }
    // the stub for further owners closes the shorter column
    const tail = rest.length ? (sides[0].h <= sides[1].h ? sides[0] : sides[1]) : null;
    for (const d of sides) {
      let y = -(d.h - S.v + (d === tail ? 34 + S.v : 0)) / 2;
      const x = d.s * (hw / 2 + S.gapA + ow / 2), xo = d.s * (hw / 2 + S.gapA + ow + S.gapB + tw / 2);
      for (const { m, list, h } of d.rows) {
        const lower = under(m, list.length), cy = y + (h - lower) / 2;
        put(m.id, x, cy, ow, oh, 'side', ROLE[m.kind] ?? 'link', m);
        along(m, { t: 'elbow', a: center, b: m.id, axis: 'x', at: 0.5 });
        let yo = cy - size(list.length, th, S.vo) / 2 + th / 2;
        for (const it of list) {
          putHolding(xo, yo, tw, th, 'row', it);
          along(it.t, { t: 'elbow', a: m.id, b: it.id, axis: 'x', at: 0.5 });
          yo += th + S.vo;
        }
        // on the line to the holdings when they are open, else where they would start
        spots.set(m.id, lower ? { x: x + d.s * (ow / 2 - 26), y: cy + oh / 2 + 11, inline: true }
          : { x: x + d.s * (ow / 2 + (list.length ? S.gapB / 2 : TOGGLE.gap + TOGGLE.w / 2)), y: cy, inline: list.length > 0 });
        y += h + S.v;
      }
      if (d === tail) { pos.set('more:holds', { x, y: y + 17 }); routes.set('stub:more', { t: 'elbow', a: center, b: 'more:holds', axis: 'x', at: 0.5 }); }
    }
    let cy = hh / 2 + 34 + ch / 2;
    for (const c of charges) {
      put(c.id, 0, cy, cw, ch, 'charge', 'charge', c.t);
      along(c.t, { t: 'spine', a: center, b: c.id });
      cy += ch + 10;
    }
  } else {
    // Portrait: the parcel on top, owners in two columns along one line down the middle.
    const gutter = 28, cw = Math.max(118, Math.min(240, (W - 20 - gutter) / 2)), oh = 66, ih = 36, gap = 12, vi = 6;
    const full = 2 * cw + gutter, hw = Math.min(full, 320), hh = 84;
    put(center, 0, 0, hw, hh, 'hero', 'hero');
    const pair = charges.length > 1 && full >= 330;
    charges.forEach((c, i) => {
      const row = pair ? Math.floor(i / 2) : i, w = pair ? (full - 10) / 2 : Math.min(full, 280);
      const x = pair && !(i % 2 === 0 && i === charges.length - 1) ? (i % 2 ? 1 : -1) * (w + 10) / 2 : 0;
      put(c.id, x, -(hh / 2 + 24 + 24 + row * 58), w, 48, 'charge', 'charge', c.t);
      along(c.t, x ? { t: 'elbow', a: center, b: c.id, axis: 'y', at: 0.5 } : { t: 'spine', a: center, b: c.id });
    });
    const cols = [{ s: -1, y: hh / 2 + 22 }, { s: 1, y: hh / 2 + 22 }];
    for (const m of main) {
      const c = cols[keep?.has(m.id) ? (keep.get(m.id) < 0 ? 0 : 1) : cols[0].y <= cols[1].y ? 0 : 1], x = c.s * (gutter + cw) / 2;
      side.set(m.id, c.s);
      put(m.id, x, c.y + oh / 2, cw, oh, cw >= 200 ? 'side' : 'narrow', ROLE[m.kind] ?? 'link', m);
      along(m, { t: 'spine', a: center, b: m.id });
      c.y += oh;
      const list = holdingsOf(m, c.s);
      for (const it of list) {
        c.y += vi;
        putHolding(x + 9, c.y + ih / 2, cw - 18, ih, 'line', it);
        along(it.t, { t: 'spine', a: m.id, b: it.id, ox: -cw / 2 + 8 });
        c.y += ih;
      }
      if (data.outer.get(m.id).length > list.length || opened.get(`holdings:${m.id}`)) {
        spots.set(m.id, { x: x - cw / 2 + 24, y: c.y + 11, inline: true });
        c.y += 12;
      }
      c.y += gap;
    }
    if (rest.length) {
      const c = cols[0].y <= cols[1].y ? cols[0] : cols[1];
      pos.set('more:holds', { x: c.s * (gutter + cw) / 2, y: c.y + 17 });
      routes.set('stub:more', { t: 'spine', a: center, b: 'more:holds' });
      c.y += 34;
    }
  }
  for (const t of toggles) t.hidden = t.all.slice(t.n).map(x => x.id).filter(id => !S || first.get(id) !== t.col);
  return { pos, cards, routes, toggles, spots, again, first, rest, side };
}

/** Size of a drawing relative to the window: 1 = fills it, less = it has to be scaled down. */
function fitOf(r, W, H) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [id, p] of r.pos) {
    const c = r.cards.get(id) ?? { w: 60, h: 34 };
    b[0] = Math.min(b[0], p.x - c.w / 2); b[1] = Math.min(b[1], p.y - c.h / 2);
    b[2] = Math.max(b[2], p.x + c.w / 2); b[3] = Math.max(b[3], p.y + c.h / 2);
  }
  for (const t of r.toggles) {
    const p = t.hidden.length ? r.spots.get(t.of) : null;
    if (p) { b[0] = Math.min(b[0], p.x - TOGGLE.w / 2); b[2] = Math.max(b[2], p.x + TOGGLE.w / 2); b[3] = Math.max(b[3], p.y + TOGGLE.h / 2); }
  }
  return Math.min((W - 18) / (b[2] - b[0]), (H - 18) / (b[3] - b[1]));
}

/**
 * @param {{nodes:object[], edges:object[]}} graph
 * @param {{W:number, H:number, centerId:string, form?:'auto'|'columns'|'stack', holdings?:'auto'|boolean,
 *   showHeirs?:boolean, maxOwners?:number, opened?:Map<string,boolean>, sectorExtra?:object, tieOf?:Function,
 *   showSuppressed?:boolean}} opts  `opened`: what the reader did with a toggle, by its id
 * @returns {Map<string,{x:number,y:number}>} plus `cards`, `routes`, `links`, `stubs`, `collapsed`,
 *   `quiet` (links outside the structure, drawn when one of their ends is in hand) and
 *   `omit` (possible-heir links, unless `showHeirs`)
 */
export function ownership(input, opts) {
  const { W, H } = opts;
  const out = new Map();
  Object.assign(out, { cards: new Map(), routes: new Map(), links: [], stubs: [], collapsed: new Map(), quiet: new Set(), omit: new Set(), nav: 'spatial' });
  // Possible heirs are not a fact about the register: unless asked for, neither
  // they nor their links are drawn, counted, read out or exported, and none of
  // them can be the centre.
  let graph = input;
  if (!opts.showHeirs) {
    const known = withoutHeirs(input, opts);
    graph = known.graph;
    out.omit = known.omit;
    for (const id of known.withheld) out.collapsed.set(id, null);
  }
  if (!graph.nodes.length) return out;
  const center = graph.nodes.some(n => n.id === opts.centerId) ? opts.centerId : firstCentre(graph, opts);
  const data = read(graph, opts, center);
  const opened = opts.opened ?? new Map();
  const limit = (opts.maxOwners ?? 12) + (opts.sectorExtra?.holds ?? 0);

  // Try the roomiest view first and take the first one that is readable whole.
  // Opened branches do not count: opening one must not rearrange the rest.
  const forms = opts.form === 'columns' ? COLUMNS : opts.form === 'stack' || W < 560 ? ['stack'] : W < H ? [0, 0.5, 'stack', 1] : [...COLUMNS, 'stack'];
  const opens = opts.holdings === true ? [true] : opts.holdings === false ? [false] : [true, false];
  const tried = [];
  search: for (const open of opens) for (const form of forms) {
    const r = arrange(data, { center, form, open, opened: new Map(), limit, W }), fit = fitOf(r, W, H);
    tried.push({ r, fit, form, open });
    if (fit >= 0.94) break search;
  }
  // Else the roomiest that still shows everything a little smaller, else the one that comes closest;
  // holdings are only folded away for a clear gain.
  const best = tried.find(t => t.fit >= 0.94) ?? tried.find(t => t.fit >= 0.9)
    ?? tried.reduce((a, b) => (b.fit > a.fit * (a.open && !b.open ? 1.08 : 1.02) ? b : a));
  const { form, open } = best, r = opened.size ? arrange(data, { center, form, open, opened, limit, W, keep: best.r.side }) : best.r;

  for (const [id, p] of r.pos) out.set(id, { x: W / 2 + p.x, y: H / 2 + p.y });
  for (const [id, c] of r.cards) out.cards.set(id, c);
  for (const [id, route] of r.routes) if (id !== 'stub:more') out.routes.set(id, route);

  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  for (const { id, t, by } of r.again) {
    const n = byId.get(t.id);
    out.cards.get(id).face = n;
    out.stubs.push({ id, type: 'stub', toggle: 'also', of: t.id, by, open: false, count: 1, members: [], label: String(n.label ?? n.id),
      share: t.kind === 'holds' ? shareText(t.all).text : t.all.map(e => e.label).filter(Boolean).join(', ') });
  }
  if (r.rest.length) {
    const n = r.rest.length;
    out.stubs.push({ id: 'more:holds', type: 'stub', family: 'holds', count: n, members: r.rest.map(m => m.id), label: `+${n}`, w: 56, h: 34 });
    out.links.push({ id: 'link:more:holds', from: center, to: 'more:holds', route: r.routes.get('stub:more'), stem: true });
    for (const m of r.rest) out.collapsed.set(m.id, 'more:holds');
  }
  for (const { id, of, hidden, opened: wide } of r.toggles) {
    if (!hidden.length && !wide) continue;
    const spot = r.spots.get(of);
    for (const x of hidden) if (!r.pos.has(x) && !out.collapsed.has(x)) out.collapsed.set(x, id);
    out.set(id, { x: W / 2 + spot.x, y: H / 2 + spot.y });
    out.stubs.push({ id, type: 'stub', toggle: 'holdings', of, open: !hidden.length, count: hidden.length, members: hidden,
      label: hidden.length ? `+${hidden.length}` : '−', w: TOGGLE.w, h: TOGGLE.h });
    if (!spot.inline) out.links.push({ id: `link:${id}`, from: of, to: id, route: { t: 'elbow', a: of, b: id, axis: 'x' }, stem: true });
  }

  // Everything else between two shown cards: a holding in the owner's own
  // column gets its line, the rest a curve that shows on demand.
  const tie = opts.tieOf ?? tieOf, colOf = (id) => Math.sign(r.pos.get(id)?.x ?? 0);
  for (const e of graph.edges) {
    if (out.routes.has(e.id) || out.omit.has(e.id) || !r.cards.has(e.from) || !r.cards.has(e.to)) continue;
    const outer = r.first.has(e.to) ? e.to : r.first.has(e.from) ? e.from : null, owner = outer === e.to ? e.from : e.to;
    if (outer && form !== 'stack' && tie(e) === 'holds' && r.cards.get(owner).role === 'owner' && r.first.get(outer) === colOf(owner)) {
      out.routes.set(e.id, { t: 'elbow', a: owner, b: outer, axis: 'x', at: 0.5 });
    } else { out.routes.set(e.id, { t: 'arc', a: e.from, b: e.to, arrow: !!e.directed && !tie(e) }); out.quiet.add(e.id); }
  }
  for (const id of byId.keys()) if (!r.pos.has(id) && !out.collapsed.has(id)) out.collapsed.set(id, null);
  out.variant = form === 'stack' ? 'stack' : 'columns';
  out.flow = form === 'stack' ? 'y' : 'x';
  out.focus = center;
  return out;
}
