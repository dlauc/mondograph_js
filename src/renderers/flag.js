// Flag drawing. Image loading/caching lives in ../flagStore.js; this module
// only paints. Flags are bundled local assets, preloaded by the host app, so
// they are normally ready at first paint; a short fade-in covers any straggler.
import { getFlag } from '../flagStore.js';
import { reach } from '../shapes.js';

export { resolveFlagUrl } from '../flagStore.js';
export { clearFlagCache } from '../flagStore.js';

const disc = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };

/** Paint a circular flag clipped to (x,y,r); nothing while it loads. */
function paintFlagDisc(ctx, iso, x, y, r, f = getFlag(iso)) {
  if (!f) return;
  ctx.save();
  ctx.globalAlpha *= f.alpha;
  disc(ctx, x, y, r);
  ctx.clip();
  ctx.drawImage(f.img, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/**
 * Draw a flag node (country circle with flag image fill) and its name below.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} node   must have imageUrl or iso2, label
 * @param {object} look   from looks.js
 */
export function drawFlagNode(ctx, node, look, x, y, theme, noText) {
  const r = look.r;
  disc(ctx, x, y + 2, r + 0.5);
  ctx.fillStyle = theme.shadow ?? 'rgba(30,30,45,0.12)';
  ctx.fill();
  disc(ctx, x, y, r);
  ctx.fillStyle = theme.badgeBacking ?? '#ffffff';
  ctx.fill();
  paintFlagDisc(ctx, node.imageUrl || node.iso2 || node.id, x, y, r);
  disc(ctx, x, y, r);
  ctx.strokeStyle = look.ring;
  ctx.lineWidth = look.lw;
  ctx.setLineDash([]);
  ctx.stroke();
  if (noText) return;
  ctx.font = `500 11px ${theme.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = theme.labelBackground ?? theme.background;
  ctx.strokeText(node.label ?? '', x, y + r + 14);
  ctx.fillStyle = theme.nodeLabel ?? '#22202b';
  ctx.fillText(node.label ?? '', x, y + r + 14);
}

/** Whether a node carries small country flags on its rim. */
export function hasBadges(node) {
  return !!(node.countriesData || node.flags?.length || node.countries?.length);
}

/**
 * Where a node's small flags go, from its centre: [{iso, x, y, r}]. From
 * `countriesData` sized by bearers and spread around it, else the first three
 * of `flags` / `countries` in a row at the upper right.
 */
export function badgeSpots(node, look) {
  if (node.countriesData) {
    const top = Object.entries(node.countriesData)
      .filter(([k, d]) => k !== 'world' && (d?.bearers ?? 0) > 0)
      .sort((a, b) => b[1].bearers - a[1].bearers).slice(0, 3);
    return top.map(([iso, d], i) => {
      const a = (i / top.length) * Math.PI * 2 - Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a);
      const r = 4 + 4 * Math.sqrt(d.bearers / top[0][1].bearers);
      const dist = reach(look, ux, uy) + r + 4;
      return { iso: iso.toUpperCase(), x: ux * dist, y: uy * dist, r };
    });
  }
  const list = (node.flags?.length ? node.flags : node.countries ?? []).filter(Boolean).slice(0, 3);
  const d = reach(look, Math.SQRT1_2, -Math.SQRT1_2) * Math.SQRT1_2;
  return list.map((iso, i) => ({ iso, x: d + (i - (list.length - 1) / 2) * 11, y: -d, r: 8 }));
}

/** Small flags on a node's rim. */
export function drawBadges(ctx, node, look, x, y, theme) {
  for (const b of badgeSpots(node, look)) drawFlagOrb(ctx, b.iso, x + b.x, y + b.y, b.r, theme);
}

/** A single circular flag badge with a light backing and a hairline border; nothing until (or unless) the flag has loaded. */
export function drawFlagOrb(ctx, iso, x, y, r, theme) {
  const f = getFlag(iso);
  if (!f) return;
  disc(ctx, x, y, r + 1);
  ctx.fillStyle = theme.badgeBacking ?? '#ffffff';
  ctx.fill();
  paintFlagDisc(ctx, iso, x, y, r, f);
  disc(ctx, x, y, r + 1);
  ctx.strokeStyle = theme.badgeBorder ?? 'rgba(20,20,30,0.14)';
  ctx.lineWidth = 0.8;
  ctx.setLineDash([]);
  ctx.stroke();
}
