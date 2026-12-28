// A stand-in for the browser in which a demo page runs with its own main.js.
import { installFakeDom, FakeElement } from './fakedom.js';

const el = (tag, o = {}) => Object.assign(new FakeElement(tag), o);

/**
 * The page before its main.js runs. `W` × `H`: the size of the graph; `json`: what fetch() answers.
 * `sheet`: how many px of the graph the open details cover from below, as on a phone.
 */
export function openPage(W, H, { json = null, sheet = 0 } = {}) {
  const document = installFakeDom(), parts = {}, $ = (sel) => (parts[sel] ??= el('div')), classes = new Set(), watching = new Set(), heard = {};
  let frames = [], now = 0;
  document.querySelector = $;
  document.documentElement = el('html');
  document.documentElement.style.setProperty = () => {};
  document.documentElement.dataset.theme = 'light';
  const graph = $('#graph'), panel = $('#panel'), size = { offsetWidth: W, offsetHeight: H, clientWidth: W, clientHeight: H };
  Object.assign(graph, size, { cssVars: {} });
  for (const [tag, o] of [['button', { className: 'close' }], ['div', {}]]) panel.appendChild(el(tag, o));
  panel.classList = { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) };
  if (sheet) {
    el('main', { offsetWidth: W }).appendChild(Object.assign(panel, { offsetWidth: W, offsetHeight: sheet }));
    const style = globalThis.getComputedStyle;
    globalThis.getComputedStyle = (e) => (e === panel ? { position: 'absolute' } : style(e));
  }
  window.addEventListener = window.removeEventListener = () => {};
  Object.assign(globalThis, {
    ResizeObserver: class { constructor(fn) { this.fn = fn; } observe() { watching.add(this.fn); } disconnect() { watching.delete(this.fn); } },
    matchMedia: window.matchMedia, location: { search: '' }, parent: window, addEventListener(type, fn) { (heard[type] ??= []).push(fn); }, fetch: async () => ({ json: async () => JSON.parse(json) }),
    requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() { frames = []; },
  });
  const rest = async () => { for (let n = 0; n < 400; n++) { await null; frames.shift()?.(now += 16.7); } };
  return {
    document, $, panel, rest,
    isOpen: () => classes.has('open'),
    /** The × is tapped; with a key, the focus would go back to the card. */
    close: async () => { panel.children[0].onclick({ detail: 1 }); await rest(); },
    /** What the details say, without the tags. */
    text: () => panel.children[1].innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    /** A button with such data in the element is pressed. */
    press: async (sel, data) => { $(sel).onclick({ target: { closest: () => ({ dataset: data, setAttribute() {} }) } }); await rest(); },
    /** Something happens to the window, such as 'pageshow'. */
    tell: async (type) => { for (const fn of heard[type] ?? []) fn({}); await rest(); },
    /** A click on the graph, at a place in the picture. */
    click: async (x, y) => {
      const c = window.graph.renderer.canvas, s = window.graph.toScreen(x, y), at = { clientX: s.x, clientY: s.y };
      c.dispatch('pointerdown', { pointerId: 1, ...at }); c.dispatch('pointerup', { pointerId: 1 }); c.dispatch('click', at);
      await rest();
    },
    /** The window has another size. */
    turn: async (w, h) => {
      for (const e of [graph, window.graph.renderer.canvas]) Object.assign(e, { offsetWidth: w, offsetHeight: h, clientWidth: w, clientHeight: h });
      for (const fn of watching) fn([{ contentRect: { width: w, height: h } }]);
      await rest();
    },
  };
}
