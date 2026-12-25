// Who is whose parent, child and partner, read from typed edges.
// Real family data has wrong merges: loops, a third parent, unknown sex.
// Nothing here assumes a clean tree.

const PARENT  = new Set(['parent', 'parent_of', 'father', 'mother', 'father_of', 'mother_of']);
const CHILD   = new Set(['child', 'child_of', 'son', 'daughter', 'son_of', 'daughter_of']);
const PARTNER = new Set(['spouse', 'spouse_of', 'partner', 'partner_of', 'married', 'married_to', 'marriage', 'husband', 'wife', 'couple']);

/** 'parent' (from is the parent of to) | 'child' (from is the child of to) | 'partner' | null. */
export function kinOf(edge) {
  for (const key of [edge.type, edge.family]) {
    const k = key == null ? '' : String(key).toLowerCase();
    if (PARENT.has(k)) return 'parent';
    if (CHILD.has(k)) return 'child';
    if (PARTNER.has(k)) return 'partner';
  }
  return null;
}

/** 'M' | 'F' | 'U' from `gender` or `sex`. */
export function sexOf(node) {
  const s = String(node?.gender ?? node?.sex ?? '').trim().toUpperCase()[0];
  return s === 'M' || s === 'F' ? s : 'U';
}

const yearIn = (v) => { const m = /\d{3,4}/.exec(String(v ?? '')); return m ? +m[0] : null; };

/** Year of birth from `birth`, or from the start of a `years` range like "1868–1941". */
export function birthYear(node) {
  if (node?.birth != null) return yearIn(node.birth);
  const m = /^\D{0,3}(\d{3,4})\s*[–—-]/.exec(String(node?.years ?? ''));
  return m ? +m[1] : null;
}

/**
 * @param {{nodes:object[], edges:object[]}} graph
 * @param {{kinOf?:Function, showSuppressed?:boolean}} [opts]
 */
export function kinship(graph, opts = {}) {
  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  const index = new Map(graph.nodes.map((n, i) => [n.id, i]));
  const read = opts.kinOf ?? kinOf;
  const parents = new Map(), children = new Map(), partners = new Map();
  const edges = [];                                         // {id, kind:'parent'|'partner', a, b}
  const wed = new Map();                                    // pair → partner edge
  const add = (m, a, b) => { const l = m.get(a); if (!l) m.set(a, [b]); else if (!l.includes(b)) l.push(b); };
  const pair = (a, b) => (a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`);

  for (const e of graph.edges) {
    if (e.from === e.to || !byId.has(e.from) || !byId.has(e.to)) continue;
    if (!opts.showSuppressed && (e.status === 'suppressed' || e.status === 'excluded')) continue;
    const kind = read(e);
    if (kind === 'partner') {
      add(partners, e.from, e.to); add(partners, e.to, e.from);
      if (!wed.has(pair(e.from, e.to))) wed.set(pair(e.from, e.to), e);
      edges.push({ id: e.id, kind, a: e.from, b: e.to });
    } else if (kind) {
      const [p, c] = kind === 'parent' ? [e.from, e.to] : [e.to, e.from];
      add(parents, c, p); add(children, p, c);
      edges.push({ id: e.id, kind: 'parent', a: p, b: c });
    }
  }

  /** Sort by a year; an item without one stays behind the item before it. */
  const byYear = (list, yearOf) => {
    let last = -Infinity;
    const key = new Map(list.map(x => { const y = yearOf(x); if (y != null) last = y; return [x, y ?? last]; }));
    const at = new Map(list.map((x, i) => [x, i]));
    return list.slice().sort((a, b) => (key.get(a) - key.get(b)) || at.get(a) - at.get(b));
  };
  const sex = (id) => sexOf(byId.get(id));
  const rank = { M: 0, U: 1, F: 2 };
  const eldestFirst = (ids) => byYear(ids, id => byId.get(id)?.order ?? birthYear(byId.get(id)));

  /** Father first, then unknown, then mother. */
  const parentsOf = (id) => (parents.get(id) ?? []).slice().sort((a, b) => rank[sex(a)] - rank[sex(b)] || index.get(a) - index.get(b));

  /** Every partnership of a person, in order, with its children: [{partner|null, kids}]. */
  const families = (id) => {
    const out = new Map((partners.get(id) ?? []).map(p => [p, { partner: p, kids: [] }]));
    for (const c of eldestFirst(children.get(id) ?? [])) {
      const others = parents.get(c).filter(p => p !== id);
      const q = others.find(p => out.has(p)) ?? others[0] ?? null;
      if (!out.has(q)) out.set(q, { partner: q, kids: [] });
      out.get(q).kids.push(c);
    }
    return byYear([...out.values()], (f) => {
      const e = f.partner != null ? wed.get(pair(id, f.partner)) : null;
      return e?.order ?? yearIn(e?.year ?? e?.date) ?? (f.kids.length ? birthYear(byId.get(f.kids[0])) : null);
    });
  };

  /** Brothers and sisters: people who share at least two parents, or the only one known. */
  const siblings = (id) => {
    const ps = parents.get(id) ?? [];
    const need = Math.min(2, ps.length);
    const seen = new Map();
    for (const p of ps) for (const c of children.get(p) ?? []) if (c !== id) seen.set(c, (seen.get(c) ?? 0) + 1);
    return eldestFirst([...seen.keys()].filter(c => need && seen.get(c) >= need));
  };

  return { byId, edges, sex, eldestFirst, parentsOf, families, siblings, married: (a, b) => wed.has(pair(a, b)) };
}
