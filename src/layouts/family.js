import { kinship } from './kinship.js';

/** Card sizes and spacing. `tall` cards are narrow, so four grandparents fit side by side on a phone. */
export const TREE_CARDS = {
  full:    { w: 208, h: 64, gap: 16, couple: 14, branch: 34, row: 60 },
  compact: { w: 148, h: 58, gap: 12, couple: 10, branch: 26, row: 52 },
  tall:    { w: 86,  h: 84, gap: 8,  couple: 6,  branch: 16, row: 46 },
};

/** Cards with their extent per generation, so whole branches pack without touching. */
class Block {
  constructor() { this.items = []; this.l = new Map(); this.r = new Map(); }
  put(id, x, gen, hw) {
    this.items.push({ id, x, gen });
    this.l.set(gen, Math.min(this.l.get(gen) ?? Infinity, x - hw));
    this.r.set(gen, Math.max(this.r.get(gen) ?? -Infinity, x + hw));
  }
  absorb(b, dx) {
    for (const i of b.items) this.items.push({ id: i.id, x: i.x + dx, gen: i.gen });
    for (const [g, v] of b.l) this.l.set(g, Math.min(this.l.get(g) ?? Infinity, v + dx));
    for (const [g, v] of b.r) this.r.set(g, Math.max(this.r.get(g) ?? -Infinity, v + dx));
  }
  /** Shift that puts `b` just right (or left) of this block in every generation they share. */
  rightOf(b, gap) {
    let d = -Infinity;
    for (const [g, l] of b.l) if (this.r.has(g)) d = Math.max(d, this.r.get(g) + gap - l);
    return d === -Infinity ? 0 : d;
  }
  leftOf(b, gap) {
    let d = Infinity;
    for (const [g, r] of b.r) if (this.l.has(g)) d = Math.min(d, this.l.get(g) - gap - r);
    return d === Infinity ? 0 : d;
  }
}

/**
 * Place everyone who is shown, for one card size.
 *
 * The main person stands at 0. Their descendants hang below, each couple
 * centred over its children. Their ancestors stack above, father's side left
 * and mother's side right, partners always next to each other. Whoever is left
 * out is counted on a toggle.
 */
function arrange(kin, o) {
  const { m, center, up, down, opened } = o;
  const hw = m.w / 2, step = m.w + m.couple;
  const taken = new Set();
  const unions = [];
  const toggles = [];
  const above = new Map();           // person → the union of their parents
  const outside = [];                // branches that hang beside the finished trunk

  const free = (ids) => ids.filter(id => id != null && !taken.has(id));
  const isOpen = (id, byDefault) => opened.get(id) ?? byDefault;      // what the reader did, else how the tree starts
  const toggle = (kind, of, hidden, open, extra) => {
    const id = `${kind}:${of}`;
    if (!open && hidden.length) toggles.push({ id, kind, of, members: hidden, open: false, ...extra });
    else if (open && opened.get(id)) toggles.push({ id, kind, of, members: [], open: true, ...extra });
  };
  const union = (ids, gen, over = {}) => {
    const u = { ids, mode: ids.length === 1 ? 'solo' : 'side', at: ids, depth: 0, gap: m.row, gen, kids: [], ...over };
    unions.push(u);
    return u;
  };

  /** A person at 0 with partners beside and children below. */
  function descend(id, gen, level, withPartner) {
    taken.add(id);
    const b = new Block();
    b.put(id, 0, gen, hw);
    const fams = kin.families(id);
    const open = isOpen(`family:${id}`, level > 0);
    const near = withPartner || open ? fams.filter(f => f.partner != null && !taken.has(f.partner)) : [];
    for (const f of near) taken.add(f.partner);
    toggle('family', id, open ? [] : free([...new Set(fams.flatMap(f => [f.partner, ...f.kids]))]), open);

    // One partner: husband left, wife right. Several: the person in the middle, first marriage on the left.
    const sides = [[], []];
    if (near.length === 1) sides[kin.sex(id) === 'F' && kin.sex(near[0].partner) === 'M' ? 0 : 1].push(near[0]);
    else near.forEach((f, i) => sides[i % 2].push(f));
    const groups = [[], []];
    sides.forEach((list, k) => list.forEach((f, i) => {
      const s = k ? 1 : -1;
      b.put(f.partner, s * (i + 1) * step, gen, hw);
      const u = union([id, f.partner], gen, i ? { mode: 'under', at: [list[i - 1].partner, f.partner], depth: i } : {});
      groups[k].push({ u, mx: s * (i + 0.5) * step, kids: f.kids });
    }));
    const alone = fams.filter(f => !near.includes(f)).flatMap(f => f.kids);
    const middle = open && free(alone).length ? [{ u: union([id], gen), mx: 0, kids: alone }] : [];
    if (!open) return b;

    let kids = null, sum = 0, n = 0;
    for (const g of [...groups[0].reverse(), ...middle, ...groups[1]]) {
      const xs = [];
      for (const k of g.kids) {
        if (taken.has(k)) continue;
        const c = descend(k, gen + 1, level - 1, true);
        const dx = kids ? kids.rightOf(c, xs.length ? m.gap : m.branch) : 0;
        (kids ??= new Block()).absorb(c, dx);
        xs.push(dx);
        g.u.kids.push(k);
      }
      if (xs.length) { sum += (xs[0] + xs[xs.length - 1]) / 2 - g.mx; n++; }
    }
    if (kids) b.absorb(kids, -sum / n);
    return b;
  }

  /** The parents of a person at 0 and everything above them. `side` is -1 for the father's half, 1 for the mother's. */
  function ascend(id, gen, level, side) {
    const ps = free(kin.parentsOf(id));
    const open = isOpen(`parents:${id}`, level > 0);
    toggle('parents', id, open ? [] : ps, open);
    if (!open || !ps.length) return null;
    for (const p of ps) taken.add(p);
    const b = new Block(), n = ps.length, row = gen - 1;
    ps.forEach((p, i) => b.put(p, (i - (n - 1) / 2) * step, row, hw));
    const u = union(ps, row, n > 2 ? { mode: 'under', at: [ps[0], ps[n - 1]] } : {});
    u.kids.push(id);
    above.set(id, u);

    let tops = null, drift = 0, cnt = 0;
    ps.forEach((p, i) => {
      const s = side || (n > 1 ? (i < n / 2 ? -1 : 1) : (kin.sex(p) === 'F' ? 1 : -1));
      const t = ascend(p, row, level - 1, s);
      if (t) {
        const want = (i - (n - 1) / 2) * step;
        const at = tops ? Math.max(want, tops.rightOf(t, m.branch)) : want;
        (tops ??= new Block()).absorb(t, at);
        drift += at - want; cnt++;
        // Aunts and uncles: beside their sibling, or outside the trunk once their own family is open.
        const sibs = free(kin.siblings(p));
        const shown = isOpen(`siblings:${p}`, false);
        toggle('siblings', p, shown ? [] : sibs, shown);
        if (shown) for (const q of sibs) {
          if (taken.has(q)) continue;
          const c = descend(q, row, 0, false);
          above.get(p).kids.push(q);
          if (c.l.size > 1 || c.items.length > 1) outside.push({ b: c, s, gen: row });
          else if (n > 1 ? i < n / 2 : s < 0) b.absorb(c, b.l.get(row) - m.gap - hw);
          else b.absorb(c, b.r.get(row) + m.gap + hw);
        }
      }
      // Other marriages of this parent (half-siblings); shown at once only for the main person's own parents.
      const others = kin.families(p).filter(f => !f.kids.includes(id) && !ps.includes(f.partner));
      const hidden = free([...new Set(others.flatMap(f => [f.partner, ...f.kids]))]);
      const wide = isOpen(`partners:${p}`, gen === 0 && o.siblings);
      toggle('partners', p, wide ? [] : hidden, wide, { s });
      if (wide) for (const f of others) outside.push({ marriage: f, of: p, s, gen: row });
    });
    if (tops) b.absorb(tops, -drift / cnt);
    return b;
  }

  const all = new Block();
  all.absorb(descend(center, 0, down, true), 0);
  const trunk = ascend(center, 0, up, 0);
  if (trunk) {
    all.absorb(trunk, 0);
    const sibs = free(kin.siblings(center));
    const shown = isOpen(`siblings:${center}`, o.siblings);
    toggle('siblings', center, shown ? [] : sibs, shown);
    if (shown) {
      const order = kin.eldestFirst([center, ...sibs]), at = order.indexOf(center);
      const beside = (id, side) => {
        if (taken.has(id)) return;
        const c = descend(id, 0, 0, false);
        all.absorb(c, all[side](c, m.gap));
        above.get(center).kids.push(id);
      };
      for (let i = at - 1; i >= 0; i--) beside(order[i], 'leftOf');
      for (let i = at + 1; i < order.length; i++) beside(order[i], 'rightOf');
    }
  }

  const hang = (b, s) => all.absorb(b, s < 0 ? all.leftOf(b, m.branch) : all.rightOf(b, m.branch));
  outside.sort((a, b) => b.gen - a.gen);
  for (const w of outside) {
    if (w.b) { hang(w.b, w.s); continue; }
    const { partner, kids } = w.marriage;
    const has = partner != null && !taken.has(partner);
    if (has) {
      taken.add(partner);
      const c = new Block();
      c.put(partner, 0, w.gen, hw);
      all.absorb(c, w.s < 0 ? all.l.get(w.gen) - m.couple - hw : all.r.get(w.gen) + m.couple + hw);
    }
    const mine = free(kids);
    if (!mine.length && !has) continue;
    const u = union(has ? [w.of, partner] : [w.of], w.gen);
    for (const k of w.s < 0 ? mine.reverse() : mine) {
      if (taken.has(k)) continue;
      const c = descend(k, w.gen + 1, 0, false);
      hang(c, w.s);
      u.kids.push(k);
    }
  }

  // Somebody counted behind a "+N" may have come into view through another branch since.
  for (const t of toggles) t.members = free(t.members);
  const list = toggles.filter(t => t.open || t.members.length);
  // Relatives of people who married in are one tap away: the toggle re-centres on that person.
  const counted = new Set(list.flatMap(t => t.members));
  for (const { id } of all.items) {
    const more = free([...new Set([...kin.parentsOf(id), ...kin.families(id).flatMap(f => [f.partner, ...f.kids])])]).filter(x => !counted.has(x));
    if (!more.length) continue;
    more.forEach(x => counted.add(x));
    list.push({ id: `centre:${id}`, kind: 'recentre', of: id, members: more, open: false });
  }
  return { block: all, unions, toggles: list, above, taken };
}

/** Give the horizontal lines of neighbouring families their own height where they would run into each other. */
function assignLanes(unions, at) {
  const rows = new Map();
  for (const u of unions) {
    if (!u.kids.length) continue;
    const x = u.mode === 'solo' ? at(u.ids[0]) : (at(u.at[0]) + at(u.at[u.at.length - 1])) / 2;
    const xs = u.kids.map(at);
    const it = { u, x, lo: Math.min(x, ...xs), hi: Math.max(x, ...xs), under: [], lane: 0 };
    if (!rows.has(u.gen)) rows.set(u.gen, []);
    rows.get(u.gen).push(it);
  }
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x);
    const group = row.map((_, i) => i);
    const root = (i) => { while (group[i] !== i) i = group[i]; return i; };
    for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) {
      const a = row[i], b = row[j];
      if (a.lo > b.hi + 6 || b.lo > a.hi + 6) continue;
      group[root(i)] = root(j);
      // `top` keeps the upper line: its drop must not cross the other one's line
      const top = (a.lo <= b.lo && a.hi >= b.hi) ? a : (b.lo <= a.lo && b.hi >= a.hi) ? b : a.hi > b.x - 4 ? b : a;
      top.under.push(top === a ? b : a);
    }
    for (let pass = 0; pass < row.length; pass++) {
      let moved = false;
      for (const t of row) for (const v of t.under) if (v.lane <= t.lane && t.lane < row.length) { v.lane = t.lane + 1; moved = true; }
      if (!moved) break;
    }
    const lanes = new Map();
    row.forEach((t, i) => lanes.set(root(i), Math.max(lanes.get(root(i)) ?? 1, t.lane + 1)));
    row.forEach((t, i) => { t.u.lane = t.lane; t.u.lanes = lanes.get(root(i)); });
  }
}

/**
 * Family tree around one person: generations in rows, partners side by side
 * (any number of marriages), ancestors above, descendants below, brothers and
 * sisters beside. Everyone else folds into "+N" toggles that open in place.
 *
 * Edges are read by type: `parent` (from = the parent), `child` (from = the
 * child) and `spouse` / `partner`; `kinOf(edge)` overrides that. Links that do
 * not fit the tree (a loop, a marriage between two people already placed) are
 * drawn as thin curves, so nobody is drawn twice and nothing is dropped.
 *
 * The returned Map also carries `cards`, `routes`, `links`, `stubs` (the
 * toggles), `collapsed` (who is hidden, and behind which toggle) and
 * `generation` (0 = the main person, negative = ancestors).
 *
 * @param {{nodes:object[], edges:object[]}} graph
 * @param {{W:number, H:number, centerId:string, up?:number, down?:number, siblings?:boolean,
 *   maxPeople?:number, cardSize?:'auto'|'full'|'compact'|'tall', opened?:Map<string,boolean>, kinOf?:Function,
 *   spacing?:object, showSuppressed?:boolean}} opts  `opened`: what the reader did with a toggle, by its id
 */
export function family(graph, opts) {
  const { W, H } = opts;
  const out = new Map();
  out.cards = new Map(); out.routes = new Map(); out.links = []; out.stubs = [];
  out.collapsed = new Map(); out.generation = new Map(); out.nav = 'spatial'; out.flow = 'y';
  if (!graph.nodes.length) return out;

  const kin = kinship(graph, opts);
  const center = kin.byId.has(opts.centerId) ? opts.centerId : graph.nodes[0].id;
  const phone = W < 560;
  const opened = opts.opened ?? new Map();
  const limit = opts.maxPeople ?? 80;
  const names = opts.cardSize && opts.cardSize !== 'auto' ? [opts.cardSize] : phone ? ['compact', 'tall'] : ['full', 'compact', 'tall'];
  // A phone in landscape has room for two rows, not three tall ones.
  const wanted = H < 460 && !phone && !opts.cardSize ? ['compact'] : names;

  // Size of the cards and number of generations are chosen for the tree as it
  // starts: opening a branch must not rearrange everything else.
  let best = null;
  const siblings = opts.siblings !== false;
  for (const name of wanted) {
    const m = { ...(TREE_CARDS[name] ?? TREE_CARDS.full), ...(opts.spacing ?? {}) };
    let up = opts.up ?? (phone ? 2 : 4), down = opts.down ?? (phone ? 2 : 3), r;
    for (;;) {
      r = arrange(kin, { m, center, up, down, opened: new Map(), siblings });
      if (r.taken.size <= limit || (up <= 1 && down <= 1)) break;
      // Too many people: fewer generations. How many are in each says how far to go at once.
      const count = new Map();
      for (const { gen } of r.block.items) count.set(gen, (count.get(gen) ?? 0) + 1);
      up = Math.min(up, Math.max(1, -Math.min(...count.keys()))); down = Math.min(down, Math.max(1, ...count.keys()));
      let left = r.taken.size;
      do {
        if (down >= up) left -= count.get(down--) ?? 0; else left -= count.get(-up--) ?? 0;
      } while (left > limit && (up > 1 || down > 1));
    }
    const xs = r.block.items.map(i => i.x), gs = r.block.items.map(i => i.gen);
    const w = Math.max(...xs) - Math.min(...xs) + m.w, h = (Math.max(...gs) - Math.min(...gs)) * (m.h + m.row) + m.h + 28;
    const fit = Math.min((W - 24) / w, (H - 24) / h);
    if (!best || fit > best.fit * 1.05) best = { r, m, name, fit, up, down };
    if (fit >= 0.92) break;
  }

  const { m, name } = best, r = opened.size ? arrange(kin, { m, center, up: best.up, down: best.down, opened, siblings }) : best.r;
  const pos = new Map(r.block.items.map(i => [i.id, i]));
  const at = (id) => pos.get(id).x;
  const rowH = m.h + m.row;
  const X = (x) => W / 2 + x, Y = (gen) => H / 2 + gen * rowH;

  // A couple with somebody standing between them is joined by a line below the cards.
  for (const u of r.unions) {
    if (u.mode !== 'side') continue;
    const [a, b] = [at(u.ids[0]), at(u.ids[1])].sort((p, q) => p - q);
    if (r.block.items.some(i => i.gen === u.gen && i.x > a + 1 && i.x < b - 1)) u.mode = 'under';
  }
  assignLanes(r.unions, at);

  for (const { id, x, gen } of r.block.items) {
    out.set(id, { x: X(x), y: Y(gen) });
    out.generation.set(id, gen);
    out.cards.set(id, { variant: name, role: 'kin', w: m.w, h: m.h, main: id === center });
  }

  // Edges: along the tree where they belong to a shown family, a curve otherwise.
  const couple = new Map(), drop = new Map();
  r.unions.forEach((u, i) => { u.no = i; });
  for (const u of r.unions) {
    for (let i = 1; i < u.ids.length; i++) couple.set(`${u.ids[i - 1]}\u0000${u.ids[i]}`, u);
    for (const k of u.kids) for (const p of u.ids) drop.set(`${p}\u0000${k}`, u);
  }
  const drawn = new Set();
  for (const e of kin.edges) {
    if (!pos.has(e.a) || !pos.has(e.b)) continue;
    if (e.kind === 'parent') {
      const u = drop.get(`${e.a}\u0000${e.b}`);
      out.routes.set(e.id, u ? { t: 'child', u, parent: e.a, child: e.b, twin: drawn.has(`${u.no}|${e.b}`) } : { t: 'arc', a: e.a, b: e.b, arrow: true });
      if (u) drawn.add(`${u.no}|${e.b}`);
    } else {
      const u = couple.get(`${e.a}\u0000${e.b}`) ?? couple.get(`${e.b}\u0000${e.a}`);
      out.routes.set(e.id, u ? { t: 'couple', u, a: e.a, b: e.b } : { t: 'arc', a: e.a, b: e.b });
    }
  }
  // Two parents without a recorded marriage still need a line between them.
  for (const u of r.unions) {
    for (let i = 1; i < u.ids.length; i++) {
      const [a, b] = [u.ids[i - 1], u.ids[i]];
      if (!kin.married(a, b)) out.links.push({ id: `link:${a}|${b}`, from: a, to: b, route: { t: 'couple', u, a, b }, implied: true });
    }
  }

  const TH = name === 'tall' ? 18 : 20;
  const mid = (u) => (u.mode === 'solo' ? at(u.ids[0]) : (at(u.at[0]) + at(u.at[u.at.length - 1])) / 2);
  const onRow = (u) => (u.gap * ((u.lane ?? 0) + 1)) / ((u.lanes ?? 1) + 1);
  const spots = r.toggles.map((t) => {
    const p = pos.get(t.of), n = t.members.length, over = t.kind === 'parents' || t.kind === 'recentre' || t.kind === 'siblings';
    let x = p.x, y = Y(p.gen), route;
    const mine = r.unions.filter(u => u.ids[0] === t.of && u.gen === p.gen && u.ids.length === 2);
    if (t.kind === 'siblings') {
      const u = r.above.get(t.of);
      x = mid(u);
      y = Y(u.gen) + m.h / 2 + onRow(u);
    } else if (over) {
      y -= m.h / 2 + TH / 2 + 3;
      route = { t: 'spine', a: t.id, b: t.of };
    } else {
      // Other marriages: below the outer half of the card, clear of the line to this couple's children.
      const pair = t.kind === 'partners' && r.unions.find(u => u.gen === p.gen && u.ids.length > 1 && u.ids.includes(t.of));
      if (t.kind === 'partners') x += (pair ? Math.sign(p.x - mid(pair)) || t.s : t.s) * m.w * 0.28;
      else if (mine.length === 1 && mine[0].mode === 'side') { x = (at(mine[0].ids[0]) + at(mine[0].ids[1])) / 2; route = { t: 'stem', u: mine[0], b: t.id }; }
      // an open branch has its line here: sit on the line, not on top of it
      y += m.h / 2 + (t.open && mine[0]?.kids.length ? onRow(mine[0]) : TH / 2 + 3);
      if (t.open) route = null;
    }
    // It has the gap between two generations to itself, up to 2 px from the cards.
    const edge = Y(p.gen) + (over ? -m.h / 2 - m.row : m.h / 2), lo = edge + TH / 2 + 2, hi = edge + m.row - TH / 2 - 2;
    return { t, n, x, y: lo > hi ? edge + m.row / 2 : Math.max(lo, Math.min(hi, y)), lo, hi, route, w: Math.max(TH + 8, 16 + 7 * String(n).length + 7) };
  });
  // Where two of them meet, they part: a little sideways, else one up and the other down.
  for (let k = 0, moved = true; moved && k < 8; k++) {
    moved = false;
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const p = spots[i], q = spots[j], dx = (p.w + q.w) / 2 + 2 - Math.abs(p.x - q.x), dy = TH + 1 - Math.abs(p.y - q.y);
      if (dx <= 0.01 || dy <= 0.01) continue;
      const [up, low] = p.y < q.y || (p.y === q.y && p.hi <= q.hi && p.t.kind !== 'parents') ? [p, q] : [q, p];
      const down = Math.min(dy, Math.max(0, low.hi - low.y)), rise = Math.min(dy - down, Math.max(0, up.y - up.lo));
      if (dx > 14 && down + rise >= dy - 0.01) { low.y += down; up.y -= rise; } else {
        const [l, r2] = p.x <= q.x ? [p, q] : [q, p];
        l.x -= dx / 2; r2.x += dx / 2;
      }
      moved = true;
    }
  }
  for (const { t, n, x, y, w, route } of spots) {
    out.stubs.push({
      id: t.id, type: 'stub', toggle: t.kind, of: t.of, open: t.open, count: n, members: t.members,
      label: t.open ? '−' : `+${n}`, w, h: TH,
    });
    out.set(t.id, { x: X(x), y });
    if (route) out.links.push({ id: `link:${t.id}`, from: t.of, to: t.id, route, stem: true });
  }

  const owner = new Map(r.toggles.flatMap(t => t.members.map(id => [id, t.id])));
  for (const n of graph.nodes) if (!pos.has(n.id)) out.collapsed.set(n.id, owner.get(n.id) ?? null);
  out.variant = name;
  out.focus = center;
  return out;
}
