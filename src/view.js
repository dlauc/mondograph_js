// The camera: which part of the picture is shown, and how large.

/**
 * Zoom and pan that show `b` in a viewport.
 *
 * Everything is shown when it stays readable (scale ≥ `min`). Otherwise the
 * scale is `part` (default `min`) and the view starts at the anchor, never
 * showing empty space where there is content on the other side.
 *
 * @param {{x0:number,y0:number,x1:number,y1:number}} b  content bounds (world)
 * @param {{W:number, H:number, pad:{l:number,t:number,r:number,b:number}, min:number, max:number, part?:number,
 *   anchor:{x:number,y:number}}} v
 * @returns {{scale:number, panX:number, panY:number, whole:boolean}}
 */
export function fitTo(b, v) {
  const w = Math.max(40, v.W - v.pad.l - v.pad.r), h = Math.max(40, v.H - v.pad.t - v.pad.b);
  const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
  const ideal = Math.min(w / bw, h / bh);
  const whole = ideal >= v.min - 1e-6, scale = whole ? Math.min(v.max, ideal) : v.part ?? v.min;
  const axis = (lo, hi, size, off, at) => {
    const len = (hi - lo) * scale;
    if (len <= size + 0.5) return off + (size - len) / 2 - lo * scale;
    return Math.min(off - lo * scale, Math.max(off + size - hi * scale, off + size / 2 - at * scale));
  };
  return {
    scale, whole,
    panX: axis(b.x0, b.x1, w, v.pad.l, v.anchor.x), panY: axis(b.y0, b.y1, h, v.pad.t, v.anchor.y),
  };
}

/** `view`, moved within the room that is left round `b` as little as it takes for `ok`; undefined where that does not help. `v` as in fitTo(). */
export function nudge(view, b, v, ok) {
  const s = view.scale, most = {
    panX: [v.pad.l - b.x0 * s, v.W - v.pad.r - b.x1 * s], panY: [v.pad.t - b.y0 * s, v.H - v.pad.b - b.y1 * s],
  };
  if (ok(view)) return view;
  for (let k = 1; k <= 8; k++) for (const axis of ['panY', 'panX']) for (const end of most[axis]) {
    const moved = { ...view, [axis]: view[axis] + (end - view[axis]) * k / 8 };
    if (ok(moved)) return moved;
  }
}

/** Pan limits: at least `keep` px of the content stay on screen. */
export function clampPan(view, b, W, H, keep = 80) {
  const { scale } = view;
  const k = (len) => Math.min(keep, len * scale / 2);
  return {
    scale,
    panX: Math.min(W - k(b.x1 - b.x0) - b.x0 * scale, Math.max(k(b.x1 - b.x0) - b.x1 * scale, view.panX)),
    panY: Math.min(H - k(b.y1 - b.y0) - b.y0 * scale, Math.max(k(b.y1 - b.y0) - b.y1 * scale, view.panY)),
  };
}

/** Between two views at t in 0..1: scale moves geometrically, pan follows so one point stays fixed. */
export function mixView(a, b, t) {
  const scale = a.scale * (b.scale / a.scale) ** t;
  const k = Math.abs(b.scale - a.scale) > 1e-6 ? (scale - a.scale) / (b.scale - a.scale) : t;
  return { scale, panX: a.panX + (b.panX - a.panX) * k, panY: a.panY + (b.panY - a.panY) * k };
}
