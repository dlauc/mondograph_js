// Keep nodes apart. The radial layouts place centres; they do not know how
// wide a name is. This pass pushes overlapping outlines apart, each as little
// as possible, and only when the area is too small lets the picture grow (the
// view then zooms out to show it all). Same input, same result.

import { gapBetween, crosses } from '../shapes.js';

/**
 * @param {Map<string,{x:number,y:number}>} targets  changed in place
 * @param {Map<string,{hw:number,hh:number,rr:number,dy?:number,fixed?:boolean}>} shapes  outlines of the nodes to
 *   keep apart; `dy` is how far the outline's centre lies below the node's (names under a disc, chips)
 * @param {{W:number, H:number, cx?:number, cy?:number, gap?:number, margin?:number, rounds?:number, passes?:number, maxGrow?:number}} o
 * @returns {number} how much the area had to grow (1 = not at all)
 */
export function declutter(targets, shapes, o) {
  const cx = o.cx ?? o.W / 2, cy = o.cy ?? o.H / 2, gap = o.gap ?? 8, margin = o.margin ?? 8;
  const rounds = o.rounds ?? 40, maxGrow = o.maxGrow ?? 2.4;
  const items = [];
  for (const [id, s] of shapes) {
    const p = targets.get(id);
    if (p) items.push({ id, x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr, dy: s.dy ?? 0, fixed: !!s.fixed });
  }
  const n = items.length;
  // The widest nodes settle first, so small ones make room for them.
  items.sort((a, b) => b.fixed - a.fixed || b.hw * b.hh - a.hw * a.hh);

  // Only pairs that are near each other can touch: a sweep from top to bottom
  // finds them (names are wide and flat, so few share a height). The list is
  // made again once nodes have moved far enough for another pair to come close.
  // In a crowd that is every round: there it holds only what overlaps right now.
  const crowd = n > 150, reach = crowd ? 0 : 36, tallest = items.reduce((m, a) => Math.max(m, a.hh), 0);
  const sweep = items.slice();
  let near = null, drift = 0;      // near: i * n + j for each pair i < j
  const pairs = () => {
    items.forEach((a, i) => { a.i = i; a.x0 = a.x; a.y0 = a.y; });
    sweep.sort((a, b) => a.y - b.y || a.i - b.i);
    const found = [];
    for (let p = 0; p < n; p++) {
      const a = sweep[p], far = a.y + a.hh + tallest + gap + reach;
      for (let q = p + 1; q < n && sweep[q].y < far; q++) {
        const b = sweep[q];
        if (Math.abs(b.x - a.x) >= a.hw + b.hw + gap + reach || b.y - a.y >= a.hh + b.hh + gap + reach || (a.fixed && b.fixed)) continue;
        found.push(a.i < b.i ? a.i * n + b.i : b.i * n + a.i);
      }
    }
    near = crowd ? found : Float64Array.from(found).sort();
    drift = 0;
  };

  // When the nodes need more room than the window has, no amount of pushing
  // helps: enlarge the drawing first, by what their areas ask for.
  const need = items.reduce((s, a) => s + (2 * a.hw + gap) * (2 * a.hh + gap) * (a.rr >= a.hh ? 0.8 : 1), 0) / (0.6 * o.W * o.H);
  let grow = Math.max(1, Math.min(maxGrow, Math.sqrt(need)));
  if (grow > 1) for (const a of items) if (!a.fixed) { a.x = cx + (a.x - cx) * grow; a.y = cy + (a.y - cy) * grow; }
  for (let pass = 1; ; pass++) {
    const bx = (o.W / 2) * grow - margin, by = (o.H / 2) * grow - margin;
    let moved = true;
    for (let k = 0; k < rounds && moved; k++) {
      moved = false;
      if (!near || drift * 2 > reach) pairs();
      for (const pair of near) {
        const i = Math.floor(pair / n), a = items[i], b = items[pair - i * n];
        let dx = b.x - a.x, dy = b.y - a.y;
        const px = a.hw + b.hw + gap - Math.abs(dx);
        if (px <= 0) continue;
        const py = a.hh + b.hh + gap - Math.abs(dy);
        if (py <= 0) continue;
        const d = gap - gapBetween(a, b);
        if (d <= 0.05) continue;
        if (Math.abs(dx) + Math.abs(dy) < 0.01) { dx = i % 2 ? 1 : -1; dy = i % 3 ? 0.4 : -0.4; }
        let mx = 0, my = 0;
        if (a.hw === a.hh && b.hw === b.hh) {      // two discs: straight apart
          const len = Math.hypot(dx, dy);
          mx = (dx / len) * d; my = (dy / len) * d;
        } else if (py <= px) my = Math.min(py, d * 1.4) * Math.sign(dy || 1);
        else mx = Math.min(px, d * 1.4) * Math.sign(dx || 1);
        const wa = a.fixed ? 0 : b.fixed ? 1 : 0.5;
        a.x -= mx * wa; a.y -= my * wa;
        b.x += mx * (1 - wa); b.y += my * (1 - wa);
        moved = true;
      }
      for (const a of items) {
        if (a.fixed) continue;
        a.x = Math.max(cx - bx + a.hw, Math.min(cx + bx - a.hw, a.x));
        a.y = Math.max(cy - by + a.hh, Math.min(cy + by - a.hh, a.y));
        drift = Math.max(drift, Math.abs(a.x - a.x0), Math.abs(a.y - a.y0));
      }
    }
    if (!moved || grow >= maxGrow || pass === o.passes) break;
    grow *= 1.08;
    for (const a of items) {
      if (a.fixed) continue;
      a.x = cx + (a.x - cx) * 1.05;
      a.y = cy + (a.y - cy) * 1.05;
    }
    near = null;
  }
  for (const a of items) if (!a.fixed) targets.set(a.id, { x: a.x, y: a.y - a.dy });
  return grow;
}

/**
 * A crowd: hundreds of nodes. Pushing pairs apart would take too many rounds, so
 * everybody is given a free place, those meant to be near the centre first, evenly
 * all the way round. No two overlap, whatever the crowd. Nodes of much the same
 * size get seats in a honeycomb, each the nearest to where it was meant to be.
 * If sizes differ, each goes out on its own ray, or one beside it, until there is room.
 *
 * @param {Map<string,{x:number,y:number}>} targets  changed in place
 * @param {Map<string,{hw:number,hh:number,rr:number,dy?:number,fixed?:boolean}>} shapes  as for declutter()
 * @param {{W:number, H:number, cx?:number, cy?:number, gap?:number}} o
 */
export function seat(targets, shapes, o) {
  const cx = o.cx ?? o.W / 2, cy = o.cy ?? o.H / 2, gap = o.gap ?? 3, items = [], fixed = [];
  let hw = 0, hh = 0, area = 0, round = true;
  for (const [id, s] of shapes) {
    const p = targets.get(id);
    if (!p) continue;
    const it = { id, x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr, dy: s.dy ?? 0 };
    if (s.fixed) { fixed.push(it); continue; }
    items.push(it);
    hw = Math.max(hw, s.hw); hh = Math.max(hh, s.hh); area += (2 * s.hw + gap) * (2 * s.hh + gap);
    if (s.hw !== s.hh || s.rr < s.hw) round = false;
  }
  if (!items.length) return;
  const dx = 2 * hw + gap, dy = (2 * hh + gap) * (round ? Math.sqrt(3) / 2 : 1), alike = items.length * dx * dy < 1.6 * area;
  // Room for all in an ellipse of the window's shape, or in as much more as they need.
  const need = (alike ? (items.length * dx * dy) / 0.9 : area / 0.85) + fixed.reduce((s, f) => s + 4 * (f.hw + hw) * (f.hh + hh), 0);
  const grow = Math.max(1, Math.sqrt(need / ((Math.PI / 4) * o.W * o.H)));
  for (const a of items) {
    a.x = cx + (a.x - cx) * grow; a.y = cy + (a.y - cy) * grow;
    a.far = Math.round(Math.hypot((a.x - cx) * (o.H / o.W), a.y - cy) / dy);
    a.turn = Math.atan2(a.y - cy, a.x - cx);
  }
  items.sort((a, b) => a.turn - b.turn);
  items.forEach((a, i) => { a.turn = (i * 0.6180339887) % 1; });
  items.sort((a, b) => a.far - b.far || a.turn - b.turn);
  (alike ? honeycomb : outwards)(items, fixed, { cx, cy, gap, dx, dy, hw, hh, rr: round ? hw : 0 });
  for (const a of items) targets.set(a.id, { x: a.x, y: a.y - a.dy });
}

function honeycomb(items, fixed, { cx, cy, gap, dx, dy, hw, hh, rr }) {
  const taken = new Set();
  for (const a of items) {
    const r0 = Math.round((a.y - cy) / dy);
    let best = Infinity, key = 0, x = 0, y = 0;
    for (let k = 0; k * dy - dy / 2 < best; k++) for (const row of k ? [r0 - k, r0 + k] : [r0]) {
      const sy = cy + row * dy, up = (sy - a.y) ** 2, x0 = cx + (row & 1 ? dx / 2 : 0), c0 = Math.round((a.x - x0) / dx);
      for (const way of [1, -1]) for (let c = way > 0 ? c0 : c0 - 1; ; c += way) {
        const sx = x0 + c * dx, d = Math.sqrt(up + (sx - a.x) ** 2);
        if (d >= best) break;
        const no = row * 65536 + c;
        if (taken.has(no) || fixed.some(f => gapBetween(f, { x: sx, y: sy, hw, hh, rr }) < gap)) continue;
        best = d; key = no; x = sx; y = sy;
        break;
      }
    }
    taken.add(key);
    a.x = x; a.y = y;
  }
}

function outwards(items, fixed, { cx, cy, gap }) {
  const SIDE = 64, grid = new Map();                      // who stands (partly) in each square
  const squares = (b, f) => {
    const x1 = Math.floor((b.x + b.hw + gap) / SIDE), y1 = Math.floor((b.y + b.hh + gap) / SIDE);
    for (let i = Math.floor((b.x - b.hw - gap) / SIDE); i <= x1; i++) for (let j = Math.floor((b.y - b.hh - gap) / SIDE); j <= y1; j++) {
      const found = f(i * 65536 + j);
      if (found) return found;
    }
    return null;
  };
  const put = (b) => { b.disc = b.hw === b.hh && b.rr >= b.hw; squares(b, (k) => { const l = grid.get(k); if (l) l.push(b); else grid.set(k, [b]); }); };
  const inTheWay = (b) => squares(b, k => grid.get(k)?.find(q => gapBetween(q, b) < gap));
  /** How far from the centre `a`, going out in direction (ux, uy), has got past `q`. */
  const past = (a, q, ux, uy) => {
    const mx = q.x - cx, my = q.y - cy;
    if (q.disc && a.hw === a.hh && a.rr >= a.hw) { const along = mx * ux + my * uy, r = a.hw + q.hw + gap; return along + Math.sqrt(Math.max(0, r * r - (mx * mx + my * my - along * along))); }
    const x = Math.abs(ux) < 1e-6 ? Infinity : (mx + Math.sign(ux) * (a.hw + q.hw + gap)) / ux, y = Math.abs(uy) < 1e-6 ? Infinity : (my + Math.sign(uy) * (a.hh + q.hh + gap)) / uy;
    return Math.min(x, y);
  };
  fixed.forEach(put);
  items.forEach((a, i) => {
    const far = Math.hypot(a.x - cx, a.y - cy), at = far < 1 ? i * 2.4 : Math.atan2(a.y - cy, a.x - cx), side = Math.min(0.5, (a.hw + a.hh) / 2 / Math.max(far, 40));
    let best = Infinity, x = a.x, y = a.y;
    for (const turn of [0, 1, -1, 2, -2]) {
      const ux = Math.cos(at + turn * side), uy = Math.sin(at + turn * side), extra = Math.abs(turn) * side * far * 0.5;
      for (let r = far; r + extra < best;) {
        a.x = cx + ux * r; a.y = cy + uy * r;
        const q = inTheWay(a);
        if (q) { r = Math.max(r + 0.5, past(a, q, ux, uy) + 0.01); continue; }
        best = r + extra; x = a.x; y = a.y;
      }
    }
    a.x = x; a.y = y;
    put(a);
  });
}

/**
 * Room for newcomers. Each stays where it was meant to go if that is free,
 * else takes the nearest free place around it (of several, the one closest to
 * `near`). Nobody else moves.
 * @param {Map<string,{x:number,y:number}>} targets  changed in place
 * @param {Map<string,{hw:number,hh:number,rr:number,dy?:number}>} shapes  outlines of all nodes, as for declutter()
 * @param {string[]} ids  the newcomers
 * @param {{near?:{x:number,y:number}, gap?:number}} [o]
 */
export function findRoom(targets, shapes, ids, { near, gap = 8 } = {}) {
  const at = (id) => { const p = targets.get(id), s = shapes.get(id); return { x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr }; };
  const fresh = new Set(ids), taken = [];
  for (const id of shapes.keys()) if (!fresh.has(id) && targets.has(id)) taken.push(at(id));
  for (const id of fresh) {
    if (!shapes.has(id) || !targets.has(id)) continue;
    const s = at(id), to = near ?? s;
    const free = (x, y) => {
      for (const o of taken) if (Math.abs(o.x - x) < o.hw + s.hw + gap && Math.abs(o.y - y) < o.hh + s.hh + gap && gapBetween(o, { ...s, x, y }) < gap) return false;
      return true;
    };
    let best = free(s.x, s.y) ? s : null;
    for (let r = 12; !best && r < 2400; r += 12) {
      const n = Math.max(8, Math.round(r / 4));
      let d = Infinity;
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, far = Math.hypot(x - to.x, y - to.y);
        if (far < d - 0.01 && free(x, y)) { best = { x, y }; d = far; }
      }
    }
    if (best) { s.x = best.x; s.y = best.y; }
    targets.set(id, { x: s.x, y: s.y - (shapes.get(id).dy ?? 0) });
    taken.push(s);
  }
}

/**
 * Rows of a layered graph: keep each row's order and give every node its own
 * width, and move rows apart when they are too tight. `axis` is the direction
 * along a row ('x' for top-to-bottom layouts, 'y' for left-to-right).
 */
export function spreadRows(targets, shapes, layers, o) {
  const along = o.axis ?? 'x', across = along === 'x' ? 'y' : 'x';
  const half = (s, d) => (d === 'x' ? s.hw : s.hh), gap = o.gap ?? 14;
  const rows = new Map();
  for (const [id, l] of layers) if (shapes.has(id) && targets.has(id)) { if (!rows.has(l)) rows.set(l, []); rows.get(l).push(id); }
  const list = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(r => r[1]);
  for (const row of list) {
    row.sort((a, b) => targets.get(a)[along] - targets.get(b)[along]);
    const at = row.map(id => targets.get(id)[along]), to = at.slice();
    for (let i = 1; i < row.length; i++) to[i] = Math.max(to[i], to[i - 1] + half(shapes.get(row[i - 1]), along) + half(shapes.get(row[i]), along) + gap);
    const shift = at.reduce((s, v, i) => s + v - to[i], 0) / row.length;
    row.forEach((id, i) => { targets.set(id, { ...targets.get(id), [along]: to[i] + shift }); });
  }
  let push = 0;
  for (let i = 1; i < list.length; i++) {
    const thick = (row) => Math.max(...row.map(id => half(shapes.get(id), across)));
    const y0 = targets.get(list[i - 1][0])[across], y1 = targets.get(list[i][0])[across] + push;
    const need = thick(list[i - 1]) + thick(list[i]) + (o.rowGap ?? 34);
    if (y1 - y0 < need) push += need - (y1 - y0);
    if (push) for (const id of list[i]) targets.set(id, { ...targets.get(id), [across]: targets.get(id)[across] + push });
  }
}

/**
 * Put each sector's caption next to one of its own nodes, on the side away
 * from the centre, clear of nodes and other captions, not on the end of that node's
 * lines if there is another place, and where it makes the drawing, as shown in a
 * window of W × H, least smaller.
 *
 * @param {Array<{family:string}>} sectors
 * @param {Map<string,{x,y}>} targets
 * @param {Map<string,{hw,hh,rr,dy?}>} shapes
 * @param {{cx:number, cy:number, sx:number, sy:number, familyOf:(id:string)=>string, text:(family:string)=>({t:string,w:number,lines?:string[]}|null),
 *   edges?:Array<{from:string,to:string}>, W?:number, H?:number, placed?:Array<object>, window?:object, buttons?:object}} o  `placed` captions stay where they are; the others keep inside `window` and off the `buttons`, if given
 * @returns {Array<{family:string, t:string, lines:string[], x:number, y:number, hw:number, hh:number}>}
 */
export function placeCaptions(sectors, targets, shapes, o) {
  const placed = [...(o.placed ?? [])], had = placed.length, { window: w, buttons } = o;
  const hidden = (at) => !!w && (gapBetween(at, buttons) < 2 || Math.abs(at.x - w.x) > w.hw - at.hw || Math.abs(at.y - w.y) > w.hh - at.hh);
  const solid = [...shapes].map(([id, s]) => { const p = targets.get(id); return { id, x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr }; });
  const all = [...solid, ...placed];
  let x0 = Math.min(...all.map(s => s.x - s.hw)), x1 = Math.max(...all.map(s => s.x + s.hw));
  let y0 = Math.min(...all.map(s => s.y - s.hh)), y1 = Math.max(...all.map(s => s.y + s.hh));
  const size = (w, h) => Math.min((o.W ?? 1) / w, (o.H ?? 1) / h), ends = new Map();
  for (const e of o.edges ?? []) for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) { const p = targets.get(b); if (p) { if (!ends.has(a)) ends.set(a, []); ends.get(a).push(p); } }
  const far = (p) => Math.hypot((p.x - o.cx) / o.sx, (p.y - o.cy) / o.sy);
  // Sectors with few nodes have the fewest places to choose from: they go first.
  const list = sectors.map(sec => ({ sec, c: o.text(sec.family), own: solid.filter(s => o.familyOf(s.id) === sec.family) }))
    .filter(x => x.c && x.own.length).sort((a, b) => a.own.length - b.own.length);
  for (const { sec, c, own } of list) {
    const lines = c.lines ?? [c.t], hw = c.w / 2, hh = 1.5 + 6.5 * lines.length, max = Math.max(...own.map(far));
    let best = null;
    for (const s of own) {
      const d = Math.hypot(s.x - o.cx, s.y - o.cy) || 1, ux = (s.x - o.cx) / d, uy = (s.y - o.cy) / d;
      const spots = [];
      for (const v of [-1, 1]) for (const f of [0, 0.5, -0.5, 1, -1]) spots.push({ x: s.x + f * hw, y: s.y + v * (s.hh + hh + 3), out: v * uy, shift: Math.abs(f) });
      for (const v of [-1, 1]) spots.push({ x: s.x + v * (s.hw + hw + 7), y: s.y, out: v * ux, shift: 0 });
      for (const p of spots) {
        const at = { x: p.x, y: p.y, hw, hh, rr: 0 };
        if (hidden(at) || solid.some(q => q !== s && gapBetween(at, q) < 4) || placed.some(q => gapBetween(at, q) < 7)) continue;
        const wider = Math.max(0, x0 - (p.x - hw)) + Math.max(0, p.x + hw - x1), higher = Math.max(0, y0 - (p.y - hh)) + Math.max(0, p.y + hh - y1);
        const loss = 1 - size(x1 - x0 + wider, y1 - y0 + higher) / size(x1 - x0, y1 - y0);
        const on = (ends.get(s.id) ?? []).some(q => crosses(at, s.x, s.y, q.x, q.y));        // that line would seem to end at the caption
        const cost = (1 - p.out) * 34 + (max - far(s)) * 0.22 + p.shift * 12 + (wider + higher) * 0.2 + loss * 240 + (on ? 36 : 0);
        if (!best || cost < best.cost) best = { cost, at };
      }
    }
    if (!best) continue;
    const { x, y } = best.at;
    x0 = Math.min(x0, x - hw); x1 = Math.max(x1, x + hw); y0 = Math.min(y0, y - hh); y1 = Math.max(y1, y + hh);
    placed.push({ family: sec.family, t: c.t, lines, ...best.at });
  }
  return placed.slice(had);
}
