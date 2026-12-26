// What the three demo pages share: the light and dark switch, the details
// panel (a column, or a sheet on small screens), tabs and the list view.

export const $ = (sel, el = document) => el.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const params = new URLSearchParams(location.search);
/** What the page's address asks for, if it is one of `known`. */
export const asked = (key, known, otherwise) => ([...known].includes(params.get(key)) ? params.get(key) : otherwise);

// In a row that scrolls sideways, what gets the keyboard focus comes all the way into sight.
$('.top')?.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });

const root = document.documentElement;
export const scheme = () => root.dataset.theme;

/**
 * Light and dark: the page follows <html data-theme>, `apply(mode)` tells the graph.
 * In a frame, this page and the one around it tell each other: { scheme: 'dark' }.
 */
export function schemeSwitch(button, apply) {
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5A6.6 6.6 0 0 1 12 3.5Z"/></svg>';
  const outer = parent === window ? null : parent;
  const set = (mode, keep) => {
    root.dataset.theme = mode;
    button.setAttribute('aria-pressed', String(mode === 'dark'));
    if (keep) {
      root.dataset.chosen = '';
      try { localStorage.setItem('mondograph-demo-scheme', mode); } catch { /* storage is off */ }
      outer?.postMessage({ scheme: mode }, '*');
    }
    apply(mode);
  };
  button.setAttribute('aria-pressed', String(scheme() === 'dark'));
  button.onclick = () => set(scheme() === 'dark' ? 'light' : 'dark', true);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!('chosen' in root.dataset)) set(e.matches ? 'dark' : 'light'); });
  if (outer) addEventListener('message', (e) => { if (e.source === outer && /^(dark|light)$/.test(e.data?.scheme)) set(e.data.scheme); });
}

let panel = null, turned = 0;
addEventListener('resize', () => { clearTimeout(turned); turned = setTimeout(() => panel?.keepInSight(), 150); });

/** The details beside (or over) the graph; `graph()` is the one they belong to. */
export function detailsPanel(el, { graph, closeLabel = 'Close', onClose }) {
  el.innerHTML = `<button type="button" class="close" aria-label="${esc(closeLabel)}">×</button><div aria-live="polite"></div>`;
  const body = $('div', el), hide = () => { el.classList.remove('open'); };
  $('.close', el).onclick = (e) => { hide(); onClose(); if (!e.detail) graph().focus(); };      // closed with a key: back to the card
  return panel = {
    /** `open: false` only fills it: on a small screen nothing comes up. */
    show(html, open = true) { body.innerHTML = html; el.scrollTop = 0; el.classList.toggle('open', open); },
    hide,
    /** What it covers of the graph, for graph.reveal(id, inset). */
    inset() {
      if (!el.classList.contains('open') || getComputedStyle(el).position !== 'absolute') return {};
      return el.offsetWidth < el.parentElement.offsetWidth ? { right: el.offsetWidth } : { bottom: el.offsetHeight };
    },
    /** In another window, too, the chosen card is not left under the open details. */
    keepInSight() {
      const g = graph(), at = g?.selectedNode && g.positionOf(g.selectedNode.id), p = at && g.toScreen(at.x, at.y), { clientWidth: w, clientHeight: h } = $('#graph');
      if (p && p.x > 0 && p.x < w && p.y > 0 && p.y < h && el.classList.contains('open')) g.reveal(g.selectedNode.id, this.inset());
    },
    /** In full screen there is only the graph: the details go along. */
    fullscreen(on) { $('#graph').classList.toggle('full', on); $(on ? '#graph' : 'main').append(el); this.keepInSight(); },
  };
}

/** Buttons with data-view; the pressed one is the current view. */
export function tabs(el, view, onChange) {
  const mark = (v) => { for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.view === v)); };
  el.onclick = (e) => { const v = e.target.closest('[data-view]')?.dataset.view; if (v) { mark(v); onChange(v); } };
  mark(view);
}

/** Rows of already escaped cells. */
export const table = (caption, head, rows) => `<table><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-label="${head[i]}">${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
