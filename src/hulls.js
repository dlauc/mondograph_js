// The areas behind groups: a smooth outline round the padded members, drawn
// beneath the edges. It goes round everybody in the group and nobody else.
//
// Group schema: { id, members: string[], label?, color?, padding? }

/** Andrew's monotone chain convex hull of [x,y] points (counter-clockwise). */
export function convexHull(points) {
  const pts = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length <= 2) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}

/**
 * Hull polygon around padded circles.
 * @param {Array<{x:number,y:number,r:number}>} circles
 * @param {number} [pad=12] @param {number} [samples=12] points per circle
 * @returns {Array<[number,number]>}
 */
export function hullPolygon(circles, pad = 12, samples = 12) {
  const pts = [];
  for (const c of circles) {
    const R = c.r + pad;
    for (let i = 0; i < samples; i++) {
      const a = (i / samples) * Math.PI * 2;
      pts.push([c.x + R * Math.cos(a), c.y + R * Math.sin(a)]);
    }
  }
  return convexHull(pts);
}

/** An outline {x, y, hw, hh, rr} as the circles in its corners. */
export function outlineCircles(o) {
  const ix = o.hw - o.rr, iy = o.hh - o.rr, out = [];
  for (const sx of ix > 0.5 ? [-1, 1] : [0]) for (const sy of iy > 0.5 ? [-1, 1] : [0]) out.push({ x: o.x + sx * ix, y: o.y + sy * iy, r: o.rr });
  return out;
}

const CLEAR = 5;      // an area keeps this far from whoever is not in the group (px)
const ROUND = 26;     // how softly it bends round them; what is narrower than half of this is left out
const REACH = 60;     // how far it stretches from its members in a crowd
const FAR = 1e4;

/** The smaller of two distances, rounded off over k px where they meet. */
function soft(a, b, k) {
  const h = k - Math.abs(a - b);
  return Math.min(a, b) - (h > 0 ? (h * h) / (4 * k) : 0);
}

/**
 * The areas behind one group. Where nobody else stands among the members, that is
 * their convex hull; otherwise the hull is cut back round the others, and in a crowd
 * it stays near the members. Members whom others keep apart get an area each, the one
 * with the most members first.
 *
 * @param {Array<{x,y,hw,hh,rr}>} own     outlines of the members
 * @param {Array<{x,y,hw,hh,rr}>} others  outlines of whoever is not in the group
 * @param {number} [pad=12]
 * @param {boolean} [tight]  part of a group in a crowd
 * @param {Array<{x,y,hw,hh,rr}>} [mates]  members of the group that have an area of their own
 * @returns {Array<{own:object[], rings:Array<Array<[number,number]>>}>} `rings`: the outline, then the holes in it
 */
export function groupAreas(own, others, pad = 12, tight = false, mates = []) {
  if (!own.length) return [];
  const poly = hullPolygon(own.flatMap(outlineCircles), pad), n = poly.length;
  if (n < 3) return [];
  // Each side as a point and a direction, the inside on its left.
  const sides = new Float64Array(n * 4);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const [x, y] = poly[i], [u, v] = poly[(i + 1) % n], l = Math.hypot(u - x, v - y);
    sides.set([x, y, (u - x) / l, (v - y) / l], i * 4);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const reaches = (o) => {
    if (o.x + o.hw < x0 - CLEAR || o.x - o.hw > x1 + CLEAR || o.y + o.hh < y0 - CLEAR || o.y - o.hh > y1 + CLEAR) return false;
    for (let s = 0; s < sides.length; s += 4) {
      const ux = sides[s + 2], uy = sides[s + 3];
      if (ux * (o.y - sides[s + 1]) - uy * (o.x - sides[s]) + Math.abs(uy) * (o.hw - o.rr) + Math.abs(ux) * (o.hh - o.rr) + o.rr < -CLEAR) return false;
    }
    return true;
  };
  const strangers = others.filter(reaches), among = strangers.concat(mates.filter(reaches));
  if (!among.length) return [{ own, rings: [poly] }];

  // How deep each point of a grid lies in the area, worked out from the members outwards.
  const size = (x1 - x0) * (y1 - y0), least = own.reduce((m, o) => Math.min(m, o.hw, o.hh), Infinity) + pad;     // no member slips through the grid
  const cell = Math.max(2, Math.sqrt(size / 1e6), Math.min(1.2 * least, Math.max(5, Math.min(10, Math.sqrt(size / 5000)))));
  const left = x0 - 1.5 * cell, top = y0 - 1.5 * cell, w = Math.ceil((x1 - left) / cell) + 3, h = Math.ceil((y1 - top) / cell) + 3;
  const member = new Float32Array(w * h).fill(FAR), other = new Float32Array(w * h).fill(FAR), edge = new Float32Array(w * h).fill(FAR);
  const crowd = tight || strangers.length > 2 * own.length;
  // How far each point within r px of an outline is from it (negative inside); the nearest counts, and for the others also a line rounded off where they meet.
  const near = (o, r, nearest, line) => {
    const i0 = Math.max(0, Math.floor((o.x - o.hw - r - left) / cell)), i1 = Math.min(w - 1, Math.ceil((o.x + o.hw + r - left) / cell));
    const j0 = Math.max(0, Math.floor((o.y - o.hh - r - top) / cell)), j1 = Math.min(h - 1, Math.ceil((o.y + o.hh + r - top) / cell));
    for (let j = j0; j <= j1; j++) {
      const dy = Math.abs(top + j * cell - o.y) - o.hh + o.rr;
      for (let i = i0, k = j * w + i0; i <= i1; i++, k++) {
        const dx = Math.abs(left + i * cell - o.x) - o.hw + o.rr, d = (dx > 0 && dy > 0 ? Math.sqrt(dx * dx + dy * dy) : Math.max(dx, dy)) - o.rr;
        if (d < nearest[k]) nearest[k] = d;
        if (line) line[k] = soft(line[k], d - CLEAR, ROUND);
      }
    }
  };
  for (const o of among) near(o, CLEAR + ROUND, other, edge);
  for (const o of own) near(o, Math.max(pad + CLEAR, crowd ? REACH : 0) + ROUND, member);
  // Along each row, from where to where the sides of the hull are too far off to matter.
  const from = new Float32Array(h).fill(-Infinity), to = new Float32Array(h).fill(Infinity);
  for (let j = 0; j < h; j++) for (let s = 0; s < sides.length; s += 4) {
    const uy = sides[s + 3], c = sides[s + 2] * (top + j * cell - sides[s + 1]) + uy * sides[s] - ROUND;
    if (uy > 1e-9) to[j] = Math.min(to[j], c / uy); else if (uy < -1e-9) from[j] = Math.max(from[j], c / uy); else if (c < 0) to[j] = -Infinity;
  }
  const depth = (k) => {
    const i = k % w, j = (k - i) / w, x = left + i * cell, y = top + j * cell, m = member[k], e = edge[k];
    let d = FAR;
    if (x < from[j] || x > to[j]) for (let s = 0; s < sides.length && d > -2 * cell; s += 4) d = Math.min(d, sides[s + 2] * (y - sides[s + 1]) - sides[s + 3] * (x - sides[s]));
    // the hull less the others, and round each member what is nearer to them than to anybody else
    const cut = soft(crowd ? soft(d, REACH - m, ROUND) : d, e, ROUND), round = Math.min(pad - m, (other[k] - m) / 2), blend = 14 * Math.max(0, Math.min(1, 1 - e / ROUND));
    return Math.min(-soft(-cut, -round, blend), other[k] - Math.min(CLEAR, m));
  };
  const D = new Float32Array(w * h).fill(NaN), part = new Int32Array(w * h), todo = new Int32Array(w * h), parts = [];
  const at = (k) => (D[k] === D[k] ? D[k] : (D[k] = depth(k)));
  for (const o of own) {
    const k = Math.floor((o.y - top) / cell) * w + Math.floor((o.x - left) / cell);
    const start = [k, k + 1, k + w, k + w + 1].reduce((a, b) => (at(b) > at(a) ? b : a));
    if (at(start) <= 0) continue;                            // somebody else lies on top of this member
    if (part[start]) { parts[part[start] - 1].push(o); continue; }
    const p = parts.push([o]);
    let n = 0;
    const go = (c) => { if (!part[c] && at(c) > 0) { part[c] = p; todo[n++] = c; } };
    go(start);
    while (n) { const c = todo[--n]; go(c - 1); go(c + 1); go(c - w); go(c + w); }
  }
  if (parts.length > 1) return parts.flatMap(some => groupAreas(some, strangers, pad, crowd, mates.concat(...parts.filter(p => p !== some)))).sort((a, b) => b.own.length - a.own.length);
  for (let k = 0; k < D.length; k++) if (!part[k] && !(D[k] <= 0)) D[k] = -1;      // never reached from a member
  const space = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const rings = outlines(D, w, h).map(r => sparse(r.map(([i, j]) => [left + i * cell, top + j * cell]))).filter(r => r.length > 2).sort((a, b) => space(b) - space(a));
  // A clearing round somebody measures at least 300 px²; smaller holes are nobody's.
  return parts.length && rings.length ? [{ own: parts[0], rings: rings.filter((r, i) => !i || space(r) > 150) }] : [];
}

/** Whether a point lies within a closed line. */
export function inside(ring, x, y) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ay = ring[i][1], by = ring[j][1];
    if ((ay > y) !== (by > y) && x < ((ring[j][0] - ring[i][0]) * (y - ay)) / (by - ay) + ring[i][0]) odd = !odd;
  }
  return odd;
}

/** The box round a line of points. */
export function extent(line) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const [x, y] of line) { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
  return b;
}

/** The closed lines along which a grid of numbers passes zero (marching squares). */
function outlines(D, w, h) {
  // A place on the line, between two neighbouring points of the grid: twice the first of them, plus one for a step down.
  const next = new Int32Array(w * h * 2).fill(-1), starts = [], out = [];
  const pass = (a, b) => Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1);
  const spot = (key) => {
    const down = key % 2, a = (key - down) / 2, t = D[a] / (D[a] - D[a + (down ? w : 1)]), i = a % w, j = (a - i) / w;
    return down ? [i, j + t] : [i + t, j];
  };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = j * w + i, on = D[a] > 0;
    if (on === D[a + 1] > 0 && on === D[a + w] > 0 && on === D[a + w + 1] > 0) continue;
    const c = [a, a + 1, a + w + 1, a + w], out = [], into = [];
    for (let k = 0; k < 4; k++) { const x = D[c[k]] > 0, y = D[c[(k + 1) % 4]] > 0; if (x && !y) out.push(k); else if (y && !x) into.push(k); }
    const at = (k) => pass(c[k], c[(k + 1) % 4]), full = out.length > 1 && D[c[0]] + D[c[1]] + D[c[2]] + D[c[3]] > 0;
    for (const k of out) { next[at(k)] = at(out.length === 1 ? into[0] : (k + (full ? 1 : 3)) % 4); starts.push(at(k)); }
  }
  for (const start of starts) {
    const ring = [];
    for (let k = start; next[k] >= 0;) { ring.push(spot(k)); const to = next[k]; next[k] = -1; k = to; }
    if (ring.length) out.push(ring);
  }
  return out;
}

/** A closed line with its points 7 px apart, or nearer if it is short. */
function sparse(ring) {
  const out = [], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), step = Math.min(7, ring.reduce((s, p, i) => s + far(p, ring[(i + 1) % ring.length]), 0) / 16);
  for (const p of ring) if (!out.length || far(p, out[out.length - 1]) >= step) out.push(p);
  return out;
}

/** A closed line with its corners rounded off, over at most 12 px to either side: per corner where the curve starts, the corner, where it ends. */
export function roundCorners(ring) {
  const n = ring.length;
  return n < 3 ? [] : ring.map((p, i) => {
    const towards = (q) => { const k = Math.min(0.5, 12 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    return [towards(ring[(i + n - 1) % n]), p, towards(ring[(i + 1) % n])];
  });
}

/** Add a line from roundCorners() to the current path. */
export function traceCurve(ctx, curve) {
  curve.forEach(([s, p, e], i) => { if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(p[0], p[1], e[0], e[1]); });
  if (curve.length) ctx.closePath();
}

/** The same as SVG path data. */
export function curveD(curve) {
  const f = (p) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`;
  let d = '', at = '';
  for (const [s, p, e] of curve) { const from = f(s); if (from !== at) d += (d ? 'L' : 'M') + from; at = f(e); d += `Q${f(p)} ${at}`; }
  return d && `${d}Z`;
}

/**
 * Where a hull's label goes: just outside the outline, as high up as there is
 * room for it.
 * @param {Array<[number,number]>} poly  as convexHull() gives it
 * @param {number} w  text width
 * @param {Array<{x,y,hw,hh}>} taken  boxes to stay clear of
 * @param {(spot:{x,y,hw}) => number} [rate]  how good a free place is otherwise: 0 is best, Infinity will not do
 * @returns {{x:number, y:number, hw:number}|null}
 */
export function hullLabelSpot(poly, w, taken = [], rate = () => 0) {
  const hw = w / 2, hh = 7, { x0, y0, x1, y1 } = extent(poly);
  const near = taken.filter(b => b.x + b.hw > x0 - w - 12 && b.x - b.hw < x1 + w + 12 && b.y + b.hh > y0 - 28 && b.y - b.hh < y1 + 28);
  // Points along the sides (the middle of each, then to its left and right) and the corners, each with a direction outwards
  // that keeps a label clear of the whole hull. Those right above and below come first.
  const sides = poly.map((p, i) => { const q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { p, q, l, ux: (q[1] - p[1]) / l, uy: (p[0] - q[0]) / l }; });
  const line = sides.flatMap(({ p, q, l, ux, uy }) => { const n = Math.ceil(l / 160); return Array.from({ length: l < 12 ? 0 : 2 * n - 1 }, (_, j) => { const t = 0.5 + (j % 2 ? -1 : 1) * Math.ceil(j / 2) / (2 * n); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, ux, uy]; }); });
  sides.forEach((s, i) => { const r = sides[(i || sides.length) - 1], up = s.ux * r.ux < 0 ? { ux: 0, uy: Math.sign(s.uy + r.uy) } : Math.abs(r.ux) < Math.abs(s.ux) ? r : s; line.push([...s.p, up.ux, up.uy]); });
  const steep = Math.max(8, hw / 8), aside = (u) => Math.max(-1, Math.min(1, steep * u));      // its middle right above or beside the point, else its corner next to it
  let best = null, least = Infinity;
  for (const [x, y, ux, uy] of line.sort((a, b) => Math.abs(a[2]) - Math.abs(b[2]))) {
    const at = { x: x + 4 * ux + hw * aside(ux), y: y + 4 * uy + hh * aside(uy), hw };
    if (least === 0 && at.y > best.y - 4) continue;                  // hardly any higher: the first will do
    if (near.some(b => Math.abs(b.x - at.x) < b.hw + hw + 4 && Math.abs(b.y - at.y) < b.hh + hh + 2)) continue;
    const r = rate(at);
    if (r < least || (r === least && best && at.y < best.y - 4)) { best = at; least = r; }
  }
  return best;
}
