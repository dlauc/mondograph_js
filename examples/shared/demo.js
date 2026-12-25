// What the three demo pages share: the light and dark switch, the details
// panel (a column, or a sheet on small screens), tabs and the list view.

export const $ = (sel, el = document) => el.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const params = new URLSearchParams(location.search);
/** What the page's address asks for, if it is one of `known`. */
export const asked = (key, known, otherwise) => ([...known].includes(params.get(key)) ? params.get(key) : otherwise);

const root = document.documentElement;
export const scheme = () => root.dataset.theme;

/** Light and dark: the page follows <html data-theme>, `apply(mode)` tells the graph. */
export function schemeSwitch(button, apply) {
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5A6.6 6.6 0 0 1 12 3.5Z"/></svg>';
  const set = (mode, keep) => {
    root.dataset.theme = mode;
    button.setAttribute('aria-pressed', String(mode === 'dark'));
    if (keep) try { localStorage.setItem('mondograph-demo-scheme', mode); } catch { /* storage is off */ }
    apply(mode);
  };
  button.setAttribute('aria-pressed', String(scheme() === 'dark'));
  button.onclick = () => set(scheme() === 'dark' ? 'light' : 'dark', true);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => set(e.matches ? 'dark' : 'light'));
}

/** The details beside (or over) the graph. */
export function detailsPanel(el, { closeLabel = 'Close', onClose } = {}) {
  el.innerHTML = `<button type="button" class="close" aria-label="${esc(closeLabel)}">×</button><div aria-live="polite"></div>`;
  const body = $('div', el), hide = () => { el.classList.remove('open'); };
  $('.close', el).onclick = () => { hide(); onClose?.(); };
  return {
    /** `open: false` only fills it: on a small screen nothing comes up. */
    show(html, open = true) { body.innerHTML = html; el.scrollTop = 0; el.classList.toggle('open', open); },
    hide,
    /** What it covers of the graph, for graph.reveal(id, inset). */
    inset() {
      if (!el.classList.contains('open') || getComputedStyle(el).position !== 'absolute') return {};
      return el.offsetWidth < el.parentElement.offsetWidth ? { right: el.offsetWidth } : { bottom: el.offsetHeight };
    },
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
