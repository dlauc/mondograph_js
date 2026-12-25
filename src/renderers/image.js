import { assetReady } from '../assets.js';

const cache = new Map();

/**
 * Draw an image node (person avatar). Falls back to initials if the image is
 * unavailable or loading.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} node   may have imageUrl; label
 * @param {object} look   from looks.js
 * @param {object} theme  resolveTheme() output
 */
export function drawImageNode(ctx, node, look, x, y, theme, noText) {
  const r = look.r;
  const bitmap = cache.get(node.imageUrl);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (bitmap && bitmap !== 'loading' && bitmap !== 'error') {
    ctx.save();
    ctx.clip();
    ctx.drawImage(bitmap, x - r, y - r, r * 2, r * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = theme.nodeFill ?? '#020f20';
    ctx.fill();
    drawInitials(ctx, node.label, x, y, r, theme);
    if (node.imageUrl && !bitmap) load(node.imageUrl);
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = look.ring;
  ctx.lineWidth = look.lw;
  ctx.setLineDash([]);
  ctx.stroke();
  if (noText || !node.label) return;
  ctx.font = `600 12px ${theme.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = theme.labelBackground ?? theme.background;
  ctx.strokeText(node.label, x, y + r + 15);
  ctx.fillStyle = theme.nodeLabel ?? '#22202b';
  ctx.fillText(node.label, x, y + r + 15);
}

function drawInitials(ctx, label, x, y, r, theme) {
  const initials = String(label ?? '?').split(' ').map(w => w[0] ?? '').join('').slice(0, 2).toUpperCase();
  ctx.fillStyle    = theme.centerGlow;
  ctx.font         = `700 ${Math.round(r * 0.6)}px ${theme.font}`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, x, y);
}

function load(url) {
  cache.set(url, 'loading');
  fetch(url)
    .then(r => r.blob())
    .then(blob => createImageBitmap(blob))
    .then(bitmap => { cache.set(url, bitmap); assetReady(); })
    .catch(() => cache.set(url, 'error'));
}

export function clearImageCache() { cache.clear(); }
