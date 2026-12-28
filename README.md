# mondograph

A canvas library, without dependencies, for looking at relations around one
thing in the middle. It is made for three uses:

- **names**: how a name is related to others across languages
- **family trees**: couples, several marriages, branches that open in place
- **parcels and owners**: who holds a parcel and how much, what is charged on
  it, and what else the owners hold

It works from a small phone to a wide screen, with mouse, touch, keyboard and
screen reader, in light and dark.

```bash
npm run serve       # then open http://127.0.0.1:8017/examples/
```

It was called `thinkgraph` until 0.1. The old import path
(`mondograph/thinkgraph`, `dist/thinkgraph.esm.js`) and the `ThinkGraph` class
name still work.

## Install

```bash
npm i github:dlauc/mondograph_js#v0.4.0
```

`dist/` and `index.d.ts` are committed, so an install runs no build step.

```js
import { MondoGraph } from 'mondograph';            // ESM
const { MondoGraph } = require('mondograph');      // CommonJS (UMD build)
// <script src="dist/mondograph.umd.cjs"></script>  → window.MondoGraphLib
// a page without a bundler: import { MondoGraph } from './mondograph.min.js'
```

The container needs a height; the graph fills it and follows its size.

## Three starts

### Names

```js
const graph = new MondoGraph({
  container: '#graph',
  theme: 'names',
  colorScheme: 'auto',                               // light, dark, or the system's
  layout: 'sectors',
  layoutOptions: {
    sectorOrder: ['F2', 'F3', 'F4', 'F7', 'F5', 'F6', 'F8'],
    sectorLabels: { F2: 'In other languages', F3: 'Same origin' },
    maxPerSector: 12,
  },
  onEdgeSelect: (edge) => openDrawer(edge),          // edge.assertionId etc.
  onChipSelect: (node, chip) => openDrawer(chip),
  onCenterChange: (id, { reason }) => history.pushState({}, '', `/family/${id}`),
});
graph.setData({ nodes, edges, groups }, 'ivan');    // you fetch
// or let the graph ask: new MondoGraph({ getNeighbors: async (id) => fetchFamily(id), ... })
```

### Family tree

```js
const tree = new MondoGraph({
  container: '#tree',
  theme: 'genealogy',
  layout: 'family',
  data: {
    nodes: [
      { id: 'ante', label: 'Ante Zorić', gender: 'M', birth: 1868, death: 1941 },
      { id: 'jela', label: 'Jelena Božić', gender: 'F', birth: 1872, death: 1899 },
      { id: 'luka', label: 'Luka Zorić', gender: 'M', birth: 1894 },
    ],
    edges: [
      { from: 'ante', to: 'jela', type: 'spouse', year: 1892 },
      { from: 'ante', to: 'luka', type: 'parent' },  // from is the parent
      { from: 'jela', to: 'luka', type: 'parent' },
    ],
  },
  centerId: 'ante',
});
```

Data made for the family-chart library works as it is:

```js
import { MondoGraph, fromFamilyChart } from 'mondograph';
new MondoGraph({ container, theme: 'genealogy', layout: 'family', data: fromFamilyChart(people), centerId });
// other field names: fromFamilyChart(people, (p) => ({ label: p.data.fullName, birth: p.data.born }))
```

### Parcel and owners

```js
new MondoGraph({
  container: '#estate',
  theme: 'estate',
  locale: 'hr',
  layout: 'ownership',
  data: {
    nodes: [
      { id: 'p1', type: 'parcel', label: '1204/3', sub: 'Primjerovo · 1.840 m²' },
      { id: 'o1', type: 'person', label: 'Marija Horvatić' },
      { id: 'o2', type: 'company', label: 'Primjer Gradnja d.o.o.' },
      { id: 'b1', type: 'bank', label: 'Primjer Banka d.d.' },
    ],
    edges: [
      { from: 'o1', to: 'p1', type: 'owns', label: '3/4' },
      { from: 'o2', to: 'p1', type: 'owns', label: '1/4' },
      { from: 'b1', to: 'p1', type: 'mortgage', label: 'Hipoteka 85.000 €' },
    ],
  },
  centerId: 'p1',
});
```

Links start at whoever has the right: `from` is the owner, the lender or the
possible heir, `to` is the parcel (for an heir: the person). If your links have
types of their own, `layoutOptions.tieOf` says what each one is, and stays in
force when you change the layout:

```js
tieOf: (link) => ({ vlasnik: 'holds', hipoteka: 'charge', nasljednik: 'heir' })[link.type] ?? null
```

The share belongs on the link, not on the owner: the same owner holds
different shares of different parcels. A plain fraction also gets a bar and a
percentage. Anything else (`1/2 of 3/8`) is shown exactly as recorded, with no
size guessed; pass `share` (0 to 1) on the link when you know it. An owner
entered twice on one parcel gets one card that says both: `1/4 + 1/8`, 37.5%.

**Possible heirs** (links of type `heir`, or what your `tieOf` calls one) are a
lead, not a record. In every layout they stay out of the picture, the counts,
the screen-reader text, `getScene()` and the exports until you set
`layoutOptions: { showHeirs: true }`, and until then none of them can be put in
the middle. An heir who holds or lends something is on record and stays; being
married to an owner, or related to another heir, is not enough. Whoever is only
known through an heir, such as the heir's child, is left out as well. Data
without any holding, such as a family tree, keeps an heir who is also linked to
the person they may inherit from. All of them are still in the data you hand to
the page, so leave them out on the server if nobody may see them.

## Data

```ts
node  = { id, label?, type?, lang?, langLabel?, reading?, gender?,
          popularity?, importance?, ipa?, family?, ring?, score?,
          period?, chips?: Chip[],
          birth?, death?, years?, sub?, note?, order? }            // cards
edge  = { id?, from, to, family?, type?, provenance?, status?, certainty?,
          directed?, label?, assertionId?, score?, weight?,        // src/dst/predicate accepted too
          share?, year?, date?, order? }                           // ownership, marriages
chip  = { id, label, lang?, assertionId?, status? }
group = { id, members: string[], label?, color?, padding? }
```

`lang` is the code of a language (`hr`, `hrv`, `sr-Latn`), or a list of them,
the main one first. A name says it in words, in the language of `locale`:
"Croatian +2" on a card, all of them in the middle, in the tooltip and to a
screen reader. The words are the browser's, the English ones where it has none in
that language. For an old language it may have none at all, and then the code
stays. With
`strings: { language: (code) => (code === 'grc' ? 'Ancient Greek' : '') }` you give
the word, and the others still come from the browser. `langLabel` replaces it for
one name ("West African"). In scenes of more than 400 names a disc has room for the
code only.

`reading` is the name in Latin letters and stands under it: "Hiroshi" under 寛. On
the cards of `family` and `ownership` it is in the tooltip.

A group is an area behind its members. Nodes that are not members stay outside
it: the area bends round them, leaves a clearing, or comes in several parts.

On cards, `type` picks the icon and the colour: `parcel`, `building`, `unit`,
`person`, `company`, `bank`, `institution`, `municipality`, `state`. How
much of `years`, `sub` and `note` stands on a card depends on its size; the
rest is in its tooltip.

Links between names are styled by **family** (colour) × **provenance** × **status** × **certainty**:

| field | value | drawn as |
|---|---|---|
| provenance | `recorded` | solid |
| | `modelled` | dashed |
| | `community` | solid with a small ring mark |
| | `unknown` | dotted |
| status | `disputed` | two strike marks across the middle |
| | `suppressed`, `excluded` | hidden unless `showSuppressed` |
| certainty | `uncertain` | "?" at the midpoint |
| directed | `true` | arrow from → to |

`edge.label` is drawn on hover, selection and keyboard focus, in front of the names.

Chips are pills under a node. At most `maxChips` are shown, and the rest fold
into a `+k` chip. Each chip is hit-testable and carries its `assertionId`
back to you.

A disc grows into a pill to fit its name, up to 400 nodes. In larger scenes a
name that does not fit moves beside its disc when there is room;
`labels: 'inside'` keeps it inside instead, smaller and then cut with "…". The
full name stays in the tooltip and the DOM mirror.

`edgeFocus: true` (or an alpha, default 0.12) draws only the centre's edges,
and those of the hovered or keyboard-focused node and the selected edge, at
full strength; every other edge stays faint until its node is in hand. An edge
that runs behind the card of somebody else has 0.12 at most, so it does not seem
to begin or end there. Whatever is in hand is drawn in front of the other edges,
and behind the names it runs into.

## Layouts

Each layout is a pure, deterministic function
`(graph, { W, H, centerId, ...options }) → Map<id, {x, y}>`. Nothing in the
library is random: the same data gives the same picture.

- **`sectors`**: angle is the family and ring is closeness. A node's family
  is `node.family`, else the family of its edge to the centre, else its BFS
  parent's family. Its ring is `node.ring`, else its hop distance. Sector
  width is proportional to the number of nodes in the sector. Past
  `maxPerSector`, the lowest-priority nodes collapse into a stub
  `{ id: 'more:<family>', type: 'stub', count, members }`. Clicking the stub
  calls `onStubSelect(stub)`; by default it runs `expandStub(id, 20)`.
  `sectorLabels` writes the names of the sectors into the picture, in two short
  lines where the window is under 560 px wide.
- **`layered`**: Sugiyama-lite for DAGs of up to about 100 nodes. It does
  longest-path layering on directed edges (`from` above `to`) and barycentre
  ordering sweeps. Back-edges of cycles become undirected and are drawn
  without arrows. Pass `layoutAdapter: async (graph, opts) => positions`
  (for example a lazily imported elkjs). The built-in result shows until the
  adapter resolves; its positions are used exactly as given.
- **`similarity`**: radius = `minRadius + (1 − score)·(R − minRadius)`, so a
  score of 1 sits next to the centre. Up to 150 names stand in one turn, best
  first; more of them are spread all the way round at every distance.
- **`rings`**: hop rings. The default.
- **`family`**: generations in rows, partners side by side, ancestors above
  and descendants below. Brothers and sisters stand beside the main person.
  Whoever is not shown is counted on a "+N" that opens in place. The card size
  follows the window (`cardSize`, `up`, `down`, `siblings`, `maxPeople`).
  Loops, a third parent and other wrong merges do not break it: links that do
  not fit the tree are drawn as thin curves.
- **`ownership`**: the parcel (or an owner) in the middle, owners in order of
  their share on both sides, or below it on a phone, charges under it, and
  their other holdings outside. What two owners both hold is listed with each
  of them, with that owner's share. (`holdings`, `maxOwners`, `showHeirs`, `tieOf`, `form`.)

After a radial or layered layout, names that would overlap are moved apart,
and the rings take the shape of the window. More than 150 names are placed one
by one from the middle outwards, each on the nearest free spot, so no two
overlap however many there are. `layoutOptions: { declutter: false }` and
`{ stretch: { x: 1, y: 1 } }` turn that off.

`registerLayout(name, fn)` adds your own, also in place of a built-in one. Its
positions are never changed, and it starts at 1×: x and y are pixels.

## View, buttons and gestures

The graph starts with everything in view, clear of the buttons where that is
possible. Where it would be too small to read, it starts with the part around
the centre. The view follows the content until the reader moves it. When the
window changes, for example when a phone is turned, the chosen node stays in
sight, and a view the reader has moved keeps its zoom.

- **Buttons**: zoom, fit (press again for the starting view), full screen, and
  `controls: { back: true }` for a way back. `controls: false` leaves them out.
  They lie flat in a graph that is tall and narrow, or very low, and stand
  upright in any other.
- **Mouse**: drag to move, click to choose, double click on an empty spot to zoom.
- **Touch**: two fingers move and zoom. On a trackpad, a pinch zooms.
- **Wheel and one finger** belong to the page where the page can scroll, so
  nobody gets stuck on the graph; a short hint then says how to zoom. Where
  the page does not scroll, or in full screen, they move the graph.
  `gestures: 'greedy'` always gives them to the graph, `'cooperative'` never.

A click on a node puts it in the middle. With `nodeClick: 'select'` it only
marks the node, and a double click puts it in the middle. That suits pages with a
details panel: `reveal(id, { bottom: 280 })` keeps the node clear of the panel, and
`wayToCenter(id)` tells how a node is connected to the middle. Once the panel is
closed, `reveal(null)` goes back to the starting view, with whatever has come since,
or to the reader's own view if they had moved the picture before, unless the node
would be cut there or under the buttons. The same goes for what you had revealed
without an inset before; if there is no room for both, the node comes first. If the
reader has moved the picture since, it stays. For a panel beside the graph pass
`{}`: without an inset the node takes the place of what you had revealed before.

## Themes

One set of shapes, three looks, each for light and dark:

| theme | look |
|---|---|
| `names` | teal on paper |
| `genealogy` | navy and gold, serif names |
| `estate` | cadastral teal, IBM Plex Sans |

The library loads no fonts; it uses the first one of the theme's list that the
page has. `colorScheme` is `'light'` (default), `'dark'` or `'auto'`;
`setColorScheme()` switches. `mondonomo` (dark) and `editorialLight` from 0.2
are still there. An object changes single values of a theme, and `base` says of
which one: `theme: { base: 'names', background: '#ffffff' }`.

Hues are checked for colour-vision deficiency, text for a contrast of 4.5 : 1,
and nothing is told by colour alone: cards carry an icon, and people a square
or a circle.

Any `--mg-*` custom property set on the container, or inherited by it,
overrides the theme:

`--mg-background --mg-ink --mg-muted --mg-accent --mg-aura --mg-node-fill
--mg-ring --mg-shadow --mg-font --mg-title-font --mg-label-bg --mg-focus
--mg-chip-fill --mg-chip-ink --mg-chip-stroke --mg-hull --mg-hull-alpha
--mg-fade-alpha --mg-edge --mg-edge-<family> (e.g. --mg-edge-f2)
--mg-lang-<lang> --mg-gender-m/-f/-u --mg-link --mg-path --mg-danger
--mg-card-line --mg-main-fill --mg-main-ink --mg-main-ring --mg-hero-fill
--mg-hero-ink --mg-type-<type> (e.g. --mg-type-parcel)`

Call `graph.refreshTheme()` after the page changed them.

## API

| method | |
|---|---|
| `setCenter(id, {push?})` | re-centre; pushes history; uses `getNeighbors` when given |
| `setData({nodes, edges, groups}, centerId)` | replace the graph |
| `addNeighbors(anchorId, {nodes, edges, groups})` | merge beside the anchor, no re-centre |
| `setLayout(name, options)` | switch layout (animated) |
| `expandStub(stubId, by = 20)`, `toggleBranch(id)` | open a "+N"; open or close a branch |
| `setFilter(fn \| {node, edge} \| null)` | fade non-matching items in place |
| `highlight(ids \| null)` | emphasise node/edge ids |
| `selectNode(id \| null)`, `selectedNode` | selected node, with its way to the centre |
| `selectEdge(id \| null)`, `selectedEdge` | selected edge |
| `wayToCenter(id)` | `{nodes, edges}` from a node to the centre, or null |
| `back()`, `canGoBack`, `history` | the re-centre history |
| `setShowSuppressed(bool)` | show suppressed edges and chips |
| `fitView({whole?})`, `resetView()` | the starting view, or everything |
| `reveal(id \| ids, {left, top, right, bottom})` | bring nodes into view, clear of the buttons and of what covers the edges |
| `reveal(null)` | nothing covers the graph any more: back to the starting view, or to the reader's own |
| `panBy(dx, dy)`, `zoomTo(scale, x?, y?)`, `view` | move the view |
| `positionOf(id)`, `toScreen(x, y)` | layout position; layout → pixels |
| `toggleFullscreen()`, `isFullscreen` | full screen (also on iPhone) |
| `setTheme(nameOrObject)`, `setColorScheme(mode)`, `refreshTheme()` | look |
| `toSVG({fit?})`, `toPNG(scale = 2)` | the finished picture, also while it still moves (string / Promise<Blob>) |
| `focus(id?)`, `focusEdge(id)` | move keyboard focus into the graph |
| `pick(x, y)` | hit-test a canvas point: chip, then node, then edge |
| `getScene`, `destroy` | |

Callbacks: `onSelect(node)`, `onCenterChange(id, {reason, canGoBack})`,
`onEdgeSelect(edge | null)`, `onChipSelect(node, chip)`, `onStubSelect(stub)`,
`onToggle(toggle, opened)`, `onFullscreenChange(on)`, `onFrame({drawMs})`,
`onError(err)`. The full option list with types is in [`index.d.ts`](index.d.ts).

`locale` sets the language of the buttons, hints and screen-reader texts, and
the number format: `'en'` (default) or `'hr'`. `strings` overrides single texts
or adds a language; `LOCALES.en` lists them all but `language`.

## Accessibility

A visually hidden `role="application"` region mirrors the canvas, with one
button per visible node and a roving tabindex. When the graph has focus:

- **← / →** move to the previous or next neighbour of the current anchor.
- **↓** steps into the focused node's own links.
- **↑** steps back out.
- In trees and ownership views **the arrows follow the picture**: each goes to
  the card in that direction, along the lines where there is one.
- **Home** returns to the centre.
- **Enter** re-centres on the focused node, or opens a "+N". With
  `nodeClick: 'select'` it marks the node, and once more re-centres on it.
- **Esc** calls `back()`.
- **+ / −** zoom around the focused node, which stays in view, and **0** fits.
- **Tab** moves from the focused node to its edges and chips (buttons with
  `aria-controls` pointing at `drawerId`). **Enter** on one of them fires
  `onEdgeSelect` / `onChipSelect`, and **Esc** returns to the node.

Announcements go to an `aria-live="polite"` region ("Ana Kos, 1901–1979,
partner of Ivo Kos"). In trees and ownership views every card says why it is
there, wherever the reader comes from ("Ana Kos, holds 1/4 of 1204/3").
`describeNode(node, {edge, anchor, index, total})` and `describeEdge(edge)`
change what is said. Without them, the label of an edge is read from its `from`
to its `to` ("Rade short for Radovan"), unless it is `directed: false` or names
both itself. In all these texts, yours too, a name whose `lang` is known is marked
with it, so a screen reader can say "Radovan" in Croatian and the rest in the
language of the page. With `prefers-reduced-motion`, nodes jump straight to their
places. Buttons are 44 px on touch screens.

A canvas is still a picture. For long or official data, offer a list next to
it; the three demos do.

## Performance

A graph at rest draws nothing and schedules no frames. When a large scene is
panned or zoomed, a finished picture of it is moved, and only the overlays
(hover, focus, selection) are drawn.

The gate is 400 nodes, 800 edges, labels, hulls, chips, edge hit-testing and
the DOM mirror, all at once (`examples/bench/`). While a scene of more than 150
nodes animates, areas, chips, sub-labels and edge marks are skipped, dashes are
drawn solid, and lines are hairlines on a device that falls behind. Below zoom
0.6, cards show only the name, in large letters, and chips are dropped; below
0.5 labels are. These thresholds are in the `perf` option.

```bash
npm i -D playwright
node examples/bench/run.mjs          # phone profile (CPU ×4) + desktop
```

## Moving from 0.3

Existing code runs unchanged; some things look different, and TypeScript may ask
for one change (`node.lang`, below the table):

| new in 0.4 | to keep 0.3 |
|---|---|
| languages in words: "Croatian" for `hrv`; some cards get wider | `strings: { language: (code) => code.toUpperCase() }` |
| `sectorLabels` in windows under 560 px too | `sectorLabels: (f) => (el.offsetWidth < 560 ? '' : names[f])`, and for screen readers `describeNode: (n, ctx) => defaultDescribeNode(n, { ...ctx, familyLabel: names[n.family ?? ''] })` |
| in the themes `names`, `genealogy` and `estate`, an idea (`concept`) has the colour of "same meaning" (`F4`) | `theme: { base: 'names', nodeTypes: { concept: { stroke: '#946800' } } }`, with your theme as `base`; `'#c08d12'` in the dark |
| to a screen reader, an edge is said in its own direction: "Rade short for Radovan" | `describeEdge` |

Where the view buttons would cover a name or a heading at the start, the picture
moves aside or gets a little smaller. In a wide window, some headings stand on
another side of their names. The second line on a name is lighter, and in the same
three themes a node of type `element` is a little less transparent (0.9, was 0.8).
What is in hand (`trace`, `edgeFocus`, a chosen edge) passes behind the names it
runs into, and a line behind the card of somebody else has 0.12 at most, also where
`edgeFocus` is a higher number.

`reading` and `langLabel` on a node are shown now, also where your data had fields
of that name before. For an edge without label, family and type a screen reader says
"related to Radovan" (was "related Radovan"), and with `locale: 'hr'` the words for
graph, related and uncertain are Croatian.

`lang` may be a list now, so TypeScript stops where a callback uses `node.lang` as a
string. `[node.lang].flat()[0]` is the main language.

## Moving from 0.2

Existing code runs unchanged; the picture is different:

| new in 0.3 | to keep 0.2 |
|---|---|
| the starting view fits the content | `fit: false` |
| names in pills instead of discs of one size | `perf: { widenMaxNodes: 0 }` |
| names moved apart | `layoutOptions: { declutter: false }` |
| wheel and one finger scroll the page where it can scroll | `gestures: 'greedy'` |
| view buttons | `controls: false` |

With the first three, every node of `sectors`, `similarity` and `layered`
stands where 0.2 put it. One exception: in windows under 560 px (the shorter
side) the first ring of `sectors` is wider, so that it clears the name in the
middle; `ringRadius` sets it.

- The view is no longer 1× at the start, so layout coordinates are not pixels:
  use `toScreen()` on what `positionOf()` returns.
- The resting drift of the 0.2 themes fades out after 4 seconds
  (`perf: { floatMs }`), so the page can sleep.
- `perf.shadowMaxNodes` and `perf.idleRedrawMs` are gone.

## Development

```bash
npm test            # node --test
npm run build       # esbuild → dist/ (commit it)
npm run serve       # http://127.0.0.1:8017/examples/
```

MIT licence.
