// Node outlines. Every node is drawn, clipped, hit-tested and kept apart from
// the same numbers: half width `hw`, half height `hh` and corner radius `rr`.
// A disc has hw = hh = rr, a pill has rr = hh, a card has a small rr.

/** Distance from the centre of an outline to its edge along the unit vector (ux, uy). */
export function reach(s, ux, uy) {
  const { hw, hh } = s;
  const rr = Math.min(s.rr ?? 0, hw, hh);
  if (hw === hh && rr === hw) return hw;
  const ax = Math.abs(ux), ay = Math.abs(uy);
  const ix = hw - rr, iy = hh - rr;                       // the core the corners are swept around
  if (ax > 1e-9 && (hw * ay) / ax <= iy) return hw / ax;  // leaves through a vertical side
  if (ay > 1e-9 && (hh * ax) / ay <= ix) return hh / ay;  // leaves through a horizontal side
  const b = ax * ix + ay * iy;
  return b + Math.sqrt(Math.max(0, b * b - (ix * ix + iy * iy - rr * rr)));
}

/** Gap between two outlines `{x, y, hw, hh, rr}` (negative when they overlap). */
export function gapBetween(a, b) {
  const ra = a.rr ?? 0, rb = b.rr ?? 0;
  const dx = Math.abs(a.x - b.x) - (a.hw - ra) - (b.hw - rb);
  const dy = Math.abs(a.y - b.y) - (a.hh - ra) - (b.hh - rb);
  const d = dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy);
  return d - ra - rb;
}

/** Whether (px, py) is inside an outline `{x, y, hw, hh, rr}` grown by `pad`. */
export function insideOutline(s, px, py, pad = 0) {
  const rr = s.rr ?? 0;
  const dx = Math.max(0, Math.abs(px - s.x) - (s.hw - rr));
  const dy = Math.max(0, Math.abs(py - s.y) - (s.hh - rr));
  const r = rr + pad;
  return dx * dx + dy * dy <= r * r;
}

/** Whether the straight line from a to b runs through an outline `{x, y, hw, hh, rr}`. */
export function crosses(s, ax, ay, bx, by) {
  if ((ax < s.x - s.hw && bx < s.x - s.hw) || (ax > s.x + s.hw && bx > s.x + s.hw) || (ay < s.y - s.hh && by < s.y - s.hh) || (ay > s.y + s.hh && by > s.y + s.hh)) return false;
  let from = 0, to = 1;                                   // the part of it that is in the box around the outline
  const clip = (p, d, lo, hi) => { if (d) { from = Math.max(from, Math.min((lo - p) / d, (hi - p) / d)); to = Math.min(to, Math.max((lo - p) / d, (hi - p) / d)); } };
  clip(ax, bx - ax, s.x - s.hw, s.x + s.hw);
  clip(ay, by - ay, s.y - s.hh, s.y + s.hh);
  for (let i = 0; i <= 8 && from <= to; i++) { const t = from + (to - from) * i / 8; if (insideOutline(s, ax + t * (bx - ax), ay + t * (by - ay))) return true; }
  return false;
}

/**
 * Which of the straight lines `{id, from, to, ax, ay, bx, by}` run through an outline that is not at one of their ends.
 * The outlines `{id, x, y, hw, hh, rr}` are sorted into squares, and a line looks only into those it passes.
 */
export function linesThrough(lines, outlines) {
  const all = outlines.filter(o => Number.isFinite(o.x + o.y)), squares = new Map(), out = new Set();
  const extent = all.reduce((m, o) => Math.max(m, Math.abs(o.x) + o.hw, Math.abs(o.y) + o.hh), 0), side = Math.max(64, extent / 100), at = (v) => Math.floor(v / side);
  for (const o of all) for (let i = at(o.x - o.hw); i <= at(o.x + o.hw); i++) for (let j = at(o.y - o.hh); j <= at(o.y + o.hh); j++) {
    const k = i * 1009 + j, had = squares.get(k);
    if (had) had.push(o); else squares.set(k, [o]);
  }
  const through = ({ from, to, ax, ay, bx, by }) => {
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y = (x) => ay + (x - ax) * (by - ay) / (bx - ax);
    for (let i = at(x0); i <= at(x1); i++) {                                 // column by column
      const p = ax === bx ? ay : y(Math.max(x0, i * side)), q = ax === bx ? by : y(Math.min(x1, (i + 1) * side));
      for (let j = at(Math.min(p, q)); j <= at(Math.max(p, q)); j++) if (squares.get(i * 1009 + j)?.some(o => o.id !== from && o.id !== to && crosses(o, ax, ay, bx, by))) return true;
    }
    return false;
  };
  for (const l of lines) if (Number.isFinite(l.ax + l.ay + l.bx + l.by) && through(l)) out.add(l.id);
  return out;
}

/** Add a rounded rectangle to the current path (works where ctx.roundRect is missing). */
export function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Add an outline centred on (x, y) to the current path: an arc for a disc, else a rounded rectangle. */
export function outlinePath(ctx, x, y, s, grow = 0) {
  const hw = s.hw + grow, hh = s.hh + grow, rr = (s.rr ?? 0) + grow;
  if (hw === hh && rr >= hw) { ctx.moveTo(x + hw, y); ctx.arc(x, y, hw, 0, Math.PI * 2); }
  else roundRectPath(ctx, x - hw, y - hh, 2 * hw, 2 * hh, rr);
}
