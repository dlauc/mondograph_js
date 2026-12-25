/**
 * Data in the shape used by the family-chart library
 * (`{id, data:{…}, rels:{parents, spouses, children}}`, or its older
 * `rels:{father, mother, spouses, children}`) as a graph for the `family` layout.
 *
 * Links named from both sides are added once; links to people who are not in
 * the list are dropped.
 *
 * @param {object[]} people
 * @param {(person:object)=>object} [describe]  extra node fields, e.g. p => ({label: p.data.fullName})
 * @returns {{nodes:object[], edges:object[]}}
 */
export function fromFamilyChart(people, describe) {
  const ids = new Set((people ?? []).map(p => String(p.id)));
  const edges = new Map();
  const link = (type, from, to) => {
    if (from == null || to == null) return;
    from = String(from); to = String(to);
    if (from === to || !ids.has(from) || !ids.has(to)) return;
    if (type === 'spouse' && from > to) [from, to] = [to, from];
    edges.set(`${type}|${from}|${to}`, { id: `${type}|${from}|${to}`, from, to, type });
  };
  const nodes = (people ?? []).map((p) => {
    const d = p.data ?? {}, r = p.rels ?? {};
    for (const x of [...(r.parents ?? []), r.father, r.mother]) link('parent', x, p.id);
    for (const x of r.children ?? []) link('parent', p.id, x);
    for (const x of r.spouses ?? []) link('spouse', p.id, x);
    const name = d.name ?? [d['first name'] ?? d.firstName, d['last name'] ?? d.lastName].filter(Boolean).join(' ');
    return {
      id: String(p.id), type: 'person', label: name || String(p.id), gender: d.gender ?? d.sex ?? null,
      ...(d.years ? { years: d.years } : {}), ...(d.birth ?? d.birthday ? { birth: d.birth ?? d.birthday } : {}), ...(d.death ? { death: d.death } : {}),
      data: d, ...(describe?.(p) ?? {}),
    };
  });
  return { nodes, edges: [...edges.values()] };
}
