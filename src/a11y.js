// Accessibility: a DOM mirror of the canvas.
//
// A visually hidden, focusable structure kept in sync with the scene:
//   div[role=application]  ← keyboard model lives here
//     ul > li[data-id] > button.mg-node      (roving tabindex: one is 0)
//                      + button.mg-edge / button.mg-chip (only for the
//                        focused node; Tab reaches them)
//   div[role=status][aria-live=polite]      ← announcements
//
// Keys on a node:  ←/→ previous/next neighbour of the anchor,
//                  ↓ step into the focused node's neighbours, ↑ step back out,
//                  Home centre, Enter/Space (or a screen reader's own
//                  "activate") re-centre, or expand a stub,
//                  Esc back(), + and - zoom, 0 fit to view.
// In family trees and ownership views the arrows follow the picture instead:
// each goes to the card in that direction, along the lines where there is one.
// Keys on an edge/chip: Enter/Space activate (onEdgeSelect / onChipSelect),
//                  Esc returns to its node.

import { resolveStrings, languagesOf, namesIn } from './strings.js';
import { kinOf } from './layouts/kinship.js';
import { tieOf, shareText } from './layouts/ownership.js';
import { lifeSpan, nameOf } from './renderers/card.js';

const EN = resolveStrings('en');

const HIDDEN = [
  'position:absolute', 'width:1px', 'height:1px', 'margin:-1px', 'padding:0',
  'overflow:hidden', 'clip:rect(0 0 0 0)', 'clip-path:inset(50%)',
  'white-space:nowrap', 'border:0',
].join(';');

export function defaultDescribeNode(node, ctx = {}) {
  const s = ctx.strings ?? EN;
  if (node.type === 'stub' && node.toggle === 'also') return [s.also(1, ctx.ofLabel ?? node.label), node.share].filter(Boolean).join(', ');
  if (node.type === 'stub' && node.toggle) return node.open ? s.hide(ctx.ofLabel ?? '') : s[node.toggle](node.count, ctx.ofLabel ?? '');
  const links = ctx.edge && ctx.anchor ? (ctx.edges ?? [ctx.edge]).map((e) => String((ctx.describeEdge ?? defaultDescribeEdge)(e, ctx) ?? '')).filter(Boolean) : null;
  const parts = [node.type === 'stub' && !(node.count == null && node.label) ? s.more(node.count ?? '', ctx.familyLabel ?? (node.family && node.family !== 'holds' ? node.family : '')).trim() : nameOf(node)];
  const about = [links?.some((t) => t.includes(`${nameOf(node)} (${node.reading})`)) ? '' : node.reading, lifeSpan(node).replace(/^\* /, `${s.born} `).replace(/^† /, `${s.died} `), node.sub, node.note].filter(Boolean);
  if (node.type !== 'stub') parts.push(...about.filter((x, i) => about.indexOf(x) === i));
  if (ctx.isCenter) parts.push(s.centre);
  parts.push(...(links ?? languagesOf(node, s)));
  if (ctx.index != null && ctx.total != null) parts.push(s.of(ctx.index, ctx.total));
  return parts.join(', ');
}

export function defaultDescribeEdge(edge, ctx = {}) {
  const s = ctx.strings ?? EN;
  const other = ctx.anchor ? nameOf(ctx.anchor) : null;
  const kin = kinOf(edge), read = kin ? null : (ctx.tieOf ?? tieOf)(edge);
  const tie = read === 'holds' && edge.label && edge.share == null && !/\d/.test(edge.label) ? null : read;      // "shares a root" is no share
  const extra = [];
  if (edge.provenance && !(edge.provenance === 'recorded' && (kin || tie))) extra.push(edge.provenance);
  if (edge.certainty === 'uncertain') extra.push(s.uncertain ?? 'uncertain');
  if (edge.status && edge.status !== 'open') extra.push(edge.status);
  const tail = extra.length ? ` (${extra.join(', ')})` : '';
  // Kinship and ownership read differently from each end; say it from this node's side.
  if (other != null && ctx.node) {
    const first = edge.from === ctx.node.id, own = String(edge.label ?? '').trim();
    /** The sentence, and the page's own words for the link where they say more ("wed 1900"). */
    const say = (t) => (own && !t.toLowerCase().includes(own.toLowerCase()) ? `${t} (${[own, ...extra].join(', ')})` : t + tail);
    if (kin) return say((kin === 'partner' ? s.partnerOf : (kin === 'parent') === first ? s.parentOf : s.childOf)(other));
    if (tie === 'holds') return (first ? s.holds : s.heldBy)(shareText([edge]).text, other) + tail;
    if (tie === 'charge') return (first ? s.chargeOn(edge.label, other) : `${edge.label ?? s.chargeOn('', '').trim()}, ${other}`) + tail;
    if (tie === 'heir') return say((first ? s.heirOf : s.hasHeir)(other));
  }
  const label = String(edge.label ?? '').trim() || null, rel = label ?? edge.family ?? edge.type, words = label ?? String(rel).replace(/[-_]/g, ' ');
  if (rel == null) return (s.related ?? EN.related)(other) + tail;
  // A whole sentence names both already. "short for Radovan" does not on Radovan's button: Rado is only a part of that name.
  const mine = ctx.node && nameOf(ctx.node);
  if (label && other && mine && label.includes(mine) && (mine !== other && mine.includes(other) ? label.split(mine).join(' ') : label).includes(other)) return label + tail;
  // A label or a type is read from → to. Said from the other end it would turn round: "Rade short for Radovan", not "Radovan, short for Rade".
  if (other && edge.directed !== false && rel !== edge.family && edge.to === ctx.node?.id && edge.from !== edge.to) return `${other} ${words} ${nameOf(ctx.node)}${tail}`;
  return (other ? `${words} ${other}` : words) + tail;
}

export class A11yMirror {
  /**
   * @param {HTMLElement} container
   * @param {object} host  callbacks: getScene(), neighbours(id), recentre(id),
   *   back(), activateEdge(edge), activateChip(node, chip), setFocus(id|null),
   *   setFocusedEdge(id|null), setFocusedChip(nodeId, chipId|null)
   *   Optional: zoom(dir), fit(); for spatial layouts neighbourToward(id, key) and reasonOf(id) → {edge, edges, anchor}
   * @param {{label?:string, describeNode?:Function, describeEdge?:Function, drawerId?:string, strings?:object}} opts
   */
  constructor(container, host, opts = {}) {
    this.host = host;
    this.opts = opts;
    this.s = opts.strings ?? EN;
    this.root = document.createElement('div');
    this.root.className = 'mg-a11y';
    this.root.setAttribute('role', 'application');
    const what = this.s.graph ?? EN.graph;
    this.root.setAttribute('aria-roledescription', opts.roleDescription ?? what.toLowerCase());
    this.root.setAttribute('aria-label', opts.label ?? what);
    this.root.style.cssText = HIDDEN;
    this.list = document.createElement('ul');
    this.list.setAttribute('role', 'list');
    this.root.appendChild(this.list);
    this.live = document.createElement('div');
    this.live.setAttribute('role', 'status');
    this.live.setAttribute('aria-live', 'polite');
    this.live.setAttribute('aria-atomic', 'true');
    this.live.style.cssText = HIDDEN;
    container.appendChild(this.root);
    container.appendChild(this.live);

    this.items = new Map();      // id → {li, btn}
    this.focusId = null;
    this.anchorId = null;
    this.anchorStack = [];
    this._liveTimer = null;

    this._onKey = (e) => this._key(e);
    this._onFocusIn = (e) => this._focusIn(e);
    this._onClick = (e) => this._press(e.target);
    this._onKeyUp = (e) => { if (e.key === ' ') e.preventDefault(); };      // or some browsers click as well
    this._onFocusOut = (e) => {
      if (this.root.contains(e.relatedTarget)) return;
      this.host.setFocusedEdge(null); this.host.setFocusedChip(null, null); this.host.setFocus(null);
    };
    this.root.addEventListener('keydown', this._onKey);
    this.root.addEventListener('keyup', this._onKeyUp);
    this.root.addEventListener('click', this._onClick);
    this.root.addEventListener('focusin', this._onFocusIn);
    this.root.addEventListener('focusout', this._onFocusOut);
  }

  /** The element with the focus, also when the graph is inside a web component. */
  get _active() { return this.root.getRootNode?.().activeElement ?? (typeof document !== 'undefined' ? document.activeElement : null); }
  get hasFocus() { return !!this._active && this.root.contains(this._active); }

  _describeNode(node, ctx) {
    const fn = this.opts.describeNode ?? defaultDescribeNode;
    return fn(node, { ...ctx, node, tieOf: this.host.tieOf, strings: this.s, ofLabel: node.type === 'stub' && node.of != null ? this.host.labelOf?.(node.of) : undefined,
      familyLabel: node.type === 'stub' ? this.host.familyLabel?.(node.family) : undefined, describeEdge: this.opts.describeEdge ?? defaultDescribeEdge });
  }
  _describeEdge(edge, ctx) {
    return (this.opts.describeEdge ?? defaultDescribeEdge)(edge, { ...ctx, tieOf: this.host.tieOf, strings: this.s });
  }

  /** Bring the mirror up to date with the scene; writes only what changed. `recentring`: recentred() follows. */
  sync(recentring = false) {
    const { nodes, centerId } = this.host.getScene();
    const hadFocus = this.hasFocus;
    const keep = new Set(), byId = new Map(nodes.map(n => [n.id, n]));
    for (const n of nodes) {
      keep.add(n.id);
      let it = this.items.get(n.id);
      if (!it) {
        const li = document.createElement('li');
        li.dataset.id = n.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mg-node';
        btn.dataset.id = n.id;
        btn.tabIndex = -1;
        li.appendChild(btn);
        it = { li, btn };
        this.items.set(n.id, it);
        this.list.appendChild(li);     // existing items are never moved: moving blurs focus
      }
      const isCenter = n.id === centerId, reason = this.host.reasonOf?.(n.id), text = this._describeNode(n, { ...reason, isCenter });
      // The word for its language is no name: "Otto, German" next to somebody called German.
      if (it.text !== text) this._write(it.btn, it.text = text, [n, ...(reason?.anchor ? [reason.anchor] : [...languagesOf(n, this.s).map((label) => ({ label })), byId.get(centerId)]), byId.get(n.of)]);
      if (it.isCenter !== isCenter) {
        it.isCenter = isCenter;
        if (isCenter) it.btn.setAttribute('aria-current', 'true'); else it.btn.removeAttribute('aria-current');
      }
    }
    for (const [id, it] of this.items) {
      if (!keep.has(id)) { it.li.remove(); this.items.delete(id); }
    }
    if (!this.focusId || !this.items.has(this.focusId)) {
      this.focusId = centerId && this.items.has(centerId) ? centerId : (nodes[0]?.id ?? null);
      this.anchorId = this.focusId;
      this.anchorStack = [];
    }
    if (this.anchorId && !this.items.has(this.anchorId)) { this.anchorId = centerId; this.anchorStack = []; }
    const active = this._active;
    const onDetail = hadFocus && active && active.classList?.contains('mg-detail') ? active.dataset : null;
    if (!recentring) { this._roving(); this._details(); }
    if (hadFocus && !this.hasFocus && this.focusId) {
      // re-rendering the details removed the focused edge/chip button: restore it
      let target = null;
      if (onDetail?.edgeId) target = this.root.querySelector(`button.mg-edge[data-edge-id="${cssEscape(onDetail.edgeId)}"]`);
      else if (onDetail?.chipId) target = this.root.querySelector(`button.mg-chip[data-chip-id="${cssEscape(onDetail.chipId)}"]`);
      (target ?? this.items.get(this.focusId).btn).focus({ preventScroll: true });
    }
  }

  /** The centre changed: anchor and focus follow it. */
  recentred(centerId, hadFocus = this.hasFocus) {
    this.anchorStack = [];
    this.anchorId = centerId;
    this.focusId = this.items.has(centerId) ? centerId : this.focusId;
    this._roving();
    this._details();
    if (hadFocus && this.focusId) this.items.get(this.focusId).btn.focus({ preventScroll: true });
    const { nodes } = this.host.getScene();
    const c = nodes.find(n => n.id === centerId);
    if (c) {
      const total = this.host.neighbours(centerId).filter(x => x.edge).length;
      this.announce([this._describeNode(c, { isCenter: true }), this.s.linked(total)].filter(Boolean).join(', '), [c]);
    }
  }

  focusNode(id, { announce = true, move = true, from = null } = {}) {
    if (!this.items.has(id)) return false;
    this.focusId = id;
    this._roving();
    this._details();
    if (move) this.items.get(id).btn.focus({ preventScroll: true });
    this.host.setFocus(id);
    if (announce) this.announce(this._contextText(id, from), this._pair(id, from));
    return true;
  }

  focusEdge(edgeId) {
    const b = this.root.querySelector(`button.mg-edge[data-edge-id="${cssEscape(edgeId)}"]`);
    if (b) { b.focus({ preventScroll: true }); return true; }
    return false;
  }

  /**
   * What a node is, and how it relates to `from` (default: the anchor). In a tree or an ownership view
   * a card that is not linked to that one says why it is there: whose child it is, what it holds.
   */
  _contextText(id, from = null) {
    const { nodes, centerId } = this.host.getScene();
    const node = nodes.find(n => n.id === id);
    if (!node) return '';
    if (from != null) {
      const links = (this.host.edgesOf?.(id) ?? []).filter(x => x.id === from), link = links[0];
      if (link) return this._describeNode(node, { edge: link.edge, edges: links.map(x => x.edge), anchor: nodes.find(n => n.id === from), isCenter: id === centerId });
    } else if (this.anchorId && this.anchorId !== id) {
      const nbs = this.host.neighbours(this.anchorId);
      const i = nbs.findIndex(x => x.id === id);
      const anchor = nodes.find(n => n.id === this.anchorId);
      if (i >= 0) return this._describeNode(node, { ...(nbs[i].edge && { edge: nbs[i].edge, edges: nbs[i].edges, anchor }), index: i + 1, total: nbs.length, isCenter: id === centerId });
    }
    return this._describeNode(node, { ...this.host.reasonOf?.(id), isCenter: id === centerId });
  }

  _roving() {
    for (const [id, it] of this.items) {
      const tab = id === this.focusId ? 0 : -1;
      if (it.tab !== tab) it.btn.tabIndex = it.tab = tab;
    }
  }

  _details() {
    for (const el of this.root.querySelectorAll('.mg-detail')) el.remove();
    if (!this.focusId) return;
    const it = this.items.get(this.focusId);
    const byId = new Map(this.host.getScene().nodes.map(n => [n.id, n])), node = byId.get(this.focusId);
    if (!it || !node) return;
    const drawer = this.opts.drawerId;
    for (const { id: otherId, edge } of (this.host.edgesOf ?? this.host.neighbours)(this.focusId)) {
      const other = byId.get(otherId);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mg-detail mg-edge';
      b.dataset.edgeId = edge.id;
      this._write(b, `${this.s.link}: ${node.label} – ${other?.label ?? otherId}: `, [node, other], this._describeEdge(edge, { anchor: other, node }) ?? '', [other, node]);
      if (drawer) { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-controls', drawer); }
      it.li.appendChild(b);
    }
    for (const chip of this.host.chipsOf(node)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mg-detail mg-chip';
      b.dataset.chipId = chip.id;
      const st = chip.status && chip.status !== 'open' ? ` (${chip.status})` : '';
      this._write(b, chip.overflow ? this.s.spellings(chip.count) : `${this.s.spelling}: ${chip.label}${st}`, [{ lang: node.lang, ...chip }]);
      if (drawer) { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-controls', drawer); }
      it.li.appendChild(b);
    }
  }

  _focusIn(e) {
    const t = e.target;
    if (t.classList.contains('mg-node')) {
      const id = t.dataset.id;
      if (id !== this.focusId) { this.focusId = id; this._roving(); this._details(); t.focus({ preventScroll: true }); }
      this.host.setFocus(id);
      this.host.setFocusedEdge(null);
      this.host.setFocusedChip(null, null);
    } else if (t.classList.contains('mg-edge')) {
      this.host.setFocusedEdge(t.dataset.edgeId);
      this.host.setFocusedChip(null, null);
    } else if (t.classList.contains('mg-chip')) {
      this.host.setFocusedEdge(null);
      this.host.setFocusedChip(this.focusId, t.dataset.chipId);
    }
  }

  /** Enter, Space, or a click made by a screen reader, on one of the buttons. */
  _press(b) {
    if (b.classList.contains('mg-edge')) this.host.activateEdge(b.dataset.edgeId);
    else if (b.classList.contains('mg-chip')) this.host.activateChip(this.focusId, b.dataset.chipId);
    else if (b.classList.contains('mg-node')) this.host.recentre(b.dataset.id);
  }

  _key(e) {
    const t = e.target;
    const isNode = t.classList?.contains('mg-node');
    const isEdge = t.classList?.contains('mg-edge');
    const isChip = t.classList?.contains('mg-chip');
    if (!isNode && !isEdge && !isChip) return;
    const k = e.key;
    if (!e.ctrlKey && !e.metaKey && !e.altKey && this.host.zoom) {
      const dir = k === '+' || k === '=' ? 1 : k === '-' || k === '_' ? -1 : 0;
      if (dir) { e.preventDefault(); this.host.zoom(dir); return; }
      if (k === '0') { e.preventDefault(); this.host.fit(); return; }
    }
    if (isEdge || isChip) {
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        this._press(t);
      } else if (k === 'Escape') {
        e.preventDefault();
        this.focusNode(this.focusId, { announce: false });
      }
      return;
    }
    const id = t.dataset.id;
    const { centerId } = this.host.getScene();
    if (k.startsWith('Arrow') && this.host.neighbourToward) {
      const next = this.host.neighbourToward(id, k);
      if (next !== undefined) {                     // undefined: not a spatial layout
        e.preventDefault();
        if (next != null) { this.anchorId = id; this.anchorStack = []; this.focusNode(next, { from: id }); }
        return;
      }
    }
    const step = (dir) => {
      if (!this.anchorId) this.anchorId = centerId;
      let nbs = this.host.neighbours(this.anchorId);
      if (!nbs.length) return;
      let i = nbs.findIndex(x => x.id === id);
      i = i < 0 ? (dir > 0 ? 0 : nbs.length - 1) : (i + dir + nbs.length) % nbs.length;
      this.focusNode(nbs[i].id);
    };
    switch (k) {
      case 'ArrowRight': e.preventDefault(); step(1); break;
      case 'ArrowLeft':  e.preventDefault(); step(-1); break;
      case 'ArrowDown': {
        e.preventDefault();
        if (id === this.anchorId) { step(1); break; }
        const nbs = this.host.neighbours(id).filter(x => x.id !== this.anchorId);
        if (!nbs.length) { this.announce(`${this._contextText(id)}; ${this.s.noFurther}`, this._pair(id)); break; }
        this.anchorStack.push(this.anchorId);
        this.anchorId = id;
        this.focusNode(nbs[0].id);
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        if (id === this.anchorId && this.anchorStack.length) {
          const prev = this.anchorStack.pop();
          const up = this.anchorId;
          this.anchorId = prev;
          this.focusNode(up);
        } else if (this.anchorId && id !== this.anchorId) {
          this.focusNode(this.anchorId);
        }
        break;
      }
      case 'Home':
        e.preventDefault();
        this.anchorStack = []; this.anchorId = centerId;
        this.focusNode(centerId);
        break;
      case 'Enter': case ' ':
        e.preventDefault();
        this._press(t);
        break;
      case 'Escape':
        e.preventDefault();
        this.host.back();
        break;
      default: break;
    }
  }

  /** Take back what was announced. */
  silence() { clearTimeout(this._liveTimer); this.live.textContent = ''; }

  /** Say a text; the names in it that belong to `nodes` are said in their own language. */
  announce(text, nodes = []) {
    if (!text) return;
    clearTimeout(this._liveTimer);
    this.live.textContent = '';
    this._liveTimer = setTimeout(() => this._write(this.live, text, nodes), 30);
  }

  /** A text in an element, each name in it marked with its language; `then` goes on with a sentence that may name them the other way round. */
  _write(el, text, nodes, then = '', others = nodes) {
    const parts = [...namesIn(text, nodes), ...namesIn(then, others)];
    el.textContent = '';
    if (!parts.some(p => p.lang)) { el.textContent = `${text ?? ''}${then}`; return; }
    const all = document.createElement('span');       // put in at once, so that it is announced in one go
    for (const p of parts) {
      const span = document.createElement('span');
      if (p.lang) span.lang = p.lang;
      span.textContent = p.t ?? p;
      all.appendChild(span);
    }
    el.appendChild(all);
  }

  /** Whom a text about the node with this id may name: it, the one the reader comes from, the one that is the reason for it, and whose branch it opens. */
  _pair(id, from = null) {
    const { nodes } = this.host.getScene(), of = (x) => nodes.find(n => n.id === x), node = of(id);
    return [...new Set([node, of(from ?? this.anchorId), this.host.reasonOf?.(id)?.anchor, node?.of == null ? null : of(node.of)])];
  }

  destroy() {
    clearTimeout(this._liveTimer);
    this.root.removeEventListener('keydown', this._onKey);
    this.root.removeEventListener('keyup', this._onKeyUp);
    this.root.removeEventListener('click', this._onClick);
    this.root.removeEventListener('focusin', this._onFocusIn);
    this.root.removeEventListener('focusout', this._onFocusOut);
    this.root.remove();
    this.live.remove();
  }
}

function cssEscape(s) {
  if (typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(s);
  return String(s).replace(/["\\]/g, '\\$&');
}
