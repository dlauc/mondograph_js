// Arrow keys in trees and ownership views follow the picture: each goes to the
// card in that direction. Whoever sees the graph can get everywhere this way.

export const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

/**
 * Where each arrow leads from each card.
 *
 * Along the lines (up and down a tree, sideways between owners) the nearest row
 * comes first, and in it whoever is linked; across them, the neighbour in the
 * same row or column. A card no arrow would ever reach is put in the way
 * between its nearest neighbour and the next one there.
 *
 * @param {Array<{id:string, x:number, y:number, hw:number, hh:number, of?:string}>} items  the cards and buttons on
 *   show; `of` is the card a button belongs to
 * @param {Array<[string, string]>} links  pairs of linked ids
 * @param {{flow?:'x'|'y', start?:string}} [o]  direction of the lines; the card from which all others can be reached
 * @returns {Map<string, Array<string|null>>}  id → targets in the order of ARROWS
 */
export function arrowMoves(items, links, { flow = 'y', start } = {}) {
  const n = items.length, at = new Map(items.map((it, i) => [it.id, i])), linked = items.map(() => new Set());
  for (const [a, b] of links) { const i = at.get(a), j = at.get(b); if (i != null && j != null) { linked[i].add(j); linked[j].add(i); } }
  const of = items.map(it => at.get(it.of) ?? -1);
  const moves = items.map((a, i) => ARROWS.map((_, k) => {
    const flat = k < 2, sign = k % 2 ? 1 : -1, along = (flow === 'x') === flat;
    let best = -1, bestCost = Infinity;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const b = items[j], main = (flat ? b.x - a.x : b.y - a.y) * sign;
      if (main < 6) continue;
      const side = Math.abs(flat ? b.y - a.y : b.x - a.x), own = of[j] === i || of[i] === j;
      let cost;
      if (along && (own || linked[i].has(j))) cost = Math.round(main / 16) * 1e5 + side;
      else if (own || side < (flat ? a.hh + b.hh : a.hw + b.hw) * 0.8) cost = along ? Math.round(main / 16) * 1e5 + 5e4 + side : main + (own ? 0 : side);
      else if (side < main * 2) cost = 1e9 + main + side * 2;
      else continue;
      if (cost < bestCost) { best = j; bestCost = cost; }
    }
    return best;
  }));

  const seen = new Uint8Array(n);
  const walk = (i) => { const todo = [i]; seen[i] = 1; for (const c of todo) for (const t of moves[c]) if (t >= 0 && !seen[t]) { seen[t] = 1; todo.push(t); } };
  if (n) walk(at.get(start) ?? 0);
  for (;;) {
    let far = Infinity, from = -1, lost = -1;
    for (let u = 0; u < n; u++) if (!seen[u]) for (let i = 0; i < n; i++) if (seen[i]) {
      const d = Math.hypot(items[u].x - items[i].x, items[u].y - items[i].y);
      if (d < far) { far = d; from = i; lost = u; }
    }
    if (lost < 0) break;
    const dx = items[lost].x - items[from].x, dy = items[lost].y - items[from].y;
    const k = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 0) : dy > 0 ? 3 : 2;
    if (moves[from][k] >= 0) moves[lost][k] = moves[from][k];
    moves[from][k] = lost;
    walk(lost);
  }
  return new Map(items.map((it, i) => [it.id, moves[i].map(t => (t < 0 ? null : items[t].id))]));
}
