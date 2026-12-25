// Drawing of names (discs and pills) and "+N" stubs, from their looks.
// Everything that shares a colour goes into one path and everything that
// shares a font is written together, so a frame costs few canvas calls.

import { outlinePath } from '../shapes.js';
import { lineFont } from '../looks.js';

const push = (map, key, v) => { const l = map.get(key); if (l) l.push(v); else map.set(key, [v]); };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{look:object, lp?:object|null, x:number, y:number, opacity:number}>} items
 *   `lp` is the label placement: {text, dx, dy, size?, inside, hidden}
 * @param {object} theme
 * @param {{noText?:(it:object)=>boolean, noSub?:boolean, sprite?:(look:object)=>({canvas:object, half:number}|null)}} [o]
 *   `sprite` gives a ready-made picture of a disc: used while a large scene moves
 */
export function drawLooks(ctx, items, theme, o = {}) {
  const levels = new Map();
  for (const it of items) {
    const a = Math.round(it.opacity * it.look.alpha * 20) / 20;
    if (a > 0) push(levels, a, it);
  }
  ctx.save();
  ctx.setLineDash([]);
  for (const [alpha, all] of [...levels].sort((a, b) => a[0] - b[0])) {      // faint ones below
    ctx.globalAlpha = alpha;
    const list = !o.sprite ? all : all.filter(({ look, x, y }) => {
      const s = o.sprite(look);
      if (s) ctx.drawImage(s.canvas, x - s.half, y - s.half, 2 * s.half, 2 * s.half);
      return !s;
    });

    // A flat shadow, two pixels down: depth without the cost of a blur.
    ctx.beginPath();
    for (const { look, x, y } of list) outlinePath(ctx, x, y + 2, look, 0.4);
    ctx.fillStyle = theme.shadow ?? 'rgba(30,30,45,0.12)';
    ctx.fill();

    const fills = new Map(), rings = new Map();
    for (const it of list) {
      push(fills, it.look.fill, it);
      if (it.look.ring) push(rings, `${it.look.ring}|${it.look.lw}|${it.look.dash ?? ''}`, it);
    }
    for (const [fill, group] of fills) {
      ctx.beginPath();
      for (const { look, x, y } of group) outlinePath(ctx, x, y, look);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    for (const group of rings.values()) {
      const { ring, lw, dash } = group[0].look;
      ctx.beginPath();
      for (const { look, x, y } of group) outlinePath(ctx, x, y, look);
      ctx.strokeStyle = ring;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash ?? []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    drawText(ctx, all, theme, o);
  }
  ctx.restore();
}

function drawText(ctx, list, theme, o) {
  const inside = new Map(), outside = [];
  for (const it of list) {
    const { look, lp, x, y } = it;
    if (!look.lines || o.noText?.(it)) continue;
    const out = look.below || (lp && !lp.inside && !lp.hidden);
    look.lines.forEach((l, i) => {
      if (i && o.noSub) return;
      const size = !i && lp?.size ? lp.size : l.size, font = size === l.size ? l.font : lineFont(l, size, theme);
      if (i) { push(inside, font, [l.t, x, y + (out || lp?.hidden ? l.alone : l.y), l.fill]); return; }
      if (look.below) outside.push([l.t, x, y + look.hh + 13, theme.nodeLabel ?? l.fill, font]);
      else if (lp?.hidden) return;
      else if (out) outside.push([lp.text, x + lp.dx, y + lp.dy + size * 0.35, theme.nodeLabel ?? l.fill, font]);
      else push(inside, font, [lp ? lp.text : l.t, x, y + l.y, l.fill]);
    });
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let fill = '';
  for (const [font, texts] of inside) {
    ctx.font = font;
    for (const [t, x, y, f] of texts) {
      if (f !== fill) ctx.fillStyle = fill = f;
      ctx.fillText(t, x, y);
    }
  }
  if (!outside.length) return;
  ctx.lineWidth = 3;                                // a halo keeps outside names readable over lines
  ctx.lineJoin = 'round';
  ctx.strokeStyle = theme.labelBackground ?? theme.background;
  for (const [t, x, y, f, font] of outside) {
    ctx.font = font;
    ctx.strokeText(t, x, y);
    ctx.fillStyle = f;
    ctx.fillText(t, x, y);
  }
}
