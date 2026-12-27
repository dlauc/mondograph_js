// What a node looks like: its outline and the text inside it. The outline is
// used for drawing, for clipping lines, for hit-testing and for keeping nodes
// apart. A look is worked out once per node and style; a frame only reads it.
//
//   { kind, hw, hh, rr, foot?, ... }   half width, half height, corner radius; size of a text below
//   kind 'disc'   a name: a disc, or a pill when the name needs more room
//        'card'   drawing operations from renderers/card.js
//        'stub'   a "+N" pill
//        'image' | 'flag'

import { langColor } from './theme.js';
import { cardFace } from './renderers/card.js';
import { truncateToWidth } from './labels.js';
import { resolveStrings, languagesOf, langTag, firstLang } from './strings.js';

const EN = resolveStrings('en');
const INK = '#22202b', MUTED = 'rgba(34,32,43,0.66)';
const PILL_MAX = 168;       // a name longer than this is cut with "…"
const CENTRE_MAX = 300;     // the one in the middle gets more room, then smaller letters, and is cut last
const BASE_R = { attestation: 8, concept: 18, referent: 20, element: 12, stub: 16 };

/** Radius of a node's disc. Grows with popularity. */
export function visualRadius(node, isCenter) {
  const base = isCenter ? 38 : (BASE_R[node ? node.type : 'text'] ?? 22);
  return base * (0.7 + 0.6 * (node?.popularity ?? 0.5));
}

/** Font size (px) of a name inside a disc of fixed size. */
export function labelFontSize(node, isCenter) {
  const size = isCenter ? 19 : (String(node.label ?? '').length > 7 ? 10.5 : 13);
  return Math.round(size * (0.85 + 0.3 * (node.popularity ?? 0.5)) * 2) / 2;   // steps of 0.5 px: few font switches
}

/** Types that keep their own colours; everything else wears its language, gender or family hue. */
const OWN = new Set(['concept', 'referent', 'attestation']);

function ringColor(node, env) {
  const { theme } = env;
  if (OWN.has(node.type)) return theme.nodeTypes?.[node.type]?.stroke ?? theme.accent;
  if (theme.ringBy === 'family') {
    const c = theme.edgeFamilies?.[node.family ?? env.family]?.stroke;
    if (c) return c;
  }
  if (node.type === 'given' && node.gender && theme.genderColors?.[node.gender]) return theme.genderColors[node.gender];
  return langColor(theme, firstLang(node));
}

/** CSS font of a line of a name at `size` px. */
export const lineFont = (l, size, theme) => `${l.italic ? 'italic ' : ''}${l.weight} ${size}px ${theme.font}`;

/**
 * Text in the middle of an outline, line under line. `y` is the baseline.
 * `alone` is where a line goes when the name itself is written outside.
 */
function stack(lines) {
  const total = lines.reduce((s, l) => s + l.lh, 0);
  const rest = total - lines[0].lh;
  let y = -total / 2, z = -rest / 2;
  return lines.map((l, i) => {
    const o = { ...l, y: y + l.lh / 2 + l.size * 0.35, mid: y + l.lh / 2, alone: z + l.lh / 2 + l.size * 0.35 };
    y += l.lh;
    if (i) z += l.lh;
    return o;
  });
}

/** Whether every line stays `pad` px inside a disc of radius r. */
function fitsDisc(lines, r, pad) {
  return lines.every((l) => {
    const far = Math.abs(l.mid) + l.size * 0.42;
    return far < r && l.w / 2 + pad <= Math.sqrt(r * r - far * far);
  });
}

function discLook(node, env) {
  const { theme, isCenter } = env;
  const type = node.type;
  const r = visualRadius(node, isCenter);
  const hero = isCenter && !!theme.centerFill && !OWN.has(type);
  const ink = hero ? theme.centerInk : theme.nodeLabel ?? INK;
  const muted = hero ? theme.centerSub ?? ink : theme.nodeSubLabel ?? MUTED;
  const line = (t, size, weight, fill, italic = false) => {
    const font = lineFont({ italic, weight }, size, theme);
    return { t, size, weight, fill, italic, lh: size * 1.2, font, w: env.measure(t, font) };
  };

  const quiet = type === 'concept' || type === 'element';
  const widen = env.widen || hero;             // light ink cannot leave its dark disc, however large the scene
  let size = widen && !isCenter ? Math.max(12, Math.round(13 * (0.85 + 0.3 * (node.popularity ?? 0.5)) * 2) / 2) : labelFontSize(node, isCenter);
  let main = line(String(node.label ?? ''), size, quiet ? 500 : 700, ink, quiet);
  if (widen && isCenter) while (size > 11 && main.w > CENTRE_MAX - 32) main = line(main.t, size -= 0.5, main.weight, ink, quiet);
  const extra = [], most = (isCenter ? CENTRE_MAX : PILL_MAX) - 28, wide = (px) => (t) => env.measure(t, lineFont({ weight: 500 }, px, theme));
  const add = (t, px) => { if (t) extra.push(line(widen ? truncateToWidth(t, most, wide(px)) : t, px, 500, muted)); };
  add(node.reading && String(node.reading), isCenter ? 12 : 11);
  // In the middle all languages that fit, elsewhere the first one, and how many more: "Serbian +2". A disc that cannot grow has room for a code only.
  const langs = languagesOf(node, env.strings ?? EN), lpx = isCenter ? 11.5 : 10.5, some = (n) => langs.slice(0, n).join(', ') + (n < langs.length ? ` +${langs.length - n}` : '');
  let n = isCenter ? langs.length : 1;
  while (n > 1 && wide(lpx)(some(n)) > most) n--;
  add(widen || !langTag(firstLang(node)) ? some(n) : firstLang(node).toUpperCase(), lpx);
  const ipx = isCenter ? 11 : 10, leaning = (t) => env.measure(t, lineFont({ italic: true, weight: 400 }, ipx, theme));
  if (node.ipa) extra.push(line(`/${widen ? truncateToWidth(String(node.ipa), most - leaning('//'), leaning) : node.ipa}/`, ipx, 400, muted, true));

  const look = {
    kind: 'disc', r, hw: r, hh: r, rr: r, hero,
    fill: hero ? theme.centerFill : theme.nodeFill ?? '#ffffff',
    ring: hero ? null : ringColor(node, env),
    lw: isCenter ? 2.6 : 1.6,
    dash: OWN.has(type) && type !== 'attestation' ? theme.nodeTypes?.[type]?.dash ?? null : null,
    alpha: type === 'element' ? theme.nodeTypes?.element?.opacity ?? 1 : 1,
    fitW: 2 * r - 4,
  };

  if (type === 'attestation') {              // a pin: its text stands beside it
    look.lines = stack([main]);
    look.below = true;
    look.foot = { w: main.w, h: 16 };
    return look;
  }

  // The most text that fits: name, reading, language and pronunciation; then fewer lines, on a disc that cannot grow the code before the reading.
  const shaped = type === 'surname' || quiet || type === 'referent';
  const options = [...extra.map((_, i) => [main, ...extra.slice(0, extra.length - i)]), ...(!widen && node.reading && extra[1] ? [[main, extra[1]]] : []), [main]];
  if (!shaped) {
    for (const o of options) {
      const lines = stack(o);
      if (fitsDisc(lines, r, 3)) { look.lines = lines; if (o.length === options[0].length || !widen) return look; break; }
    }
  }
  if (!widen && !shaped) {
    const sub = r >= 20 && extra.find((l) => l.w <= 2 * r - 8);
    look.lines ??= stack(sub ? [main, sub] : [main]);
    return look;
  }

  // A pill as wide as its text, no taller than the disc would have been. The one in the middle says everything.
  const half = extra.length > 1 && node.reading && !isCenter ? 25 : Math.max(17, Math.min(r, isCenter ? 34 : 24));      // three lines need the most
  const lines = stack(isCenter ? options[0] : options.find(o => o.reduce((s, l) => s + l.lh, 0) <= 2 * half - 3) ?? [main]);
  const tall = lines.reduce((s, l) => s + l.lh, 0);
  look.hh = Math.max(shaped ? 14 : half, tall / 2 + 4);
  const text = Math.min((isCenter ? CENTRE_MAX : PILL_MAX) - 24, Math.max(...lines.map(l => l.w))), rr = look.rr = type === 'surname' ? Math.min(9, look.hh) : look.hh;   // surnames keep a squarer shape
  // At its round ends the pill is narrower: a line near the top or the bottom needs more of it.
  const need = lines.map((l) => l.w / 2 + 5 + rr - Math.sqrt(Math.max(0, rr * rr - Math.max(0, Math.abs(l.mid) + l.size * 0.4 - look.hh + rr) ** 2)));
  look.hw = Math.max(look.hh, text / 2 + (isCenter ? 16 : 12), Math.min((isCenter ? CENTRE_MAX : PILL_MAX) / 2, Math.max(...need)));
  look.fitW = 2 * look.hw - 18;
  look.lines = lines;
  return look;
}

function stubLook(node, env) {
  const { theme } = env;
  const toggle = !!node.toggle;
  const label = String(node.label ?? `+${node.count ?? ''}`);
  const size = 11.5;
  const font = lineFont({ weight: 700 }, size, theme), w = env.measure(label, font);
  const hh = (node.h ?? 26) / 2, hw = Math.max(node.w ? node.w / 2 : 0, hh, w / 2 + (toggle ? 7 : 11));
  const accent = theme.accent ?? theme.centerGlow, tone = toggle ? theme.link?.stroke ?? accent : accent;
  return {
    kind: 'stub', hw, hh, rr: hh, r: hh, fill: theme.nodeFill ?? '#ffffff', ring: tone, lw: 1.3, dash: toggle ? null : [3, 2.5],
    lines: stack([{ t: label, size, weight: 700, fill: toggle || !theme.accent ? theme.nodeLabel ?? INK : tone, lh: size * 1.2, font, w }]), alpha: 1,
  };
}

/**
 * @param {object} node
 * @param {{theme:object, measure:(text:string, font:string)=>number, isCenter?:boolean, widen?:boolean,
 *   family?:string, card?:object, percent?:Function}} env
 *   `card` comes from the layout; `widen` lets a disc grow into a pill to fit its name
 */
export function nodeLook(node, env) {
  if (env.card) {
    const { w, h } = env.card, face = cardFace(node, env.card, env);
    return { kind: 'card', hw: w / 2, hh: h / 2, rr: env.theme.card?.radius ?? 10, ...face };
  }
  if (node.type === 'stub') return stubLook(node, env);
  if (node.type === 'flag' || node.type === 'image') {
    const r = visualRadius(node, env.isCenter);
    const foot = node.label ? { w: env.measure(String(node.label), `600 12px ${env.theme.font}`), h: 18 } : null;
    return { kind: node.type, r, hw: r, hh: r, rr: r, foot, fill: env.theme.nodeFill ?? '#ffffff', ring: env.theme.nodeTypes?.[node.type]?.stroke, lw: env.isCenter ? 2.4 : 1.6 };
  }
  return discLook(node, env);
}
