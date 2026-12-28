import { tickSprings, settleSprings } from './spring.js';
import { drawEdges, drawEdgeLabel, computeEdgeGeometry, pairEdges, resolveEdgeStyle } from './edges.js';
import { nodeLook } from './looks.js';
import { drawLooks } from './renderers/text.js';
import { drawFlagNode, drawBadges, hasBadges } from './renderers/flag.js';
import { drawImageNode } from './renderers/image.js';
import { paintOps } from './ops.js';
import { outlinePath, crosses } from './shapes.js';
import { routeGeometry, tracePath, pathD } from './routes.js';
import { layoutChips, drawChip, drawChipBatch, CHIP_FONT_PX } from './chips.js';
import { groupAreas, inside, extent, convexHull, roundCorners, traceCurve, curveD, hullLabelSpot } from './hulls.js';
import { mixView } from './view.js';
import { onAsset } from './assets.js';

export { visualRadius } from './looks.js';

export const DEFAULT_PERF = {
  maxDpr:          2,     // cap device pixel ratio (fill cost grows with dpr²)
  labelMinScale:   0.5,   // below this zoom, only the centre keeps its label
  cardMinScale:    0.6,   // below this zoom, cards show just the name, in large letters
  chipMinScale:    0.6,   // below this zoom, chips are not drawn
  widenMaxNodes:   400,   // up to this many nodes, a disc grows into a pill to fit its name
  floatMaxNodes:   80,    // the theme's resting float is switched off above this many nodes
  floatMs:         4000,  // and it fades out after this long; then nothing is redrawn until something happens
  layerCache:      true,  // when nothing moves, the scene is drawn once to an offscreen layer and blitted
  layerMaxPixels:  3,     // layer budget, in multiples of the on-screen canvas area
  layerMinMs:      2,     // scenes that draw faster than this are not worth a layer
  motionLOD:       true,  // while a large scene animates: no chips, sub-labels, edge marks or areas behind groups, dashes drawn solid
  lodMinNodes:     150,
};

const FRAME = 1000 / 60;
const LAYER_SIDE = 8192, LAYER_AREA = 4096 * 4096;    // the largest canvas that is safe everywhere (iPhones and iPads: 16.8 million pixels)
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const BESIDE = 20;      // room beside a node for its shadow, rings and flags
export const CAPTION_PX = 11.5;
/** The lines of a heading, each with the height of its middle. */
const captionLines = (c) => (c.lines ?? [c.t]).map((t, i, all) => ({ t, y: c.y + (i - (all.length - 1) / 2) * 13 }));
/** How far a node's picture reaches to either side of its centre, with a name below or beside it. */
const sideOf = (look, lp) => BESIDE + Math.max(look.hw, look.foot ? look.foot.w / 2 : 0, lp?.box && !lp.inside ? Math.abs(lp.dx) + (lp.box.x1 - lp.box.x0) / 2 : 0);
/** Whether a node belongs to a group: if the page lists it, a "+3" if all three do, a card shown again if its first one does. A button is nobody (null). */
const belongs = (n, set) => set.has(n.id) || (n.type !== 'stub' ? false : n.toggle === 'also' ? set.has(n.of) : n.toggle ? null : !!n.members?.length && n.members.every(id => set.has(id)));
const hits = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

export class Renderer {
  /**
   * @param {HTMLElement} container
   * @param {object}      theme  resolveTheme() output
   * @param {object}      [perf] overrides of DEFAULT_PERF
   */
  constructor(container, theme, perf = {}) {
    this.theme    = theme;
    this.perf     = { ...DEFAULT_PERF, ...perf };
    this.canvas   = document.createElement('canvas');
    this.canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;';
    container.appendChild(this.canvas);

    this.ctx      = this.canvas.getContext('2d');
    this._rafId   = null;
    this._running = false;

    // Viewport transform (pan / zoom)
    this._panX  = 0;
    this._panY  = 0;
    this._scale = 1;

    // Scene (set by MondoGraph)
    this.springNodes = new Map();
    this.nodes       = [];
    this.edges       = [];
    this.groups      = [];
    this.links       = [];      // lines that are not data: [{id, from, to, route, implied?, stem?}]
    this.captions    = [];      // sector names: [{family, t, x, y, hw, hh}]
    this.cards       = null;    // Map id → card size and kind, from the layout
    this.routes      = null;    // Map edge id → route, from the layout
    this.families    = null;    // Map id → sector
    this.quiet       = null;    // Set of edge ids drawn only while one of their ends is in hand (then call invalidate())
    this.guide       = null;    // ellipse of the rings layout: {rx, ry}
    this.centerId    = null;
    this._loading    = false;
    this.hoveredId   = null;
    this.focusedId   = null;
    this.selectedId  = null;
    this.hoveredEdgeId  = null;
    this.selectedEdgeId = null;
    this.focusedEdgeId  = null;
    this.hoveredChip    = null;   // {nodeId, chipId}
    this.focusedChip    = null;
    this.trail          = null;   // {nodes:Set, edges:Set}: the highlighted way to the centre
    this.highlightSet   = null;   // Set of node ids (null = none)
    this.nodeAlpha      = null;   // (id) => multiplier
    this.edgeAlpha      = null;   // (edge) => multiplier
    this.labelPlacement = new Map();
    this.backEdges      = new Set();
    this.showSuppressed = false;
    this.chipsFor       = 'all';  // 'all' | 'focus' | 'none'
    this.chipMax        = 4;
    this.showRings      = true;
    this.widen          = true;
    this.percent        = undefined;
    this.strings        = undefined;
    this.reducedMotion  = false;
    this.onFrame        = null;   // ({drawMs, nodes, edges}) => void

    // Products of the current positions, read by hit-testing
    this.nodeState  = new Map();
    this.edgeGeom   = new Map();
    this.linkGeom   = new Map();
    this.chipBoxes  = [];

    this._styles     = null;
    this._pairs      = null;    // pairEdges() of the scene
    this._looks      = new Map();
    this._chipCache  = new Map();
    this._areas      = null;   // { key, groups, captions, labels, of: Map(group id → [{ own, rings, curves, at }]), todo: groups not done yet }
    this._measureCache = new Map();
    this._measure    = (t, f) => this.measure(t, f);
    this._dirty      = true;
    this._sceneVersion = 0;
    this.looksVersion = 0;
    this._motionSeq  = 0;
    this._slowFrames = 0;       // in a row, while nodes move
    this._thin       = false;   // lines as hairlines while nodes move: the device cannot keep up
    this._geomKey    = null;
    this._layer      = null;
    this._spare      = null;    // the canvas the layer slides into
    this._tidy       = false;   // the view stands still: centre the layer on it again
    this._drawCost   = 0;       // ms of the last full draw
    this._lastScaleChange = -1e9;
    this._lastScale  = 1;
    this._floatUntil = 0;
    this._stirred    = false;
    this._viewAnim   = null;
    this.interacting = false;   // set while the user drags / pinches / wheels

    this.W = 0; this.H = 0;
    this.onResize = null;
    this._watchDpr();
    this._resize();

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(container);
    this._offAsset = onAsset(() => this.invalidate());
  }

  // ── Waking and sleeping ──────────────────────────────────────────────────

  /** The scene changed (data, styles, labels, filter, theme): redraw and drop the cached layer. */
  invalidate() { this._sceneVersion++; this._dirty = true; this.wake(); }

  /** Only overlays or the view changed (hover, focus, selection, pan): the cached layer stays valid. */
  invalidateOverlay() { this._dirty = true; this.wake(); }

  /** Looks and edge styles depend on theme, centre, showSuppressed and backEdges: recompute lazily. */
  invalidateStyles() { this._looks.clear(); this.invalidateScene(); }

  /** Another scene under the same theme: nodes whose circumstances are as before keep their look. */
  invalidateScene() { this._styles = this._pairs = null; this._chipCache.clear(); this.looksVersion++; this.invalidate(); }

  /** A node's record was changed in place. */
  forgetLook(id) { this._looks.delete(id); }

  /** Nodes got new targets: let the resting float run again for a while. */
  stir() { this._stirred = true; this.invalidate(); }

  get loading() { return this._loading; }
  set loading(on) { this._loading = !!on; this.invalidateOverlay(); }

  start() { this._running = true; this.wake(); }

  /** Ask for a frame. At rest no frame is scheduled, so an idle graph costs nothing. */
  wake() {
    if (!this._running || this._rafId != null) return;
    this._rafId = requestAnimationFrame((now) => {
      this._rafId = null;
      this.frame(now);
      if (this._busy || this._dirty) this.wake(); else this._lastFrame = null;
    });
  }

  stop() {
    this._running = false;
    if (this._rafId != null) cancelAnimationFrame(this._rafId);
    this._rafId = null;
    clearTimeout(this._crispTimer);
  }

  /** Are the texts still as wide as they were measured? Not all of them once a web font has arrived. */
  widthsHold() {
    for (const [font, of] of this._measureCache) {
      this.ctx.font = font;
      for (const [text, w] of of) if (Math.abs(this.ctx.measureText(text).width - w) > 0.01) return false;
    }
    return true;
  }

  /** Cached text width for a CSS font string. */
  measure(text, font) {
    let of = this._measureCache.get(font);
    if (!of || of.size > 5000) this._measureCache.set(font, of = new Map());
    let w = of.get(text);
    if (w == null) {
      this.ctx.font = font;
      of.set(text, w = this.ctx.measureText(text).width);
    }
    return w;
  }

  /** Follow the device pixel ratio (another monitor, browser zoom). */
  _watchDpr() {
    const w = typeof window !== 'undefined' ? window : null;
    const raw = w?.devicePixelRatio || 1;
    this._dpr = Math.min(this.perf.maxDpr, raw);
    this._dprQuery?.removeEventListener?.('change', this._onDpr);
    this._onDpr = () => { this._watchDpr(); this._resize(); this.invalidate(); };
    try {
      this._dprQuery = w?.matchMedia?.(`(resolution: ${raw}dppx)`);
      this._dprQuery?.addEventListener?.('change', this._onDpr);
    } catch { /* old browsers */ }
  }

  _resize() {
    const dpr = this._dpr;
    const W   = this.canvas.offsetWidth  || this.canvas.parentElement?.offsetWidth  || 600;
    const H   = this.canvas.offsetHeight || this.canvas.parentElement?.offsetHeight || 400;
    if (W === this.W && H === this.H && this.canvas.width === Math.round(W * dpr)) return;
    this.canvas.width  = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    const was = { W: this.W, H: this.H };
    this.W = W; this.H = H;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.invalidate();
    if (this.onResize && (was.W !== W || was.H !== H)) this.onResize(W, H, was);
    // Setting the size clears the canvas; draw now so a resize never flashes empty.
    if (this._running && was.W) this.frame();
  }

  get containerSize() { return { W: this.W, H: this.H }; }

  // ── View ─────────────────────────────────────────────────────────────────

  get view() { return { panX: this._panX, panY: this._panY, scale: this._scale }; }

  setView(v) {
    this._panX = v.panX; this._panY = v.panY; this._scale = v.scale;
    this.invalidateOverlay();
  }

  /** Move to a view over `ms` (at once under reduced motion). */
  animateView(to, ms = 320) {
    const from = this.view;
    const far = Math.abs(to.panX - from.panX) + Math.abs(to.panY - from.panY) > 0.5 || Math.abs(to.scale / from.scale - 1) > 0.001;
    this._viewAnim = null;
    if (!far || this.reducedMotion || !ms || !this._running) { this.setView(to); return; }
    this._viewAnim = { from, to, ms, t0: null };
    this.invalidateOverlay();
  }

  /** Where the view is heading (or is). */
  get viewTarget() { return this._viewAnim ? this._viewAnim.to : this.view; }

  _stepView(now) {
    const a = this._viewAnim;
    if (!a) return;
    a.t0 ??= now;
    const t = Math.min(1, Math.max(0, (now - a.t0) / a.ms));
    const v = t === 1 ? a.to : mixView(a.from, a.to, 1 - (1 - t) ** 3);
    this._panX = v.panX; this._panY = v.panY; this._scale = v.scale;
    if (t === 1) this._viewAnim = null;
    this._dirty = true;
  }

  // ── Frame ────────────────────────────────────────────────────────────────

  /** One animation step + draw when needed. Exposed for tests/benchmarks. */
  frame(now = clock()) {
    // After a rest the first frame counts as one step, whatever the clock says.
    // A slow device catches up in time rather than showing the same motion for longer.
    const gap = this._lastFrame == null ? FRAME : now - this._lastFrame, steps = Math.max(0, Math.min(15, gap / FRAME));
    this._lastFrame = now;
    let moving = false, floating = false;
    if (this.reducedMotion) {
      for (const s of this.springNodes.values()) {
        if (s.x !== s.targetX || s.y !== s.targetY || s.opacity !== s.targetOpacity) {
          s.x = s.targetX; s.y = s.targetY; s.opacity = s.targetOpacity; s.vx = s.vy = s.vOpacity = 0;
          moving = true;
        }
      }
    } else if (this.interacting && this.nodes.length <= this.perf.floatMaxNodes && this._settled()) {
      // While the user pans or zooms, a scene that has only its resting float
      // left is held still so the cached layer can be blitted. A larger scene
      // has none, and finishes its movement.
      for (const s of this.springNodes.values()) { s.vx = 0; s.vy = 0; }
    } else {
      floating = this._float(now, steps);
      tickSprings(this.springNodes, this.theme.spring, this.theme.opacitySpring, steps);
      moving = floating || settleSprings(this.springNodes);
    }
    // Drop nodes that have faded out
    for (const [id, s] of this.springNodes) {
      if (s.opacity < 0.01 && s.targetOpacity === 0) this.springNodes.delete(id);
    }
    if (moving) this._motionSeq++;
    else if (this._movingNow) this._dirty = true;       // come to rest: once more, in full detail
    if (this._movingNow) this._keepPace(gap, moving);
    this._movingNow = moving;
    this._stepView(now);
    if (this._scale !== this._lastScale) { this._lastScale = this._scale; this._lastScaleChange = now; }
    this._now = now;
    this._busy = moving || !!this._viewAnim || this._loading || !!this._animatedEdges;
    if (!this._busy && !this._dirty) return false;
    this._dirty = false;
    const t0 = clock();
    this._draw(this.ctx, this.W, this.H, { overlays: true });
    if (this.onFrame) this.onFrame({ drawMs: clock() - t0, nodes: this.nodes.length, edges: this.edges.length });
    return true;
  }

  /**
   * Lines make up most of a large picture. A device that falls behind while they
   * move (two slow frames in a row) gets them one device pixel wide, which
   * browsers paint two to four times as fast, until it keeps up at the end of a movement.
   */
  _keepPace(gap, moving) {
    this._slowFrames = gap > 40 ? this._slowFrames + 1 : 0;
    if (moving && this._slowFrames > 1) this._thin = true;
    else if (!moving && !this._slowFrames) this._thin = false;
  }

  /** True when every node is near its target (the resting float stays within this) and faded in/out. */
  _settled() {
    for (const s of this.springNodes.values()) {
      if (Math.abs(s.x - s.targetX) > 8 || Math.abs(s.y - s.targetY) > 8 || Math.abs(s.opacity - s.targetOpacity) > 0.02) return false;
    }
    return true;
  }

  /**
   * Resting motion: a slow deterministic drift per node that fades out after
   * a few seconds. Off under reduced motion, in card layouts and in large scenes.
   * @returns {boolean} whether anything was nudged
   */
  _float(now, steps) {
    if (this._stirred) { this._stirred = false; this._floatUntil = now + this.perf.floatMs; this._floatT0 ??= now; }
    const left = this._floatUntil - now;
    const fl = this.theme.float ?? (this.theme.spring.idleNoise ? { amp: this.theme.spring.idleNoise * 0.9, speed: 0.02 } : null);
    if (left <= 0 || !fl?.amp || this.cards || this.springNodes.size < 2 || this.nodes.length > this.perf.floatMaxNodes) return false;
    const amp = fl.amp * Math.min(1, left / 1200) * steps, t = ((now - this._floatT0) / FRAME) * fl.speed;
    let i = 0;
    for (const [id, s] of this.springNodes) {
      const phase = id.length * 1.7 + i++ * 0.9;
      if (id === this.centerId || s.targetOpacity === 0) continue;
      s.vx += Math.cos(t + phase) * amp;
      s.vy += Math.sin(t * 1.3 + phase) * amp;
    }
    return true;
  }

  // ── Looks, styles and geometry ───────────────────────────────────────────

  /** Outline and text of a node; see looks.js. */
  lookOf(n) {
    let had = this._looks.get(n.id);
    if (had?.version === this.looksVersion) return had.look;
    const card = this.cards?.get(n.id), isCenter = n.id === this.centerId, widen = this.widen, family = this.families?.get(n.id);
    if (!had || had.n !== n || had.card !== card || had.isCenter !== isCenter || had.widen !== widen || had.family !== family) {
      const look = nodeLook(n, {
        theme: this.theme, measure: this._measure, isCenter, widen, family, card, percent: this.percent, strings: this.strings,
      });
      this._looks.set(n.id, had = { n, card, isCenter, widen, family, look });
    }
    had.version = this.looksVersion;
    return had.look;
  }

  _styleMap() {
    if (!this._styles) {
      const st = new Map(), colours = new Map();
      const state = { showSuppressed: this.showSuppressed, backEdges: this.backEdges, routes: this.routes };
      let animated = false;
      for (const e of this.edges) {
        const s = resolveEdgeStyle(e, this.theme, state), route = this.routes?.get(e.id);
        if (route && !route.arrow) s.arrow = false;            // the place in the structure says the direction
        s.quiet = !!this.quiet?.has(e.id);
        if (!colours.has(s.stroke)) colours.set(s.stroke, colours.size);
        s.rank = colours.get(s.stroke);
        if (s.animate && !this.reducedMotion) animated = true;
        st.set(e.id, s);
      }
      this._styles = st;
      this._animatedEdges = animated;
    }
    return this._styles;
  }

  /** Node state, edge geometry and chip boxes for the current positions (skipped when nothing changed). */
  _updateGeometry() {
    const chips = this._scale >= this.perf.chipMinScale;
    const inHand = this.chipsFor === 'focus' ? `${this.hoveredId}|${this.focusedId}|${this.hoveredChip?.nodeId}` : '';
    const key = `${this._motionSeq}|${this._sceneVersion}|${chips}|${inHand}`;
    if (key === this._geomKey) return;
    this._geomKey = key;
    const ns = this.nodeState;
    const live = new Set();
    for (const n of this.nodes) {
      const s = this.springNodes.get(n.id);
      if (!s) continue;
      live.add(n.id);
      const look = this.lookOf(n);
      let o = ns.get(n.id);
      if (!o) ns.set(n.id, o = { x: 0, y: 0, opacity: 1 });
      o.x = s.x; o.y = s.y;
      o.opacity = Math.max(0, Math.min(1, s.opacity)) * (this.nodeAlpha ? this.nodeAlpha(n.id) : 1);
      o.hw = look.hw; o.hh = look.hh; o.rr = look.rr;
      o.visualRadius = look.r ?? Math.max(look.hw, look.hh);
    }
    for (const id of ns.keys()) if (!live.has(id)) ns.delete(id);
    const styles = this._styleMap();
    this._pairs ??= pairEdges(this.edges, this.routes);
    this.edgeGeom = computeEdgeGeometry(this.edges, ns, (e) => styles.get(e.id)?.arrow ?? false, this.routes, this._pairs);
    this.linkGeom = new Map();
    for (const l of this.links) {
      const g = ns.has(l.from) && ns.has(l.to) ? routeGeometry(l.route, ns) : null;
      if (g) this.linkGeom.set(l.id, g);
    }
    this._updateChips(chips);
  }

  _chipsVisibleFor(n) {
    if (!n.chips || !n.chips.length || this.chipsFor === 'none') return false;
    if (this.chipsFor === 'focus') {
      return n.id === this.centerId || n.id === this.hoveredId || n.id === this.focusedId
        || (this.hoveredChip && this.hoveredChip.nodeId === n.id);
    }
    return true;
  }

  /** Chip boxes relative to a node, cached per node until styles change. */
  chipOffsets(n) {
    const c = this._chipCache.get(n.id);
    if (c && c.chips === n.chips) return c.boxes;
    const look = this.lookOf(n);
    const font = `500 ${CHIP_FONT_PX}px ${this.theme.font}`;
    const boxes = layoutChips(n.chips, 0, 0, look.hh, {
      max: this.chipMax, showSuppressed: this.showSuppressed, rowWidth: Math.max(2 * look.hw + 50, 170),
      measure: (t) => this.measure(t, font),
    });
    this._chipCache.set(n.id, { chips: n.chips, boxes });
    return boxes;
  }

  _updateChips(on) {
    const out = [];
    if (on) {
      for (const n of this.nodes) {
        if (!this._chipsVisibleFor(n)) continue;
        const o = this.nodeState.get(n.id);
        if (!o || o.opacity < 0.3) continue;
        for (const b of this.chipOffsets(n)) {
          out.push({ nodeId: n.id, chip: b.chip, x: o.x + b.x, y: o.y + b.y, w: b.w, h: b.h, opacity: o.opacity });
        }
      }
    }
    this.chipBoxes = out;
  }

  /** The part of the world that is on screen, grown by `m` screen widths on each side. */
  viewRect(m = 0) {
    const s = this._scale, w = this.W / s, h = this.H / s, x = -this._panX / s, y = -this._panY / s;
    return { x0: x - m * w, y0: y - m * h, x1: x + (1 + m) * w, y1: y + (1 + m) * h };
  }

  /** Bounds of everything drawn at the current positions. */
  _sceneBounds() {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const add = (x0, y0, x1, y1) => { b.x0 = Math.min(b.x0, x0); b.y0 = Math.min(b.y0, y0); b.x1 = Math.max(b.x1, x1); b.y1 = Math.max(b.y1, y1); };
    for (const n of this.nodes) {
      const o = this.nodeState.get(n.id);
      if (!o || o.opacity < 0.01) continue;
      const side = sideOf(this.lookOf(n));
      add(o.x - side, o.y - o.hh - 26, o.x + side, o.y + o.hh + 26);
    }
    for (const c of this.chipBoxes) add(c.x - 4, c.y - 4, c.x + c.w + 4, c.y + c.h + 4);
    for (const c of this.captions) add(c.x - c.hw - 4, c.y - c.hh - 4, c.x + c.hw + 4, c.y + c.hh + 4);
    for (const p of this.labelPlacement.values()) if (p.box && !p.inside) add(p.box.x0, p.box.y0, p.box.x1, p.box.y1);
    for (const [id, g] of [...this.edgeGeom, ...this.linkGeom]) {         // a line may lead round outside the cards
      if (this.quiet?.has(id) && !this.inHand(g.edge)) continue;
      for (const [x, y] of g.pts ?? [[g.x1, g.y1], [g.x2, g.y2]]) add(x - 8, y - 8, x + 8, y + 8);
    }
    if (this.groups?.length) {
      add(b.x0 - 30, b.y0 - 34, b.x1 + 30, b.y1 + 30);
      for (const { at } of this.hullShapes()) if (at) add(at.x - at.hw - 4, at.y - 11, at.x + at.hw + 4, at.y + 11);
    }
    if (this.guide) add(this.W / 2 - this.guide.rx * 0.5 - 2, this.H / 2 - this.guide.ry * 0.5 - 2, this.W / 2 + this.guide.rx * 0.5 + 2, this.H / 2 + this.guide.ry * 0.5 + 2);
    const cp = this.theme.centerAura ? this.springNodes.get(this.centerId) : null;
    if (cp && !this.cards) add(cp.x - 110, cp.y - 110, cp.x + 110, cp.y + 110);
    return b;
  }

  // ── Drawing ──────────────────────────────────────────────────────────────

  /**
   * Draw one frame into `ctx` (logical W×H; the caller sets the device transform).
   * @param {{overlays?:boolean}} opts  overlays = the loading spinner
   */
  _draw(ctx, W, H, opts = {}) {
    this._updateGeometry();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = this.theme.background;
    ctx.fillRect(0, 0, W, H);

    const cached = opts.overlays && this._cacheable(), layer = cached ? this._ensureLayer(W, H) : null;
    const lod = !layer && this.perf.motionLOD && this._movingNow && this.nodes.length > this.perf.lodMinNodes;
    if (layer) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const dpr = this._dpr, k = this._scale / layer.scale;
      const x = (this._panX + layer.x0 * this._scale) * dpr, y = (this._panY + layer.y0 * this._scale) * dpr;
      if (k === 1) ctx.drawImage(layer.canvas, Math.round(x), Math.round(y));
      else ctx.drawImage(layer.canvas, x, y, layer.canvas.width * k, layer.canvas.height * k);
      ctx.restore();
      this.layerHits = (this.layerHits ?? 0) + 1;
    } else {
      const t0 = clock();
      ctx.save();
      ctx.translate(this._panX, this._panY);
      ctx.scale(this._scale, this._scale);
      this._drawBase(ctx, this.viewRect(), lod);
      ctx.restore();
      if (opts.overlays) {
        this._drawCost = clock() - t0;
        if (!cached && this._cacheable()) this._layerSoon();         // so that it is there when the reader takes hold of the graph
      }
    }

    ctx.save();
    ctx.translate(this._panX, this._panY);
    ctx.scale(this._scale, this._scale);
    this._drawOverlay(ctx, lod);
    ctx.restore();
    if (opts.overlays && this._loading) this._drawSpinner(ctx, W / 2, H / 2);
  }

  /** Everything that does not depend on hover / focus / selection, inside the world rectangle `clip`. */
  _drawBase(ctx, clip, lod = false) {
    if (this.showRings) this._drawRings(ctx);
    this._drawAura(ctx);
    if (!lod) this._drawHulls(ctx); else if (this.groups?.length) this._groupAreas(1);       // ready by the time the scene rests
    this._drawLinks(ctx);
    const seen = (g) => {
      if (g.pts) {
        const p = g.pts;
        let x0 = p[0][0], x1 = x0, y0 = p[0][1], y1 = y0;
        for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return x0 - 8 < clip.x1 && x1 + 8 > clip.x0 && y0 - 8 < clip.y1 && y1 + 8 > clip.y0;
      }
      return Math.min(g.x1, g.x2) - 8 < clip.x1 && Math.max(g.x1, g.x2) + 8 > clip.x0 && Math.min(g.y1, g.y2) - 8 < clip.y1 && Math.max(g.y1, g.y2) + 8 > clip.y0;
    };
    const styles = this._styleMap();
    drawEdges(ctx, this.edges.filter(e => { const g = this.edgeGeom.get(e.id); return g && !g.twin && (!styles.get(e.id).quiet || this.inHand(e)) && seen(g); }), this.nodeState, this.theme, {
      geometry: this.edgeGeom, styles, edgeAlpha: this.edgeAlpha, lod, thin: lod && this._thin ? 0.99 / (this._scale * this._dpr) : 0,
    });
    this._drawNodes(ctx, clip, lod);
    this._drawCaptions(ctx);
    if (!lod && this.chipBoxes.length) drawChipBatch(ctx, this.chipBoxes, this.theme);
  }

  /** Whether a quiet edge shows: it, or a node at one of its ends, is hovered, focused or selected. */
  inHand(e) {
    const on = (id) => id != null && (id === this.hoveredId || id === this.focusedId || id === this.selectedId);
    return on(e.from) || on(e.to) || [this.hoveredEdgeId, this.selectedEdgeId, this.focusedEdgeId].includes(e.id);
  }

  /** The quiet edges that show at the moment. */
  _quietShown() {
    if (!this.quiet?.size || (this.hoveredId ?? this.focusedId ?? this.selectedId ?? this.hoveredEdgeId ?? this.selectedEdgeId ?? this.focusedEdgeId) == null) return '';
    return this.edges.filter(e => this.quiet.has(e.id) && this.inHand(e)).map(e => e.id).join();
  }

  /** Hovered / selected / focused edges and chips, the way to the centre, highlight, hover and focus rings. */
  _drawOverlay(ctx, lod = false) {
    this._drawTrail(ctx);
    const ids = [this.hoveredEdgeId, this.selectedEdgeId, this.focusedEdgeId].filter(Boolean), words = [];
    if (ids.length) {
      const set = new Set(ids);
      drawEdges(ctx, this.edges.filter(e => set.has(e.id)), this.nodeState, this.theme, {
        geometry: this.edgeGeom, styles: this._styleMap(), edgeAlpha: this.edgeAlpha,
        hoveredEdgeId: this.hoveredEdgeId, selectedEdgeId: this.selectedEdgeId, focusedEdgeId: this.focusedEdgeId, words,
      });
    }
    if (ids.length || this.trail) this._drawAbove(ctx, new Set([...(this.trail?.edges ?? []), ...ids]), lod);
    for (const [g, label] of words) drawEdgeLabel(ctx, g, label, this.theme);         // in front of the names: a card would leave a piece of the word
    if (this.trail) for (const id of this.trail.nodes) if (id !== this.centerId && id !== this.hoveredId && id !== this.selectedId) this._ring(ctx, id, 0.5, this.theme.path ?? this.theme.accent, 0.9, 1.8);
    const hc = this.hoveredChip, fc = this.focusedChip;
    if (hc || fc) {
      for (const b of this.chipBoxes) {
        const active = (hc && hc.nodeId === b.nodeId && hc.chipId === b.chip.id)
          || (fc && fc.nodeId === b.nodeId && fc.chipId === b.chip.id);
        if (!active) continue;
        ctx.save();
        ctx.globalAlpha = b.opacity;
        drawChip(ctx, b, this.theme, { active: true });
        ctx.restore();
      }
    }
    const { theme } = this, accent = theme.accent ?? theme.centerGlow;
    const both = (id) => [id, ...(this.repeats?.get(id) ?? [])];                 // a parcel listed twice is marked twice
    if (this.highlightSet) for (const id of this.highlightSet) this._ring(ctx, id, 3.5, accent, 0.9, 2.2);
    if (this.selectedId) for (const id of both(this.selectedId)) this._ring(ctx, id, 2.5, theme.path ?? accent, 1, 2.6);
    if (this.hoveredId && this.hoveredId !== this.selectedId) this._ring(ctx, this.hoveredId, 2.5, theme.path ?? accent, 0.6, 2);
    if (this.focusedId) this._ring(ctx, this.focusedId, 6.5, theme.focusRing ?? accent, 1, 2.2);
  }

  _cacheable() {
    return this.perf.layerCache && !this._movingNow && !this._loading && !this._animatedEdges && this.nodes.length > 0
      && this._drawCost > this.perf.layerMinMs;
  }

  /** Make the layer, or put it right, once nothing has happened for a moment. */
  _layerSoon() {
    clearTimeout(this._crispTimer);
    this._crispTimer = setTimeout(() => { this._tidy = true; this.invalidateOverlay(); }, 160);
  }

  /**
   * The scene drawn once into an offscreen canvas: all of it if it is small,
   * else what is on screen and a margin around it, which then slides along with
   * the view. While the zoom changes the layer is scaled; a moment later it is
   * drawn again, sharp.
   */
  _ensureLayer(W, H) {
    const dpr = this._dpr, sc = this._scale, k = sc * dpr;
    const key = `${this._geomKey}|${dpr}|${this._scale < this.perf.cardMinScale}|${this._scale < this.perf.labelMinScale}|${this._quietShown()}`;
    if (this._boundsKey !== key) { this._boundsKey = key; this._bounds = this._sceneBounds(); }
    const all = this._bounds;
    const L = this._layer?.key === key ? this._layer : null, tidy = this._tidy;
    this._tidy = false;
    /** Whether the layer has everything that is on screen, and `m` screen widths more on each side. */
    const holds = (m) => {
      const v = this.viewRect(m);
      return Math.max(v.x0, all.x0) >= L.x0 - 0.5 && Math.min(v.x1, all.x1) <= L.x1 + 0.5
        && Math.max(v.y0, all.y0) >= L.y0 - 0.5 && Math.min(v.y1, all.y1) <= L.y1 + 0.5;
    };
    if (L && holds(0)) {
      const zooming = this._viewAnim || (this._now ?? 0) - this._lastScaleChange < 140;
      const good = L.scale === sc ? !L.margin || holds(L.margin / 2) : false;
      if (good) return L;
      if (L.scale === sc ? !tidy : zooming && sc / L.scale > 0.4 && sc / L.scale < 2.6) {
        this._layerSoon();                                 // good enough while the view moves
        return L;
      }
    }
    // The corner lies on a whole pixel of the screen, so that this picture is the very one it replaces, not half a pixel beside it.
    const snap = ({ x0, y0, x1, y1 }) => { const x = (this._panX + x0 * sc) * dpr, y = (this._panY + y0 * sc) * dpr; return { x0: x0 - (x - Math.floor(x)) / k, y0: y0 - (y - Math.floor(y)) / k, x1, y1 }; };
    let b = snap(all), pw = Math.ceil((b.x1 - b.x0) * k), ph = Math.ceil((b.y1 - b.y0) * k), margin = 0;
    const { width: cw, height: ch } = this.canvas, room = Math.min(this.perf.layerMaxPixels * cw * ch, Math.max(LAYER_AREA, 1.21 * cw * ch));
    if (pw * ph > room || pw > LAYER_SIDE || ph > LAYER_SIDE) {
      margin = Math.max(0, Math.min((Math.sqrt(room / (cw * ch)) - 1) / 2 - 0.005, (LAYER_SIDE / Math.max(cw, ch) - 1) / 2));
      const v = snap(this.viewRect(margin));
      pw = Math.floor(W * dpr * (1 + 2 * margin)); ph = Math.floor(H * dpr * (1 + 2 * margin));
      b = { x0: v.x0, y0: v.y0, x1: v.x0 + pw / k, y1: v.y0 + ph / k };
    }
    if (!(pw > 0 && ph > 0) || pw > LAYER_SIDE || ph > LAYER_SIDE) return null;
    if (margin && L?.margin === margin && L.scale === sc && L.canvas.width === pw && L.canvas.height === ph && this._slideLayer(L, b, k)) return L;
    const canvas = this._layer?.canvas ?? document.createElement('canvas');
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    ctx.setTransform(k, 0, 0, k, -b.x0 * k, -b.y0 * k);
    this._drawBase(ctx, b);
    if (!margin) this._spare = null;
    this._layer = { key, canvas, scale: sc, margin, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
    this.layerBuilds = (this.layerBuilds ?? 0) + 1;
    return this._layer;
  }

  /** Move the layer over the scene to `b`: keep what it already has and draw only the strips that are new. */
  _slideLayer(L, b, k) {
    const old = L.canvas, w = old.width, h = old.height;
    const dx = Math.round((b.x0 - L.x0) * k), dy = Math.round((b.y0 - L.y0) * k), nx = Math.abs(dx), ny = Math.abs(dy);
    if (nx >= w || ny >= h || nx * h + ny * (w - nx) > 0.7 * w * h) return false;
    const canvas = this._spare ?? document.createElement('canvas');
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(old, -dx, -dy);
    this._spare = old;
    Object.assign(L, { canvas, x0: L.x0 + dx / k, y0: L.y0 + dy / k, x1: L.x1 + dx / k, y1: L.y1 + dy / k });
    const strip = (x, y, sw, sh) => {
      if (!sw || !sh) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(x, y, sw, sh);
      ctx.clip();
      ctx.setTransform(k, 0, 0, k, -L.x0 * k, -L.y0 * k);
      this._drawBase(ctx, { x0: L.x0 + x / k, y0: L.y0 + y / k, x1: L.x0 + (x + sw) / k, y1: L.y0 + (y + sh) / k });
      ctx.restore();
    };
    strip(dx > 0 ? w - nx : 0, 0, nx, h);
    strip(dx > 0 ? 0 : nx, dy > 0 ? h - ny : 0, w - nx, ny);
    this.layerSlides = (this.layerSlides ?? 0) + 1;
    return true;
  }

  _drawAura(ctx) {
    const cp = this.springNodes.get(this.centerId), aura = this.theme.centerAura;
    if (!cp || !aura || this.cards) return;
    const r = Math.min(110, Math.min(this.W, this.H) * 0.2);
    const grad = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, r);
    grad.addColorStop(0, aura);
    grad.addColorStop(1, aura.replace(/[\d.]+\)$/, '0)'));
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, cp.opacity));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Guide rings of the rings layout. */
  _drawRings(ctx) {
    const g = this.guide ?? { rx: Math.min(this.W, this.H), ry: Math.min(this.W, this.H) };
    ctx.save();
    ctx.strokeStyle = this.theme.ringStroke;
    ctx.lineWidth = 0.75;
    ctx.setLineDash([]);
    [0.22, 0.38, 0.50].forEach((f, i) => {
      ctx.globalAlpha = 0.14 - i * 0.03;
      ctx.beginPath();
      ctx.ellipse(this.W / 2, this.H / 2, g.rx * f, g.ry * f, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  /** The areas behind groups. They stand where the members come to rest, and fade in as those arrive. */
  hullShapes() {
    const out = [];
    let areas = null;
    for (const g of this.groups || []) {
      let alpha = 0, far = 0;
      for (const id of g.members || []) {
        const o = this.nodeState.get(id), s = this.springNodes.get(id);
        if (!o || !s || Math.max(o.opacity, s.targetOpacity) < 0.05) continue;
        alpha = Math.max(alpha, o.opacity);
        // how far it still swings: whoever only passes through its place has not arrived
        far = Math.max(far, Math.hypot(s.x - s.targetX, 3 * s.vx), Math.hypot(s.y - s.targetY, 3 * s.vy));
      }
      alpha *= Math.max(0, Math.min(1, (40 - far) / 32));             // the resting float stays within 8 px
      if (alpha < 0.01) continue;
      areas ??= this._groupAreas();
      // No area is stronger than the strongest node in it: where a filter fades them all, it fades too. One label stays as strong as the group.
      const mine = (areas.get(g.id) ?? []).map(a => ({ group: g, ...a, alpha: Math.min(alpha, Math.max(...Array.from(a.own, id => this.nodeState.get(id)?.opacity ?? 0))) }));
      const main = mine.find(a => a.at && a.alpha === alpha) ?? mine.find(a => a.at);
      for (const a of mine) out.push({ ...a, labelAlpha: a === main ? alpha : a.alpha });
    }
    return out;
  }

  /**
   * The areas of each group and the places of their labels; kept until a node, a name or a heading stands elsewhere.
   * With `steps`, only that many groups at a time, then the labels, and null until all is done.
   */
  _groupAreas(steps = Infinity) {
    const nodes = [];
    let key = String(this.looksVersion);
    for (const n of this.nodes) {
      const s = this.springNodes.get(n.id);
      if (!s || s.targetOpacity * (this.nodeAlpha ? this.nodeAlpha(n.id) : 1) < 0.05) continue;
      nodes.push({ n, x: s.targetX, y: s.targetY });
      key += `;${n.id},${Math.round(s.targetX * 4)},${Math.round(s.targetY * 4)}`;
    }
    const state = { key, groups: this.groups, captions: this.captions, labels: this.labelPlacement }, { sight } = this;
    if (Object.keys(state).some(k => state[k] !== this._areas?.[k])) this._areas = { ...state, sight, of: new Map(), todo: [...this.groups] };
    else if (this._areas.sight !== sight) {                              // another first view: the areas stay, their labels are placed again
      if (!this._areas.todo) for (const a of [...this._areas.of.values()].flat()) a.at = null;
      Object.assign(this._areas, { sight, todo: this._areas.todo ?? [] });
    }
    const { of, todo } = this._areas;
    if (!todo) return of;
    // What belongs to a node: its outline, a name below or beside it, and other spellings that always show.
    for (const q of nodes) {
      const { n, x, y } = q, k = this.lookOf(n), lp = this.labelPlacement.get(n.id);
      const add = (x0, y0, x1, y1) => q.boxes.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2, rr: 0 });
      q.boxes = [{ id: n.id, x, y, hw: k.hw, hh: k.hh, rr: k.rr }];
      if (k.foot) add(x - k.foot.w / 2, y + k.hh, x + k.foot.w / 2, y + k.hh + k.foot.h);
      if (lp?.box && !lp.inside) add(lp.box.x0, lp.box.y0, lp.box.x1, lp.box.y1);
      if (n.chips?.length && (this.chipsFor === 'all' || (this.chipsFor === 'focus' && n.id === this.centerId))) for (const b of this.chipOffsets(n)) add(x + b.x, y + b.y, x + b.x + b.w, y + b.y + b.h);
    }
    while (todo.length) {
      if (steps-- < 1) return null;
      const g = todo.shift(), set = new Set(g.members), own = [], others = [];
      for (const { n, boxes } of nodes) { const is = belongs(n, set); if (is) own.push(boxes[0]); else if (is === false) others.push(...boxes); }
      of.set(g.id, groupAreas(own, others, g.padding ?? 12).map(({ own, rings }) => ({ own: new Set(own.map(o => o.id)), rings, curves: rings.map(roundCorners), at: null })));
    }
    if (steps-- < 1) return null;                                      // the labels in a frame of their own
    // Labels keep off names, headings and each other. Then they had better be in sight of the first view, outside the areas of
    // other groups, and nearest to one of their own. Each group's largest area takes a fair place, others only a perfect one.
    const spots = this.groups.flatMap(g => (g.label ? of.get(g.id).map((area, rank) => ({ g, area, rank, box: extent(area.rings[0]) })) : [])).sort((a, b) => a.rank - b.rank);
    const taken = [...this.captions, ...nodes.flatMap(q => q.boxes)], up = 19 + Math.max(12, ...this.groups.map(g => g.padding ?? 12));     // above the topmost name: padding, gap, label
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const { boxes } of nodes) for (const b of boxes) { x0 = Math.min(x0, b.x - b.hw - 12); y0 = Math.min(y0, b.y - b.hh - up); x1 = Math.max(x1, b.x + b.hw + 12); y1 = Math.max(y1, b.y + b.hh + 12); }
    const over = (q, x, y, hw) => x + hw > q.x0 && x - hw < q.x1 && y + 7 > q.y0 && y - 7 < q.y1, whole = (q, x, y, hw) => x - hw >= q.x0 && x + hw <= q.x1 && y - 7 >= q.y0 && y + 7 <= q.y1;
    const rate = ({ g, area }, { x, y, hw }, most) => {
      let r = (x - hw < x0 || x + hw > x1 || y - 7 < y0 - 12 || y + 7 > y1 ? 8 : 0) + (y - 7 < y0 ? 2 : 0), mine = Infinity, other = Infinity;
      if (sight && (!whole(sight.window, x, y, hw) || (sight.buttons && over(sight.buttons, x, y, hw)))) r += 8;
      if (this.captions.some(c => Math.abs(c.y - y) < c.hh + 7 && Math.abs(c.x - x) < c.hw + hw + 16)) r += 2;       // beside a heading the two read as one: "Same origin Slavic"
      if (r > most) return Infinity;
      const text = { x0: x - hw, y0: y, x1: x + hw, y1: y };
      if (spots.some(s => s.g !== g && hits(s.box, text) && [-hw, 0, hw].some(dx => inside(s.area.rings[0], x + dx, y)))) r += 4;
      if (r > most) return Infinity;
      for (const { boxes: [o] } of nodes) {
        const d = Math.hypot(Math.max(0, Math.abs(x - o.x) - hw - o.hw + o.rr), Math.max(0, Math.abs(y - o.y) - 7 - o.hh + o.rr)) - o.rr;
        if (area.own.has(o.id)) mine = Math.min(mine, d); else other = Math.min(other, d);
      }
      if (mine > other) r += 1;
      return r > most ? Infinity : r;
    };
    const place = (spot, ...how) => hullLabelSpot(convexHull(spot.area.rings[0]), this.measure(String(spot.g.label), `600 11px ${this.theme.font}`), ...how);
    const put = (spot, at) => { if (at) taken.push({ ...(spot.area.at = at), hh: 7 }); };
    for (const spot of spots) put(spot, place(spot, taken, (at) => rate(spot, at, spot.rank ? 0 : 3)));
    // A group still without a label takes the best free place at any of its areas, or else has it over something.
    for (const g of this.groups) if (g.label && of.get(g.id).length && of.get(g.id).every(a => !a.at)) {
      const all = spots.filter(s => s.g === g), free = all.map(s => ({ s, at: place(s, taken, (at) => rate(s, at, Infinity)) })).filter(x => x.at);
      const best = free.sort((a, b) => rate(a.s, a.at, Infinity) - rate(b.s, b.at, Infinity))[0];
      if (best) put(best.s, best.at); else all[0].area.at = place(all[0]);
    }
    this._areas.todo = null;
    return of;
  }

  _drawHulls(ctx) {
    if (!this.groups || !this.groups.length) return;
    const theme = this.theme;
    const a = theme.hullAlpha ?? 0.08;
    for (const h of this.hullShapes()) {
      const color = h.group.color ?? theme.hullColor ?? theme.accent ?? '#0d9488';
      ctx.save();
      ctx.beginPath();
      for (const curve of h.curves) traceCurve(ctx, curve);
      ctx.globalAlpha = a * h.alpha;
      ctx.fillStyle = color;
      ctx.fill('evenodd');
      ctx.globalAlpha = Math.min(1, a * 3) * h.alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.stroke();
      if (h.at && this._scale >= this.perf.labelMinScale) {
        ctx.globalAlpha = Math.min(1, 0.95 * h.labelAlpha);
        ctx.fillStyle = color;
        ctx.font = `600 11px ${theme.font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(h.group.label), h.at.x, h.at.y);
      }
      ctx.restore();
    }
  }

  /** Lines that are not data: stems to toggles, and couples known only from a shared child (dashed). */
  _drawLinks(ctx) {
    if (!this.linkGeom.size) return;
    const link = this.theme.link ?? { stroke: this.theme.edgeTypes?._fallback?.stroke ?? '#8b9ab3', width: 1.4 };
    ctx.save();
    ctx.strokeStyle = link.stroke;
    ctx.lineWidth = link.width ?? 1.5;
    for (const l of this.links) {
      const g = this.linkGeom.get(l.id);
      if (!g) continue;
      ctx.globalAlpha = Math.min(this.nodeState.get(l.from).opacity, this.nodeState.get(l.to).opacity);
      ctx.setLineDash(l.implied ? [3, 3] : []);
      ctx.beginPath();
      tracePath(ctx, g);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The way from the node in hand to the centre. */
  _drawTrail(ctx) {
    const t = this.trail;
    if (!t) return;
    const { theme } = this;
    ctx.save();
    ctx.strokeStyle = theme.path ?? theme.accent ?? theme.centerGlow;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const id of t.edges) { const g = this.edgeGeom.get(id); if (g) tracePath(ctx, g, g.full); }
    ctx.stroke();
    ctx.restore();
  }

  /** A line in hand is in front of other lines, but not of the nodes, headings and spellings that it runs behind. Pale ones stay as they are: drawn twice they would be stronger. */
  _drawAbove(ctx, ids, lod) {
    const lines = this.edges.filter(e => ids.has(e.id) && this.edgeGeom.has(e.id)).map(e => { const g = this.edgeGeom.get(e.id); return { ends: [e.from, e.to], pts: g.full ?? g.pts ?? [[g.x1, g.y1], [g.x2, g.y2]] }; });
    const met = ({ x: bx, y: by, hw, hh, rr = 0 }, id) => { const box = { x: bx, y: by, hw: hw + 2, hh: hh + 2, rr: rr + 2 }; return lines.some(({ ends, pts }) => !ends.includes(id) && pts.some(([x, y], i) => i > 0 && crosses(box, ...pts[i - 1], x, y))); };
    const over = new Set(this.nodes.filter(n => { const o = this.nodeState.get(n.id); return o && o.opacity >= 0.5 && met(o, n.id); }).map(n => n.id));
    if (over.size) this._drawNodes(ctx, this.viewRect(), lod, over);
    this._drawCaptions(ctx, (c) => !(this.captionAlpha?.(c.family) < 0.5) && met(c));
    const chips = lod ? [] : this.chipBoxes.filter(b => b.opacity >= 0.5 && met({ x: b.x + b.w / 2, y: b.y + b.h / 2, hw: b.w / 2, hh: b.h / 2, rr: b.h / 2 }));
    if (chips.length) drawChipBatch(ctx, chips, this.theme);
  }

  /** `only`: a set of ids, or all. */
  _drawNodes(ctx, clip, lod, only = null) {
    const small = this._scale < this.perf.labelMinScale, far = this._scale < this.perf.cardMinScale;
    const names = [], rest = [];
    let centre = null;
    for (const node of this.nodes) {
      const o = this.nodeState.get(node.id);
      if (!o || o.opacity < 0.01 || (only && !only.has(node.id))) continue;
      const look = this.lookOf(node), lp = this.labelPlacement.get(node.id) ?? null, side = sideOf(look, lp);
      if (!hits({ x0: o.x - side, y0: o.y - o.hh - 40, x1: o.x + side, y1: o.y + o.hh + 40 }, clip)) continue;
      const it = { node, look, x: o.x, y: o.y, opacity: o.opacity, lp };
      if (node.id === this.centerId) centre = it;
      else if (it.look.kind === 'disc' || it.look.kind === 'stub') names.push(it);
      else rest.push(it);
    }
    const noText = (it) => small && it.node.id !== this.centerId && it.look.kind !== 'stub';
    const one = (it) => {
      const { node, look, x, y } = it;
      if (look.kind === 'disc' || look.kind === 'stub') { drawLooks(ctx, [it], this.theme, { noText }); return; }
      ctx.save();
      ctx.globalAlpha = it.opacity;
      if (look.kind === 'card') { ctx.translate(x, y); paintOps(ctx, far ? look.far : look.ops); }
      else if (look.kind === 'flag') drawFlagNode(ctx, node, look, x, y, this.theme, noText(it));
      else drawImageNode(ctx, node, look, x, y, this.theme, noText(it));
      ctx.restore();
    };
    for (const it of rest) one(it);
    if (names.length) drawLooks(ctx, names, this.theme, { noText, noSub: lod, sprite: lod ? (look) => this._sprite(look) : null });
    if (!small) for (const it of names) if (hasBadges(it.node)) {
      ctx.save(); ctx.globalAlpha = it.opacity; drawBadges(ctx, it.node, it.look, it.x, it.y, this.theme); ctx.restore();
    }
    if (centre) {
      one(centre);
      if (hasBadges(centre.node)) drawBadges(ctx, centre.node, centre.look, centre.x, centre.y, this.theme);
    }
  }

  /** A disc with its shadow and ring as a small picture, at about the current zoom. */
  _sprite(look) {
    if (look.hw !== look.hh || look.rr < look.hw || look.dash) return null;
    const px = 1.3 ** Math.ceil(Math.log(this._scale * this._dpr) / Math.log(1.3) - 0.01), r = Math.round(look.hw * 2) / 2;
    if (this._spriteKey !== `${px}|${this.theme.shadow}`) { this._spriteKey = `${px}|${this.theme.shadow}`; this._sprites = new Map(); }
    const key = `${r}|${look.fill}|${look.ring}|${look.lw}`;
    let s = this._sprites.get(key);
    if (!s) {
      const size = Math.ceil((r + look.lw + 3) * 2 * px), canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const c = canvas.getContext('2d');
      c.setTransform(px, 0, 0, px, size / 2, size / 2);
      drawLooks(c, [{ look: { ...look, r, hw: r, hh: r, rr: r, lines: null, alpha: 1 }, x: 0, y: 0, opacity: 1 }], this.theme);
      this._sprites.set(key, s = { canvas, half: size / px / 2 });
    }
    return s;
  }

  _drawCaptions(ctx, which = null) {
    const captions = which ? this.captions.filter(which) : this.captions, { theme } = this;
    if (!captions.length || this._scale < this.perf.labelMinScale) return;
    ctx.save();
    ctx.font = `700 ${CAPTION_PX}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = [theme.background, theme.labelBackground].find(c => c && c !== 'transparent') ?? 'transparent';      // a rim in the colour of the ground
    for (const c of captions) {
      ctx.globalAlpha = this.captionAlpha ? this.captionAlpha(c.family) : 1;
      ctx.fillStyle = theme.edgeFamilies?.[c.family]?.stroke ?? theme.nodeSubLabel;
      const lines = captionLines(c);
      for (const l of lines) ctx.strokeText(l.t, c.x, l.y);
      for (const l of lines) ctx.fillText(l.t, c.x, l.y);
    }
    ctx.restore();
  }

  _ring(ctx, id, extra, color, alpha, width) {
    const o = this.nodeState.get(id);
    if (!o || o.opacity < 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth   = width;
    ctx.setLineDash([]);
    ctx.beginPath();
    outlinePath(ctx, o.x, o.y, o, extra);
    ctx.stroke();
    ctx.restore();
  }

  _drawSpinner(ctx, x, y) {
    const t = this.reducedMotion ? 0 : clock() / 1000;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = this.theme.centerGlow;
    ctx.lineWidth   = 3;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 20, t * 4, t * 4 + 4.2);
    ctx.stroke();
    ctx.restore();
  }

  /** Label placement inputs for the names of the current scene at the given positions. */
  labelItems(positions) {
    const items = [];
    for (const n of this.nodes) {
      const look = this.lookOf(n);
      const p = positions.get(n.id);
      if (look.kind !== 'disc' || look.below || !p) continue;
      items.push({
        id: n.id, x: p.x, y: p.y, r: look.r, hw: look.hw, hh: look.hh,
        text: look.lines[0].t, size: look.lines[0].size, insideY: look.lines[0].mid,
        fixed: n.id === this.centerId, clip: look.hero, fitW: look.fitW, priority: n.importance ?? n.popularity ?? 0.5,
      });
    }
    return items;
  }

  // ── Export ───────────────────────────────────────────────────────────────

  /** An export shows the graph the way it comes to rest, not a moment of its movement: run `fn` with everything in place. */
  _atRest(fn) {
    const { _panX, _panY, _scale, _movingNow } = this, was = [...this.springNodes.values()].map(s => [s, { ...s }]);
    for (const [s] of was) { s.x = s.targetX; s.y = s.targetY; s.opacity = s.targetOpacity; s.vx = s.vy = 0; }
    const { panX, panY, scale } = this.viewTarget;
    this._panX = panX; this._panY = panY; this._scale = scale;
    this._movingNow = false;
    this._geomKey = null;
    try { return fn(); } finally {
      for (const [s, before] of was) Object.assign(s, before);
      Object.assign(this, { _panX, _panY, _scale, _movingNow, _geomKey: null });
    }
  }

  /** A resolved, renderer-independent description of the graph at rest (for SVG export). */
  snapshotScene(o) { return this._atRest(() => this._snapshot(o)); }

  _snapshot({ fit = true, margin = 24 } = {}) {
    this._updateGeometry();
    const theme = this.theme;
    const styles = this._styleMap();
    const ink = theme.nodeLabel ?? '#22202b';
    const scene = { W: this.W, H: this.H, vx: 0, vy: 0, background: theme.background, font: theme.font,
      ink, plate: theme.labelBackground ?? theme.background, accent: theme.accent ?? theme.centerGlow, hulls: [], edges: [], nodes: [], chips: [], captions: [] };
    const ha = theme.hullAlpha ?? 0.08;
    for (const h of this.hullShapes()) {
      scene.hulls.push({ d: h.curves.map(curveD).join(''), color: h.group.color ?? theme.hullColor ?? theme.accent,
        alpha: ha * h.alpha, label: h.at ? h.group.label : undefined, labelAlpha: h.labelAlpha, lx: h.at?.x, ly: h.at ? h.at.y + 7 : 0 });
    }
    const link = theme.link ?? { stroke: '#8b9ab3', width: 1.4 };
    for (const l of this.links) {
      const g = this.linkGeom.get(l.id);
      if (g) scene.edges.push({ d: pathD(g.pts), stroke: link.stroke, width: link.width ?? 1.5, dash: l.implied ? [3, 3] : [], alpha: 1 });
    }
    const active = new Set([this.hoveredEdgeId, this.selectedEdgeId, this.focusedEdgeId].filter(Boolean));
    for (const e of this.edges) {
      const st = styles.get(e.id), g = this.edgeGeom.get(e.id);
      if (!st || st.hidden || !g || g.twin || (st.quiet && !this.inHand(e))) continue;
      const a = this.nodeState.get(e.from), b = this.nodeState.get(e.to);
      const alpha = Math.min(a.opacity, b.opacity) * st.alpha * (this.edgeAlpha ? this.edgeAlpha(e) : 1);
      if (alpha < 0.01) continue;
      scene.edges.push({ x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2, mx: g.mx, my: g.my, ux: g.ux, uy: g.uy,
        d: g.pts ? pathD(g.pts, g.smooth ? 0 : 7) : undefined,
        dash: st.dash, arrow: st.arrow, strike: st.strike, uncertain: st.uncertain,
        ...(active.has(e.id) ? { stroke: scene.accent ?? st.stroke, width: st.width + 1.6, alpha: Math.max(alpha, 0.95),      // as drawEdges and drawEdgeLabel have it
          label: e.label, labelW: e.label ? this.measure(String(e.label), `600 11px ${theme.font}`) + 14 : 0 } : { stroke: st.stroke, width: st.width, alpha }) });
    }
    const order = [...this.nodes].sort((a, b) => (a.id === this.centerId) - (b.id === this.centerId));
    for (const n of order) {
      const o = this.nodeState.get(n.id);
      if (!o || o.opacity < 0.01) continue;
      const look = this.lookOf(n);
      const node = { id: n.id, x: o.x, y: o.y, r: o.visualRadius, hw: look.hw, hh: look.hh, alpha: o.opacity * (look.alpha ?? 1) };
      node.ops = look.ops ?? nameOps(n, look, this.labelPlacement.get(n.id), theme);
      scene.nodes.push(node);
    }
    for (const c of this.captions) for (const l of captionLines(c)) scene.captions.push({ x: c.x, y: l.y, t: l.t, fill: theme.edgeFamilies?.[c.family]?.stroke ?? ink, alpha: this.captionAlpha?.(c.family) ?? 1 });
    for (const b of this.chipBoxes) {
      scene.chips.push({ x: b.x, y: b.y, w: b.w, h: b.h, label: b.chip.label, size: CHIP_FONT_PX,
        fill: theme.chipFill ?? '#fff', stroke: theme.chipStroke ?? 'rgba(20,20,30,0.2)', ink: theme.chipInk ?? ink });
    }
    if (fit && scene.nodes.length) {
      const b = this._sceneBounds();
      for (const e of scene.edges) if (e.labelW) { b.x0 = Math.min(b.x0, e.mx - e.labelW / 2); b.x1 = Math.max(b.x1, e.mx + e.labelW / 2); b.y0 = Math.min(b.y0, e.my - 26); }      // the word of a line in hand, on its plate
      scene.vx = b.x0 - margin + BESIDE; scene.vy = b.y0 - margin + 14;
      scene.W = b.x1 - b.x0 + 2 * (margin - BESIDE); scene.H = b.y1 - b.y0 + 2 * margin - 28;
    }
    return scene;
  }

  /** Render the current view into a new canvas at `scale` × logical size. */
  renderToCanvas(scale = 2) {
    const c = document.createElement('canvas');
    c.width = Math.round(this.W * scale);
    c.height = Math.round(this.H * scale);
    const ctx = c.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this._atRest(() => this._draw(ctx, this.W, this.H, { overlays: false }));
    return c;
  }

  destroy() {
    this.stop();
    this._offAsset();
    this._dprQuery?.removeEventListener?.('change', this._onDpr);
    this._ro.disconnect();
    this._layer = this._spare = null;
    this.canvas.remove();
  }
}

/** A name's disc or pill (or a stub) as drawing operations, for export. */
function nameOps(node, look, lp, theme) {
  const ops = [{ k: 'box', x: -look.hw, y: -look.hh, w: 2 * look.hw, h: 2 * look.hh, r: look.rr, fill: look.fill, stroke: look.ring, lw: look.ring ? look.lw : 0, dash: look.dash }];
  const text = (t, x, y, l, size = l.size) => ops.push({ k: 'text', x, y, t, size, weight: l.weight, family: theme.font, fill: l.fill, align: 'center', italic: l.italic });
  if (!look.lines) {
    if (node.label) text(node.label, 0, look.hh + 14, { size: 11, weight: 500, fill: theme.nodeLabel ?? '#22202b' });
    return ops;
  }
  const out = look.below || (lp && !lp.inside && !lp.hidden);
  look.lines.forEach((l, i) => {
    if (i) text(l.t, 0, out || lp?.hidden ? l.alone : l.y, l);
    else if (look.below) text(l.t, 0, look.hh + 13, { ...l, fill: theme.nodeLabel ?? l.fill });
    else if (lp?.hidden) return;
    else if (out) text(lp.text, lp.dx, lp.dy + (lp.size ?? l.size) * 0.35, { ...l, fill: theme.nodeLabel ?? l.fill }, lp.size);
    else text(lp ? lp.text : l.t, 0, l.y, l, lp?.size);
  });
  return ops;
}
