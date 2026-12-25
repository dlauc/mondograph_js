// Connector routes. A layout may say how an edge should run instead of the
// straight line between two nodes. Routes name nodes, not coordinates, so the
// lines follow their cards while these move.
//
//   {t:'couple', u}                     between two partners
//   {t:'child',  u, parent, child}      from a couple down to one child
//   {t:'elbow',  a, b, axis, at}        out of one side, across, into the other side
//   {t:'spine',  a, b, ox}              down (or up) from a, then sideways into b
//   {t:'stem',   u, b}                  from a couple straight down to a "+N" toggle
//   {t:'loop',   a, b, side, out}       out of a's side and back into b's, past the cards between them
//   {t:'arc',    a, b, bend}            a shallow curve, for links outside the main structure
//
// `u` is a union: {ids, mode, at?, depth, gap, lane, lanes}. Its children hang
// from one point: between two neighbours ('side'), under a bracket ('under'),
// or below a single parent ('solo'). `lane` keeps the horizontal lines of
// neighbouring families apart.

import { reach } from './shapes.js';

/** The point a union's children hang from, or null while a parent is missing. */
export function unionPoint(u, ns) {
  const p = u.ids.map(id => ns.get(id));
  if (p.some(o => !o)) return null;
  const bottom = Math.max(...p.map(o => o.y + o.hh));
  if (u.mode === 'solo') return { x: p[0].x, y: bottom, bottom };
  if (u.mode === 'side') {
    const [l, r] = p[0].x <= p[1].x ? p : [p[1], p[0]];
    return { x: (l.x + l.hw + r.x - r.hw) / 2, y: (l.y + r.y) / 2, bottom, l, r };
  }
  const at = u.at.map(id => ns.get(id));
  if (at.some(o => !o)) return null;
  return { x: (at[0].x + at[1].x) / 2, y: bottom + 8 + 5 * (u.depth ?? 0), bottom };
}

/** Height of the horizontal line a union's children share. */
function busY(u, up) {
  const y = up.bottom + (u.gap ?? 48) * ((u.lane ?? 0) + 1) / ((u.lanes ?? 1) + 1);
  return u.mode === 'under' ? Math.max(y, up.y + 5) : y;
}

function clean(pts) {
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.abs(q[0] - p[0]) > 0.4 || Math.abs(q[1] - p[1]) > 0.4) out.push(p);
  }
  return out.length > 1 ? out : pts.slice(0, 2);
}

function points(route, ns) {
  if (route.t === 'stem') {
    const up = unionPoint(route.u, ns), b = ns.get(route.b);
    return up && b ? { pts: [[up.x, up.y], [b.x, b.y - b.hh]] } : null;
  }
  if (route.t === 'couple' || route.t === 'child') {
    const u = route.u, up = unionPoint(u, ns);
    if (!up) return null;
    if (route.t === 'couple') {
      if (u.mode === 'side') return { pts: [[up.l.x + up.l.hw, up.y], [up.r.x - up.r.hw, up.y]] };
      const a = ns.get(route.a ?? u.ids[0]), b = ns.get(route.b ?? u.ids[u.ids.length - 1]);
      if (!a || !b) return null;
      const dir = b.x >= a.x ? 1 : -1, ax = a.x + dir * Math.min(a.hw * 0.4, 12 + 6 * (u.depth ?? 0));
      return { pts: [[ax, a.y + a.hh], [ax, up.y], [b.x, up.y], [b.x, b.y + b.hh]] };
    }
    const c = ns.get(route.child);
    if (!c) return null;
    const by = busY(u, up), top = c.y - c.hh;
    const drop = Math.abs(up.x - c.x) < 0.5 ? [[up.x, up.y], [c.x, top]] : [[up.x, up.y], [up.x, by], [c.x, by], [c.x, top]];
    const p = ns.get(route.parent);
    let lead = [];
    if (p && u.mode === 'side') lead = [[p.x < up.x ? p.x + p.hw : p.x - p.hw, up.y]];
    else if (p && u.mode === 'under') lead = [[p.x, p.y + p.hh], [p.x, up.y]];
    return { pts: drop, full: [...lead, ...drop], bus: by };
  }

  const a = ns.get(route.a), b = ns.get(route.b);
  if (!a || !b) return null;
  if (route.t === 'elbow') {
    const at = route.at ?? 0.5;
    if (route.axis === 'y') {
      const s = b.y >= a.y ? 1 : -1, y0 = a.y + s * a.hh, y1 = b.y - s * b.hh, m = y0 + (y1 - y0) * at;
      return { pts: Math.abs(a.x - b.x) < 0.5 ? [[a.x, y0], [b.x, y1]] : [[a.x, y0], [a.x, m], [b.x, m], [b.x, y1]] };
    }
    const s = b.x >= a.x ? 1 : -1, x0 = a.x + s * a.hw, x1 = b.x - s * b.hw, m = x0 + (x1 - x0) * at;
    return { pts: Math.abs(a.y - b.y) < 0.5 ? [[x0, a.y], [x1, b.y]] : [[x0, a.y], [m, a.y], [m, b.y], [x1, b.y]] };
  }
  if (route.t === 'spine') {
    const x = a.x + (route.ox ?? 0), v = b.y >= a.y ? 1 : -1, y0 = a.y + v * a.hh;
    if (Math.abs(b.x - x) < b.hw) return { pts: [[x, y0], [x, b.y - v * b.hh]] };
    const s = b.x > x ? 1 : -1;
    return { pts: [[x, y0], [x, b.y], [b.x - s * b.hw, b.y]] };
  }
  if (route.t === 'loop') {
    const s = route.side ?? -1, x = s < 0 ? Math.min(a.x - a.hw, b.x - b.hw) - (route.out ?? 7) : Math.max(a.x + a.hw, b.x + b.hw) + (route.out ?? 7);
    return { pts: [[a.x + s * a.hw, a.y], [x, a.y], [x, b.y], [b.x + s * b.hw, b.y]] };
  }
  if (route.t === 'arc') {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    if (len < 1) return null;
    const bend = Math.min(90, len * (route.bend ?? 0.18));
    const cx = (a.x + b.x) / 2 - (dy / len) * bend, cy = (a.y + b.y) / 2 + (dx / len) * bend;
    const la = Math.hypot(cx - a.x, cy - a.y) || 1, lb = Math.hypot(cx - b.x, cy - b.y) || 1;
    const ra = reach(a, (cx - a.x) / la, (cy - a.y) / la), rb = reach(b, (cx - b.x) / lb, (cy - b.y) / lb);
    const p0 = [a.x + (cx - a.x) / la * ra, a.y + (cy - a.y) / la * ra], p2 = [b.x + (cx - b.x) / lb * rb, b.y + (cy - b.y) / lb * rb];
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, k = 1 - t;
      pts.push([k * k * p0[0] + 2 * k * t * cx + t * t * p2[0], k * k * p0[1] + 2 * k * t * cy + t * t * p2[1]]);
    }
    return { pts, smooth: true };
  }
  return null;
}

/**
 * Geometry of a routed edge for the current node positions: its polyline,
 * both ends, and the spot and direction for a label or a mark.
 * `full` also runs along the couple line, from one parent to the child.
 */
export function routeGeometry(route, ns) {
  const r = points(route, ns);
  if (!r) return null;
  const pts = clean(r.pts), n = pts.length;
  const seg = r.smooth ? Math.floor(n / 2) : n - 1;      // marks sit on the last leg, or mid-curve
  const p = pts[seg - 1], q = pts[seg], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return {
    x1: pts[0][0], y1: pts[0][1], x2: pts[n - 1][0], y2: pts[n - 1][1],
    mx: (p[0] + q[0]) / 2, my: (p[1] + q[1]) / 2, ux: (q[0] - p[0]) / len, uy: (q[1] - p[1]) / len,
    pts, full: r.full ? clean(r.full) : pts, smooth: !!r.smooth,
  };
}

/** Walk a polyline with rounded corners, calling move/line/curve. */
function walk(pts, radius, move, line, curve) {
  move(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
    const a = Math.hypot(x - px, y - py) || 1, b = Math.hypot(nx - x, ny - y) || 1;
    const r = Math.min(radius, a / 2, b / 2);
    line(x - (x - px) / a * r, y - (y - py) / a * r);
    curve(x, y, x + (nx - x) / b * r, y + (ny - y) / b * r);
  }
  const l = pts[pts.length - 1];
  line(l[0], l[1]);
}

/** Add an edge's line to the current path: a straight segment, or its rounded polyline. */
export function tracePath(ctx, g, pts = g.pts, radius = 7) {
  if (!pts) { ctx.moveTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2); return; }
  walk(pts, g.smooth ? 0 : radius, (x, y) => ctx.moveTo(x, y), (x, y) => ctx.lineTo(x, y), (a, b, x, y) => ctx.quadraticCurveTo(a, b, x, y));
}

/** The same line as SVG path data. */
export function pathD(pts, radius = 7) {
  const f = (v) => Math.round(v * 10) / 10;
  let d = '';
  walk(pts, radius, (x, y) => { d += `M${f(x)} ${f(y)}`; }, (x, y) => { d += `L${f(x)} ${f(y)}`; }, (a, b, x, y) => { d += `Q${f(a)} ${f(b)} ${f(x)} ${f(y)}`; });
  return d;
}
