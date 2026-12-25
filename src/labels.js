// Greedy label placement with collision avoidance.
//
// Each label tries, in order: inside the node, below, above, right, left.
// The first box that hits neither an already placed label nor another node's
// disc (nor an obstacle such as a chip row) wins. Failing that the label is
// truncated with an ellipsis to fit inside its own disc; failing that it is
// hidden. The full label stays available in the tooltip and the DOM mirror.
//
// `insideOnly` keeps every label inside its own disc, as a name card does:
// the font shrinks (to 70%, never under `minSize`, 7 px by default) until the label fits, and past
// that it is truncated with an ellipsis. A label is never moved away from its
// disc, and never hidden while it has a character to show.

const CELL = 64;

class Grid {
  constructor() { this.cells = new Map(); }
  /** Calls fn with the key of each cell under the box, until one call returns true. */
  _some(b, fn) {
    const x1 = Math.floor(b.x1 / CELL), y0 = Math.floor(b.y0 / CELL), y1 = Math.floor(b.y1 / CELL);
    for (let i = Math.floor(b.x0 / CELL); i <= x1; i++) for (let j = y0; j <= y1; j++) if (fn(i * 100003 + j)) return true;
    return false;
  }
  add(b) {
    this._some(b, (k) => {
      const c = this.cells.get(k);
      if (c) c.push(b); else this.cells.set(k, [b]);
    });
  }
  hits(b, ignoreOwner) {
    return this._some(b, (k) => {
      for (const o of this.cells.get(k) ?? []) {
        if (ignoreOwner != null && o.owner === ignoreOwner) continue;
        if (b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) return true;
      }
      return false;
    });
  }
}

/** Truncate `text` with "…" so measure(text) ≤ maxW (at least one char). */
export function truncateToWidth(text, maxW, measure) {
  if (measure(text) <= maxW) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (measure(text.slice(0, mid) + '…') <= maxW) lo = mid; else hi = mid - 1;
  }
  return lo === 0 ? '' : text.slice(0, lo) + '…';
}

/**
 * @param {Array<{id:string, x:number, y:number, r:number, text:string, size:number,
 *   priority?:number, fixed?:boolean, clip?:boolean, insideY?:number, fitW?:number, hw?:number, hh?:number}>} items
 *   (x,y) node centre, r disc radius (or half width hw and half height hh), size font px. `fixed` labels (the centre)
 *   are always placed inside, full length, or with `clip` cut to `fitW`, not made smaller (its ink reads only on its own disc). `insideY` is the inside label's
 *   vertical offset (default 0). A label wider than `fitW` is not placed
 *   inside at full length (it moves out, or is truncated to fit).
 * @param {{measure:(text:string, size:number)=>number,
 *   obstacles?:Array<{x0,y0,x1,y1,owner?:string}>, pad?:number, insideOnly?:boolean, minScale?:number, minSize?:number}} opts
 * @returns {Map<string,{text:string, dx:number, dy:number, inside:boolean,
 *   truncated:boolean, hidden:boolean, box:{x0,y0,x1,y1}|null, size?:number}>}
 *   `size` is the font size used, when `insideOnly` shrank it.
 */
export function placeLabels(items, opts) {
  const measure = opts.measure;
  const pad = opts.pad ?? 2;
  const out = new Map();
  const placed = new Grid();
  const discs = new Grid();
  for (const it of items) {
    const hw = it.hw ?? it.r, hh = it.hh ?? it.r;
    discs.add({ x0: it.x - hw, y0: it.y - hh, x1: it.x + hw, y1: it.y + hh, owner: it.id });
  }
  for (const o of opts.obstacles ?? []) discs.add(o);

  const order = items.map((it, i) => ({ it, i }))
    .sort((a, b) => (b.it.fixed ? 1 : 0) - (a.it.fixed ? 1 : 0)
      || (b.it.priority ?? 0) - (a.it.priority ?? 0) || a.i - b.i);

  const minScale = opts.minScale ?? 0.7;
  for (const { it } of order) {
    if (opts.insideOnly) {
      const fitW = it.fitW ?? Math.max(0, 2 * it.r - 6);
      let size = it.size;
      const floor = it.clip ? it.size : Math.min(it.size, Math.max(opts.minSize ?? 7, Math.round(it.size * minScale * 2) / 2));
      while (size > floor && measure(it.text, size) > fitW) size = Math.max(floor, size - 0.5);
      const t = it.fixed && !it.clip ? it.text : truncateToWidth(it.text, fitW, (s) => measure(s, size));
      const w = measure(t, size), h = size * 1.15, iy = it.insideY ?? 0;
      const b = t ? { x0: it.x - w / 2 - pad, x1: it.x + w / 2 + pad, y0: it.y + iy - h / 2 - pad, y1: it.y + iy + h / 2 + pad, owner: it.id } : null;
      if (b) placed.add(b);
      out.set(it.id, { text: t, dx: 0, dy: iy, inside: true, truncated: t !== it.text, hidden: !t, box: b, size });
      continue;
    }
    const h = it.size * 1.15;
    const w = measure(it.text, it.size);
    const iy = it.insideY ?? 0;
    const box = (dx, dy, ww) => ({
      x0: it.x + dx - ww / 2 - pad, x1: it.x + dx + ww / 2 + pad,
      y0: it.y + dy - h / 2 - pad,  y1: it.y + dy + h / 2 + pad, owner: it.id,
    });
    if (it.fixed) {
      const t = it.clip && it.fitW != null ? truncateToWidth(it.text, it.fitW, (s) => measure(s, it.size)) : it.text;
      const b = box(0, iy, t === it.text ? w : measure(t, it.size));
      placed.add(b);
      out.set(it.id, { text: t, dx: 0, dy: iy, inside: true, truncated: t !== it.text, hidden: false, box: b });
      continue;
    }
    const gap = 3, hw = it.hw ?? it.r, hh = it.hh ?? it.r;
    const cands = [
      [0, iy, true],
      [0, hh + h / 2 + gap, false],
      [0, -(hh + h / 2 + gap), false],
      [hw + w / 2 + gap + 1, 0, false],
      [-(hw + w / 2 + gap + 1), 0, false],
    ];
    let done = false;
    for (const [dx, dy, inside] of cands) {
      if (inside && it.fitW != null && w > it.fitW) continue;   // too wide for its own disc
      const b = box(dx, dy, w);
      if (placed.hits(b) || discs.hits(b, it.id)) continue;
      placed.add(b);
      out.set(it.id, { text: it.text, dx, dy, inside, truncated: false, hidden: false, box: b });
      done = true;
      break;
    }
    if (done) continue;
    const maxW = Math.max(0, 2 * hw - 6);
    const t = truncateToWidth(it.text, maxW, (s) => measure(s, it.size));
    const b = box(0, iy, measure(t, it.size));
    if (t && !placed.hits(b)) {
      placed.add(b);
      out.set(it.id, { text: t, dx: 0, dy: iy, inside: true, truncated: t !== it.text, hidden: false, box: b });
    } else {
      out.set(it.id, { text: '', dx: 0, dy: iy, inside: true, truncated: true, hidden: true, box: null });
    }
  }
  return out;
}
