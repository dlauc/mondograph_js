// Drawing operations. A card is described once as a short list of primitives
// in its own coordinates (0,0 = the card's centre) and then painted on the
// canvas or written as SVG, so an export always matches the screen.
//
//   {k:'box',  x, y, w, h, r, fill?, stroke?, lw?, dash?}
//   {k:'text', x, y, t, size, weight, family, fill, align?, italic?}   y = alphabetic baseline
//   {k:'path', d, x, y, s, fill?, stroke?, lw?}               d on its own grid, scaled by s

import { roundRectPath } from './shapes.js';
import { escapeXml } from './svg.js';

const paths = new Map();
function path2d(d) {
  if (typeof Path2D === 'undefined') return null;
  let p = paths.get(d);
  if (!p) paths.set(d, p = new Path2D(d));
  return p;
}

/** Paint operations at the context's current origin. */
export function paintOps(ctx, ops) {
  let font = '';
  ctx.setLineDash([]);
  ctx.textBaseline = 'alphabetic';
  for (const o of ops) {
    if (o.k === 'box') {
      ctx.beginPath();
      roundRectPath(ctx, o.x, o.y, o.w, o.h, o.r ?? 0);
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke && o.lw !== 0) {
        ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw ?? 1;
        if (o.dash) ctx.setLineDash(o.dash);
        ctx.stroke();
        if (o.dash) ctx.setLineDash([]);
      }
    } else if (o.k === 'text') {
      const f = o.f ?? (o.f = `${o.italic ? 'italic ' : ''}${o.weight ?? 400} ${o.size}px ${o.family}`);
      if (f !== font) { ctx.font = f; font = f; }
      ctx.fillStyle = o.fill;
      ctx.textAlign = o.align ?? 'left';
      ctx.fillText(o.t, o.x, o.y);
    } else if (o.k === 'path') {
      const p = path2d(o.d);
      if (!p) continue;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(o.s ?? 1, o.s ?? 1);
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(p); }
      if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw ?? 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(p); }
      ctx.restore();
    }
  }
}

const n = (v) => Math.round(v * 100) / 100;
const ANCHOR = { center: 'middle', right: 'end' };

/**
 * A colour in SVG; `kind` is fill or stroke, `alpha` an opacity on top of the colour's own. Both stand beside
 * the colour: some programs ignore what #rrggbbaa and rgba() say, and draw a pale bar as a full one.
 */
export function ink(kind, c, alpha) {
  if (c === 'transparent') return `${kind}="none"`;
  const hex = /^(#[\da-f]{6})([\da-f]{2})$/i.exec(c), rgba = /^rgba\(((?:[\d.%\s]+,){2}[\d.%\s]+)(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
  const all = Math.round(1000 * (alpha ?? 1) * (hex ? parseInt(hex[2], 16) / 255 : rgba?.[2] ?? 1)) / 1000;
  return `${kind}="${hex?.[1] ?? (rgba ? `rgb(${rgba[1]})` : escapeXml(c))}"${all < 1 ? ` ${kind}-opacity="${all}"` : ''}`;
}

/** The same operations as SVG markup. */
export function opsToSVG(ops) {
  return ops.map((o) => {
    const paint = (o.fill ? ink('fill', o.fill) : 'fill="none"') + (o.stroke && o.lw !== 0 ? ` ${ink('stroke', o.stroke)} stroke-width="${n(o.lw ?? 1)}"${o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : ''}` : '');
    if (o.k === 'box') return `<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" rx="${n(Math.min(o.r ?? 0, o.w / 2, o.h / 2))}" ${paint}/>`;
    if (o.k === 'path') return `<path d="${o.d}" transform="translate(${n(o.x)} ${n(o.y)}) scale(${n(o.s ?? 1)})" stroke-linecap="round" stroke-linejoin="round" ${paint}/>`;
    const anchor = ANCHOR[o.align] ? ` text-anchor="${ANCHOR[o.align]}"` : '';
    return `<text x="${n(o.x)}" y="${n(o.y)}"${anchor} font-size="${n(o.size)}" font-weight="${o.weight ?? 400}"${o.italic ? ' font-style="italic"' : ''} font-family="${escapeXml(o.family)}" ${ink('fill', o.fill)}>${escapeXml(o.t)}</text>`;
  }).join('');
}
