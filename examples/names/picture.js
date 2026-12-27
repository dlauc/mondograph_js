// What the names demo hands to the graph, apart from the page, so that the
// tests check the pictures a visitor gets.
import { neighbourhood, ways, FAMILY_LABEL } from '../family/adapt.js';

export const STARTS = ['radovan-hr', 'friedrich-de', 'muhammad-ar', 'hiroshi-ja-kanji-kan'];
export const RELATIONS = ['F2', 'F3', 'F4', 'F7', 'F5', 'F6', 'F8'];          // clockwise

/** The names around one name: everybody within two links; or, as a lineage, within three steps of descent, up or down, so also names from the same root. */
export const around = (data, id, lineage) => (lineage ? neighbourhood(data, id, 3, (e) => e.family === 'F8') : neighbourhood(data, id, 2));

/**
 * The same for the graph: languages in words, and each name in the colour and
 * the place of its own relation, that of the link which leads from it to the middle.
 * There, names of one language family stand side by side, those of the middle name's own first.
 * A card of several languages has no pronunciation: they do not share one, and the details have them all.
 */
export function picture(data, id, lineage) {
  const g = around(data, id, lineage), way = ways(g, id);
  const kin = (n) => data.groups.find((k) => k.members.includes(n.id)), kins = [{ id }, ...g.nodes].map(kin);
  return {
    ...g,
    nodes: g.nodes.map((n) => ({
      ...n, family: way.get(n.id)?.family, importance: n.popularity - kins.indexOf(kin(n)), ipa: n.langs.length > 1 ? undefined : n.ipa,
      lang: n.id === id || n.langs.length < 2 ? n.langs.join(', ') : `${n.lang} +${n.langs.length - 1}`,
    })),
  };
}

/**
 * What is left with only the relations in the set `on`: the names whose whole way to the middle is
 * made of these, and the links between them. For graph.setFilter(), and for the list and the picker.
 */
export function shown(data, id, lineage, on) {
  const is = (e) => lineage || on.has(e.family), gone = new Set();
  for (const [x, e] of ways(around(data, id, lineage), id)) if (e && (!is(e) || gone.has(e.from === x ? e.to : e.from))) gone.add(x);
  return { node: (n) => !(n.members ?? [n.id]).every((x) => gone.has(x)), edge: (e) => is(e) && !gone.has(e.from) && !gone.has(e.to) };
}

/** The relations in words. Around a short form, its full name is one of the "short and pet forms". */
export const labels = (data, id) => ({ ...FAMILY_LABEL, ...(data.edges.some((e) => e.family === 'F5' && e.from === id) && { F5: 'Short and full forms' }) });

/**
 * Layout options for a graph of W × H px, `label` names the relations. On a phone the view buttons take much of the
 * right edge: the ring is narrower there, where it has the height, and turned until few names stand beside them.
 */
export const arrangement = (W, H, label = (f) => FAMILY_LABEL[f]) => {
  const [turn, x, y] = H < 400 ? [-80, 0.95, 1.05] : [-70, 0.8, 1.25];
  return {
    sectorLabels: label, maxRing: 3,
    ...(W < 640
      ? { sectorOrder: [...RELATIONS.slice(1), RELATIONS[0]], startAngle: turn * Math.PI / 180, stretch: { x, y }, maxPerSector: 4, minLabelGap: 60, margin: 56 }
      : { sectorOrder: RELATIONS, minLabelGap: 74, maxRows: 2, rowStep: 30 }),
  };
};

/**
 * A line between two outer names that runs behind another card would seem to begin or end there: it
 * stays faint. To call after each layout: a new middle, another window, a font that came late.
 */
export function quieten(graph) {
  const { nodes, edges, centerId } = graph.getScene(), cards = nodes.map((n) => ({ ...graph.renderer.lookOf(n), ...graph.positionOf(n.id), id: n.id }));
  if (!graph.positionOf(centerId)) return;
  for (const e of edges) {
    const ends = [e.from, e.to], [a, b] = ends.map((id) => graph.positionOf(id));
    const under = ({ id, x, y, hw, hh, rr }) => !ends.includes(id) && Array.from({ length: 49 }, (_, i) => (i + 1) / 50)
      .some((t) => Math.hypot(Math.max(0, Math.abs(a.x + t * (b.x - a.x) - x) - hw + rr), Math.max(0, Math.abs(a.y + t * (b.y - a.y) - y) - hh + rr)) < rr);
    e.weight = !ends.includes(centerId) && cards.some(under) ? 0.25 : undefined;
  }
}
