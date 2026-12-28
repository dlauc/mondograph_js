// Type declarations for mondograph 0.4.0 (hand-written; keep in step with src/).

// ── Data schemas ────────────────────────────────────────────────────────────

export type Provenance = 'recorded' | 'modelled' | 'modeled' | 'community' | 'unknown';
export type LinkStatus = 'open' | 'disputed' | 'suppressed' | 'excluded';
export type Certainty = 'firm' | 'some' | 'uncertain';

/** A pill drawn around a node (e.g. an F1 same-name spelling). */
export interface GraphChip {
  id: string;
  label: string;
  /** Language of the label, where it is not that of its node. */
  lang?: string | string[];
  /** The assertion the chip stands for; passed back untouched in onChipSelect. */
  assertionId?: string;
  /** 'disputed' draws struck through; 'suppressed' / 'excluded' hide unless showSuppressed. */
  status?: LinkStatus;
  [key: string]: unknown;
}

/** The synthetic chip that stands for chips past `maxChips`. */
export interface OverflowChip {
  id: '+more';
  label: string;          // "+k"
  overflow: true;
  count: number;
  hidden: GraphChip[];
}

export interface GraphNode {
  id: string;
  /** Display text (falls back to `form`, then `id`). */
  label?: string;
  form?: string;
  /** Drawing style: 'given' | 'surname' | 'text' | 'form' | 'etymon' | 'flag' | 'image' |
   *  'concept' | 'referent' | 'element' | 'attestation' | 'stub' (anything else draws as text).
   *  On cards it picks the icon and colour: 'parcel' | 'person' | 'company' | 'bank' |
   *  'institution' | 'municipality' | 'state' | 'building' | 'unit' ... */
  type?: string;
  /** Code of the language ('hr', 'hrv', 'sr-Latn'), or several, the main one first. A card says it in
   *  words, in the language of `locale`: "Croatian +2". For an old language the browser may have no word;
   *  then the code stays, unless `strings.language` has one. In the mirror and the tooltip the name carries
   *  it as `lang`, so that a screen reader can say the name properly. */
  lang?: string | string[];
  /** What a card, the mirror and the tooltip say instead of the languages, e.g. "West African". */
  langLabel?: string;
  /** The name in Latin letters, on a line of its own under it: "Hiroshi" under 寛. On the cards of
   *  `family` and `ownership` it is in the tooltip. */
  reading?: string;
  /** 'M' | 'F' | 'U' (or a word starting with one of them) tints the ring; on a
   *  person card it also picks the shape of the sign: square, circle, hollow circle. */
  gender?: string;
  sex?: string;
  /** Person cards: years or dates; the first 3-4 digit number counts as the year. */
  birth?: string | number;
  death?: string | number;
  /** Person cards: shown instead of birth and death, e.g. "about 1800". */
  years?: string;
  /** Cards: second line (a place and an area, "died", an occupation). */
  sub?: string;
  /** Cards: third line, where there is room. */
  note?: string;
  /** Family tree: place among brothers and sisters, where years of birth do not say. */
  order?: number;
  /** 0..1, scales the disc and label. Default 0.5. */
  popularity?: number;
  /** Label/collapse priority (falls back to popularity). */
  importance?: number;
  ipa?: string;
  /** sectors: the sector this node belongs to (overrides edge-derived family). */
  family?: string;
  /** sectors: ring 1..maxRing (overrides hop distance). */
  ring?: number;
  /** similarity: 0..1, nearer the centre when higher. */
  score?: number;
  /** rings: a year; old forms are pushed outward. */
  period?: number;
  chips?: GraphChip[];
  flags?: string[];
  countries?: string[];
  countriesData?: Record<string, { bearers?: number }>;
  imageUrl?: string;
  iso2?: string;
  [key: string]: unknown;
}

/**
 * A "+N" in a family tree or an ownership view: opens and closes a branch in
 * place. 'recentre' leads to the person whose relatives it counts; 'also' is a
 * second listing of a card that stands elsewhere (`of`).
 */
export interface BranchToggle extends GraphNode {
  type: 'stub';
  toggle: 'family' | 'parents' | 'siblings' | 'partners' | 'recentre' | 'holdings' | 'also';
  /** The node the branch belongs to. */
  of: string;
  open: boolean;
  count: number;
  members: string[];
  label: string;           // "+N", or "−" when open
}

/** Stand-in for collapsed nodes of a sector (sectors layout, past maxPerSector) or for further owners (ownership). */
export interface StubNode extends GraphNode {
  id: `more:${string}`;
  type: 'stub';
  family: string;
  count: number;
  /** ids of the collapsed nodes. */
  members: string[];
  label: string;           // "+N"
  ring: number;
}

export interface GraphEdge {
  /** Stable id. Defaults to `assertionId`, else `${from}|${type ?? family ?? ''}|${to}` (duplicates get `#n`). */
  id?: string;
  from: string;
  to: string;
  /** gdict-style aliases are accepted on input: src / dst / predicate. */
  src?: string;
  dst?: string;
  predicate?: string;
  /** Style key (theme.edgeTypes). Trees read 'parent' (from = the parent), 'child' (from = the
   *  child) and 'spouse' / 'partner'; ownership views 'owns', 'charge' / 'lien' / 'mortgage' and 'heir'. */
  type?: string;
  /** Display family (theme.edgeFamilies / --mg-edge-<family>): colour and sector. */
  family?: string;
  /** recorded: solid · modelled: dashed · community: solid + mark · unknown: dotted. */
  provenance?: Provenance;
  /** disputed: strike mark · suppressed/excluded: hidden unless showSuppressed. */
  status?: LinkStatus;
  /** 'uncertain' draws a "?" glyph at the midpoint. */
  certainty?: Certainty;
  /** true draws an arrow from → to (layered: from is the upper layer). */
  directed?: boolean;
  /** Shown on hover / selection / keyboard focus; on ownership cards the share or the charge, as recorded. */
  label?: string;
  /** Ownership: size of the share, 0..1. Without it a label that is a plain fraction ("1/4") is
   *  read; anything else is shown as it is, without a percentage or a bar. */
  share?: number;
  /** Family tree: year or date of a marriage; orders several marriages. */
  year?: string | number;
  date?: string;
  order?: number;
  assertionId?: string;
  /** similarity layout: score of the edge to the centre. */
  score?: number;
  weight?: number;
  [key: string]: unknown;
}

/** Shown as an area behind its members. Nodes that are not members stay outside it: in a bay or a clearing, or between two areas. */
export interface GraphGroup {
  id: string;
  members: string[];
  label?: string;
  /** Colour of the area (default theme.hullColor / --mg-hull). */
  color?: string;
  /** Space round the members, px (default 12). */
  padding?: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  groups?: GraphGroup[];
}

/** Normalised edge as the library hands it back (id/from/to always set). */
export type ResolvedEdge = GraphEdge & { id: string; from: string; to: string };

// ── Layouts ────────────────────────────────────────────────────────────────

export interface LayoutContext {
  W: number;
  H: number;
  centerId: string | null;
  [key: string]: unknown;
}

export type Positions = Map<string, { x: number; y: number }>;

/** For every built-in layout, through `layoutOptions`. */
export interface ArrangeOptions {
  /**
   * false leaves nodes exactly where a radial or layered layout puts them, even if names overlap.
   * Otherwise they are moved apart; more than 150 of them are placed one by one from the middle outwards.
   */
  declutter?: boolean;
  /** Radial layouts: turn the rings into ellipses. Default: the window's shape, up to 2 : 1. */
  stretch?: { x: number; y: number };
}

export type LayoutFn = (graph: { nodes: GraphNode[]; edges: ResolvedEdge[]; groups?: GraphGroup[] }, opts: LayoutContext) => Positions;

export interface SectorsOptions {
  /** Families in angular order (clockwise from 12 o'clock); others follow by first appearance. */
  sectorOrder?: string[];
  /** Nodes per sector before the rest collapse into a stub. Default: no limit. */
  maxPerSector?: number;
  /** Minimum arc length between neighbours on a ring before they stagger radially (px). Default 64. */
  minLabelGap?: number;
  /** Gap between sectors (radians). Default 0.08. */
  sectorGap?: number;
  /** Minimum sector width (radians). Default π/18. */
  minSectorAngle?: number;
  startAngle?: number;
  /** Rings used (hop distance is capped here). Default 3. */
  maxRing?: number;
  /** Radial rows a crowded ring may use. Default 3. */
  maxRows?: number;
  rowStep?: number;
  margin?: number;
  familyOf?: (node: GraphNode) => string | null | undefined;
  ringRadius?: (ring: number, R: number, maxRingUsed: number) => number;
  /** Names of the sectors, written next to them: in one line, or two short ones where the window is under 560 px wide. */
  sectorLabels?: Record<string, string> | ((family: string) => string | null | undefined);
}
export interface SectorsResult extends Positions {
  stubs: StubNode[];
  collapsed: Map<string, string>;
  family: Map<string, string>;
  sectors: Array<{ family: string; start: number; end: number; count: number; collapsed: number }>;
}

export interface LayeredOptions {
  /** Which edges constrain layering. Default: edge.directed === true. */
  isDirected?: (edge: ResolvedEdge) => boolean;
  sweeps?: number;
  layerGap?: number;
  nodeGap?: number;
  margin?: number;
  direction?: 'TB' | 'LR';
  /** Optional async layout (e.g. lazily imported elkjs). Its positions replace the built-in ones when it resolves. */
  layoutAdapter?: (graph: { nodes: GraphNode[]; edges: ResolvedEdge[] }, opts: LayoutContext) => Promise<Positions | Record<string, { x: number; y: number }>>;
}
export interface LayeredResult extends Positions {
  layers: Map<string, number>;
  /** Directed edges that closed a cycle; drawn without arrows. */
  backEdges: Set<string>;
}

/** Up to 150 nodes stand in one turn, best score first; more of them are spread all the way round at every distance. */
export interface SimilarityOptions {
  scoreOf?: (node: GraphNode) => number | null | undefined;
  /** Radius of score 1. Default max(56, 0.18 R). */
  minRadius?: number;
  margin?: number;
  startAngle?: number;
}
export interface SimilarityResult extends Positions {
  radius: Map<string, number>;
  score: Map<string, number>;
}

export interface FamilyOptions {
  /** Generations of ancestors shown at the start (Infinity: all). Default 4 (2 under 560 px width); fewer when that is more than maxPeople. */
  up?: number;
  /** Generations of descendants. Default 3 (2 under 560 px width). */
  down?: number;
  /** Show the brothers and sisters of the main person. Default true. */
  siblings?: boolean;
  /** Most people drawn at once. Default 80. */
  maxPeople?: number;
  /** 'full' 208 × 64, 'compact' 148 × 58, 'tall' 86 × 84. Default 'auto': the largest that fits. */
  cardSize?: 'auto' | 'full' | 'compact' | 'tall';
  /** Overrides of the card size's measures, px. */
  spacing?: { w?: number; h?: number; gap?: number; couple?: number; branch?: number; row?: number };
  /** Reads your own link types. Default: the exported `kinOf`. */
  kinOf?: (edge: ResolvedEdge) => 'parent' | 'child' | 'partner' | null;
}
export interface CardInfo {
  variant: string;
  role: string;
  w: number;
  h: number;
  main?: boolean;
  /** Ownership views: the links this card stands for (several when an owner is entered twice), and what they say. */
  links?: ResolvedEdge[];
  tie?: 'holds' | 'charge' | 'heir' | 'link';
  /** Id of the first of `links`. */
  edge?: string;
}
export interface FamilyResult extends Positions {
  cards: Map<string, CardInfo>;
  stubs: BranchToggle[];
  /** Who is not drawn → the toggle that leads to them (null: not related to the main person). */
  collapsed: Map<string, string | null>;
  /** 0 = the main person's generation, negative = ancestors. */
  generation: Map<string, number>;
  variant: 'full' | 'compact' | 'tall';
}

export interface OwnershipOptions {
  /** Default 'auto': owners left and right of the parcel, or below it in a narrow window. */
  form?: 'auto' | 'columns' | 'stack';
  /** What else the owners hold: true shows it, false folds it. Default 'auto': shown where it fits. */
  holdings?: 'auto' | boolean;
  /**
   * Draw links of type 'heir' and the people they lead to. Default false, in every
   * layout: heirs who hold or lend nothing themselves, and whoever is only known
   * through them, are then left out of the picture, the counts, the screen-reader
   * text, getScene() and exports, and cannot be the centre. They are still in the
   * data you pass in.
   */
  showHeirs?: boolean;
  /** Owners shown before the rest go behind a "+N", largest share first. Default 12. */
  maxOwners?: number;
  /**
   * Reads your own link types. Default: the exported `tieOf`. `from` is the owner, the lender or the heir.
   * It stays in force when the layout changes. If the graph starts in another layout and your heir links
   * have a type of their own, give it there too, or they are shown as ordinary links.
   */
  tieOf?: (edge: ResolvedEdge) => 'holds' | 'charge' | 'heir' | null;
}
export interface OwnershipResult extends Positions {
  cards: Map<string, CardInfo>;
  stubs: Array<BranchToggle | StubNode>;
  collapsed: Map<string, string | null>;
  /** Links between shown cards that lie outside the structure; drawn while one of their ends is in hand. */
  quiet: Set<string>;
  /** Links left out altogether (possible heirs, unless showHeirs). */
  omit: Set<string>;
  variant: 'columns' | 'stack';
}

export function family(graph: Parameters<LayoutFn>[0], opts: LayoutContext & FamilyOptions): FamilyResult;
export function ownership(graph: Parameters<LayoutFn>[0], opts: LayoutContext & OwnershipOptions): OwnershipResult;
export function rings(graph: Parameters<LayoutFn>[0], opts: LayoutContext): Positions;
export function sectors(graph: Parameters<LayoutFn>[0], opts: LayoutContext & SectorsOptions): SectorsResult;
export function layered(graph: Parameters<LayoutFn>[0], opts: LayoutContext & LayeredOptions): LayeredResult;
export function similarity(graph: Parameters<LayoutFn>[0], opts: LayoutContext & SimilarityOptions): SimilarityResult;
export function placeAround(anchor: { x: number; y: number }, center: { x: number; y: number }, ids: string[],
  opts?: { radius?: number; spacing?: number; spread?: number }): Positions;
export const layouts: Record<LayoutName | string, LayoutFn>;
export function registerLayout(name: string, fn: LayoutFn): void;

export type LayoutName = 'rings' | 'sectors' | 'layered' | 'similarity' | 'family' | 'ownership';
export type LayoutOptions = ArrangeOptions & SectorsOptions & LayeredOptions & SimilarityOptions & FamilyOptions & OwnershipOptions & Record<string, unknown>;

// ── Options & callbacks ──────────────────────────────────────────────────────

export interface DescribeContext {
  isCenter?: boolean;
  /** The edge from the anchor (the node whose neighbours are being walked) to this node. */
  edge?: ResolvedEdge;
  /** All edges between the two, `edge` first. */
  edges?: ResolvedEdge[];
  anchor?: GraphNode;
  /** 1-based position among the anchor's neighbours, and their count. */
  index?: number;
  total?: number;
  /** The node being described, when `describeEdge` runs for it. */
  node?: GraphNode;
  /** The interface texts in use. */
  strings?: Strings;
  /** Toggles: name of the node the branch belongs to. */
  ofLabel?: string;
  /** "+N" of a sector: the sector's name, from `sectorLabels`. */
  familyLabel?: string;
  describeEdge?: (edge: ResolvedEdge, ctx: DescribeContext) => string;
}

export interface PerfOptions {
  /** Cap on devicePixelRatio. Default 2. */
  maxDpr?: number;
  /** Below this zoom only the centre keeps its label. Default 0.5. */
  labelMinScale?: number;
  /** Below this zoom cards show just the name, in large letters. Default 0.6. */
  cardMinScale?: number;
  /** Below this zoom chips are not drawn. Default 0.6. */
  chipMinScale?: number;
  /** Up to this many nodes a disc grows into a pill to fit its name. Default 400. */
  widenMaxNodes?: number;
  /** @deprecated Not used since 0.3.1. */
  hullQuantum?: number;
  /** Above this node count the resting float of the 0.2 themes is off. Default 80. */
  floatMaxNodes?: number;
  /** The float fades out after this long (ms); then nothing is drawn until something happens. Default 4000. */
  floatMs?: number;
  /** Draw a settled scene once to an offscreen layer and blit it while panning/hovering. Default true. */
  layerCache?: boolean;
  /**
   * Layer budget in multiples of the on-screen canvas area. Default 3, but no more than 16.8 million
   * pixels (what an iPhone or iPad allows) unless the window itself comes close to that. A scene that
   * needs more gets a layer that slides along, and a second canvas to do so.
   */
  layerMaxPixels?: number;
  /** Scenes that draw faster than this (ms) are not worth a layer. Default 2. */
  layerMinMs?: number;
  /**
   * While a scene larger than lodMinNodes animates: no areas behind groups, chips, sub-labels or edge marks,
   * dashes solid, and lines one device pixel wide if the device falls behind. Default true.
   */
  motionLOD?: boolean;
  lodMinNodes?: number;
}

/**
 * Interface texts; functions receive counts and names. See LOCALES.en for all of them. One more is
 * `language(code)`: the word for a language ('hrv' → "Croatian"). By default, and where yours returns
 * nothing, it is the browser's in `locale`, or its English one.
 */
export type Strings = Record<string, string | ((...args: any[]) => string)>;
/** The built-in languages: 'en' and 'hr'. */
export const LOCALES: Record<'en' | 'hr', Strings>;

export type ThemeName = 'names' | 'genealogy' | 'estate' | 'mondonomo' | 'editorialLight';
export type ColorScheme = 'light' | 'dark' | 'auto';

export interface ControlsOptions {
  /** Zoom in and zoom out. Default true. */
  zoom?: boolean;
  /** Everything in view; pressed again, the starting view, large enough to read. Default true. */
  fit?: boolean;
  /** Default true. */
  fullscreen?: boolean;
  /** Back through the centres. Default false. */
  back?: boolean;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

/** What a click or Enter on a node does. */
type NodeClick =
  | {
      /** Put the node in the middle. The default. */
      nodeClick?: 'center';
      /** Fired after every re-centre (and when the centre is clicked again) with the centre node. */
      onSelect?: (node: GraphNode) => void;
    }
  | {
      /** Mark the node and show its way to the centre; a double click, or Enter once more, puts it in the middle. */
      nodeClick: 'select';
      /** Fired for the selected node, after every re-centre with the centre node, and with null when a click on an empty spot cleared the selection. */
      onSelect?: (node: GraphNode | null) => void;
    };

export type MondoGraphOptions = GraphOptions & NodeClick;

export interface GraphOptions {
  container: string | HTMLElement;
  /** Optional fetcher: setCenter(id) awaits it and replaces the scene. Without it, use setData/addNeighbors. */
  getNeighbors?: (id: string) => Promise<GraphData>;
  /** Initial data (equivalent to calling setData(data, centerId)). */
  data?: GraphData;
  centerId?: string;

  layout?: LayoutName | LayoutFn;
  layoutOptions?: LayoutOptions;
  /** A preset, or an object of overrides (on top of `base`, a preset name; default the dark
   *  'mondonomo'). `--mg-*` CSS tokens override both. */
  theme?: ThemeName | (string & {}) | ({ base?: ThemeName } & Record<string, unknown>);
  /** Mode of the 'names', 'genealogy' and 'estate' themes; 'auto' follows the system. Default 'light'. */
  colorScheme?: ColorScheme;
  /** Read `--mg-*` custom properties from the container. Default true. */
  cssTokens?: boolean;

  /** Language of buttons, hints and screen-reader texts ('en', 'hr'), and the number format. Default 'en'. */
  locale?: string;
  /** Overrides of single texts, or another language altogether. */
  strings?: Partial<Strings>;

  /**
   * 'auto' (default): the built-in layouts start with everything in view, or, where that would
   * be too small to read, with the part around the centre; the view then follows the content
   * until the reader moves it. false: 1× at the canvas centre, as in 0.2.
   */
  fit?: 'auto' | boolean;
  /** The view buttons; false leaves them out. */
  controls?: boolean | ControlsOptions;
  /**
   * Who gets the wheel and one finger. 'auto' (default): the page where it can scroll, else the
   * graph; 'cooperative': always the page; 'greedy': always the graph. Ctrl/⌘ + wheel, a
   * trackpad pinch and two fingers always move the graph.
   */
  gestures?: 'auto' | 'cooperative' | 'greedy';
  /** Highlight the way from the node in hand to the centre. Default: in trees and ownership views. */
  trace?: boolean;

  /** Draw suppressed/excluded edges and chips (faint). Default false. */
  showSuppressed?: boolean;
  /** Which nodes draw their chips. Default 'all'. */
  chipsFor?: 'all' | 'focus' | 'none';
  /** Chips drawn per node before the "+k" overflow chip. Default 4. */
  maxChips?: number;
  /** 'auto' (default) moves a label that does not fit beside its disc; 'inside'
   *  keeps every label in its own disc, shrinking the font to 70% and then
   *  truncating with "…" (the full name stays in the tooltip and the mirror). */
  labels?: 'auto' | 'inside';
  /** Draw only the centre's edges, and those of the hovered / keyboard-focused
   *  node or the selected edge, at full strength; the rest at this alpha
   *  (true = 0.12), and those that run behind somebody else's card at 0.12 at
   *  most. Default false. */
  edgeFocus?: boolean | number;

  onCenterChange?: (id: string, info: { reason: 'click' | 'dblclick' | 'keyboard' | 'back' | 'toggle' | 'api' | 'data' | (string & {}); canGoBack: boolean }) => void;
  /** An edge was clicked / activated from the keyboard; null when a click on empty canvas cleared the selection. */
  onEdgeSelect?: (edge: ResolvedEdge | null) => void;
  /** A chip was clicked / activated (chip may be the OverflowChip). */
  onChipSelect?: (node: GraphNode, chip: GraphChip | OverflowChip) => void;
  /** A "+N more" stub was clicked. Default behaviour (when omitted): expandStub(stub.id, 20). */
  onStubSelect?: (stub: StubNode) => void;
  /** The reader opened (true) or closed a branch of a tree or an ownership view. */
  onToggle?: (toggle: BranchToggle, opened: boolean) => void;
  onFullscreenChange?: (on: boolean) => void;
  onError?: (err: unknown) => void;
  /** Per drawn frame (benchmarks). */
  onFrame?: (info: { drawMs: number; nodes: number; edges: number }) => void;

  /** Default: the name, and what is known about the node. On a card only what has no room on it brings up the tooltip. */
  renderTooltip?: (node: GraphNode) => string;
  renderEdgeTooltip?: (edge: ResolvedEdge) => string;
  renderChipTooltip?: (node: GraphNode, chip: GraphChip | OverflowChip) => string;

  /** Build the keyboard/screen-reader DOM mirror. Default true. */
  a11y?: boolean;
  ariaLabel?: string;
  ariaRoleDescription?: string;
  describeNode?: (node: GraphNode, ctx: DescribeContext) => string;
  describeEdge?: (edge: ResolvedEdge, ctx: DescribeContext) => string;
  /** id of the caller's drawer; edge/chip mirror buttons get aria-haspopup="dialog" aria-controls. */
  drawerId?: string;
  /** 'auto' follows prefers-reduced-motion (default); true/false forces it. */
  reducedMotion?: 'auto' | boolean;
  /** Placement of nodes added by addNeighbors. */
  addNeighborsPlacement?: { radius?: number; spacing?: number; spread?: number };
  perf?: PerfOptions;
}

export type Pick =
  | { kind: 'chip'; nodeId: string; chip: GraphChip | OverflowChip }
  | { kind: 'node'; id: string }
  | { kind: 'edge'; id: string }
  | null;

export type FilterFn = (item: GraphNode | ResolvedEdge, kind: 'node' | 'edge') => boolean;

// ── The graph ───────────────────────────────────────────────────────────────

export class MondoGraph {
  constructor(options: MondoGraphOptions);

  /** Re-centre (pushes history unless push:false). Fetches through getNeighbors when given. */
  setCenter(id: string, opts?: { push?: boolean; reason?: string }): Promise<void>;
  /** Replace the graph and centre on centerId (pushes history when the centre changes). */
  setData(data: GraphData, centerId?: string, opts?: { push?: boolean; reason?: string }): void;
  /** Merge nodes/edges/groups beside an anchor without re-centring. */
  addNeighbors(anchorId: string, data: Partial<GraphData>): void;
  setLayout(name: LayoutName | LayoutFn | (string & {}), opts?: LayoutOptions): void;
  /** Reveal `by` more nodes from a stub, or open a branch toggle. */
  expandStub(stubId: string, by?: number): boolean;
  /** Open or close a branch (`toggle` nodes in getScene()); its owner stays where they are on screen. */
  toggleBranch(toggleId: string): boolean;
  /** Fade non-matching nodes/edges in place (null clears). The centre never fades. */
  setFilter(fn: FilterFn | { node?: (n: GraphNode) => boolean; edge?: (e: ResolvedEdge) => boolean } | null): void;
  /** Emphasise node and/or edge ids (others dim); null clears. */
  highlight(ids: Iterable<string> | null): void;
  /** Mark a node and show its way to the centre (null clears). Does not fire onSelect. */
  selectNode(id: string | null): void;
  readonly selectedNode: GraphNode | null;
  /** Select an edge (null clears). Does not fire onEdgeSelect. */
  selectEdge(id: string | null): void;
  readonly selectedEdge: ResolvedEdge | null;
  /** Pop history and re-centre there; false when empty. */
  back(): boolean;
  readonly canGoBack: boolean;
  readonly history: string[];
  readonly centerId: string | null;
  setShowSuppressed(on: boolean): void;
  getScene(): { nodes: Array<GraphNode | StubNode | BranchToggle>; edges: ResolvedEdge[]; groups: GraphGroup[]; centerId: string | null };
  /** Where a node is (or is moving to), in layout coordinates; toScreen() turns them into pixels. */
  positionOf(id: string): { x: number; y: number } | null;
  toScreen(x: number, y: number): { x: number; y: number };
  /** How a node is connected to the centre over the links that are shown: from the node to the centre, or null. */
  wayToCenter(id: string): { nodes: GraphNode[]; edges: ResolvedEdge[] } | null;
  /** Hit-test a canvas-relative screen point. */
  pick(x: number, y: number): Pick;

  /** A preset, or overrides on top of the current theme. */
  setTheme(theme: ThemeName | (string & {}) | ({ base?: ThemeName } & Record<string, unknown>)): void;
  setColorScheme(mode: ColorScheme): void;
  /** The mode in use now. */
  readonly colorScheme: 'light' | 'dark';
  /** Re-read `--mg-*` tokens (call after they changed, for example with the page's dark mode). */
  refreshTheme(): void;
  readonly theme: Record<string, any>;
  /** Back to the starting view; `whole` shows everything, however small. */
  fitView(opts?: { whole?: boolean; animate?: boolean }): void;
  /** Back to the starting view (with `fit: false`: 1× at the canvas centre). */
  resetView(): void;
  /**
   * Move as little as needed so that a node, or several, is on screen, clear of the buttons and of what covers the graph's edges (px).
   * null: nothing covers it any more. The picture goes back to the starting view, with whatever has come since, or, if the reader
   * had moved it before, to their view, unless what was revealed, now or before that without an inset, would be cut or under the buttons
   * there. If they have moved it since, it stays. Pass {} for details that stand beside the graph.
   */
  reveal(id: string | string[] | null, inset?: { left?: number; top?: number; right?: number; bottom?: number }): void;
  panBy(dx: number, dy: number): void;
  zoomTo(scale: number, screenX?: number, screenY?: number, opts?: { animate?: boolean }): void;
  toggleFullscreen(): void;
  readonly isFullscreen: boolean;
  readonly view: { panX: number; panY: number; scale: number };

  toSVG(opts?: { fit?: boolean; margin?: number }): string;
  toPNG(scale?: number): Promise<Blob | string>;

  /** Move keyboard focus to a node's mirror button (default: the focused node / centre). */
  focus(id?: string): boolean;
  /** Move keyboard focus to an edge's mirror button (e.g. when the caller's drawer closes). */
  focusEdge(id: string): boolean;

  readonly renderer: unknown;
  destroy(): void;
}

/** @deprecated The package is now `mondograph`; kept for one version. */
export const ThinkGraph: typeof MondoGraph;
export type ThinkGraph = MondoGraph;
export default MondoGraph;

export const VERSION: string;

// ── Utilities (pure) ────────────────────────────────────────────────────────

export function resolveTheme(input?: string | Record<string, unknown> | null, scheme?: 'light' | 'dark'): Record<string, any>;
export function readThemeTokens(getVar: (name: string) => string, keys?: { families?: Iterable<string>; langs?: Iterable<string>; types?: Iterable<string> }): Record<string, any>;

/** 'parent' (from is the parent), 'child' (from is the child), 'partner', or null: from an edge's type or family. */
export function kinOf(edge: GraphEdge): 'parent' | 'child' | 'partner' | null;
/** 'holds', 'charge', 'heir' or null, from an edge's type or family. */
export function tieOf(edge: GraphEdge): 'holds' | 'charge' | 'heir' | null;
/** Size of a share, 0..1: `share`, else a label that is a plain fraction, else null. */
export function shareOf(edge: GraphEdge | null | undefined): number | null;
/** Who is related to whom, by id. Copes with loops, a third parent and unknown sex. */
export function kinship(graph: { nodes: GraphNode[]; edges: GraphEdge[] }, opts?: { kinOf?: FamilyOptions['kinOf']; showSuppressed?: boolean }): {
  byId: Map<string, GraphNode>;
  /** Every family link: a is the parent of b, or a and b are partners. */
  edges: Array<{ id: string | undefined; kind: 'parent' | 'partner'; a: string; b: string }>;
  sex(id: string): 'M' | 'F' | 'U';
  eldestFirst(ids: string[]): string[];
  /** Father first. */
  parentsOf(id: string): string[];
  /** One entry per marriage or other parent, in order, with the children. */
  families(id: string): Array<{ partner: string | null; kids: string[] }>;
  /** Full brothers and sisters. */
  siblings(id: string): string[];
  married(a: string, b: string): boolean;
};

/** A person in the shape used by the family-chart library (both its forms of `rels`). */
export interface FamilyChartPerson {
  id: string | number;
  data?: Record<string, any>;
  rels?: { parents?: Array<string | number>; father?: string | number; mother?: string | number; spouses?: Array<string | number>; children?: Array<string | number> };
}
/** family-chart data as a graph for the 'family' layout. `describe` adds or replaces node fields. */
export function fromFamilyChart(people: FamilyChartPerson[] | null | undefined, describe?: (person: FamilyChartPerson) => Partial<GraphNode>): GraphData;

export function hitTest(px: number, py: number, nodes: Array<{ id: string; x: number; y: number; hitRadius: number }>): string | null;
export function hitRadius(node: GraphNode | string, isCenter: boolean, isTouch: boolean): number;
export function visualRadius(node: GraphNode, isCenter: boolean): number;
export function pointSegmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number;
export interface EdgeGeometry { x1: number; y1: number; x2: number; y2: number; mx: number; my: number; ux: number; uy: number; edge: ResolvedEdge }
export function computeEdgeGeometry(edges: ResolvedEdge[], nodeState: Map<string, { x: number; y: number; visualRadius?: number }>, hasArrow?: (e: ResolvedEdge) => boolean): Map<string, EdgeGeometry>;
export function hitTestEdges(px: number, py: number, geometry: Map<string, { x1: number; y1: number; x2: number; y2: number }> | Array<{ id: string; x1: number; y1: number; x2: number; y2: number }>, tolerance?: number, accept?: (id: string) => boolean): string | null;
export function resolveEdgeStyle(edge: GraphEdge, theme: Record<string, any>, state?: { showSuppressed?: boolean; backEdges?: Set<string> }): {
  stroke: string; width: number; dash: number[]; arrow: boolean; animate: boolean; mark: 'community' | null;
  strike: boolean; uncertain: boolean; hidden: boolean; alpha: number;
};
export interface ChipBox { chip: GraphChip | OverflowChip; x: number; y: number; w: number; h: number }
export function layoutChips(chips: GraphChip[], x: number, y: number, r: number, opts: { max?: number; measure: (text: string) => number; showSuppressed?: boolean; rowWidth?: number; gap?: number; padX?: number }): ChipBox[];
export function hitTestChips(px: number, py: number, boxes: Array<ChipBox & { nodeId: string }>, pad?: number): { nodeId: string; chip: GraphChip | OverflowChip } | null;
export interface LabelItem { id: string; x: number; y: number; r: number; text: string; size: number; priority?: number; fixed?: boolean; insideY?: number; fitW?: number }
export interface LabelPlacement { text: string; dx: number; dy: number; inside: boolean; truncated: boolean; hidden: boolean; box: { x0: number; y0: number; x1: number; y1: number } | null; size?: number }
export function placeLabels(items: LabelItem[], opts: { measure: (text: string, size: number) => number; obstacles?: Array<{ x0: number; y0: number; x1: number; y1: number; owner?: string }>; pad?: number; insideOnly?: boolean; minScale?: number }): Map<string, LabelPlacement>;
export function truncateToWidth(text: string, maxW: number, measure: (s: string) => number): string;
export function convexHull(points: Array<[number, number]>): Array<[number, number]>;
export function hullPolygon(circles: Array<{ x: number; y: number; r: number }>, pad?: number, samples?: number): Array<[number, number]>;
export function sceneToSVG(scene: Record<string, any>): string;
export function defaultDescribeNode(node: GraphNode, ctx?: DescribeContext): string;
export function defaultDescribeEdge(edge: ResolvedEdge, ctx?: DescribeContext): string;
export function hashString(str: string): number;
export function jitter(id: string, amp: number): { dx: number; dy: number };

/** Preload flag assets for the given ISO-2 codes (parallel, local assets). */
export function preloadFlags(isoCodes: string[]): Promise<void>;
/** Point the flag store at a different asset base path (must end in '/'). */
export function configureFlagBase(path: string): void;
/** Clear the flag image cache. */
export function clearFlagCache(): void;
