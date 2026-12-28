import { resolveTheme, readThemeTokens, mergeTheme } from './theme.js';
import { createSpringNode } from './spring.js';
import { Renderer, CAPTION_PX } from './renderer.js';
import { Tooltip, defaultTooltip, escapeHtml } from './tooltip.js';
import { Controls, Hint, FullScreen, pageScrolls, uiVars } from './ui.js';
import { hitTestEdges } from './edges.js';
import { hitTestChips } from './chips.js';
import { placeLabels } from './labels.js';
import { gapBetween, linesThrough } from './shapes.js';
import { badgeSpots, hasBadges } from './renderers/flag.js';
import { layouts, builtIn, placeAround } from './layouts/index.js';
import { withoutHeirs, firstCentre, shareText, tieOf } from './layouts/ownership.js';
import { declutter, seat, findRoom, spreadRows, placeCaptions } from './layouts/declutter.js';
import { normalizeEdges, normalizeNodes } from './graphutil.js';
import { jitter } from './hash.js';
import { A11yMirror } from './a11y.js';
import { sceneToSVG } from './svg.js';
import { fitTo, nudge, clampPan } from './view.js';
import { arrowMoves, ARROWS } from './arrows.js';
import { resolveStrings, firstLang } from './strings.js';
import { inTwo } from './textfit.js';

export { preload as preloadFlags, configureFlagBase, clearFlagCache } from './flagStore.js';
export { layouts, registerLayout, rings, sectors, layered, similarity, family, ownership, placeAround } from './layouts/index.js';
export { kinship, kinOf } from './layouts/kinship.js';
export { tieOf, shareOf } from './layouts/ownership.js';
export { fromFamilyChart } from './adapters/family-chart.js';
export { resolveTheme, readThemeTokens } from './theme.js';
export { hitTest, hitRadius } from './hittest.js';
export { hitTestEdges, pointSegmentDistance, resolveEdgeStyle, computeEdgeGeometry } from './edges.js';
export { layoutChips, hitTestChips } from './chips.js';
export { placeLabels, truncateToWidth } from './labels.js';
export { convexHull, hullPolygon } from './hulls.js';
export { sceneToSVG } from './svg.js';
export { defaultDescribeNode, defaultDescribeEdge } from './a11y.js';
export { hashString, jitter } from './hash.js';
export { visualRadius } from './renderer.js';
export { LOCALES } from './strings.js';

export const VERSION = '0.4.0';

const EDGE_TOL_MOUSE = 6;
const EDGE_TOL_TOUCH = 14;
const DRAG_MOUSE = 4, DRAG_TOUCH = 9;
const ZOOM_MAX = 4;
/** Layouts that place nodes around the centre: they take the viewport's shape and get decluttered. */
const RADIAL = new Set(['rings', 'sectors', 'similarity']);
/** A height change up to this is a phone's address bar, when the window changed with it. */
const BAR = 120;

const media = (q) => { try { return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q) : null; } catch { return null; } };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const isMac = () => typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgentData?.platform ?? navigator.platform ?? '');

export class MondoGraph {
  /**
   * See index.d.ts for the full option list.
   * @param {object} opts
   */
  constructor(opts) {
    this._opts = { ...opts };
    this._container = typeof opts.container === 'string'
      ? document.querySelector(opts.container)
      : opts.container;
    if (!this._container) throw new Error('mondograph: container not found');
    if (getComputedStyle(this._container).position === 'static') this._container.style.position = 'relative';

    this._strings = resolveStrings(opts.locale, opts.strings);
    this._scheme = opts.colorScheme ?? 'light';
    this._themeInput = opts.theme;
    this._themeOver = {};
    this._baseTheme = this._resolveBase();
    this._theme = this._baseTheme;
    this._renderer = new Renderer(this._container, this._theme, opts.perf);

    this._all = { nodes: [], edges: [], groups: [] };
    this._nodeById = new Map();
    this._edgeById = new Map();
    this._scene = { nodes: [], edges: [], groups: [] };
    this._sceneNodeById = new Map();
    this._layoutName = opts.layout ?? 'rings';
    this._layoutOpts = { ...(opts.layoutOptions ?? {}) };
    this._tieOf = this._layoutOpts.tieOf;
    this._layoutResult = new Map();
    this._layoutVersion = 0;
    this._targets = new Map();
    this._sectorExtra = {};
    this._opened = new Map();            // centre id → toggle id → whether the reader opened (true) or closed it
    this._withheld = new Set();          // people who may not be shown: possible heirs, and who is only known through them
    this._withheldLinks = new Set();
    this._centerId = null;
    this._history = [];
    this._filter = null;
    this._faded = new Set();
    this._fadedEdges = new Set();
    this._highlight = null;
    this._selectedId = null;
    this._selectedEdgeId = null;
    this._isTouch = !!media('(pointer: coarse)')?.matches;      // until the first touch or mouse event says it
    this._setCenterSeq = 0;
    this._viewAuto = true;               // the view follows the content until the reader moves it
    this._box = null;                    // content bounds of the current layout

    const r = this._renderer;
    r.showSuppressed = !!opts.showSuppressed;
    r.chipsFor = opts.chipsFor ?? 'all';
    r.chipMax = opts.maxChips ?? 4;
    r.showRings = this._showsRings();
    r.onFrame = opts.onFrame ?? null;
    r.nodeAlpha = (id) => this._nodeAlphaOf(id);
    r.edgeAlpha = (e) => this._edgeAlphaOf(e);
    r.captionAlpha = (f) => (this._fadedFamilies?.has(f) ? this._theme.fadeAlpha ?? 0.12 : 1);
    r.percent = percentFormat(opts.locale);
    r.strings = this._strings;

    this._watched = [];
    this._rmMode = opts.reducedMotion ?? 'auto';
    this._rmQuery = media('(prefers-reduced-motion: reduce)');
    this._applyReducedMotion();
    if (this._rmMode === 'auto') this._watch(this._rmQuery, 'change', () => this._applyReducedMotion());
    this._watch(media('(prefers-color-scheme: dark)'), 'change', () => { if (this._scheme === 'auto') this.setColorScheme('auto'); });

    this._full = new FullScreen(this._container, () => this._onFullScreen());
    this._tooltip = new Tooltip(this._container, this._strings);
    if (opts.renderTooltip) this._tooltip.setRenderFn(opts.renderTooltip);
    this._hint = new Hint(this._container);
    if (opts.controls !== false) {
      this._controls = new Controls(this._container, {
        zoom: (dir) => this._zoomStep(dir), fit: () => this._fitButton(), fullscreen: () => this.toggleFullscreen(), back: () => this.back(),
      }, { strings: this._strings, ...(typeof opts.controls === 'object' ? opts.controls : {}) });
      this._controls.arrange(r.W, r.H);
    }
    this.refreshTheme();

    r.onResize = (W, H, was) => this._onResize(W, H, was);
    if (typeof window !== 'undefined') this._watch(window, 'resize', () => { this._windowAt = Date.now(); });

    if (opts.a11y !== false) {
      this._mirror = new A11yMirror(this._container, this._a11yHost(), {
        label: opts.ariaLabel, roleDescription: opts.ariaRoleDescription, strings: this._strings,
        describeNode: opts.describeNode, describeEdge: opts.describeEdge, drawerId: opts.drawerId,
      });
    }

    this._bindEvents();
    this._watchFonts();
    r.start();

    if (opts.data) this.setData(opts.data, opts.centerId ?? opts.data.nodes?.[0]?.id);
  }

  // ── Public: data ─────────────────────────────────────────────────────────

  /**
   * Re-centre on `id`. With `getNeighbors` the neighbourhood is fetched and
   * replaces the scene; without it the current data is laid out around `id`.
   * Pushes the previous centre onto the history stack (see back()).
   * @param {string} id
   * @param {{push?:boolean, reason?:string}} [o]
   */
  async setCenter(id, o = {}) {
    id = String(id);
    const seq = ++this._setCenterSeq;
    const prev = this._centerId;
    if (o.push !== false && prev != null && prev !== id) this._history.push(prev);
    this._centerId = id;

    if (this._opts.getNeighbors) {
      const r = this._renderer;
      r.centerId = id;
      r.invalidateStyles();
      const { W, H } = r.containerSize;
      const existing = r.springNodes.get(id);
      if (existing) { existing.targetX = W / 2; existing.targetY = H / 2; existing.targetOpacity = 1; }
      clearTimeout(this._spinnerTimer);
      this._spinnerTimer = setTimeout(() => { r.loading = true; }, 150);
      let data;
      try { data = await this._opts.getNeighbors(id); }
      finally { if (seq === this._setCenterSeq) { clearTimeout(this._spinnerTimer); r.loading = false; } }
      if (seq !== this._setCenterSeq) return;
      this._replaceData(data);
    }
    this._sectorExtra = {};
    if (this._selectedId !== id) this._setSelected(null);
    this._relayout({ announce: true, view: 'home' });
    this._afterCenter(o.reason ?? 'api');
  }

  /** Replace the whole graph (for callers that fetch themselves) and centre on `centerId`. */
  setData(data, centerId, o = {}) {
    const known = this._nodeById;
    this._replaceData(data);
    this._keepOpened(known);
    const id = centerId != null ? String(centerId) : (this._centerId ?? this._all.nodes[0]?.id ?? null);
    const prev = this._centerId;
    if (o.push !== false && prev != null && id != null && prev !== id) this._history.push(prev);
    this._centerId = id;
    this._sectorExtra = {};
    if (this._selectedId && !this._nodeById.has(this._selectedId)) this._setSelected(null);
    this.refreshTheme({ quiet: true });
    this._relayout({ announce: prev !== id, view: prev !== id ? 'home' : 'follow' });
    if (prev !== this._centerId) this._afterCenter(o.reason ?? 'data');
  }

  /**
   * Merge more nodes/edges/groups next to `anchorId` without re-centring.
   * New nodes are placed in a fan beside the anchor; nothing else moves.
   */
  addNeighbors(anchorId, data = {}) {
    anchorId = String(anchorId);
    const before = new Set(this._scene.nodes.map(n => n.id));
    const incoming = normalizeNodes(data.nodes);
    for (const n of incoming) {
      const cur = this._nodeById.get(n.id);
      if (cur) { Object.assign(cur, n); this._renderer.forgetLook(n.id); }
      else { this._all.nodes.push(n); this._nodeById.set(n.id, n); }
    }
    for (const e of normalizeEdges(data.edges)) {
      const cur = this._edgeById.get(e.id);
      if (cur) Object.assign(cur, e);
      else { this._all.edges.push(e); this._edgeById.set(e.id, e); }
    }
    this._mergeGroups(data.groups);
    const graph = this._graph(), shown = new Set(graph.nodes.map(n => n.id)), name = this._nodeById.get(anchorId)?.label ?? anchorId;
    const say = (n) => { if (n) this._mirror?.announce(this._strings.showing(n) + (this._sceneNodeById.has(anchorId) ? `: ${name}` : ''), [this._nodeById.get(anchorId)]); };
    if (this._layoutResult.cards || this._withheld.has(this._centerId)) {        // a tree or an ownership view has a place for everyone
      this._layAgain('follow');
      say(this._scene.nodes.filter(x => !before.has(x.id) && this._nodeById.has(x.id)).length);
      return;
    }

    // un-collapse anything that arrived explicitly
    const collapsed = this._layoutResult.collapsed;
    const fresh = [];
    for (const n of incoming) {
      if (collapsed?.has(n.id)) {
        const stubId = collapsed.get(n.id);
        collapsed.delete(n.id);
        const stub = this._layoutResult.stubs?.find(s => s.id === stubId);
        if (stub) {
          stub.members = stub.members.filter(m => m !== n.id);
          stub.count = stub.members.length;
          stub.label = `+${stub.count}`;
          if (!stub.count) this._layoutResult.stubs = this._layoutResult.stubs.filter(s => s !== stub);
        }
      }
      if (!before.has(n.id) && shown.has(n.id)) fresh.push(n.id);
    }
    for (const id of shown) if (!before.has(id) && !collapsed?.has(id) && !fresh.includes(id)) fresh.push(id);     // no longer only a possible heir
    const a = this._targets.get(anchorId) ?? this._renderer.springNodes.get(anchorId);
    const from = a ? { x: a.x ?? a.targetX, y: a.y ?? a.targetY } : null;
    const c = this._targets.get(this._centerId) ?? { x: this._renderer.W / 2, y: this._renderer.H / 2 };
    if (from && fresh.length) {
      const pos = placeAround(from, c, fresh, this._opts.addNeighborsPlacement);
      for (const [id, p] of pos) this._targets.set(id, p);
    }
    this._buildScene(graph);
    if (from && fresh.length && this._builtIn()) findRoom(this._targets, this._shapes(), fresh, { near: from });
    this._applyTargets(from);
    this._placeLabels();
    this._applyFilter();
    this._frameView('follow');
    this._mirror?.sync();
    say(fresh.length);
  }

  /** Switch layout (a registered name or a layout function) and animate to it. */
  setLayout(name, opts = {}) {
    this._layoutName = name;
    this._layoutOpts = { ...opts };
    this._tieOf = opts?.tieOf ?? this._tieOf;             // how the page's links are read stays the same in every layout
    this._sectorExtra = {};
    this._renderer.showRings = this._showsRings();
    this._layAgain('home');
  }

  /** Unfold a "+N" stub: `by` more nodes of a sector, or a tree's or an owner's folded branch. */
  expandStub(stubId, by = 20) {
    const stub = this._layoutResult.stubs?.find(s => s.id === stubId);
    if (!stub) return false;
    if (stub.toggle) return this.toggleBranch(stubId);
    this._sectorExtra[stub.family] = (this._sectorExtra[stub.family] ?? 0) + by;
    this._relayout({ announce: false, origin: this._targets.get(stubId), view: 'follow' });
    this._mirror?.announce(this._strings.showing(Math.min(by, stub.count)));
    return true;
  }

  /**
   * Fold or unfold a branch by its toggle (`stub.toggle` in getScene()). The
   * person or owner it belongs to stays where they are on screen.
   */
  toggleBranch(stubId) {
    const stub = this._layoutResult.stubs?.find(s => s.id === stubId && s.toggle);
    if (!stub) return false;
    if (stub.toggle === 'recentre') { this.setCenter(stub.of, { reason: 'toggle' }); return true; }
    if (stub.toggle === 'also') { this._activateNode(stubId, 'toggle'); return true; }
    const open = !stub.open, cards = () => this._scene.nodes.filter(n => n.type !== 'stub' || n.toggle === 'also').map(n => n.id);
    if (!this._opened.has(this._centerId)) this._opened.set(this._centerId, new Map());
    this._opened.get(this._centerId).set(stubId, open);
    const before = new Set(this._scene.nodes.map(n => n.id)), had = new Set(cards());
    const hadFocus = this._mirror?.hasFocus;
    this._relayout({ announce: false, origin: this._targets.get(stubId), view: { hold: stub.of, was: this._targets.get(stub.of), before } });
    const more = cards().filter(id => !had.has(id)).length, fewer = [...had].filter(id => !this._sceneNodeById.has(id)).length;
    if (hadFocus) this._mirror.focusNode(this._sceneNodeById.has(stubId) ? stubId : stub.of, { announce: false });
    this._mirror?.announce(more ? this._strings.showing(more) : fewer ? this._strings.hiding(fewer) : '');
    this._opts.onToggle?.(this._sceneNodeById.get(stubId) ?? { ...stub, open }, open);
    return true;
  }

  /**
   * Fade non-matching nodes/edges in place. `fn(item, kind)` with kind
   * 'node' | 'edge', or {node?:fn, edge?:fn}; null clears.
   */
  setFilter(fn) {
    this._filter = fn ?? null;
    this._applyFilter();
    this._mirror?.sync();
  }

  /** Emphasise a set of node and/or edge ids (others dim); null clears. */
  highlight(ids) {
    this._highlight = ids ? new Set([...ids].map(String)) : null;
    this._renderer.highlightSet = this._highlight
      ? new Set([...this._highlight].filter(id => this._sceneNodeById.has(id))) : null;
    this._renderer.invalidate();
  }

  /** Mark a node as selected and show its way to the centre (null clears). Does not fire onSelect. */
  selectNode(id) { this._setSelected(id == null || this._withheld.has(String(id)) ? null : String(id)); }

  get selectedNode() { return this._selectedId ? this._nodeById.get(this._selectedId) ?? null : null; }

  /** Select an edge by id (null clears). Does not fire onEdgeSelect. */
  selectEdge(id) {
    this._selectedEdgeId = id == null || this._withheldLinks.has(String(id)) ? null : String(id);
    this._renderer.selectedEdgeId = this._selectedEdgeId;
    this._touchEdgeFocus();
  }

  get selectedEdge() { return this._selectedEdgeId ? this._edgeById.get(this._selectedEdgeId) ?? null : null; }

  /** Pop the history stack and re-centre there. Returns false when empty. */
  back() {
    const prev = this._history.pop();
    if (prev == null) return false;
    this.setCenter(prev, { push: false, reason: 'back' });
    return true;
  }

  get canGoBack() { return this._history.length > 0; }
  get history() { return this._history.slice(); }
  get centerId() { return this._centerId; }

  /** Show or hide suppressed/excluded edges and chips. */
  setShowSuppressed(on) {
    this._renderer.showSuppressed = !!on;
    this._renderer.invalidateStyles();
    this._ways = this._arrows = null;
    const was = this._withheld.size;
    this._graph();
    if (this._layoutResult.cards || this._withheld.size !== was) this._layAgain('follow');
    else { this._placeLabels(); this._trace(); this._mirror?.sync(); }
  }

  /** The visible scene (stubs included, collapsed nodes excluded). */
  getScene() {
    return { nodes: this._scene.nodes.slice(), edges: this._scene.edges.slice(), groups: this._scene.groups.slice(), centerId: this._centerId };
  }

  /** Current target position of a node (layout coordinates; see toScreen). */
  positionOf(id) { const t = this._targets.get(String(id)); return t ? { x: t.x, y: t.y } : null; }

  // ── Public: view, theme, export ──────────────────────────────────────────

  /** Change theme: a preset name, or overrides on top of the current theme. */
  setTheme(t) {
    if (t && typeof t === 'object' && t.base == null) this._themeOver = mergeTheme(this._themeOver, t);
    else { this._themeInput = t; this._themeOver = {}; }
    this._baseTheme = this._resolveBase();
    this.refreshTheme();
  }

  /** 'light' | 'dark' | 'auto' (follows the system). For the themes that have both modes. */
  setColorScheme(mode) {
    this._scheme = mode;
    this._baseTheme = this._resolveBase();
    this.refreshTheme();
  }

  get colorScheme() { return this._isDark() ? 'dark' : 'light'; }

  /** Re-read the `--mg-*` CSS custom properties (call after a dark-mode toggle). */
  refreshTheme({ quiet = false } = {}) {
    let theme = this._baseTheme;
    if (this._opts.cssTokens !== false && typeof getComputedStyle !== 'undefined') {
      const cs = getComputedStyle(this._container);
      const families = new Set(Object.keys(theme.edgeFamilies ?? {}));
      const langs = new Set(Object.keys(theme.langColors ?? {}));
      const types = new Set(Object.keys(theme.typeColors ?? {}));
      for (const e of this._all.edges) if (e.family != null) families.add(String(e.family));
      for (const n of this._all.nodes) { if (firstLang(n)) langs.add(String(firstLang(n))); if (n.type != null && theme.typeColors) types.add(String(n.type)); }
      const tokens = readThemeTokens((name) => cs.getPropertyValue(name), { families, langs, types });
      theme = mergeTheme(theme, tokens);
    }
    const fonts = `${this._theme.font}|${this._theme.titleFont}` !== `${theme.font}|${theme.titleFont}`;
    this._theme = theme;
    this._renderer.theme = theme;
    if (fonts) this._renderer._measureCache.clear();
    this._renderer.invalidateStyles();
    const vars = uiVars(theme);
    this._tooltip?.setTheme(vars); this._hint?.setTheme(vars); this._controls?.setTheme(vars);
    if (quiet || this._centerId == null) return;
    if (fonts) this._relayout({ announce: false, view: 'follow' }); else this._placeLabels();
  }

  get theme() { return this._theme; }

  /**
   * Show the graph as at the start: all of it when that is readable, else the
   * part around the centre. `whole: true` always shows everything.
   */
  fitView({ whole = false, animate = true } = {}) { this._home({ whole, animate, force: true }); }

  /** Back to the starting view (with `fit: false`: 1× at the canvas centre). */
  resetView() {
    if (this._fits()) this._home({ force: true });
    else this._renderer.animateView({ panX: 0, panY: 0, scale: 1 });
  }

  panBy(dx, dy) {
    const v = this._renderer.view;
    this._moveView({ ...v, panX: v.panX + dx, panY: v.panY + dy });
  }

  /** Zoom to `scale`, keeping screen point (sx, sy) fixed (default: canvas centre). */
  zoomTo(scale, sx, sy, { animate = false } = {}) {
    const r = this._renderer, v = animate ? r.viewTarget : r.view;
    const s = clamp(scale, this._zoomMin(), ZOOM_MAX);
    sx = sx ?? r.W / 2; sy = sy ?? r.H / 2;
    const wx = (sx - v.panX) / v.scale, wy = (sy - v.panY) / v.scale;
    this._moveView({ scale: s, panX: sx - wx * s, panY: sy - wy * s }, animate ? 180 : 0);
  }

  get view() { return this._renderer.view; }

  /** Layout coordinates → pixels in the container. */
  toScreen(x, y) { const v = this._renderer.view; return { x: x * v.scale + v.panX, y: y * v.scale + v.panY }; }

  /**
   * Pan (and zoom out if needed) so that a node, or a list of nodes, is on screen and
   * clear of the buttons. `inset` is what covers the graph at its edges, such as an
   * open drawer: {bottom: 280}, or {} for details beside the graph. Once that is gone,
   * `reveal(null)` takes the picture back: to the starting view, if it had that, with whatever
   * has come since; else to where it was, unless something else has moved it or what was revealed
   * would be out of sight there. The same goes for what the page had brought into view before,
   * without an `inset`; where there is no room for both, what was revealed last comes first.
   * Once the reader has moved the picture, it stays.
   */
  reveal(id, inset) {
    const r = this._renderer, same = (a, b) => Math.abs(a.scale / b.scale - 1) < 1e-3 && Math.hypot(a.panX - b.panX, a.panY - b.panY) < 0.5;
    const last = this._aside, was = last && (last.auto || (same(last.to, r.viewTarget) && last.version === this._layoutVersion)) ? last : null;
    this._aside = null;
    if (id != null) {
      const from = was?.from ?? r.viewTarget, auto = was?.auto ?? this._viewAuto, ids = [id].flat().map(String).filter(x => this._sceneNodeById.has(x));
      this._reveal(ids, inset);
      // Without an inset nothing covers the graph: a view of the reader's own goes on from here, and a later reveal(null) leads back to it.
      if (was || (!same(from, r.viewTarget) && (inset || (auto && this._fits())))) this._aside = { ...was, ids, kept: inset ? was?.kept : ids, from, auto, to: r.viewTarget, version: this._layoutVersion };
      return;
    }
    if (!was) return;
    const here = (list = []) => list.filter(x => this._sceneNodeById.has(x)), ids = here(was.ids), kept = here(was.kept), clear = (list, v) => list.every(x => this._isClear(x, r.W, r.H, v));
    if (was.auto && this._fits()) {
      this._home({ ...this._want, ...(was.opened && { opened: true }) });
      for (const list of [kept, ids, here([r.focusedId])]) if (!clear(list)) this._reveal(list);
    } else if (clear([...kept, ...ids], was.from)) {
      this._viewAuto = was.auto;
      r.animateView(was.from, 300);
      this._syncControls();
    }
  }

  /**
   * How a node is connected to the centre, over the links that are shown:
   * the nodes from there to the centre and the edges between them, or null.
   */
  wayToCenter(id) {
    id = String(id);
    const way = this._waysHome(), start = this._listedWith(id);
    if (!way.has(start)) return null;
    const nodes = [start], edges = [];
    for (let w = way.get(start); w; w = way.get(w.prev)) { nodes.push(w.prev); edges.push(w.edge); }
    return { nodes: nodes.map(x => this._nodeById.get(x) ?? this._sceneNodeById.get(x)), edges: edges.map(x => this._edgeById.get(x)) };
  }

  /** Enter or leave full screen. */
  toggleFullscreen() { this._full.toggle(); }

  get isFullscreen() { return this._full.on; }

  /** Vector snapshot (hulls, edges, nodes, labels, chips) as an SVG string. */
  toSVG(o = {}) {
    return sceneToSVG(this._renderer.snapshotScene(o));
  }

  /** Raster snapshot of the current view as a PNG Blob (`scale` × logical size). */
  toPNG(scale = 2) {
    const c = this._renderer.renderToCanvas(scale);
    return new Promise((resolve, reject) => {
      if (c.toBlob) c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
      else resolve(c.toDataURL('image/png'));
    });
  }

  /** Move keyboard focus into the graph (the focused node's mirror button). */
  focus(id) {
    if (!this._mirror) return false;
    return this._mirror.focusNode(id != null ? String(id) : (this._mirror.focusId ?? this._centerId), { announce: true });
  }

  /** Move keyboard focus to an edge's mirror button (e.g. when a drawer closes). */
  focusEdge(id) {
    if (!this._mirror) return false;
    const e = this._edgeById.get(String(id));
    if (!e) return false;
    const nodeId = this._mirror.focusId === e.to ? e.to : e.from;
    this._mirror.focusNode(nodeId, { announce: false });
    return this._mirror.focusEdge(String(id));
  }

  /** Measured performance hook target: the renderer (exposed for benchmarks). */
  get renderer() { return this._renderer; }

  destroy() {
    this._setCenterSeq++; this._layoutVersion++;         // what is still being fetched or laid out comes too late
    clearTimeout(this._spinnerTimer);
    this._unbindEvents();
    for (const [q, type, fn, o] of this._watched) q.removeEventListener?.(type, fn, o);
    clearTimeout(this._idleTimer);
    this._full.destroy();
    this._mirror?.destroy();
    this._controls?.destroy();
    this._hint.destroy();
    this._renderer.destroy();
    this._tooltip.destroy();
  }

  // ── Private: setup ───────────────────────────────────────────────────────

  _watch(target, type, fn, o) {
    if (!target?.addEventListener) return;
    target.addEventListener(type, fn, o);
    this._watched.push([target, type, fn, o]);
  }

  _isDark() { return this._scheme === 'dark' || (this._scheme === 'auto' && !!media('(prefers-color-scheme: dark)')?.matches); }

  _resolveBase() { return mergeTheme(resolveTheme(this._themeInput, this._isDark() ? 'dark' : 'light'), this._themeOver); }

  _applyReducedMotion() {
    const m = this._rmMode;
    this._renderer.reducedMotion = m === true || (m === 'auto' && !!this._rmQuery?.matches);
    this._renderer.invalidateStyles();
  }

  /**
   * A web font that arrives late changes the widths: measure and lay out again. Fonts
   * often come in one file per script (Latin, "č" and "š", Cyrillic), each when it is
   * first needed, so the texts in use are what is checked, not some sample.
   */
  _watchFonts() {
    const fonts = typeof document !== 'undefined' ? document.fonts : null;
    if (!fonts?.addEventListener) return;
    const waiting = fonts.status === 'loading';
    const check = (e) => {
      if (this._dead) return;
      const r = this._renderer, own = `${this._theme.font},${this._theme.titleFont ?? ''}`.toLowerCase();
      if (e?.fontfaces?.length && ![...e.fontfaces].some(f => own.includes(String(f.family).replace(/["']/g, '').toLowerCase()))) return;
      const same = r.widthsHold();
      if (same && !e && !waiting) return;
      if (!same) r._measureCache.clear();
      r.invalidateStyles();                               // other letters, even where they are as wide
      if (!same && this._centerId != null) this._relayout({ announce: false, view: 'follow' });
    };
    this._watch(fonts, 'loadingdone', check);
    this._watch(fonts, 'loading', () => fonts.ready?.then(() => check()));      // Safari never says "loadingdone"
    fonts.ready?.then(() => check());
  }

  // ── Private: data & layout ───────────────────────────────────────────────

  _replaceData(data = {}) {
    this._all.nodes = normalizeNodes(data.nodes);
    this._all.edges = normalizeEdges(data.edges);
    this._all.groups = [];
    this._nodeById = new Map(this._all.nodes.map(n => [n.id, n]));
    this._edgeById = new Map(this._all.edges.map(e => [e.id, e]));
    this._mergeGroups(data.groups);
    if (this._selectedEdgeId && !this._edgeById.has(this._selectedEdgeId)) this.selectEdge(null);
  }

  _mergeGroups(groups) {
    for (const g of groups ?? []) {
      if (!g || g.id == null) continue;
      const id = String(g.id);
      const cur = this._all.groups.find(x => x.id === id);
      const members = (g.members ?? []).map(String);
      if (cur) { Object.assign(cur, g, { id, members: [...new Set([...cur.members, ...members])] }); }
      else this._all.groups.push({ ...g, id, members });
    }
  }

  _layoutFn() {
    const name = this._layoutName;
    if (typeof name === 'function') return name;
    const fn = layouts[name];
    if (!fn) throw new Error(`mondograph: unknown layout "${name}"`);
    return fn;
  }

  /** Which of the library's own layouts is in use; null for the page's own, whatever its name. */
  get _kind() { return builtIn(this._layoutName); }

  /** The library's own layouts may be rearranged and fitted; a caller's positions are left alone. */
  _builtIn() { return this._kind != null && !this._layoutOpts.layoutAdapter; }

  _showsRings() { return this._layoutName === 'rings' || this._kind === 'rings'; }

  _fits() { const f = this._opts.fit ?? 'auto'; return f === true || (f === 'auto' && this._builtIn()); }

  /**
   * What may be shown. In every layout, possible heirs (links of type `heir`,
   * and whoever is known only through one) stay out until `layoutOptions.showHeirs`.
   */
  _graph() {
    const { nodes, edges, groups } = this._all;
    if (this._layoutOpts.showHeirs) { this._withheld = new Set(); this._withheldLinks = new Set(); return { nodes, edges, groups }; }
    const { graph, withheld, omit } = withoutHeirs({ nodes, edges, groups }, { tieOf: this._tieOf, showSuppressed: this._renderer.showSuppressed });
    this._withheld = withheld;
    this._withheldLinks = omit;
    return graph;
  }

  /** Somebody who may not be shown cannot be in the middle: back to where the reader was before, else to the first who may. */
  _settleCentre(graph) {
    if (!this._withheld.size) return;
    this._history = this._history.filter(id => !this._withheld.has(id));
    if (!this._withheld.has(this._centerId)) return;
    const ids = new Set(graph.nodes.map(n => n.id));
    let id = null;
    while (id == null && this._history.length) { const last = this._history.pop(); if (ids.has(last)) id = last; }
    this._centerId = id ?? firstCentre(graph, this._layoutOpts);
  }

  /** Let go of what the reader was pointing at when it is no longer there; `unsay`: also of what was read out. */
  _letGo(graph, unsay) {
    const r = this._renderer, among = (list, id) => list.some(e => e.id === id);
    if ((r.hoveredId != null && !this._sceneNodeById.has(r.hoveredId)) || (r.hoveredEdgeId != null && !among(this._scene.edges, r.hoveredEdgeId))) this._hover(null);
    if (this._withheld.has(this._selectedId)) this._setSelected(null);
    if (this._edgeById.has(this._selectedEdgeId) && !among(graph.edges, this._selectedEdgeId)) this.selectEdge(null);
    if (unsay) { this._mirror?.silence(); this._tooltip.clear(); }
  }

  /** What the reader opened stays open for the same people only: other data may use their ids for somebody else. */
  _keepOpened(known) {
    for (const [centre, state] of this._opened) {
      for (const id of state.keys()) {
        const of = id.slice(id.indexOf(':') + 1), now = this._nodeById.get(of);
        if (!now || known.get(of)?.label !== now.label) state.delete(id);
      }
      if (!state.size) this._opened.delete(centre);
    }
  }

  /** Lay out again after a change of options; says so when that moved the centre. */
  _layAgain(view) {
    const was = this._centerId;
    this._relayout({ announce: false, view });
    if (this._centerId !== was) this._afterCenter('api');
  }

  /**
   * Lay out the current data, give every node its room, and move there.
   * `view`: 'home' = show it as at the start; 'follow' = keep the reader's
   * view if they moved it; {hold, was, before} = keep one node still;
   * {look, old, dx, dy} = another window (see _reframe).
   */
  _relayout({ announce, origin = null, view = 'follow' }) {
    const r = this._renderer, { W, H } = r.containerSize;
    const kind = this._kind, radial = RADIAL.has(kind) && this._fits();
    const graph = this._graph(), unsay = [...this._withheld].some(id => this._sceneNodeById.has(id)) || this._scene.edges.some(e => this._withheldLinks.has(e.id));
    this._settleCentre(graph);
    this._laidH = H;
    const { layoutAdapter: adapter, ...own } = this._layoutOpts;
    const base = { opened: this._opened.get(this._centerId), showSuppressed: r.showSuppressed, ...own, tieOf: this._tieOf, W, H, centerId: this._centerId, sectorExtra: this._sectorExtra };
    const version = ++this._layoutVersion;
    const run = (w, h) => {
      const stretch = own.stretch ?? (w >= h ? { x: Math.min(2, w / h), y: 1 } : { x: 1, y: Math.min(2, h / w) });
      const res = this._layoutFn()(graph, { ...base, W: w, H: h, ...(radial ? { stretch } : {}) });
      return { res: res instanceof Map ? res : new Map(Object.entries(res ?? {})), w, h, stretch: radial ? stretch : { x: 1, y: 1 } };
    };
    let L = run(W, H);
    if (radial) {
      // Few names in a large window: lay them out in a smaller world and show it larger.
      const k = clamp(Math.sqrt((W * H) / Math.max(8, L.res.size)) / 150, 1, 1.4);
      if (k > 1.02) {
        L = run(W / k, H / k);
        for (const [id, p] of L.res) L.res.set(id, { x: p.x + (W - L.w) / 2, y: p.y + (H - L.h) / 2 });
      }
    }
    const result = L.res;
    this._layoutResult = result;
    this._targets = new Map(result);
    r.centerId = this._centerId;
    r.backEdges = result.backEdges ?? new Set();
    r.routes = result.routes ?? null;
    r.links = result.links ?? [];
    r.cards = result.cards ?? null;
    r.quiet = result.quiet ?? null;
    r.repeats = null;
    for (const x of result.stubs ?? []) if (x.toggle === 'also') { r.repeats ??= new Map(); r.repeats.set(x.of, [...(r.repeats.get(x.of) ?? []), x.id]); }
    r.families = result.family instanceof Map ? result.family : null;
    r.guide = kind === 'rings' ? { rx: Math.min(L.w, L.h) * L.stretch.x, ry: Math.min(L.w, L.h) * L.stretch.y } : null;
    r.captions = [];
    this._headings = null;
    this._ways = this._arrows = null;
    this._buildScene(graph);
    this._letGo(graph, unsay);
    if (this._builtIn() && !result.cards) this._makeRoom(L, own.declutter !== false);
    this._applyTargets(origin);
    this._placeLabels();
    this._applyFilter();
    this.highlight(this._highlight);
    this._frameView(view);
    this._trace();
    this._mirror?.sync(announce);
    if (announce) this._mirror?.recentred(this._centerId);
    this._syncControls();

    if (typeof adapter === 'function') {
      Promise.resolve(adapter(graph, base)).then((pos) => {
        if (version !== this._layoutVersion || !pos) return;
        const m = pos instanceof Map ? pos : new Map(Object.entries(pos));
        for (const [id, p] of m) this._targets.set(String(id), { x: p.x, y: p.y });
        this._applyTargets(null);
        this._placeLabels();
        this._frameView(view);
      }).catch((err) => { if (this._opts.onError) this._opts.onError(err); });
    }
  }

  /** The room each node needs: its outline, a name below it, flags, and chips that are always shown. */
  _shapes() {
    const r = this._renderer, key = `${r.looksVersion}|${this._layoutVersion}|${this._scene.nodes.length}`;
    if (this._shapeCache?.key === key) return this._shapeCache.shapes;
    const out = new Map();
    this._shapeCache = { key, shapes: out };
    for (const n of this._scene.nodes) {
      const look = r.lookOf(n);
      let { hw, hh, rr } = look, top = -hh, bottom = hh;
      if (look.foot) { hw = Math.max(hw, look.foot.w / 2); bottom += look.foot.h; }
      if (n.chips?.length && (r.chipsFor === 'all' || (r.chipsFor === 'focus' && n.id === this._centerId))) {
        for (const b of r.chipOffsets(n)) { hw = Math.max(hw, -b.x, b.x + b.w); bottom = Math.max(bottom, b.y + b.h); }
      }
      if ((look.kind === 'disc' || n.id === this._centerId) && hasBadges(n)) {
        for (const b of badgeSpots(n, look)) { hw = Math.max(hw, Math.abs(b.x) + b.r + 1); top = Math.min(top, b.y - b.r - 1); bottom = Math.max(bottom, b.y + b.r + 1); }
      }
      if (bottom > hh || top < -hh) { hh = (bottom - top) / 2; rr = Math.min(rr, 6); }
      out.set(n.id, { hw, hh, rr, dy: (top + bottom) / 2, fixed: n.id === this._centerId });
    }
    return out;
  }

  /** Names must not overlap: move them apart (unless `apart` is false), then set the sector captions around them. */
  _makeRoom({ res, w, h, stretch }, apart) {
    const { W, H } = this._renderer, n = this._scene.nodes.length, shapes = this._shapes();
    if (!apart) { /* the page wants the bare positions */ } else if (res.layers) {
      spreadRows(this._targets, shapes, res.layers, { axis: this._layoutOpts.direction === 'LR' ? 'y' : 'x', gap: 14, rowGap: 34 });
    } else {
      const crowd = n > 150, o = { W: w, H: h, cx: W / 2, cy: H / 2, gap: crowd ? 3 : 8 };
      if (crowd) seat(this._targets, shapes, o); else declutter(this._targets, shapes, { ...o, maxGrow: 2.2 });
    }
    const labels = this._layoutOpts.sectorLabels;
    if (!labels || !res.sectors) return;
    const r = this._renderer, textOf = typeof labels === 'function' ? labels : (f) => labels[f];
    const wide = (t) => r.measure(t, `700 ${CAPTION_PX}px ${this._theme.font}`);
    const o = {
      W, H, cx: W / 2, cy: H / 2, sx: stretch.x, sy: stretch.y, familyOf: (id) => res.family.get(id), edges: this._scene.edges,
      text: (f) => {
        const t = textOf(f);
        if (!t) return null;
        const lines = W < 560 ? inTwo(String(t), wide) : [String(t)];
        return { t: String(t), lines, w: Math.max(...lines.map(wide)) };
      },
    };
    r.captions = placeCaptions(res.sectors, this._targets, shapes, o);
    this._headings = { ...o, first: r.captions };
  }

  _buildScene(graph) {
    const res = this._layoutResult;
    const collapsed = res.collapsed ?? new Map();
    const nodes = graph.nodes.filter(n => !collapsed.has(n.id));
    for (const s of res.stubs ?? []) nodes.push({ ...s, label: s.label ?? `+${s.count}` });
    const ids = new Set(nodes.map(n => n.id));
    const edges = graph.edges.filter(e => ids.has(e.from) && ids.has(e.to));
    const groups = graph.groups;
    this._scene = { nodes, edges, groups };
    this._sceneNodeById = new Map(nodes.map(n => [n.id, n]));
    const r = this._renderer;
    r.nodes = nodes;
    r.edges = edges;
    r.groups = groups;
    r.widen = nodes.length <= r.perf.widenMaxNodes;
    r.invalidateScene();
  }

  /** Point every spring at its target; new nodes start at `origin` (or the centre; cards fade in where they belong). */
  _applyTargets(origin) {
    const r = this._renderer;
    this._behind = null;
    const { W, H } = r.containerSize;
    const cx = W / 2, cy = H / 2;
    const reduced = r.reducedMotion;
    for (const [id, s] of r.springNodes) if (!this._sceneNodeById.has(id)) s.targetOpacity = 0;
    for (const n of this._scene.nodes) {
      let t = this._targets.get(n.id);
      if (!t) {
        // a layout that did not place a node: deterministic spot near the centre
        const j = jitter(n.id, Math.min(W, H) * 0.8);
        t = { x: cx + j.dx, y: cy + j.dy };
        this._targets.set(n.id, t);
      }
      let s = r.springNodes.get(n.id);
      if (!s) {
        const calm = !!this._layoutResult.cards;
        const o = origin ?? (calm ? t : { x: cx, y: cy }), j = calm ? { dx: 0, dy: 0 } : jitter(n.id, 40);
        s = createSpringNode(o.x + j.dx, o.y + j.dy, 0);
        r.springNodes.set(n.id, s);
      }
      s.targetX = t.x; s.targetY = t.y; s.targetOpacity = 1;
      if (reduced) { s.x = t.x; s.y = t.y; s.opacity = 1; s.vx = s.vy = 0; }
    }
    r.stir();
  }

  _placeLabels() {
    const r = this._renderer;
    const obstacles = [];
    for (const n of this._scene.nodes) {
      if (!n.chips || !n.chips.length || r.chipsFor !== 'all') continue;
      const t = this._targets.get(n.id);
      if (!t) continue;
      for (const b of r.chipOffsets(n)) obstacles.push({ x0: t.x + b.x, y0: t.y + b.y, x1: t.x + b.x + b.w, y1: t.y + b.y + b.h, owner: '#chip' });
    }
    const fonts = new Map();
    r.labelPlacement = placeLabels(r.labelItems(this._targets), {
      measure: (text, size) => {
        if (!fonts.has(size)) fonts.set(size, `700 ${size}px ${this._theme.font}`);
        return r.measure(text, fonts.get(size));
      },
      obstacles,
      insideOnly: this._opts.labels === 'inside' || r.widen,
      minSize: 9,
    });
    r.invalidate();
  }

  // ── Private: view ────────────────────────────────────────────────────────

  /** World bounds of the given nodes, by default of everything shown: `all`, `bare` of the hulls, or only the nodes with their `names`. */
  _bounds(ids, what = 'all') {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const add = (x0, y0, x1, y1) => { b.x0 = Math.min(b.x0, x0); b.y0 = Math.min(b.y0, y0); b.x1 = Math.max(b.x1, x1); b.y1 = Math.max(b.y1, y1); };
    const only = ids ? new Set(ids) : null;
    for (const [id, s] of this._shapes()) {
      const t = this._targets.get(id);
      if (t && (!only || only.has(id))) add(t.x - s.hw - 2, t.y + s.dy - s.hh - 2, t.x + s.hw + 2, t.y + s.dy + s.hh + 4);
    }
    if (b.x0 > b.x1) return null;
    if (!only) {
      const r = this._renderer;
      if (what !== 'names') for (const c of r.captions) add(c.x - c.hw, c.y - c.hh - 1, c.x + c.hw, c.y + c.hh + 1);
      for (const p of r.labelPlacement.values()) if (p.box && !p.inside) add(p.box.x0, p.box.y0, p.box.x1, p.box.y1);
      if (what === 'all' && this._scene.groups.length) add(b.x0 - 12, b.y0 - 26, b.x1 + 12, b.y1 + 12);
    }
    return b;
  }

  /** Whether the view buttons lie on top of a node (one of `ids`, if given), or of one of `heads`. */
  _covers(v, c, ids, heads = []) {
    const under = (x, y, hw, hh) => (x + hw) * v.scale + v.panX > c.x0 && (x - hw) * v.scale + v.panX < c.x1 && (y + hh) * v.scale + v.panY > c.y0 && (y - hh) * v.scale + v.panY < c.y1;
    for (const [id, s] of this._shapes()) {
      const t = this._targets.get(id);
      if ((!ids || ids.has(id)) && under(t.x, t.y + s.dy, s.hw, s.hh)) return true;
    }
    return heads.some(h => under(h.x, h.y, h.hw, h.hh));
  }

  /**
   * The view that shows `box`; `whole` ignores readability. In order: everything, readable
   * and clear of the buttons; the same a little smaller, and names perhaps not quite in the
   * middle of the window; everything, some of it under the buttons (`covered`); a part, beside
   * the buttons if it is narrow or low enough for that. What the reader has just `opened` may
   * make the picture a little smaller still, and so may a small window (`tight`) before names are
   * left out. `heads`: headings the buttons must not cover either.
   */
  _fitFor(box, whole, opened, heads, tight) {
    const { W, H } = this._renderer.containerSize, small = W < 560 || H < 460, wall = Math.min(W, H * 1.7) >= 1700;
    const cards = !!this._layoutResult.cards, p = small ? 10 : 18, pad = { l: p, t: p, r: p, b: p };
    const o = {
      W, H, pad, anchor: this._targets.get(this._centerId) ?? { x: W / 2, y: H / 2 },
      min: whole ? 0.02 : cards ? (W < 360 ? 0.84 : small ? 0.9 : 0.8) : (small ? 0.86 : 0.7), max: cards ? (wall ? 1.4 : 1.2) : (wall ? 1.7 : 1.4),
      part: whole || small ? undefined : cards ? 0.92 : 0.85,        // what does not fit anyway need not be tiny
    };
    const c = this._controls?.box(W, H), free = (v) => !c || !this._covers(v, c, null, heads), larger = (x, y) => y.scale - x.scale;
    const v = fitTo(box, o);
    if (v.whole && free(v)) return v;
    const less = small ? (opened ? 0.75 : cards || tight ? 0.83 : 0.88) : 0.92, part = o.part ?? o.min;
    const beside = c ? [{ [c.left ? 'l' : 'r']: c.w }, { [c.top ? 't' : 'b']: c.h }].map(side => ({ ...pad, ...side })) : [];
    const roomy = beside.filter(q => H - q.t - q.b >= H / 2 && W - q.l - q.r >= W / 2);       // a narrow strip is no window
    const all = [pad, ...roomy].map(q => fitTo(box, { ...o, min: o.min * less, pad: q })).filter(x => x.whole).sort(larger);
    const side = all.find(free);
    for (let max = cards ? 0 : all[0]?.scale; max > (side?.scale ?? o.min * less); max *= 0.98) {
      const at = nudge(fitTo(box, { ...o, min: 0, max }), box, o, free);
      if (at) return at;
    }
    if (all.length) return side ?? { ...(v.whole ? v : all[0]), covered: true };
    if (free(v)) return v;
    // A part: best where nothing comes under the buttons however far the reader scrolls.
    const room = (q, i) => (i ? (H - q.t - q.b) / (box.y1 - box.y0) : (W - q.l - q.r) / (box.x1 - box.x0));
    const views = beside.map((q, i) => ({ ...o, pad: q, part: Math.min(part, room(q, i)) })).filter(x => x.part >= part * 0.9)
      .map(x => fitTo(box, x)).sort(larger);
    const most = roomy.filter(q => H - q.t - q.b >= H * 0.6);          // less would leave out rows for the sake of one card
    return [...views, ...most.map(q => fitTo(box, { ...o, pad: q }))].find(free) ?? v;
  }

  /**
   * The view to start with. A heading that the view buttons would hide, or that would lie outside the
   * window, goes to another side of its names, and the picture may be larger then. Without room elsewhere
   * the picture gets a little smaller instead; if that is too little, the heading is left out, because
   * under the buttons it would only be in the way. Where little is missing for all names to be in sight,
   * the outlines of groups get no room of their own, and then the headings.
   */
  _startView(whole, opened) {
    const r = this._renderer, { W, H } = r.containerSize, head = this._headings, c = this._controls?.box(W, H) ?? { x0: W, y0: H, x1: W, y1: H };
    const all = (v) => v.whole && !v.covered, fit = (what, heads, tight) => this._fitFor(this._bounds(null, what), whole, opened, heads, tight);
    /** The first of these boxes that is shown whole and clear of the buttons. */
    const first = (whats, heads, tight) => { for (const what of whats) { const v = fit(what, heads, tight); if (all(v)) return v; } };
    const less = this._scene.groups.length ? ['bare'] : [];
    if (head) r.captions = head.first;
    this._box = this._bounds();
    let v = fit();
    if (!all(v)) {
      const b = this._bounds(null, 'names'), { scale: s, panX, panY } = v;
      const clear = b.x0 * s + panX >= 0 && b.y0 * s + panY >= 0 && b.x1 * s + panX <= W && b.y1 * s + panY <= H && !this._covers(v, c);
      const rest = [...less, ...(head ? ['names'] : [])];
      v = clear ? { ...v, clear } : first(rest) ?? first(rest.length ? rest : ['all'], undefined, true) ?? v;
    }
    if (!head) return v;
    const seen = ({ scale, panX, panY }) => {
      const world = (x0, y0, x1, y1) => ({ x: ((x0 + x1) / 2 - panX) / scale, y: ((y0 + y1) / 2 - panY) / scale, hw: (x1 - x0) / 2 / scale, hh: (y1 - y0) / 2 / scale, rr: 0 });
      const buttons = world(c.x0, c.y0, c.x1, c.y1), window = world(0, 0, W, H), under = (h) => gapBetween({ ...h, rr: 0 }, buttons) < 0;
      return { buttons, window, under, hidden: r.captions.filter(h => under(h) || Math.abs(h.x - window.x) > window.hw - h.hw || Math.abs(h.y - window.y) > window.hh - h.hh) };
    };
    const { buttons, window, under, hidden } = seen(v);
    if (!hidden.length) return v;
    const moved = new Map(placeCaptions(this._layoutResult.sectors.filter(s => hidden.some(h => h.family === s.family)), this._targets, this._shapes(),
      { ...head, placed: r.captions.filter(h => !hidden.includes(h)), window, buttons }).map(h => [h.family, h]));
    if (hidden.some(h => !moved.has(h.family))) {
      const smaller = first(['all', ...less], head.first);
      if (smaller) return smaller;
    }
    r.captions = r.captions.map(h => (hidden.includes(h) ? moved.get(h.family) ?? (under(h) ? null : h) : h)).filter(Boolean);
    this._box = this._bounds();
    const next = fit();
    return all(next) && (next.scale > v.scale || seen(v).hidden.length) && !seen(next).hidden.length ? next : v;
  }

  /** Where the first view shows every name, the words of areas are put where that view has room for them. */
  _tellSight({ whole, clear, scale, panX, panY }) {
    const r = this._renderer, { W, H } = r.containerSize, c = this._controls?.box(W, H), at = (p, pan) => Math.round((p - pan) / scale);
    const world = (x0, y0, x1, y1) => ({ x0: at(x0, panX), y0: at(y0, panY), x1: at(x1, panX), y1: at(y1, panY) });
    const sight = (whole || clear) && this._scene.groups.length ? { window: world(0, 0, W, H), buttons: c ? world(c.x0, c.y0, c.x1, c.y1) : null } : null;
    if (JSON.stringify(sight) === JSON.stringify(r.sight)) return;
    r.sight = sight;
    r.invalidate();
  }

  _home({ whole = false, animate = true, force = false, opened = false } = {}) {
    const aside = this._aside;
    this._aside = null;
    this._box = this._bounds();
    if (!force && !this._fits()) {
      // A page's own positions are shown where it put them, also after a layout that was fitted.
      if (this._fitted) this._renderer.animateView({ scale: 1, panX: 0, panY: 0 }, animate && this._shown ? 340 : 0);
      if (this._fitted) { this._viewAuto = true; this._moved = false; }
      else this._aside = aside;            // the view stays where it is: reveal(null) can still take it back
      this._fitted = false;
      this._syncControls();
      return;
    }
    if (!this._box) { this._viewAuto = true; return; }          // nothing to show yet: what comes is shown as at the start
    const v = this._startView(whole, opened);
    this._tellSight(v);
    this._fitted = this._fits();
    this._viewAuto = true;
    this._moved = false;
    this._want = { whole, opened };        // the same again when the content changes
    this._allShown = (v.whole && !v.covered) || whole;
    this._renderer.animateView({ scale: v.scale, panX: v.panX, panY: v.panY }, animate && this._shown ? 340 : 0);
    this._shown = true;
    this._syncControls();
  }

  /** After a layout: where should the view go? See _relayout. */
  _frameView(mode) {
    const r = this._renderer;
    this._gap = null;
    r.sight = null;                        // of the picture before; _home() tells the new one
    if (mode === 'home') { this._home(); return; }
    if (mode.old) { this._reframe(mode); return; }
    if (typeof mode === 'object') {
      const box = this._box = this._bounds(), at = this._sceneNodeById.has(mode.hold) ? this._targets.get(mode.hold) : null;
      if (!box || !at) return;
      // The held node does not move on screen, so the toggle stays under the finger ...
      const { W, H } = r.containerSize, { scale: s, panX, panY } = r.view, to = { scale: s, panX: panX - (at.x - mode.was.x) * s, panY: panY - (at.y - mode.was.y) * s };
      const c = this._controls?.box(W, H), fresh = new Set(this._scene.nodes.filter(n => !mode.before.has(n.id)).map(n => n.id)), clear = (v) => !c || !this._covers(v, c, fresh);
      const seen = box.x0 * s + to.panX >= 0 && box.x1 * s + to.panX <= W && box.y0 * s + to.panY >= 0 && box.y1 * s + to.panY <= H && clear(to);
      // ... unless the whole picture was in view and only fits at another place or size.
      const v = (this._viewAuto || this._aside?.auto) && this._allShown && this._fits() ? this._fitFor(box, false, true) : null, fits = !!v?.whole && clear(v);
      if (!seen && this._viewAuto && fits) { this._home({ opened: true }); return; }
      if (this._aside) this._aside = fits ? { ...this._aside, opened: true } : null;          // details are open: later, or not at all
      this._shiftWorld(at.x - mode.was.x, at.y - mode.was.y);
      if (seen) return;
      this._viewAuto = false;
      if (fresh.size) this._reveal([mode.hold, ...fresh]);
      return;
    }
    if (this._viewAuto) this._home(this._want);
    else this._box = this._bounds();
  }

  /**
   * Another window. A view of the reader's own (`look`) keeps its zoom and stays around what they look at;
   * any other is as at the start, with the chosen node in sight. `old`: where the nodes were, before all moved by (dx, dy).
   */
  _reframe({ look, old, dx, dy }) {
    const r = this._renderer, { W, H } = r.containerSize, box = this._box = this._bounds();
    const own = look && box && (this._moved || !this._fitFor(box, false).whole), hold = own && look.nodes.find(n => this._sceneNodeById.has(n.id));
    if (!hold) {
      this._home({ ...(this._viewAuto && this._want), animate: false });
      if (this._fits() && this._sceneNodeById.has(this._selectedId)) this._reveal([this._selectedId], {}, 0);
      return;
    }
    const { id, x, y } = hold, at = this._targets.get(id), from = old.get(id), k = this._shapes().get(id), s = look.scale;
    if (from) this._shiftWorld(at.x - from.x - dx, at.y - from.y - dy);        // the others move around it
    const place = (px, py) => { r._viewAnim = null; r.setView({ scale: s, panX: W / 2 + px - at.x * s, panY: H / 2 + py - (at.y + k.dy) * s }); };
    // As much of it stays in sight as there was.
    const stay = (p, half, was, now) => {
      const seen = Math.min(now, Math.min(p + half, was / 2) - Math.max(p - half, -was / 2));
      return seen <= 0 ? p : clamp(p, seen - half - now / 2, now / 2 + half - seen);
    };
    place(x, y);
    if (!look.clear) place(stay(x, k.hw * s, look.W, W), stay(y, k.hh * s, look.H, H));
    else if (!this._isClear(id, W, H)) this._reveal([id], {}, 0);
    look.view = r.viewTarget; look.version = this._layoutVersion;
  }

  /** Move the whole drawing by (dx, dy) and the view against it: nothing changes on screen. */
  _shiftWorld(dx, dy) {
    const r = this._renderer, v = r.view;
    for (const s of r.springNodes.values()) { s.x += dx; s.y += dy; }
    r._viewAnim = null;
    r.setView({ scale: v.scale, panX: v.panX - dx * v.scale, panY: v.panY - dy * v.scale });
    r._motionSeq++;
  }

  /** Bring nodes into view, clear of the buttons, with as little movement as possible, zooming out only if they do not fit. */
  _reveal(ids, { left = 0, top = 0, right = 0, bottom = 0 } = {}, ms = 300) {
    const b = this._bounds(ids);
    if (!b) return;
    const r = this._renderer, { W, H } = r.containerSize, pad = 16;
    const x0 = left + pad, x1 = Math.max(x0 + 1, W - right - pad), y0 = top + pad, y1 = Math.max(y0 + 1, H - bottom - pad);
    let v = r.viewTarget;
    const need = Math.min((x1 - x0) / (b.x1 - b.x0), (y1 - y0) / (b.y1 - b.y0));
    if (need < v.scale) {
      const s = Math.max(need, Math.min(v.scale, 0.62)), k = s / v.scale, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      v = { scale: s, panX: mx - (mx - v.panX) * k, panY: my - (my - v.panY) * k };
    }
    const shift = (lo, hi, min, max) => {
      if (hi - lo > max - min) return (min + max - lo - hi) / 2;
      return lo < min ? min - lo : hi > max ? max - hi : 0;
    };
    let dx = shift(b.x0 * v.scale + v.panX, b.x1 * v.scale + v.panX, x0, x1), dy = shift(b.y0 * v.scale + v.panY, b.y1 * v.scale + v.panY, y0, y1);
    const c = this._controls?.box(W, H), l = b.x0 * v.scale + v.panX + dx, t = b.y0 * v.scale + v.panY + dy, w = (b.x1 - b.x0) * v.scale, h = (b.y1 - b.y0) * v.scale;
    if (c && l < c.x1 && l + w > c.x0 && t < c.y1 && t + h > c.y0) {
      // From under the buttons: sideways or up and down, whichever is shorter and has the room.
      const sx = c.left ? c.x1 - l : c.x0 - l - w, sy = c.top ? c.y1 - t : c.y0 - t - h, far = (d, lo, hi, min, max) => (lo + d < min || hi + d > max ? Infinity : Math.abs(d));
      const ax = far(sx, l, l + w, x0, x1), ay = far(sy, t, t + h, y0, y1);
      if (ax <= ay && ax < Infinity) dx += sx; else if (ay < Infinity) dy += sy;
    }
    if (!dx && !dy && v.scale === r.viewTarget.scale) return;
    this._viewAuto = false;
    r.animateView({ scale: v.scale, panX: v.panX + dx, panY: v.panY + dy }, ms);
    this._syncControls();
  }

  /** The reader moves the view: from now on it is theirs. The content cannot be pushed out of sight. */
  _moveView(v, ms = 0) {
    const r = this._renderer, { W, H } = r.containerSize;
    this._viewAuto = false;
    this._moved = true;
    this._aside = null;
    if (this._fits() && this._box) v = this._keepOne(clampPan(v, this._box, W, H), W, H);
    if (ms) r.animateView(v, ms); else { r._viewAnim = null; r.setView(v); }
    this._syncControls();
  }

  /**
   * The corners of a picture can be empty: a piece of at least one node stays in sight. Zoomed in,
   * or where some gap between nodes is larger than the window, the reader may cross what is empty.
   */
  _keepOne(v, W, H) {
    if (v.scale > 2) return v;
    let least = Infinity, by = v;
    for (const [id, s] of this._shapes()) {
      const p = this._targets.get(id), w = s.hw * v.scale, h = s.hh * v.scale, x = p.x * v.scale + v.panX, y = (p.y + s.dy) * v.scale + v.panY;
      const lack = (at, half, size, keep) => (at + half < keep ? keep - at - half : at - half > size - keep ? size - keep - at + half : 0);
      const dx = lack(x, w, W, Math.min(40, 2 * w)), dy = lack(y, h, H, Math.min(28, 2 * h)), d = Math.hypot(dx, dy);
      if (!d) return v;
      if (d < least) { least = d; by = { scale: v.scale, panX: v.panX + dx, panY: v.panY + dy }; }
    }
    this._gap ??= this._widestGap(W, H);
    return this._gap * v.scale > 1 ? v : by;
  }

  /** The widest gap one has to cross to get everywhere, node by node; 1 = just bridged by the window at 1×, with a piece of a node in sight. */
  _widestGap(W, H) {
    const left = [...this._shapes()].map(([id, s]) => { const p = this._targets.get(id); return { x: p.x, y: p.y + s.dy, hw: s.hw, hh: s.hh, d: Infinity }; });
    const w = Math.max(1, W - 80), h = Math.max(1, H - 56);
    let widest = 0;
    for (let at = left.pop(); left.length;) {          // always on to the nearest one not reached yet
      let next = 0;
      left.forEach((o, i) => {
        o.d = Math.min(o.d, Math.max((Math.abs(o.x - at.x) - o.hw - at.hw) / w, (Math.abs(o.y - at.y) - o.hh - at.hh) / h));
        if (o.d < left[next].d) next = i;
      });
      at = left[next]; left[next] = left[left.length - 1]; left.pop();
      widest = Math.max(widest, at.d);
    }
    return widest;
  }

  /**
   * What the reader sees in a window of this size: the zoom, and where the nodes lie, from the middle,
   * the chosen one first if it is in sight, then the nearest. `clear`: all of the chosen one can be seen.
   */
  _lookingAt({ W, H }) {
    const v = this._renderer.viewTarget, s = v.scale, sel = this._selectedId, nodes = [];
    for (const [id, k] of this._shapes()) {
      const p = this._targets.get(id), x = p.x * s + v.panX - W / 2, y = (p.y + k.dy) * s + v.panY - H / 2;
      const gx = Math.max(0, Math.abs(x) - k.hw * s), gy = Math.max(0, Math.abs(y) - k.hh * s);
      nodes.push({ id, x, y, far: id === sel && gx < W / 2 && gy < H / 2 ? -1 : Math.hypot(gx, gy) + Math.hypot(x, y) / 1e4 });
    }
    nodes.sort((a, b) => a.far - b.far);
    return { W, H, scale: s, sel, nodes, clear: nodes[0]?.far === -1 && this._isClear(sel, W, H) };
  }

  /** Whether all of a node is in a window of this size, with no button on it. */
  _isClear(id, W, H, v = this._renderer.viewTarget) {
    const s = v.scale, k = this._shapes().get(id), p = this._targets.get(id), c = this._controls?.box(W, H);
    const x = p.x * s + v.panX, y = (p.y + k.dy) * s + v.panY;
    return x - k.hw * s >= 0 && x + k.hw * s <= W && y - k.hh * s >= 0 && y + k.hh * s <= H && !(c && this._covers(v, c, new Set([id])));
  }

  _zoomMin() {
    if (!this._fits() || !this._box) return 0.2;
    const { W, H } = this._renderer.containerSize, b = this._box;
    return clamp(0.75 * Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0)), 0.015, 0.5);
  }

  /** One step in or out, around the middle or around a node, which then stays in view. */
  _zoomStep(dir, id) {
    const v = this._renderer.viewTarget, at = id != null ? this._targets.get(id) : null;
    this.zoomTo(v.scale * (dir > 0 ? 1.4 : 1 / 1.4), at ? v.panX + at.x * v.scale : undefined, at ? v.panY + at.y * v.scale : undefined, { animate: true });
    if (at && this._fits()) this._reveal([id]);
  }

  /** The fit button: everything; pressed again there, the starting view, large enough to read. */
  _fitButton() { this._home({ force: true, whole: !this._viewAuto || !this._allShown }); }

  _syncControls() {
    const s = this._renderer.viewTarget.scale;
    this._controls?.sync({ canBack: this.canGoBack, full: this._full.on, atMin: s <= this._zoomMin() * 1.001, atMax: s >= ZOOM_MAX * 0.999 });
  }

  _onResize(W, H, was) {
    const now = Date.now(), going = now - (this._resizedAt ?? 0) < 400;
    // A phone's address bar came or went: move along, do not rearrange anything.
    const bar = W === was.W && this._isTouch && !going && now - (this._windowAt ?? 0) < 250 && Math.abs(H - this._laidH) <= BAR;
    const r = this._renderer, v = r.viewTarget, own = this._centerId != null && this._fits() && !this._viewAuto;
    // Asked once for a row of changes, so that a phone turned and turned back shows what it showed, unless something else happened in between.
    const l = this._look, same = l?.version === this._layoutVersion && l.sel === this._selectedId && ['scale', 'panX', 'panY'].every(k => l.view[k] === v[k]);
    if (!own) this._look = null; else if (!same) this._look = this._lookingAt(was);
    if (r._viewAnim) { r._viewAnim = null; r.setView(v); }                    // a move under way arrives at once
    this._controls?.arrange(W, H, bar);
    this._updateTouch();
    if (this._centerId == null) return;
    // The middle of the picture stays in the middle of the window.
    const dx = (W - was.W) / 2, dy = (H - was.H) / 2;
    this._shiftWorld(dx, dy);
    r.setView({ ...r.view, panX: r.view.panX + dx, panY: r.view.panY + dy });
    if (bar) {
      const head = this._headings, along = (v) => ({ scale: v.scale, panX: v.panX + dx - dx * v.scale, panY: v.panY + dy - dy * v.scale });
      for (const [id, t] of this._targets) this._targets.set(id, { x: t.x, y: t.y + dy });
      for (const s of r.springNodes.values()) s.targetY += dy;
      for (const c of new Set([...r.captions, ...(head?.first ?? [])])) c.y += dy;            // also where they stood before they made way for the buttons
      if (head) { head.cy += dy; head.H = H; }
      for (const q of [r.sight?.window, r.sight?.buttons]) if (q) { q.y0 += dy; q.y1 += dy; }
      if (this._aside) Object.assign(this._aside, { from: along(this._aside.from), to: along(this._aside.to) });
      for (const { box } of r.labelPlacement.values()) if (box) { box.y0 += dy; box.y1 += dy; }
      if (this._box) { this._box.y0 += dy; this._box.y1 += dy; }
      r.invalidate();
      return;
    }
    this._resizedAt = now;
    this._relayout({ announce: false, view: { look: this._look, old: this._targets, dx, dy } });
  }

  _onFullScreen() {
    this._updateTouch();
    this._viewAuto = true;                 // the size changes at once: show it all again
    this._syncControls();                  // the buttons move first, the view keeps clear of them
    this._renderer._resize();
    this._syncControls();
    this._opts.onFullscreenChange?.(this._full.on);
  }

  // ── Private: filter, emphasis, selection ─────────────────────────────────

  _matches(item, kind) {
    const f = this._filter;
    if (!f) return true;
    if (typeof f === 'function') return !!f(item, kind);
    const g = f[kind];
    return g ? !!g(item) : true;
  }

  _applyFilter() {
    const faded = new Set();
    const fadedEdges = new Set();
    if (this._filter) {
      for (const n of this._scene.nodes) {
        if (n.id === this._centerId) continue;
        if (!this._matches(n, 'node')) faded.add(n.id);
      }
      for (const e of this._scene.edges) {
        if (faded.has(e.from) || faded.has(e.to) || !this._matches(e, 'edge')) fadedEdges.add(e.id);
      }
    }
    this._faded = faded;
    this._fadedEdges = fadedEdges;
    this._fadedFamilies = null;
    const fam = this._layoutResult.family;
    if (this._renderer.captions.length && this._filter && fam instanceof Map) {
      const alive = new Set(this._scene.nodes.filter(n => !faded.has(n.id)
        && this._scene.edges.some(e => !fadedEdges.has(e.id) && (e.from === n.id || e.to === n.id))).map(n => fam.get(n.id)));
      this._fadedFamilies = new Set([...new Set(fam.values())].filter(f => !alive.has(f)));
    }
    this._ways = this._arrows = null;
    this._renderer.invalidate();
  }

  _nodeAlphaOf(id) {
    if (this._faded.has(id)) return this._theme.fadeAlpha ?? 0.12;
    if (this._highlight && !this._highlight.has(id) && id !== this._centerId) return 0.35;
    return 1;
  }

  _edgeAlphaOf(e) {
    if (this._fadedEdges.has(e.id)) return this._theme.fadeAlpha ?? 0.12;
    if (this._highlight && !this._highlight.has(e.id) && !(this._highlight.has(e.from) && this._highlight.has(e.to))) return 0.3;
    const ef = this._opts.edgeFocus;
    if (ef) {
      // Only the focus's own edges, and those of the node in hand (hovered,
      // keyboard-focused, or an end of the selected edge), at full strength.
      const r = this._renderer;
      const live = [this._centerId, r.hoveredId, r.focusedId];
      const sel = this._selectedEdgeId ? this._edgeById.get(this._selectedEdgeId) : null;
      if (sel) live.push(sel.from, sel.to);
      if (e.id === this._selectedEdgeId || live.includes(e.from) || live.includes(e.to)) return 1;
      return typeof ef !== 'number' ? 0.12 : this._behindCards().has(e.id) ? Math.min(ef, 0.12) : ef;
    }
    return 1;
  }

  /** Straight lines between two others that run behind a third node: at more than a hint of a line, they would seem to begin or end there. */
  _behindCards() {
    if (this._behind) return this._behind;
    const r = this._renderer, cards = [], lines = [];
    for (const n of this._scene.nodes) { const at = this._targets.get(n.id); if (at) { const { hw, hh, rr } = r.lookOf(n); cards.push({ id: n.id, hw, hh, rr, x: at.x, y: at.y }); } }
    for (const e of this._scene.edges) {
      const a = this._targets.get(e.from), b = this._targets.get(e.to);
      if (a && b && !r.routes?.has(e.id)) lines.push({ id: e.id, from: e.from, to: e.to, ax: a.x, ay: a.y, bx: b.x, by: b.y });
    }
    return (this._behind = linesThrough(lines, cards));
  }

  /** What the links of a card say, in full: every share or charge. */
  _said(card) {
    if (!card?.links?.length) return [];
    if (card.tie !== 'holds') return card.links.map(e => e.label).filter(Boolean);
    const { text, size, all } = shareText(card.links, this._renderer.percent), pct = size == null ? '' : this._renderer.percent?.(size) ?? '';
    return [text, pct === text ? '' : pct, ...(all ? [] : card.links.filter(e => e.type !== card.links[0].type).map(e => e.label))].filter(Boolean);
  }

  /** Under edgeFocus, and with links that show on demand, the base layer depends on the node in hand. */
  _touchEdgeFocus() {
    if (this._opts.edgeFocus) this._renderer.invalidate(); else this._renderer.invalidateOverlay();
  }

  _edgeVisible(e) {
    const st = this._renderer._styleMap().get(e.id);
    return !!st && !st.hidden && !this._fadedEdges.has(e.id);
  }

  _setSelected(id) {
    this._selectedId = id;
    this._renderer.selectedId = id;
    this._touchEdgeFocus();
    this._trace();
  }

  /** Shortest way from every node to the centre: id → {prev, edge}. Links outside the structure count last. */
  _waysHome() {
    if (this._ways) return this._ways;
    const quiet = this._layoutResult.quiet, way = new Map([[this._centerId, null]]);
    const edges = this._scene.edges.filter(e => e.from !== e.to && this._edgeVisible(e));
    for (const list of [edges.filter(e => !quiet?.has(e.id)), edges.filter(e => quiet?.has(e.id))]) {
      const adj = new Map(), add = (a, b, e) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push([b, e.id]); };
      for (const e of list) { add(e.from, e.to, e); add(e.to, e.from, e); }
      const queue = [...way.keys()];
      for (let i = 0; i < queue.length; i++) {
        for (const [b, edge] of adj.get(queue[i]) ?? []) if (!way.has(b)) { way.set(b, { prev: queue[i], edge }); queue.push(b); }
      }
    }
    return (this._ways = way);
  }

  /** In trees and ownership views: the links by which a card hangs on the next one towards the centre. */
  _reasonOf(id) {
    const way = this._layoutResult.nav === 'spatial' ? this._waysHome().get(id) : null;
    if (!way) return null;
    const all = this._layoutResult.cards.get(id)?.links;
    const edges = all?.length && all.every(e => e.from === way.prev || e.to === way.prev) ? all : [this._edgeById.get(way.edge)];
    return { edge: edges[0], edges, anchor: this._sceneNodeById.get(way.prev) };
  }

  /** A card that is listed a second time belongs to the owner it is listed with; anybody else to themselves. */
  _listedWith(id) { return (this._nodeById.has(id) ? null : this._sceneNodeById.get(id)?.by) ?? id; }

  /** Highlight how the node in hand (hovered, focused or selected) is connected to the centre. */
  _trace() {
    const r = this._renderer, was = r.trail;
    r.trail = null;
    if (this._opts.trace ?? (this._layoutResult.nav === 'spatial')) {
      const id = [r.hoveredId, r.focusedId, this._selectedId].find(x => x && this._sceneNodeById.has(x) && (this._nodeById.has(x) || this._sceneNodeById.get(x).by));
      const start = this._listedWith(id);
      const way = id && id !== this._centerId ? this._waysHome() : null;
      if (way?.has(start)) {
        const nodes = new Set([id, start]), edges = new Set(start === id ? [] : [this._layoutResult.cards.get(id).edge]);
        for (let w = way.get(start); w; w = way.get(w.prev)) { edges.add(w.edge); nodes.add(w.prev); }
        r.trail = { nodes, edges };
      }
    }
    if (was || r.trail) r.invalidateOverlay();
  }

  // ── Private: neighbours and accessibility ────────────────────────────────

  /**
   * Visible neighbours of `id`, clockwise from 12 o'clock around it: {id, edge, edges} (one or more links).
   * What no line leads to and no other card holds, such as a sector's "+N", stands beside the centre: {id, edge: null, edges: []}.
   */
  _neighbours(id) {
    const t0 = this._targets.get(id);
    const seen = new Map();
    for (const e of this._scene.edges) {
      let other = null;
      if (e.from === id) other = e.to; else if (e.to === id) other = e.from;
      if (other == null || other === id || this._faded.has(other) || !this._edgeVisible(e)) continue;
      if (seen.has(other)) seen.get(other).edges.push(e); else seen.set(other, { id: other, edge: e, edges: [e] });
    }
    if (id === this._centerId) {
      const tied = new Set(this._scene.edges.filter(e => this._edgeVisible(e)).flatMap(e => [e.from, e.to]));
      for (const n of this._scene.nodes) if (n.id !== id && n.of == null && !tied.has(n.id) && !this._faded.has(n.id)) seen.set(n.id, { id: n.id, edge: null, edges: [] });
    }
    const out = [...seen.values()];
    if (t0) {
      const ang = (o) => {
        const t = this._targets.get(o.id);
        if (!t) return 0;
        let a = Math.atan2(t.y - t0.y, t.x - t0.x) + Math.PI / 2;
        if (a < 0) a += Math.PI * 2;
        return a;
      };
      out.sort((a, b) => ang(a) - ang(b));
    }
    return out;
  }

  /**
   * Arrow keys in trees and ownership views: the next card in that direction (see arrows.js).
   * undefined = this layout has no such order; null = nothing there.
   */
  _toward(id, key) {
    const { nav, flow } = this._layoutResult;
    if (nav !== 'spatial') return undefined;
    if (!this._arrows) {
      const items = this._scene.nodes.filter(n => !this._faded.has(n.id)).map((n) => {
        const { x, y } = this._targets.get(n.id), { hw, hh } = this._renderer.lookOf(n);
        return { id: n.id, x, y, hw, hh, of: n.type === 'stub' && !this._nodeById.has(n.id) ? n.by ?? n.of : undefined };
      });
      this._arrows = arrowMoves(items, this._scene.edges.filter(e => this._edgeVisible(e)).map(e => [e.from, e.to]), { flow, start: this._centerId });
    }
    return this._arrows.get(id)?.[ARROWS.indexOf(key)] ?? null;
  }

  _chipsOf(node) {
    const show = this._renderer.showSuppressed;
    return (node.chips ?? []).filter(c => c && (show || (c.status !== 'suppressed' && c.status !== 'excluded')));
  }

  _a11yHost() {
    const r = this._renderer;
    return {
      getScene: () => ({ nodes: this._scene.nodes.filter(n => !this._faded.has(n.id)), centerId: this._centerId }),
      labelOf: (id) => this._nodeById.get(id)?.label ?? id,
      familyLabel: (f) => { const l = this._layoutOpts.sectorLabels; return typeof l === 'function' ? l(f) : l?.[f]; },
      neighbours: (id) => this._neighbours(id),
      neighbourToward: (id, key) => this._toward(id, key),
      reasonOf: (id) => this._reasonOf(id),
      tieOf: (e) => (this._tieOf ?? tieOf)(e),
      edgesOf: (id) => this._scene.edges
        .filter(e => (e.from === id || e.to === id) && e.from !== e.to && this._edgeVisible(e)
          && !this._faded.has(e.from === id ? e.to : e.from))
        .map(e => ({ id: e.from === id ? e.to : e.from, edge: e })),
      chipsOf: (node) => this._chipsOf(node),
      recentre: (id) => this._activateNode(id, 'keyboard'),
      back: () => this.back(),
      zoom: (dir) => this._zoomStep(dir, r.focusedId),
      fit: () => this._fitButton(),
      activateEdge: (edgeId) => {
        const e = this._edgeById.get(edgeId);
        if (!e) return;
        this.selectEdge(e.id);
        this._opts.onEdgeSelect?.(e);
      },
      activateChip: (nodeId, chipId) => {
        const node = this._sceneNodeById.get(nodeId);
        const chip = node?.chips?.find(c => c.id === chipId);
        if (node && chip) this._opts.onChipSelect?.(node, chip);
      },
      setFocus: (id) => {
        const was = r.focusedId;
        // the ring marks keyboard focus; a click only remembers where Tab will land
        r.focusedId = id != null && this._mirror?.hasFocus ? id : null;
        if (was === r.focusedId) { r.invalidateOverlay(); return; }
        this._touchEdgeFocus();
        this._trace();
        if (r.focusedId != null && this._fits()) this._reveal([r.focusedId]);
      },
      setFocusedEdge: (id) => { r.focusedEdgeId = id; r.invalidateOverlay(); },
      setFocusedChip: (nodeId, chipId) => {
        r.focusedChip = chipId ? { nodeId, chipId } : null;
        r.invalidateOverlay();
      },
    };
  }

  _afterCenter(reason) {
    if (this._centerId == null) return;
    const centerNode = this._nodeById.get(this._centerId);
    if (centerNode && this._opts.onSelect) this._opts.onSelect(centerNode);
    if (this._opts.onCenterChange) this._opts.onCenterChange(this._centerId, { reason, canGoBack: this.canGoBack });
  }

  _activateNode(id, reason) {
    const n = this._sceneNodeById.get(id);
    if (!n) return;
    if (n.type === 'stub' && n.toggle && !this._nodeById.has(id)) {
      if (n.toggle !== 'also') this.toggleBranch(id);
      else if (this._sceneNodeById.has(n.of)) this._activateNode(n.of, reason);
      else this.setCenter(n.of, { reason });                // the same one, folded away among other owners
      return;
    }
    if (n.type === 'stub') {
      if (this._opts.onStubSelect) this._opts.onStubSelect(n);
      else this.expandStub(id);
      return;
    }
    // As with the mouse: once chooses, once more puts it in the middle.
    const again = reason === 'keyboard' && id === this._selectedId && id !== this._centerId;
    if (this._opts.nodeClick === 'select' && !again) { this._setSelected(id); this._opts.onSelect?.(n); return; }
    if (id === this._centerId) { this._opts.onSelect?.(n); return; }
    this.setCenter(id, { reason });
  }

  // ── Private: pointer ─────────────────────────────────────────────────────

  _canvasXY(e) {
    const rect = this._renderer.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  _toWorld(x, y) {
    const r = this._renderer;
    return { x: (x - r._panX) / r._scale, y: (y - r._panY) / r._scale };
  }

  /** Hit-test at a screen point → {kind:'chip'|'node'|'edge', ...} | null. */
  pick(sx, sy) {
    const r = this._renderer, touch = this._isTouch, k = 1 / r._scale;
    const { x, y } = this._toWorld(sx, sy);
    const chip = hitTestChips(x, y, r.chipBoxes, (touch ? 6 : 1) * k);
    if (chip && !this._faded.has(chip.nodeId)) return { kind: 'chip', nodeId: chip.nodeId, chip: chip.chip };
    // Inside an outline: that node. Close to one: the nearest, so small nodes
    // still give a fingertip 44 px (a mouse 22 px) to aim at.
    const at = { x, y, hw: 0, hh: 0, rr: 0 };
    let near = null, nearD = Infinity;
    for (let i = this._scene.nodes.length - 1; i >= 0; i--) {
      const n = this._scene.nodes[i], o = r.nodeState.get(n.id);
      if (!o || o.opacity < 0.2) continue;
      const pad = Math.max((touch ? 8 : 2) * k, (touch ? 22 : 11) * k - Math.min(o.hw, o.hh));
      if (Math.abs(x - o.x) > o.hw + pad || Math.abs(y - o.y) > o.hh + pad || this._faded.has(n.id)) continue;
      const d = gapBetween(at, o);
      if (d <= (n.type === 'stub' ? (touch ? 9 : 3) * k : 0)) return { kind: 'node', id: n.id };
      if (d <= pad && d < nearD) { near = n.id; nearD = d; }
    }
    if (near) return { kind: 'node', id: near };
    const tol = (touch ? EDGE_TOL_TOUCH : EDGE_TOL_MOUSE) * k;
    const eid = hitTestEdges(x, y, r.edgeGeom, tol, (edgeId) => {
      const e = this._edgeById.get(edgeId);
      return !!e && this._edgeVisible(e) && (!r.quiet?.has(edgeId) || r.inHand(e));
    });
    return eid ? { kind: 'edge', id: eid } : null;
  }

  /** Whether the page keeps plain wheel and one-finger scrolling (it does when it can scroll). */
  _cooperative() {
    const g = this._opts.gestures ?? 'auto';
    if (g === 'greedy' || this._full.on) return false;
    if (g === 'cooperative') return true;
    const now = Date.now();
    if (!this._scrolls || now - this._scrolls.at > 400) this._scrolls = { at: now, yes: pageScrolls(this._container) };
    return this._scrolls.yes;
  }

  _updateTouch() { this._renderer.canvas.style.touchAction = this._cooperative() ? 'pan-y' : 'none'; }

  /** Whether there is more to see along an axis than fits on screen. */
  _overflows(axis) {
    const b = this._box, { W, H } = this._renderer.containerSize, s = this._renderer._scale;
    return !!b && (axis === 'x' ? (b.x1 - b.x0) * s > W + 4 : (b.y1 - b.y0) * s > H + 4);
  }

  _bindEvents() {
    const r = this._renderer, canvas = r.canvas;
    const pts = new Map();                       // pointers that are down
    let press = null, pinch = null, dragged = false, clicks = [], last = null, hints = 0;
    this._bound = [];
    const on = (type, fn, o) => { canvas.addEventListener(type, fn, o); this._bound.push([type, fn, o]); };
    // While interacting, a settled scene holds still so the renderer can blit its cached layer.
    const interact = (ms) => {
      r.interacting = true;
      clearTimeout(this._idleTimer);
      if (ms != null) this._idleTimer = setTimeout(() => { r.interacting = false; r.invalidateOverlay(); }, ms);
    };
    const hint = (text) => { if (hints++ < 3) this._hint.show(text); };
    const startPinch = () => {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, view: r.view };
      press = null;
      dragged = true;
    };

    on('pointerdown', (e) => {
      this._isTouch = e.pointerType === 'touch';
      if (e.button > 0) return;
      this._updateTouch();
      const p = this._canvasXY(e);
      pts.set(e.pointerId, p);
      try { canvas.setPointerCapture?.(e.pointerId); } catch { /* the pointer is already gone */ }
      r._viewAnim = null;
      interact();
      if (pts.size === 2) { startPinch(); return; }
      if (pts.size === 1) { press = { x: p.x, y: p.y, lx: p.x, ly: p.y }; dragged = false; }
    });

    on('pointermove', (e) => {
      const p = this._canvasXY(e);
      this._isTouch = e.pointerType === 'touch';
      if (pts.has(e.pointerId)) pts.set(e.pointerId, p);
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()], v = pinch.view;
        const s = clamp(v.scale * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, this._zoomMin(), ZOOM_MAX);
        const wx = (pinch.x - v.panX) / v.scale, wy = (pinch.y - v.panY) / v.scale;
        this._moveView({ scale: s, panX: (a.x + b.x) / 2 - wx * s, panY: (a.y + b.y) / 2 - wy * s });
        return;
      }
      if (press && e.buttons !== 0) {
        if (!dragged) {
          const dx = Math.abs(p.x - press.x), dy = Math.abs(p.y - press.y);
          if (Math.hypot(dx, dy) <= (this._isTouch ? DRAG_TOUCH : DRAG_MOUSE)) return;
          if (this._isTouch && dy > dx && this._cooperative()) return;      // the page scrolls with it: the browser is about to say so
          dragged = true;
          this._hover(null);
          canvas.style.cursor = 'grabbing';
        }
        this.panBy(p.x - press.lx, p.y - press.ly);
        press.lx = p.x; press.ly = p.y;
        return;
      }
      if (!this._isTouch) this._hover(this.pick(p.x, p.y), p.x, p.y);
    });

    const end = (e) => {
      if (!pts.delete(e.pointerId)) return;
      // The browser took a one-finger drag to scroll the page: say how to move the graph instead.
      if (e.type === 'pointercancel' && press && !dragged && this._isTouch && this._cooperative() && this._overflows('y')) hint(this._strings.touchHint);
      if (pinch && pts.size === 1) { const [p] = [...pts.values()]; pinch = null; press = { x: p.x, y: p.y, lx: p.x, ly: p.y }; }
      else if (pinch && pts.size) startPinch();          // one of three lifted: the other two go on from here
      if (pts.size) return;
      pinch = press = null;
      interact(250);
      canvas.style.cursor = 'grab';
    };
    on('pointerup', end);
    on('pointercancel', end);
    on('pointerleave', () => this._hover(null));

    // Two fingers are always for the graph, even where one finger scrolls the page.
    const two = (e) => { if (e.touches?.length > 1 && e.cancelable) e.preventDefault(); };
    on('touchstart', two, { passive: false });
    on('touchmove', two, { passive: false });

    on('click', (e) => {
      if (dragged) { dragged = false; return; }
      const { x, y } = this._canvasXY(e);
      // The second half of a double click belongs to the node of the first, also when the page has moved the view in between.
      const hit = e.detail === 2 && last?.kind === 'node' && this._nodeById.has(last.id) && this._sceneNodeById.has(last.id) ? last : this.pick(x, y);
      last = hit;
      clicks = [clicks[1], hit ? hit.id ?? hit.kind : null];
      if (!hit) {
        if (this._selectedEdgeId) { this.selectEdge(null); this._opts.onEdgeSelect?.(null); }
        if (this._selectedId) { this._setSelected(null); if (this._opts.nodeClick === 'select') this._opts.onSelect?.(null); }
        return;
      }
      if (hit.kind === 'chip') {
        const node = this._sceneNodeById.get(hit.nodeId);
        this._opts.onChipSelect?.(node, hit.chip);
      } else if (hit.kind === 'node') {
        this._mirror?.focusNode(hit.id, { announce: false, move: false });
        this._tooltip.hide();                             // it told of what was there before the click
        this._activateNode(hit.id, 'click');
      } else if (hit.kind === 'edge') {
        const edge = this._edgeById.get(hit.id);
        this.selectEdge(hit.id);
        this._opts.onEdgeSelect?.(edge);
      }
    });

    on('dblclick', (e) => {
      const { x, y } = this._canvasXY(e);
      if (clicks[0] === null && clicks[1] === null) this.zoomTo(r.viewTarget.scale * (e.shiftKey ? 1 / 1.8 : 1.8), x, y, { animate: true });
      else if (this._opts.nodeClick === 'select' && clicks[0] === clicks[1] && this._nodeById.has(clicks[1]) && clicks[1] !== this._centerId) this.setCenter(clicks[1], { reason: 'dblclick' });
    });

    on('wheel', (e) => {
      const key = e.ctrlKey || e.metaKey, unit = e.deltaMode === 1 ? 100 / 3 : e.deltaMode === 2 ? 400 : 1;      // Firefox counts lines, three to a wheel click
      const dx = (e.deltaX || 0) * unit, dy = (e.deltaY || 0) * unit;
      if (!key && (Math.abs(dx) > Math.abs(dy) * 1.2 || e.shiftKey) && this._overflows('x')) {
        e.preventDefault();
        interact(200);
        this.panBy(-(dx || dy), 0);
        return;
      }
      if (!key && this._cooperative()) { hint(isMac() ? this._strings.wheelHintMac : this._strings.wheelHint); return; }
      e.preventDefault();
      interact(200);
      const { x, y } = this._canvasXY(e), notch = !!e.deltaMode || Math.abs(dy) >= 50;      // a wheel click; a trackpad sends many small steps
      this.zoomTo((notch ? r.viewTarget : r.view).scale * Math.exp(-clamp(dy, -240, 240) * (key && !notch ? 0.01 : 0.0017)), x, y, { animate: notch });
    }, { passive: false });

    // Safari on a Mac tells of a trackpad pinch in its own events; elsewhere it is a wheel with ctrlKey. Fingers on glass come as pointers.
    let spread = null;
    on('gesturestart', (e) => { e.preventDefault(); spread = pts.size ? null : r.view.scale; }, { passive: false });
    on('gesturechange', (e) => {
      e.preventDefault();
      if (spread == null || pts.size) return;
      const { x, y } = this._canvasXY(e);
      interact(200);
      this.zoomTo(spread * e.scale, x, y);
    }, { passive: false });
    on('gestureend', (e) => { e.preventDefault(); spread = null; }, { passive: false });

    this._updateTouch();
    canvas.style.cursor = 'grab';
    if (typeof document !== 'undefined') this._watch(document, 'scroll', () => { if (canvas.style.touchAction !== 'pan-y') this._updateTouch(); }, { capture: true, passive: true });
  }

  _hover(hit, x, y) {
    const r = this._renderer;
    const nodeId = hit?.kind === 'node' ? hit.id : null, edgeId = hit?.kind === 'edge' ? hit.id : null;
    const chip = hit?.kind === 'chip' ? { nodeId: hit.nodeId, chipId: hit.chip.id } : null;
    const other = r.hoveredId !== nodeId;
    if (other || r.hoveredEdgeId !== edgeId || r.hoveredChip?.nodeId !== chip?.nodeId || r.hoveredChip?.chipId !== chip?.chipId) {
      r.hoveredId = nodeId; r.hoveredEdgeId = edgeId; r.hoveredChip = chip;
      if (other) { this._touchEdgeFocus(); this._trace(); } else r.invalidateOverlay();
      r.canvas.style.cursor = hit ? 'pointer' : 'grab';
    }
    if (!hit) { this._tooltip.hide(); return; }
    if (hit.kind === 'node') {
      const node = this._sceneNodeById.get(hit.id);
      if (!node) return;
      if (node.type === 'stub' && !this._opts.renderTooltip && !this._nodeById.has(node.id)) {
        const s = this._strings, name = this._nodeById.get(node.of)?.label ?? '', card = this._layoutResult.cards?.get(node.id);
        const what = escapeHtml(!node.toggle ? s.more(node.count, '') : node.open ? s.hide(name) : s[node.toggle](node.count, name));
        this._tooltip.showHTML(card?.face ? `${defaultTooltip(card.face, this._said(card), this._strings)}<div class="mg-dim">${what}</div>` : what, x, y);
        return;
      }
      // A card already says it all, unless its text was cut or it is drawn small.
      const look = r.lookOf(node), card = this._layoutResult.cards?.get(node.id);
      if (this._opts.renderTooltip || look.kind !== 'card' || look.cut || r._scale < r.perf.cardMinScale) this._tooltip.show(this._opts.renderTooltip ? node : card?.face ?? node, x, y, this._said(card));
      else this._tooltip.hide();
    } else if (hit.kind === 'chip') {
      const c = hit.chip;
      const html = this._opts.renderChipTooltip
        ? this._opts.renderChipTooltip(this._sceneNodeById.get(hit.nodeId), c)
        : (c.overflow ? escapeHtml(this._strings.more(c.count, '')) : `<strong>${escapeHtml(c.label)}</strong>${c.status && c.status !== 'open' ? ` · ${escapeHtml(c.status)}` : ''}`);
      this._tooltip.showHTML(html, x, y);
    } else if (hit.kind === 'edge') {
      const e = this._edgeById.get(hit.id);
      if (this._opts.renderEdgeTooltip) this._tooltip.showHTML(this._opts.renderEdgeTooltip(e), x, y);
      else this._tooltip.hide();
    }
  }

  _unbindEvents() {
    this._dead = true;
    for (const [type, fn, o] of this._bound) this._renderer.canvas.removeEventListener(type, fn, o);
  }
}

function percentFormat(locale) {
  try {
    const f = new Intl.NumberFormat(locale ?? 'en', { style: 'percent', maximumFractionDigits: 1 });
    return (v) => f.format(v);
  } catch { return undefined; }
}

/** @deprecated since 0.2.0: the package is now `mondograph`; `ThinkGraph` stays as an alias for one version. */
export const ThinkGraph = MondoGraph;

export default MondoGraph;
