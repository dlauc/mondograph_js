// What lies over the canvas: view buttons, a short hint, the tooltip and full
// screen. Plain DOM, so the buttons can be reached with Tab and are 44 px on
// touch screens. Colours come from the theme as custom properties.

import { ICONS } from './icons.js';

const CSS = `
.mg-ui{position:absolute;z-index:3;box-sizing:border-box;color:var(--mgu-ink);font:500 13px/1.4 var(--mgu-font)}
.mg-controls{display:flex;flex-direction:column;overflow:hidden;background:var(--mgu-bg);border:1px solid var(--mgu-line);border-radius:10px;box-shadow:0 1px 4px var(--mgu-shadow)}
.mg-controls.mg-row{flex-direction:row}
.mg-controls button{appearance:none;box-sizing:border-box;width:36px;height:36px;margin:0;padding:0;border:0;border-radius:0;background:none;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation}
.mg-controls button+button{border-top:1px solid var(--mgu-line)}
.mg-controls.mg-row button+button{border-top:0;border-left:1px solid var(--mgu-line)}
.mg-controls button:focus-visible{outline:2.5px solid var(--mgu-focus);outline-offset:-3px;border-radius:9px}
.mg-controls button:disabled{opacity:.38;cursor:default}
.mg-controls svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.mg-hint{left:50%;top:50%;max-width:calc(100% - 32px);transform:translate(-50%,-50%);padding:10px 16px;border-radius:10px;background:var(--mgu-ink);color:var(--mgu-bg);font-weight:600;text-align:center;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .16s,visibility .16s}
.mg-hint.mg-on{opacity:.94;visibility:visible}
.mg-tip{left:0;top:0;z-index:4;width:max-content;max-width:min(300px,calc(100% - 16px));padding:8px 12px;border-radius:8px;background:var(--mgu-bg);border:1px solid var(--mgu-line);box-shadow:0 4px 14px var(--mgu-shadow);overflow-wrap:anywhere;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .12s,visibility .12s}
.mg-tip.mg-on{opacity:1;visibility:visible}
.mg-tip strong{font-weight:700}
.mg-tip .mg-dim{color:var(--mgu-muted);font-size:12px}
@media (hover:hover){.mg-controls button:not(:disabled):hover{background:var(--mgu-hover)}}
@media (pointer:coarse){.mg-controls button{width:44px;height:44px}.mg-controls svg{width:22px;height:22px}}
@media (prefers-reduced-motion:reduce){.mg-hint,.mg-tip{transition:none}}
@media print{.mg-controls,.mg-hint{display:none}}
`;

let sheet = null;
/** One shared style sheet per document or shadow root. */
function adoptStyles(el) {
  const root = el.isConnected && el.getRootNode ? el.getRootNode() : document;
  try {
    if (typeof CSSStyleSheet !== 'undefined' && root.adoptedStyleSheets) {
      if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); }
      if (![...root.adoptedStyleSheets].includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    }
  } catch { /* older browsers: a style element does the same */ }
  const host = root.head ?? (root === document ? null : root);
  if (!host || host.querySelector('style[data-mondograph]')) return;
  const s = document.createElement('style');
  s.setAttribute('data-mondograph', '');
  s.textContent = CSS;
  host.appendChild(s);
}

/** Theme colours as inline custom properties. */
export function uiVars(theme) {
  const v = {
    bg: theme.nodeFill ?? theme.background, ink: theme.nodeLabel ?? '#e8eef6', muted: theme.nodeSubLabel ?? theme.uiMuted ?? 'inherit',
    line: theme.card?.line ?? theme.chipStroke ?? 'rgba(127,127,127,.35)', shadow: theme.shadow ?? 'rgba(0,0,0,.2)',
    hover: 'color-mix(in srgb, currentColor 9%, transparent)', focus: theme.focusRing ?? theme.accent, font: theme.font,
  };
  return Object.entries(v).map(([k, x]) => `--mgu-${k}:${x}`).join(';');
}

const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ICONS[name]}"/></svg>`;
const EDGE = 12;

/** Buttons: back (optional), zoom in, zoom out, fit, full screen. */
export class Controls {
  /**
   * @param {HTMLElement} container
   * @param {{zoom:(dir:1|-1)=>void, fit:()=>void, fullscreen:()=>void, back:()=>void}} host
   * @param {{strings:object, zoom?:boolean, fit?:boolean, fullscreen?:boolean, back?:boolean, position?:string}} o
   */
  constructor(container, host, o) {
    adoptStyles(container);
    this.o = o;
    this.el = document.createElement('div');
    this.el.className = 'mg-ui mg-controls';
    this.el.setAttribute('role', 'group');
    this.buttons = {};
    const add = (key, icon, label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = svg(icon);
      b.addEventListener('click', fn);
      this.el.appendChild(b);
      this.buttons[key] = b;
      this._name(b, label);
    };
    const s = o.strings;
    this.el.setAttribute('aria-label', s.view);
    if (o.back) add('back', 'back', s.back, () => host.back());
    if (o.zoom !== false) { add('in', 'plus', s.zoomIn, () => host.zoom(1)); add('out', 'minus', s.zoomOut, () => host.zoom(-1)); }
    if (o.fit !== false) add('fit', 'fit', s.fit, () => host.fit());
    if (o.fullscreen !== false) add('full', 'expand', s.fullscreen, () => host.fullscreen());
    container.appendChild(this.el);
    this.coarse = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)')?.matches;
    this.row = false;
  }

  _name(b, label) { b.setAttribute('aria-label', label); b.title = label; }

  setTheme(vars) { this.vars = vars; this._style(); }

  _style() {
    const p = this.o.position ?? 'bottom-right', v = p.startsWith('top') ? 'top' : 'bottom', h = p.endsWith('left') ? 'left' : 'right';
    const safe = (side) => (this.full ? `calc(${EDGE}px + env(safe-area-inset-${side},0px))` : `${EDGE}px`);
    this.el.style.cssText = `${this.vars};${v}:${safe(v)};${h}:${safe(h)}`;
    this.el.className = `mg-ui mg-controls${this.row ? ' mg-row' : ''}`;
  }

  /**
   * Take from the longer side: lie flat in a tall narrow graph, stand upright otherwise, unless it is too
   * low for that. `keep`: stay as they are if there is room.
   */
  arrange(W, H, keep = false) {
    const low = H < this._length() + 2 * EDGE, row = low || (keep ? this.row : W < 560 && H > 1.35 * W);
    if (row !== this.row) { this.row = row; this._style(); }
  }

  /** From end to end: the buttons with the lines between and around them. */
  _length() {
    const n = Object.keys(this.buttons).length;
    return n * (this.coarse ? 44 : 36) + n + 1;
  }

  /** The screen rectangle the buttons cover, with some air. */
  box(W, H) {
    const n = Object.keys(this.buttons).length;
    if (!n) return null;
    const p = this.o.position ?? 'bottom-right', left = p.endsWith('left'), top = p.startsWith('top');
    // In full screen they also keep clear of a phone's notch: ask where they stand.
    const css = this.full && typeof getComputedStyle !== 'undefined' ? getComputedStyle(this.el) : null, off = (side) => parseFloat(css?.[side]) || EDGE;
    const size = (this.coarse ? 44 : 36) + 2, long = this._length();
    const w = (this.row ? long : size) + off(left ? 'left' : 'right') + 6, h = (this.row ? size : long) + off(top ? 'top' : 'bottom') + 6;
    return { x0: left ? 0 : W - w, x1: left ? w : W, y0: top ? 0 : H - h, y1: top ? h : H, w, h, left, top };
  }

  sync({ canBack, full, atMin, atMax }) {
    const { back, in: zin, out, full: f } = this.buttons, s = this.o.strings;
    if (back) back.disabled = !canBack;
    if (zin) zin.disabled = !!atMax;
    if (out) out.disabled = !!atMin;
    if (f && this.full !== full) {
      this.full = full;
      f.innerHTML = svg(full ? 'shrink' : 'expand');
      this._name(f, full ? s.exitFullscreen : s.fullscreen);
      this._style();
    }
  }

  destroy() { this.el.remove(); }
}

/** A short message in the middle of the graph, gone after a moment. */
export class Hint {
  constructor(container) {
    adoptStyles(container);
    this.el = document.createElement('div');
    this.el.className = 'mg-ui mg-hint';
    this.el.setAttribute('aria-hidden', 'true');
    container.appendChild(this.el);
  }
  setTheme(vars) { this.el.style.cssText = vars; }
  show(text, ms = 1400) {
    this.el.textContent = text;
    this.el.className = 'mg-ui mg-hint mg-on';
    clearTimeout(this._t);
    this._t = setTimeout(() => this.hide(), ms);
  }
  hide() { clearTimeout(this._t); this.el.className = 'mg-ui mg-hint'; }
  destroy() { clearTimeout(this._t); this.el.remove(); }
}

/** Adopt the shared styles for an element made elsewhere (the tooltip). */
export { adoptStyles };

/**
 * Full screen for the graph's container. Where the browser has no such API
 * for elements (iPhone), the container is laid over the page instead.
 */
export class FullScreen {
  constructor(el, onChange) {
    this.el = el;
    this.on = false;
    this._saved = null;
    this._change = () => {
      // Inside a web component only its own root names the element; the document names the component.
      const at = [el.getRootNode?.(), document].map(r => r?.fullscreenElement ?? r?.webkitFullscreenElement), on = at.includes(el);
      if (this._saved == null && on !== this.on) { this.on = on; onChange(on); }
    };
    this._key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.exit(); } };
    this._notify = onChange;
    document.addEventListener?.('fullscreenchange', this._change);
    document.addEventListener?.('webkitfullscreenchange', this._change);
  }

  toggle() { if (this.on) this.exit(); else this.enter(); }

  enter() {
    const { el } = this, ask = el.requestFullscreen ?? el.webkitRequestFullscreen;
    const allowed = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
    if (this._asking) return;                      // a double click on the button
    if (!ask || !allowed) { this._cover(); return; }
    const p = ask.call(el);
    if (!p?.then) return;
    this._asking = true;
    p.then(() => { this._asking = false; if (this._gone) this._leave(); }, () => { this._asking = false; if (!this._gone) this._cover(); });
  }

  _leave() { (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document); }

  _cover() {
    if (this._saved) return;
    const root = document.documentElement;
    this._saved = { css: this.el.style.cssText, overflow: root.style.overflow };
    this.el.style.cssText += ';position:fixed;inset:0;width:auto;height:auto;min-width:0;min-height:0;max-width:none;max-height:none;margin:0;border:0;border-radius:0;z-index:2147483000';
    root.style.overflow = 'hidden';
    document.addEventListener('keydown', this._key, true);
    this.on = true;
    this._notify(true);
  }

  exit() {
    if (this._saved) {
      this.el.style.cssText = this._saved.css;
      document.documentElement.style.overflow = this._saved.overflow;
      this._saved = null;
      document.removeEventListener('keydown', this._key, true);
      this.on = false;
      this._notify(false);
    } else if (this.on) this._leave();
  }

  destroy() {
    this._gone = true;
    if (this.on) this.exit();
    document.removeEventListener?.('fullscreenchange', this._change);
    document.removeEventListener?.('webkitfullscreenchange', this._change);
  }
}

/** Whether the page (or a scrolling box around the graph) can scroll vertically. */
export function pageScrolls(el) {
  if (typeof getComputedStyle === 'undefined') return false;
  const root = document.scrollingElement;
  for (let p = el.parentElement; p && p !== root && p !== document.body; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return true;
  }
  if (!root || root.scrollHeight <= root.clientHeight + 1) return false;
  return !/hidden|clip/.test(getComputedStyle(document.documentElement).overflowY ?? '') && !/hidden|clip/.test(document.body ? getComputedStyle(document.body).overflowY ?? '' : '');
}
