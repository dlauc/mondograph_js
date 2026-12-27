// Cards: people in a family tree, parcels, owners and charges in an ownership
// view. Each card is a list of drawing operations around its centre, built
// once per node and style, so a frame only paints.
//
// What a card is never depends on colour alone: people have a square (male),
// round (female) or open (unknown) sign, as in genograms; everything else has
// an icon; a possible heir has a dashed border.

import { typeColor } from '../theme.js';
import { ICONS, typeIcon } from '../icons.js';
import { wrapText } from '../textfit.js';
import { sexOf } from '../layouts/kinship.js';
import { shareText } from '../layouts/ownership.js';

const lum = (hex) => {
  const v = parseInt(hex.slice(1), 16);
  const c = [v >> 16, (v >> 8) & 255, v & 255].map(x => { const s = x / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
/** White or near-black, whichever reads better on `fill`. */
export function inkOn(fill) {
  if (!/^#[0-9a-f]{6}$/i.test(fill)) return '#ffffff';
  const l = lum(fill);
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.06 ? '#ffffff' : '#10141c';
}

/** '#rrggbb' at an opacity; any other colour comes back unchanged. */
const soft = (c, a) => (/^#[0-9a-f]{6}$/i.test(c) ? c + Math.round(a * 255).toString(16).padStart(2, '0') : c);

/** "1868–1941", "* 1868" (born), "† 1941" (died), or whatever `years` says. */
export function lifeSpan(node) {
  if (node.years) return String(node.years);
  const b = node.birth, d = node.death;
  if (b != null && d != null) return `${b}–${d}`;
  if (b != null) return `* ${b}`;
  if (d != null) return `† ${d}`;
  return '';
}

export function initials(label) {
  const w = String(label ?? '').replace(/\(.*?\)/g, ' ').split(/[\s-]+/).filter(x => /^\p{Lu}/u.test(x));
  const list = w.length ? w : [String(label ?? '').trim() || '?'];
  return ([...list[0]][0] + (list.length > 1 ? [...list[list.length - 1]][0] : '')).toUpperCase();
}

/** What stands on a card as its name: the label, "?" for an empty one. */
export const nameOf = (node) => String(node.label ?? node.id ?? '').trim() || '?';

const text = (x, y, t, size, weight, fill, family, align) => ({ k: 'text', x, y, t, size, weight, fill, family, align });

/** Lines stacked around the middle: [{t, size, lh, weight, fill, family}] at x. */
function stacked(x, lines, align, mid = 0) {
  let y = mid - lines.reduce((s, l) => s + l.lh, 0) / 2;
  return lines.map((l) => {
    const op = text(x, y + l.lh / 2 + l.size * 0.35, l.t, l.size, l.weight ?? 400, l.fill, l.family, align);
    y += l.lh;
    return op;
  });
}

/** The person sign: a square, a disc, or an open ring. */
function sign(x, y, s, sex, tone, surface) {
  const r = sex === 'M' ? s * 0.22 : s / 2;
  return { k: 'box', x: x - s / 2, y: y - s / 2, w: s, h: s, r, fill: sex === 'U' ? surface : tone, stroke: tone, lw: sex === 'U' ? Math.max(1.4, s * 0.06) : 0 };
}

function icon(name, x, y, size, color, lw = 1.9) {
  return { k: 'path', d: ICONS[name], x: x - size / 2, y: y - size / 2, s: size / 24, stroke: color, lw };
}

/**
 * @param {object} node
 * @param {{variant:string, role?:string, w:number, h:number, main?:boolean, links?:object[], tie?:string}} card  from the
 *   layout. `links` are the edges to the card it hangs on, `tie` is what they are: 'holds', 'charge', 'heir' or 'link'
 * @param {{theme:object, measure:(t:string, font:string)=>number, percent?:(v:number)=>string}} env
 * @returns {{ops:object[], far:object[], cut:boolean}}  `far` is the simpler face for low zoom;
 *   `cut`: something did not fit or is not on this kind of card, so the tooltip has to say it
 */
export function cardFace(node, card, env) {
  const { theme } = env;
  const { variant, role, w, h, main } = card;
  if (card.face) node = card.face;                          // listed a second time: the same thing, drawn quieter
  const again = role === 'also';
  const c = theme.card ?? {};
  const font = theme.font, titleFont = theme.titleFont ?? font;
  const hero = variant === 'hero';
  // The two themes from 0.2 have no colours for cards: there a card is paper with dark ink.
  const paper = theme.nodeFill ?? '#ffffff', dark = theme.nodeLabel ?? '#22202b', grey = theme.nodeSubLabel ?? '#5b5966';
  const accent = theme.accent ?? theme.centerGlow ?? '#0d9488';
  const fill = hero ? (c.heroFill ?? accent) : main ? (c.mainFill ?? paper) : again && theme.nodeFill ? theme.background : (c.fill ?? paper);
  const ink = hero ? (c.heroInk ?? inkOn(fill)) : main ? (c.mainInk ?? dark) : dark;
  const muted = hero ? (c.heroMuted ?? ink) : main ? (c.mainMuted ?? grey) : grey;
  const L = -w / 2, T = -h / 2;
  const danger = theme.danger ?? '#b3261e';
  const label = nameOf(node), drawn = new Set();
  let cut = false;

  /** A text in at most `lines` lines; up to 2 px smaller where that saves it from being cut. */
  const rows = (t, size, lh, weight, color, family, width, lines) => {
    t = String(t);
    drawn.add(t);
    for (let s = size; ; s -= 0.5) {
      const out = wrapText(t, width, lines, x => env.measure(x, `${weight} ${s}px ${family}`));
      const whole = t.endsWith('…') || !out.some(l => l.endsWith('…'));
      if (!whole && s - 0.5 >= Math.max(10, size - 2)) continue;
      if (!whole) cut = true;
      return out.map(l => ({ t: l, size: s, lh: lh * s / size, weight, fill: color, family }));
    }
  };

  /** A text in one line, up to 2 px smaller; null when that is not enough. */
  const single = (t, size, lh, weight, color, family, width) => {
    for (let s = size; s >= size - 2; s -= 0.5) if (env.measure(t, `${weight} ${s}px ${family}`) <= width) return [{ t, size: s, lh, weight, fill: color, family }];
    return null;
  };

  const ring = main && !hero ? (c.mainRing ?? accent) : role === 'charge' ? soft(danger, 0.6) : (c.line ?? theme.chipStroke ?? '#ddd');
  const body = [
    ...(again ? [] : [{ k: 'box', x: L, y: T + 2, w, h, r: c.radius ?? 10, fill: c.shadow ?? theme.shadow ?? 'rgba(20,20,40,0.1)' }]),
    { k: 'box', x: L, y: T, w, h, r: c.radius ?? 10, fill, stroke: hero ? null : ring, lw: main ? 2.5 : 1, dash: role === 'heir' ? [4, 3] : null },
  ];
  const ops = body.slice();
  const wide = (t, s, weight, family = font) => env.measure(t, `${weight} ${s}px ${family}`);
  const second = (t, size, lh, color, width) => rows(t, size, lh, 400, color, font, width, 1);

  const tone = role === 'charge' ? danger : typeColor(theme, node.type);
  const mark = role === 'charge' ? 'charge' : typeIcon(node.type);
  const links = card.links ?? [], tie = card.tie ?? 'holds';
  const percent = env.percent ?? ((v) => `${Math.round(v * 1000) / 10} %`);
  const held = tie === 'holds' && links.length ? shareText(links, percent) : null;
  if (held && !held.all) cut = true;
  const share = held?.text ?? '', size = held?.size ?? null;
  const pct = size == null || percent(size) === share ? '' : percent(size);
  const bar = (y) => {
    if (size == null) return;
    const bw = w - 20;
    ops.push({ k: 'box', x: L + 10, y, w: bw, h: 3, r: 1.5, fill: soft(tone, 0.2) });
    ops.push({ k: 'box', x: L + 10, y, w: Math.max(3, bw * size), h: 3, r: 1.5, fill: tone });
  };
  /**
   * Share (and percentage) at the right edge, when that leaves the rest of the
   * card enough room: {w: the width it takes, ops}. null: the share needs a line of its own.
   */
  const right = (big, small, rest, y = 0) => {
    const max = Math.max(w * 0.45, w - rest - 11);
    for (let s = big; share && s >= big - 2; s -= 0.5) {
      const lines = [{ t: share, size: s, lh: s * 1.25, weight: 700, fill: ink, family: font }];
      if (small && pct) lines.push({ t: pct, size: small, lh: small * 1.3, weight: 400, fill: muted, family: font });
      const need = Math.max(...lines.map(l => wide(l.t, l.size, l.weight)));
      if (need > max) continue;
      return { w: need + 10, ops: stacked(-L - 11, lines, 'right', y) };
    }
    return null;
  };
  /** The percentage behind a share that stands on a line of its own. */
  const behind = (line, width) => {
    const sw = wide(line.t, line.size, 700);
    if (pct && !line.t.endsWith('…') && sw + 8 + wide(pct, 11, 400) <= width) ops.push(text(line.x + sw + 8, line.y, pct, 11, 400, muted, font));
  };
  /** The line below a name: what the links say (a charge, a lead), else what is known about the node. */
  const about = (width, s) => {
    const told = tie === 'holds' ? [] : links.map(e => String(e.label ?? '').trim()).filter(Boolean);
    if (!told.length) return node.sub && String(node.sub) !== share ? String(node.sub) : '';
    const all = told.join(', ');
    if (told.length === 1 || wide(all, s, 400) <= width) return all;
    cut = true;
    return `${told[0]} +${told.length - 1}`;
  };
  const noteInk = tie === 'charge' && role !== 'also' ? danger : muted;
  const noted = variant === 'line' && tie !== 'holds' ? about(w - 20, 10.5) : '';

  if (role === 'kin') {
    const sex = sexOf(node);
    const sx = theme.genderColors?.[sex] ?? theme.genderColors?.U ?? muted;
    const span = lifeSpan(node) || String(node.sub ?? '');
    if (variant === 'full') {
      const mx = L + 10 + 18, tx = L + 56, tw = w - 56 - 10;
      ops.push(sign(mx, 0, 36, sex, sx, fill));
      ops.push(text(mx, 14 * 0.35, initials(label), 14, 700, sex === 'U' ? sx : inkOn(sx), titleFont, 'center'));
      const name = rows(label, 13.5, 16.5, 700, ink, titleFont, tw, 2);
      const lines = [...name, ...(span ? rows(span, 12, 16, 400, muted, font, tw, 1) : [])];
      if (name.length === 1 && node.note) lines.push(...rows(node.note, 10.5, 14, 500, muted, font, tw, 1));
      ops.push(...stacked(tx, lines));
    } else if (variant === 'compact') {
      const tx = L + 26, tw = w - 26 - 8;
      ops.push(sign(L + 14, 0, 11, sex, sx, fill));
      const lines = [...rows(label, 12.5, 15, 700, ink, titleFont, tw, 2), ...(span ? rows(span, 11.5, 15, 400, muted, font, tw, 1) : [])];
      ops.push(...stacked(tx, lines));
    } else {
      ops.push(sign(0, T + 15, 11, sex, sx, fill));
      const lines = [...rows(label, 12, 14.5, 700, ink, titleFont, w - 8, 3), ...(span ? rows(span, 11, 15, 400, muted, font, w - 6, 1) : [])];
      ops.push(...stacked(0, lines, 'center', 9.5));
    }
  } else if (hero) {
    const big = w >= 180;
    const tx = big ? L + 72 : L + 14, tw = w - (big ? 72 : 14) - 12;
    if (big && mark) {
      ops.push({ k: 'box', x: L + 14, y: -23, w: 46, h: 46, r: 10, fill: soft('#ffffff', 0.16) });
      ops.push(icon(mark, L + 37, 0, 30, ink, 1.7));
    }
    const one = wide(label, 20, 700, titleFont) <= tw;
    const lines = [...rows(label, one ? 20 : 15.5, one ? 25 : 19, 700, ink, titleFont, tw, one ? 1 : 2)];
    if (node.sub) lines.push(...second(node.sub, 12.5, 17, muted, tw));
    if (node.note) lines.push(...second(node.note, 11.5, 15, muted, tw));
    ops.push(...stacked(tx, lines));
  } else if (variant === 'narrow') {
    const tw = w - 20, note = about(tw, 11), foot = share ? 17 : 0;
    const lines = rows(label, 12.5, 15, 700, ink, titleFont, tw, 2);
    if (note && (lines.length === 1 || !foot)) lines.push(...second(note, 11, 14, noteInk, tw)); else if (note) cut = true;
    ops.push(...stacked(L + 10, lines, 'left', size == null ? -foot / 2 : -foot / 2 - 3));
    if (share) {
      const y = -T - (size == null ? 14 : 19), x = L + (mark ? 28 : 10), sw = -L - 10 - x;
      if (mark) ops.push(icon(mark, L + 17, y, 14, tone, 2.2));
      const [part] = rows(share, 12.5, 15, 700, ink, font, sw, 1);
      ops.push(text(x, y + part.size * 0.35, part.t, part.size, 700, ink, font));
      if (pct && wide(part.t, part.size, 700) + wide(pct, 11, 400) + 8 <= sw) ops.push(text(-L - 10, y + 12.5 * 0.35, pct, 11, 400, muted, font, 'right'));
    }
    bar(-T - 8);
  } else if (variant === 'line' && noted && wide(label, 12, 600) + wide(noted, 11, 400) + 10 > w - 21) {
    // No share, and the name and what is said of it do not fit in one line: one below the other.
    ops.push(...stacked(L + 10, [...rows(label, 12, 14.5, again ? 500 : 600, ink, font, w - 20, 1), ...rows(noted, 10.5, 13, 400, noteInk, font, w - 20, 1)]));
  } else if (variant === 'line') {
    // One line: the name, and at the right the share (or the charge), of which the name leaves at least half the card.
    const lock = card.charged ? 15 : 0, say = share || (tie === 'holds' ? '' : about(w * 0.55 - 11, 11));
    const max = Math.max(w * 0.55, w - 21 - lock - wide(label, 12, 600)) - 11;
    const [part] = say ? rows(say, share ? 12 : 11, 15, share ? 700 : 400, share ? ink : noteInk, font, max, 1) : [];
    if (part) ops.push(...stacked(-L - 11, [part], 'right'));
    const rw = (part ? wide(part.t, part.size, part.weight) + 10 : 0) + lock;
    const sign = mark && w >= 128 && wide(label, 11, 600) <= w - 31 - 11 - rw;      // the name matters more than the icon
    if (sign) ops.push(icon(mark, L + 17, 0, 16, tone, 2.1));
    const tx = L + (sign ? 31 : 10), name = rows(label, 12, 15, again ? 500 : 600, ink, font, w - (tx - L) - 11 - rw, 1);
    ops.push(...stacked(tx, name));
    if (card.charged && name[0]) ops.push(icon('charge', tx + wide(name[0].t, name[0].size, 600) + 9, -0.5, 13, danger, 2.4));
  } else if (variant === 'row' && w >= 140) {
    if (mark) ops.push(icon(mark, L + 21, 0, 20, tone, 1.9));
    const tx = L + (mark ? 38 : 11), tw = w - (tx - L) - 10, note = about(tw, 11.5);
    const lock = card.charged ? 16 : 0, sw = share ? wide(share, 12.5, 700) : 0;
    const beside = sw > 0 && sw < Math.max(tw * 0.5, tw - lock - 8 - wide(label, 13, 700, titleFont));      // else the share goes below the name
    const low = share && !beside ? share : note;
    if (low !== note && note) cut = true;
    const name = rows(label, 13, 15.5, 700, ink, titleFont, tw - lock - (beside ? sw + 8 : 0), low ? 1 : 2);
    const at = stacked(tx, [...name, ...(low ? (low === share ? rows(share, 12.5, 15, 700, ink, font, tw, 1) : second(note, 11.5, 14.5, noteInk, tw)) : [])]);
    ops.push(...at);
    if (beside) ops.push(text(-L - 10, at[0].y, share, 12.5, 700, ink, font, 'right'));
    else if (share) behind(at[at.length - 1], tw);
    if (lock && name[0]) ops.push(icon('charge', tx + wide(name[0].t, name[0].size, 700, titleFont) + 10, at[0].y - 4.8, 14, danger, 2.3));
  } else {
    // side (an owner), row (another holding), charge
    const owner = variant === 'side';
    const framed = owner || variant === 'charge', tile = !framed ? 24 : w < 210 ? 28 : 34;
    const tx = mark && w >= 140 ? L + 9 + tile + (tile === 28 ? 7 : 9) : L + 11;
    if (mark && w >= 140) {
      if (framed) ops.push({ k: 'box', x: L + 9, y: -tile / 2, w: tile, h: tile, r: 8, fill: soft(tone, 0.14) });
      ops.push(icon(mark, L + 9 + tile / 2, 0, tile === 34 ? 22 : 20, tone, 1.9));
    }
    const full = w - (tx - L) - 10;
    const whole = (width) => !wrapText(label, width, 2, x => env.measure(x, `700 11px ${titleFont}`)).some(l => l.endsWith('…'));
    let beside = right(owner ? 14.5 : 12.5, owner ? 11 : 0, tx - L + wide(label, 13, 700, titleFont) + 12, owner && size != null ? -2 : 0);
    if (beside && owner && !whole(full - beside.w) && whole(full)) beside = null;        // the name comes first
    if (beside) ops.push(...beside.ops);
    const rw = beside?.w ?? 0, tw = full - rw, alone = !!share && !rw, note = about(tw, 11.5);
    const lines = (note && single(label, 13, 15.5, 700, ink, titleFont, tw)) || rows(label, 13, 15.5, 700, ink, titleFont, tw, owner ? 2 : note || alone ? 1 : 2);
    const name = lines.length;
    if (alone) lines.push(...rows(share, 13, 15.5, 700, ink, font, tw, 1));
    if (note && lines.length < (h < 56 ? 2 : 3)) lines.push(...second(note, 11.5, 14.5, noteInk, tw)); else if (note) cut = true;
    // Three lines on a low card move a little closer together.
    const room = h - (owner && size != null ? 14 : 10), high = lines.reduce((s, l) => s + l.lh, 0);
    if (high > room) for (const l of lines) l.lh *= room / high;
    const at = stacked(tx, lines, 'left', size != null && owner ? -3 : 0);
    ops.push(...at);
    if (alone) behind(at[name], tw);
    if (owner) bar(-T - 8);
  }

  // What is known of the node but has no room on its card.
  if ([node.reading, lifeSpan(node), node.sub, node.note].some(x => x && !drawn.has(String(x)))) cut = true;

  // From far away only the name matters, in letters that can still be read.
  let fs = Math.min(22, Math.round(h * 0.31)), large;
  for (const least = fs * 0.75; ; fs--) {                   // smaller letters before a cut name
    large = wrapText(label, w - 10, h > 80 ? 3 : 2, s => env.measure(s, `700 ${fs}px ${titleFont}`));
    if (fs - 1 < least || !large.some(t => t.endsWith('…'))) break;
  }
  const far = [...body, ...stacked(0, large
    .map(t => ({ t, size: fs, lh: fs * 1.18, weight: 700, fill: ink, family: titleFont })), 'center')];
  return { ops, far, cut };
}
