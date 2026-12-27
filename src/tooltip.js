import { adoptStyles } from './ui.js';
import { lifeSpan, nameOf } from './renderers/card.js';
import { resolveStrings, languagesOf, langTag, firstLang } from './strings.js';

const EN = resolveStrings('en');

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Name, then whatever is known in one line below it; `said` comes from the links (a share, a charge). */
export function defaultTooltip(node, said = [], strings = EN) {
  const ipa = node.ipa ?? node.meta?.ipa, tag = langTag(firstLang(node));
  const facts = [...said, node.reading, languagesOf(node, strings).join(', '), lifeSpan(node), node.sub, node.note, ipa ? `/${String(ipa).replace(/^\/|\/$/g, '')}/` : '', node.quality != null ? `quality: ${node.quality}` : '']
    .filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
  return `<strong dir="auto"${tag ? ` lang="${tag}"` : ''}>${escapeHtml(nameOf(node))}</strong>${facts.length ? `<div class="mg-dim">${facts.map(escapeHtml).join(' · ')}</div>` : ''}`;
}

export class Tooltip {
  constructor(container, strings) {
    adoptStyles(container);
    this._box = container;
    this._strings = strings;
    this._el = document.createElement('div');
    this._el.className = 'mg-ui mg-tip';
    this._el.setAttribute('aria-hidden', 'true');      // the mirror says the same to screen readers
    container.appendChild(this._el);
    this._renderFn = defaultTooltip;
    this._html = null;
  }

  /** Override the default HTML renderer. */
  setRenderFn(fn) { this._renderFn = fn; }

  setTheme(vars) { this._vars = vars; this._el.style.cssText = vars; }

  show(node, x, y, said) { this.showHTML(this._renderFn === defaultTooltip ? defaultTooltip(node, said, this._strings) : this._renderFn(node), x, y); }

  /** Show caller-rendered HTML (already escaped) beside a canvas position, always inside the graph. */
  showHTML(html, x, y) {
    if (!html) { this.hide(); return; }
    if (html !== this._html) { this._el.innerHTML = html; this._html = html; }
    const W = this._box.clientWidth || this._box.offsetWidth, H = this._box.clientHeight || this._box.offsetHeight;
    const w = this._el.offsetWidth, h = this._el.offsetHeight;
    const left = x + 18 + w <= W - 8 ? x + 18 : x - 18 - w >= 8 ? x - 18 - w : Math.max(8, Math.min(W - w - 8, x - w / 2));
    const top = y + 14 + h <= H - 8 ? y + 14 : Math.max(8, y - 14 - h);
    this._el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
    this._el.className = 'mg-ui mg-tip mg-on';
  }

  hide() { this._el.className = 'mg-ui mg-tip'; }

  /** Hide it and keep nothing of it in the page. */
  clear() { this.hide(); this._el.innerHTML = ''; this._html = null; }

  destroy() { this._el.remove(); }
}
