var MondoGraphLib = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.js
  var src_exports = {};
  __export(src_exports, {
    LOCALES: () => LOCALES,
    MondoGraph: () => MondoGraph,
    ThinkGraph: () => ThinkGraph,
    VERSION: () => VERSION,
    clearFlagCache: () => clearFlagCache,
    computeEdgeGeometry: () => computeEdgeGeometry,
    configureFlagBase: () => configureFlagBase,
    convexHull: () => convexHull,
    default: () => src_default,
    defaultDescribeEdge: () => defaultDescribeEdge,
    defaultDescribeNode: () => defaultDescribeNode,
    family: () => family,
    fromFamilyChart: () => fromFamilyChart,
    hashString: () => hashString,
    hitRadius: () => hitRadius,
    hitTest: () => hitTest,
    hitTestChips: () => hitTestChips,
    hitTestEdges: () => hitTestEdges,
    hullPolygon: () => hullPolygon,
    jitter: () => jitter,
    kinOf: () => kinOf,
    kinship: () => kinship,
    layered: () => layered,
    layoutChips: () => layoutChips,
    layouts: () => layouts,
    ownership: () => ownership,
    placeAround: () => placeAround,
    placeLabels: () => placeLabels,
    pointSegmentDistance: () => pointSegmentDistance,
    preloadFlags: () => preload,
    readThemeTokens: () => readThemeTokens,
    registerLayout: () => registerLayout,
    resolveEdgeStyle: () => resolveEdgeStyle,
    resolveTheme: () => resolveTheme,
    rings: () => rings,
    sceneToSVG: () => sceneToSVG,
    sectors: () => sectors,
    shareOf: () => shareOf,
    similarity: () => similarity,
    tieOf: () => tieOf,
    truncateToWidth: () => truncateToWidth,
    visualRadius: () => visualRadius
  });

  // src/presets.js
  function tint(hex, a) {
    const v = parseInt(hex.slice(1), 16);
    return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`;
  }
  var SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  var FAMILIES = {
    light: { F1: "#0a6265", F2: "#1f63d6", F3: "#b8500a", F4: "#7446d6", F5: "#a83fb5", F6: "#946800", F7: "#00805f", F8: "#d3286f", F9: "#8a857d" },
    dark: { F1: "#4fc0b8", F2: "#4d90ee", F3: "#e0702a", F4: "#9a80ee", F5: "#c06fd0", F6: "#c08d12", F7: "#1fa88a", F8: "#e05590", F9: "#7d8783" }
  };
  function build(c, mode) {
    const line = (stroke, over = {}) => ({ stroke, dash: [], width: 1.4, arrow: false, animate: false, ...over });
    const fam = {};
    for (const [f2, stroke] of Object.entries(FAMILIES[mode])) {
      fam[f2] = line(stroke, { width: f2 === "F9" ? 1.1 : 1.5, arrow: f2 === "F5" || f2 === "F8", dash: f2 === "F1" ? [1, 3] : [] });
    }
    fam._default = line(c.link, { width: 1.2 });
    const disc2 = { fill: c.surface, stroke: "langColor", shape: "circle" };
    return {
      scheme: mode,
      background: c.bg,
      ringStroke: c.ink,
      centerGlow: c.accent,
      centerAura: tint(c.accent, mode === "dark" ? 0.16 : 0.1),
      accent: c.accent,
      font: c.font,
      titleFont: c.titleFont ?? c.font,
      fontWeight: { label: 700, sub: 400 },
      nodeFill: c.surface,
      nodeLabel: c.ink,
      nodeSubLabel: c.muted,
      centerFill: c.hero,
      centerInk: c.heroInk,
      centerSub: c.heroMuted,
      ringBy: "family",
      // discs wear their sector's hue
      shadow: mode === "dark" ? "rgba(0,0,0,0.45)" : tint(c.ink, 0.13),
      badgeBacking: c.surface,
      badgeBorder: tint(c.ink, 0.16),
      uiMuted: c.muted,
      edgeParticle: c.accent,
      spring: { K: 0.07, damping: 0.8, idleNoise: 0 },
      // settles in about half a second, then rests
      opacitySpring: { K: 0.14, damping: 0.82 },
      langColors: {},
      edgeFamilies: fam,
      edgeTypes: {
        parent: line(c.link),
        spouse: line(c.link),
        partner: line(c.link),
        owns: line(c.link),
        lien: line(c.danger),
        charge: line(c.danger),
        heir: line(c.muted, { dash: [4, 4], width: 1.2 }),
        _fallback: line(c.link, { width: 1.2 })
      },
      link: { stroke: c.link, width: 1.5 },
      // tree connectors
      path: c.path ?? c.accent,
      // the highlighted way to the centre
      danger: c.danger,
      // Cards. Fill, ink and border fall back to the node tokens, so
      // --mg-node-fill, --mg-ink and --mg-muted reach them too.
      card: {
        radius: 10,
        line: c.line,
        mainFill: c.main,
        mainInk: c.mainInk,
        mainMuted: c.mainMuted,
        mainRing: c.mainRing,
        heroFill: c.hero,
        heroInk: c.heroInk,
        heroMuted: c.heroMuted
      },
      typeColors: c.types,
      genderColors: c.sex,
      labelBackground: c.bg,
      chipFill: c.surface2,
      chipInk: c.ink,
      chipStroke: c.line,
      chipActiveInk: mode === "dark" ? c.bg : "#ffffff",
      hullColor: c.accent,
      hullAlpha: mode === "dark" ? 0.12 : 0.08,
      fadeAlpha: 0.16,
      focusRing: c.focus ?? c.ink,
      nodeTypes: {
        given: disc2,
        text: disc2,
        surname: { ...disc2, shape: "capsule" },
        flag: { fill: "image", stroke: c.accent, shape: "circle" },
        image: { fill: c.surface, stroke: c.accent, shape: "circle" },
        concept: { fill: c.surface, stroke: FAMILIES[mode].F4, shape: "ellipse", dash: [3, 2] },
        referent: { fill: c.surface, stroke: FAMILIES[mode].F8, shape: "diamond", dash: [3, 2] },
        element: { fill: c.surface, stroke: "langColor", shape: "pill", opacity: 0.9 },
        attestation: { fill: c.surface, stroke: c.danger, shape: "pin" }
      },
      qualityOpacity: [1, 0.85, 0.65, 0.45]
    };
  }
  var pair = (light, dark) => ({ light: build(light, "light"), dark: build(dark, "dark") });
  var NAMES = pair({
    bg: "#fbfaf7",
    surface: "#ffffff",
    surface2: "#f5f3ee",
    ink: "#1c1917",
    muted: "#57534e",
    line: "#d6d3d1",
    accent: "#0a6265",
    link: "#8f8a83",
    danger: "#b3261e",
    font: `"Noto Sans", ${SANS}`,
    hero: "#0a6265",
    heroInk: "#ffffff",
    heroMuted: "#cfe5e4",
    main: "#e6f1f0",
    mainInk: "#1c1917",
    mainMuted: "#4c5a58",
    mainRing: "#0a6265",
    types: { person: "#1f63d6" },
    sex: { M: "#1f63d6", F: "#d3286f", U: "#7446d6" }
  }, {
    bg: "#111615",
    surface: "#1b2221",
    surface2: "#1b2221",
    ink: "#ecebe6",
    muted: "#a9aea9",
    line: "#3a4442",
    accent: "#4fc0b8",
    link: "#6d7774",
    danger: "#e5786e",
    font: `"Noto Sans", ${SANS}`,
    hero: "#17706d",
    heroInk: "#ffffff",
    heroMuted: "#d3ebe8",
    main: "#183b3a",
    mainInk: "#f2f1ec",
    mainMuted: "#b4cbc8",
    mainRing: "#4fc0b8",
    types: { person: "#4d90ee" },
    sex: { M: "#4d90ee", F: "#e05590", U: "#9a80ee" }
  });
  var SERIF = 'Merriweather, Georgia, "Times New Roman", serif';
  var WORK = `"Work Sans", ${SANS}`;
  var GENEALOGY = pair({
    bg: "#faf8f4",
    surface: "#ffffff",
    surface2: "#f3ede2",
    ink: "#1f1d1a",
    muted: "#645f57",
    line: "#ddd5c6",
    accent: "#032b5e",
    link: "#8b9ab3",
    path: "#032b5e",
    danger: "#9c1a28",
    font: WORK,
    titleFont: SERIF,
    hero: "#032b5e",
    heroInk: "#ffffff",
    heroMuted: "#c9d4e6",
    main: "#fff6d8",
    mainInk: "#1f1d1a",
    mainMuted: "#6a5f42",
    mainRing: "#dba318",
    types: { person: "#032b5e" },
    sex: { M: "#3d6fae", F: "#c02232", U: "#857f74" }
  }, {
    bg: "#071a33",
    surface: "#11284a",
    surface2: "#11284a",
    ink: "#eef2f8",
    muted: "#b3c1d6",
    line: "#2c4870",
    accent: "#ffd35a",
    link: "#7389ad",
    path: "#ffd35a",
    danger: "#ef8a86",
    font: WORK,
    titleFont: SERIF,
    hero: "#0b3570",
    heroInk: "#ffffff",
    heroMuted: "#c9d4e6",
    main: "#3c3619",
    mainInk: "#fff8e4",
    mainMuted: "#d8cda2",
    mainRing: "#ffd35a",
    types: { person: "#c9d4e6" },
    sex: { M: "#6f9fdc", F: "#e0605f", U: "#a39d92" },
    focus: "#ffffff"
  });
  var PLEX = `"IBM Plex Sans", ${SANS}`;
  var TYPES = (parcel, person, org, charge) => ({
    parcel,
    land: parcel,
    building: parcel,
    unit: parcel,
    person,
    owner: person,
    company: org,
    organisation: org,
    bank: org,
    institution: org,
    municipality: org,
    state: org,
    charge,
    lien: charge,
    mortgage: charge,
    easement: charge
  });
  var ESTATE = pair({
    bg: "#fbfaf7",
    surface: "#ffffff",
    surface2: "#f4f2ec",
    ink: "#16181c",
    muted: "#5b6069",
    line: "#ddd8cd",
    accent: "#0f6f63",
    link: "#98a19d",
    danger: "#a32b25",
    font: PLEX,
    hero: "#0f6f63",
    heroInk: "#ffffff",
    heroMuted: "#cfe6e2",
    main: "#e3f1ee",
    mainInk: "#16181c",
    mainMuted: "#47534f",
    mainRing: "#0f6f63",
    types: TYPES("#009480", "#2c5fc4", "#b26b00", "#a32b25"),
    sex: { M: "#2c5fc4", F: "#a83fb5", U: "#6b7079" }
  }, {
    bg: "#0e1013",
    surface: "#171a1f",
    surface2: "#171a1f",
    ink: "#e8e6e1",
    muted: "#a0a6ae",
    line: "#30353c",
    accent: "#4bbfae",
    link: "#626b75",
    danger: "#e0736a",
    font: PLEX,
    hero: "#0f5f55",
    heroInk: "#ffffff",
    heroMuted: "#c3e3dd",
    main: "#14332f",
    mainInk: "#f1efea",
    mainMuted: "#b0c6c1",
    mainRing: "#4bbfae",
    types: TYPES("#35b0a0", "#6a8ce8", "#cf8f1f", "#e0736a"),
    sex: { M: "#6a8ce8", F: "#c06fd0", U: "#868c94" }
  });

  // src/theme.js
  var MONDONOMO = {
    background: "#020f20",
    ringStroke: "#02b9b9",
    centerGlow: "#02b9b9",
    font: '"Noto Sans", sans-serif',
    fontWeight: { label: 700, sub: 400 },
    spring: { K: 0.08, damping: 0.78, idleNoise: 0.22 },
    opacitySpring: { K: 0.14, damping: 0.82 },
    // Brand-tailored language colors for etymology origins
    langColors: {
      English: "#38bdf8",
      French: "#fb7185",
      Spanish: "#f59e0b",
      Latin: "#a855f7",
      Greek: "#10b981",
      Hebrew: "#06b6d4",
      Germanic: "#f43f5e",
      Celtic: "#14b8a6",
      Slavic: "#ec4899",
      "Proto-Sem.": "#64748b",
      Arabic: "#84cc16",
      Italian: "#eab308"
    },
    // Relation types, for edges that say `type`
    edgeTypes: {
      derives_from: { stroke: "#02b9b9", dash: [], width: 2, arrow: true, animate: false },
      cognate_of: { stroke: "#a855f7", dash: [4, 4], width: 1.6, arrow: false, animate: false },
      variant_of: { stroke: "#ec4899", dash: [6, 3], width: 1.8, arrow: false, animate: false },
      transliteration: { stroke: "#00d2ff", dash: [1, 2], width: 1.5, arrow: false, animate: false },
      related_name: { stroke: "#38bdf8", dash: [2, 4], width: 1.2, arrow: false, animate: false },
      means: { stroke: "#eab308", dash: [2, 4], width: 1.2, arrow: true, animate: false },
      refers_to: { stroke: "#cbd5e1", dash: [3, 3], width: 1.2, arrow: false, animate: false },
      attested_as: { stroke: "#f43f5e", dash: [2, 3], width: 1, arrow: false, animate: false },
      popular_in: { stroke: "#02b9b9", dash: [], width: 1.5, arrow: false, animate: false },
      _fallback: { stroke: "#64748b", dash: [3, 3], width: 1.2, arrow: false, animate: false }
    },
    // Families of relations, F1–F9. Colour per family; the
    // stroke pattern comes from provenance, not from here.
    edgeFamilies: {
      F1: { stroke: "#00d2ff", dash: [1, 2], width: 1.3, arrow: false },
      F2: { stroke: "#38bdf8", dash: [], width: 1.5, arrow: false },
      F3: { stroke: "#a855f7", dash: [], width: 1.4, arrow: false },
      F4: { stroke: "#eab308", dash: [], width: 1.3, arrow: false },
      F5: { stroke: "#fb7185", dash: [], width: 1.4, arrow: true },
      F6: { stroke: "#ec4899", dash: [], width: 1.4, arrow: false },
      F7: { stroke: "#14b8a6", dash: [], width: 1.3, arrow: false },
      F8: { stroke: "#02b9b9", dash: [], width: 1.6, arrow: true },
      F9: { stroke: "#64748b", dash: [], width: 1, arrow: false },
      _default: { stroke: "#64748b", dash: [], width: 1.2, arrow: false }
    },
    labelBackground: "#ffffff",
    chipFill: "#05213f",
    chipInk: "#e2f7f7",
    chipStroke: "rgba(2,185,185,0.35)",
    chipActiveInk: "#020f20",
    hullColor: "#02b9b9",
    hullAlpha: 0.1,
    fadeAlpha: 0.12,
    focusRing: "#ffffff",
    // Node styling definitions
    nodeTypes: {
      given: { fill: "#020f20", stroke: "langColor", shape: "circle" },
      surname: { fill: "#020f20", stroke: "langColor", shape: "capsule" },
      text: { fill: "#020f20", stroke: "langColor", shape: "circle" },
      flag: { fill: "image", stroke: "#02b9b9", shape: "circle" },
      image: { fill: "image", stroke: "#02b9b9", shape: "circle" },
      concept: { fill: "#020f20", stroke: "#eab308", shape: "ellipse", dash: [3, 2] },
      referent: { fill: "#020f20", stroke: "#ec4899", shape: "diamond", dash: [3, 2] },
      element: { fill: "#020f20", stroke: "langColor", shape: "pill", opacity: 0.6 },
      attestation: { fill: "#020f20", stroke: "#f43f5e", shape: "pin" }
    },
    // Premium gender-accent colors
    genderColors: {
      M: "#38bdf8",
      // male (glowing sky blue)
      F: "#fb7185",
      // female (glowing soft rose)
      U: "#c084fc"
      // unisex (glowing lavender/purple)
    },
    qualityOpacity: [1, 0.85, 0.65, 0.45]
  };
  var ACCENT = "#0d9488";
  var EDITORIAL_LIGHT = {
    background: "#fbfaf8",
    // warm paper
    ringStroke: "#2b2b34",
    // muted ink; rings drawn at low globalAlpha
    centerGlow: ACCENT,
    // accent used for affordances/spinner
    centerAura: "rgba(13,148,136,0.10)",
    // soft halo behind the centre node
    accent: ACCENT,
    font: '"Noto Sans", sans-serif',
    fontWeight: { label: 700, sub: 400 },
    // Node surfaces & text (light-on-light)
    nodeFill: "#ffffff",
    nodeLabel: "#22202b",
    // ink
    nodeSubLabel: "rgba(34,32,43,0.66)",
    // muted metadata, still 4.5:1 on white
    shadow: "rgba(30,30,45,0.12)",
    // soft drop shadow for depth
    badgeBacking: "#ffffff",
    badgeBorder: "rgba(20,20,30,0.14)",
    uiMuted: "rgba(20,20,30,0.40)",
    // reset button / chrome
    edgeParticle: ACCENT,
    // Calm settle; deterministic float replaces random jitter (see renderer)
    spring: { K: 0.06, damping: 0.82, idleNoise: 0 },
    opacitySpring: { K: 0.12, damping: 0.85 },
    float: { amp: 0.18, speed: 0.018 },
    // Etymology colours retuned for legibility on a light ground
    langColors: {
      English: "#2563eb",
      French: "#db2777",
      Spanish: "#d97706",
      Latin: "#7c3aed",
      Greek: "#059669",
      Hebrew: "#0891b2",
      Germanic: "#dc2626",
      Celtic: "#0d9488",
      Slavic: "#c026d3",
      "Proto-Sem.": "#52525b",
      Arabic: "#65a30d",
      Italian: "#ca8a04"
    },
    // Quiet hairlines; colour only where it carries meaning
    edgeTypes: {
      derives_from: { stroke: ACCENT, dash: [], width: 1.6, arrow: true, animate: false },
      cognate_of: { stroke: "#7c3aed", dash: [4, 4], width: 1.2, arrow: false, animate: false },
      variant_of: { stroke: "#db2777", dash: [6, 3], width: 1.3, arrow: false, animate: false },
      transliteration: { stroke: "#0891b2", dash: [1, 3], width: 1.1, arrow: false, animate: false },
      related_name: { stroke: "#2563eb", dash: [2, 4], width: 1, arrow: false, animate: false },
      means: { stroke: "#ca8a04", dash: [2, 4], width: 1, arrow: true, animate: false },
      refers_to: { stroke: "rgba(20,20,30,0.25)", dash: [3, 3], width: 1, arrow: false, animate: false },
      attested_as: { stroke: "#dc2626", dash: [2, 3], width: 0.9, arrow: false, animate: false },
      popular_in: { stroke: ACCENT, dash: [], width: 1.2, arrow: false, animate: false },
      _fallback: { stroke: "rgba(20,20,30,0.22)", dash: [3, 3], width: 1, arrow: false, animate: false }
    },
    edgeFamilies: {
      F1: { stroke: "#0891b2", dash: [1, 3], width: 1.1, arrow: false },
      F2: { stroke: "#2563eb", dash: [], width: 1.3, arrow: false },
      F3: { stroke: "#7c3aed", dash: [], width: 1.2, arrow: false },
      F4: { stroke: "#ca8a04", dash: [], width: 1.1, arrow: false },
      F5: { stroke: "#db2777", dash: [], width: 1.2, arrow: true },
      F6: { stroke: "#c026d3", dash: [], width: 1.2, arrow: false },
      F7: { stroke: "#0d9488", dash: [], width: 1.1, arrow: false },
      F8: { stroke: "#52525b", dash: [], width: 1.4, arrow: true },
      F9: { stroke: "rgba(20,20,30,0.30)", dash: [], width: 0.9, arrow: false },
      _default: { stroke: "rgba(20,20,30,0.35)", dash: [], width: 1, arrow: false }
    },
    labelBackground: "#fbfaf8",
    chipFill: "#ffffff",
    chipInk: "#22202b",
    chipStroke: "rgba(20,20,30,0.18)",
    chipActiveInk: "#ffffff",
    hullColor: ACCENT,
    hullAlpha: 0.07,
    fadeAlpha: 0.12,
    focusRing: "#22202b",
    nodeTypes: {
      given: { fill: "#ffffff", stroke: "langColor", shape: "circle" },
      surname: { fill: "#ffffff", stroke: "langColor", shape: "capsule" },
      text: { fill: "#ffffff", stroke: "langColor", shape: "circle" },
      flag: { fill: "image", stroke: ACCENT, shape: "circle" },
      image: { fill: "#ffffff", stroke: ACCENT, shape: "circle" },
      concept: { fill: "#ffffff", stroke: "#ca8a04", shape: "ellipse", dash: [3, 2] },
      referent: { fill: "#ffffff", stroke: "#db2777", shape: "diamond", dash: [3, 2] },
      element: { fill: "#ffffff", stroke: "langColor", shape: "pill", opacity: 0.65 },
      attestation: { fill: "#ffffff", stroke: "#dc2626", shape: "pin" }
    },
    genderColors: {
      M: "#2563eb",
      // male
      F: "#db2777",
      // female
      U: "#9333ea"
      // unisex
    },
    qualityOpacity: [1, 0.85, 0.65, 0.45]
  };
  var PRESETS = {
    mondonomo: MONDONOMO,
    editorialLight: EDITORIAL_LIGHT,
    names: NAMES,
    genealogy: GENEALOGY,
    estate: ESTATE
  };
  function deepMerge(base, override) {
    const result = { ...base };
    for (const key of Object.keys(override)) {
      const bv = base[key], ov = override[key];
      if (ov !== null && typeof ov === "object" && !Array.isArray(ov) && bv !== null && typeof bv === "object" && !Array.isArray(bv)) {
        result[key] = deepMerge(bv, ov);
      } else {
        result[key] = ov;
      }
    }
    return result;
  }
  function resolveTheme(input, scheme = "light") {
    const name = typeof input === "string" ? input : input?.base;
    const preset = PRESETS[name] ?? MONDONOMO;
    const base = structuredClone(preset.light ? preset[scheme === "dark" ? "dark" : "light"] : preset);
    if (input == null || typeof input === "string") return base;
    const { base: _, ...over } = input;
    return deepMerge(base, over);
  }
  function langColor(theme, lang) {
    return theme.langColors[lang] ?? "#64748b";
  }
  function typeColor(theme, type) {
    return theme.typeColors?.[type] ?? theme.accent ?? theme.centerGlow;
  }
  function mergeTheme(theme, override) {
    return deepMerge(theme, override || {});
  }
  function tokenSlug(key) {
    return String(key).toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  }
  function readThemeTokens(getVar, keys = {}) {
    const v = (name) => {
      const raw = getVar(name);
      return raw == null ? "" : String(raw).trim();
    };
    const t = {};
    const set = (prop, name) => {
      const x = v(name);
      if (x) t[prop] = x;
    };
    const num = (prop, name) => {
      const x = parseFloat(v(name));
      if (Number.isFinite(x)) t[prop] = x;
    };
    set("background", "--mg-background");
    set("nodeLabel", "--mg-ink");
    set("chipInk", "--mg-ink");
    set("nodeSubLabel", "--mg-muted");
    set("uiMuted", "--mg-muted");
    set("accent", "--mg-accent");
    set("centerGlow", "--mg-accent");
    set("edgeParticle", "--mg-accent");
    set("centerAura", "--mg-aura");
    set("nodeFill", "--mg-node-fill");
    set("badgeBacking", "--mg-node-fill");
    set("chipFill", "--mg-node-fill");
    set("ringStroke", "--mg-ring");
    set("shadow", "--mg-shadow");
    set("font", "--mg-font");
    set("labelBackground", "--mg-label-bg");
    if (!t.labelBackground && t.background) t.labelBackground = t.background;
    set("focusRing", "--mg-focus");
    set("chipFill", "--mg-chip-fill");
    set("chipInk", "--mg-chip-ink");
    set("chipStroke", "--mg-chip-stroke");
    set("hullColor", "--mg-hull");
    num("hullAlpha", "--mg-hull-alpha");
    num("fadeAlpha", "--mg-fade-alpha");
    set("titleFont", "--mg-title-font");
    set("path", "--mg-path");
    set("danger", "--mg-danger");
    set("centerFill", "--mg-hero-fill");
    set("centerInk", "--mg-hero-ink");
    set("centerSub", "--mg-hero-ink");
    const link = v("--mg-link");
    if (link) {
      t.link = { stroke: link };
      t.edgeTypes = Object.fromEntries(["parent", "spouse", "partner", "owns"].map((k) => [k, { stroke: link }]));
    }
    if (t.danger) t.edgeTypes = { ...t.edgeTypes, lien: { stroke: t.danger }, charge: { stroke: t.danger } };
    const card = {};
    for (const [prop, name] of [
      ["line", "card-line"],
      ["mainFill", "main-fill"],
      ["mainInk", "main-ink"],
      ["mainMuted", "main-ink"],
      ["mainRing", "main-ring"],
      ["heroFill", "hero-fill"],
      ["heroInk", "hero-ink"],
      ["heroMuted", "hero-ink"]
    ]) {
      const c = v(`--mg-${name}`);
      if (c) card[prop] = c;
    }
    if (Object.keys(card).length) t.card = card;
    const types = {};
    for (const k of keys.types ?? []) {
      const c = v(`--mg-type-${tokenSlug(k)}`);
      if (c) types[k] = c;
    }
    if (Object.keys(types).length) t.typeColors = types;
    const fams = {};
    const def = v("--mg-edge");
    if (def) fams._default = { stroke: def };
    for (const f2 of keys.families ?? []) {
      const c = v(`--mg-edge-${tokenSlug(f2)}`);
      if (c) fams[f2] = { stroke: c };
    }
    if (Object.keys(fams).length) t.edgeFamilies = fams;
    const langs = {};
    for (const l of keys.langs ?? []) {
      const c = v(`--mg-lang-${tokenSlug(l)}`);
      if (c) langs[l] = c;
    }
    if (Object.keys(langs).length) t.langColors = langs;
    const g = {};
    for (const k of ["m", "f", "u"]) {
      const c = v(`--mg-gender-${k}`);
      if (c) g[k.toUpperCase()] = c;
    }
    if (Object.keys(g).length) t.genderColors = g;
    return t;
  }

  // src/spring.js
  function createSpringNode(x, y, opacity = 1) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      opacity,
      vOpacity: 0,
      targetX: x,
      targetY: y,
      targetOpacity: opacity
    };
  }
  function tickSprings(springNodes, posSpring, opSpring, frames = 1) {
    const n2 = Math.max(1, Math.ceil(frames - 0.05)), h = frames / n2;
    const pk = posSpring.K * h, pd = posSpring.damping ** h, ok = opSpring.K * h, od = opSpring.damping ** h;
    for (const s of springNodes.values()) {
      for (let i = 0; i < n2; i++) {
        s.vx = (s.vx + pk * (s.targetX - s.x)) * pd;
        s.x += s.vx * h;
        s.vy = (s.vy + pk * (s.targetY - s.y)) * pd;
        s.y += s.vy * h;
        s.vOpacity = (s.vOpacity + ok * (s.targetOpacity - s.opacity)) * od;
        s.opacity += s.vOpacity * h;
      }
    }
  }
  function settleSprings(springNodes) {
    let moving = false;
    for (const s of springNodes.values()) {
      if (Math.abs(s.targetX - s.x) < 0.25 && Math.abs(s.targetY - s.y) < 0.25 && Math.abs(s.vx) < 0.06 && Math.abs(s.vy) < 0.06) {
        s.x = s.targetX;
        s.y = s.targetY;
        s.vx = s.vy = 0;
      } else moving = true;
      if (Math.abs(s.targetOpacity - s.opacity) < 8e-3 && Math.abs(s.vOpacity) < 4e-3) {
        s.opacity = s.targetOpacity;
        s.vOpacity = 0;
      } else moving = true;
    }
    return moving;
  }

  // src/shapes.js
  function reach(s, ux, uy) {
    const { hw, hh } = s;
    const rr = Math.min(s.rr ?? 0, hw, hh);
    if (hw === hh && rr === hw) return hw;
    const ax = Math.abs(ux), ay = Math.abs(uy);
    const ix = hw - rr, iy = hh - rr;
    if (ax > 1e-9 && hw * ay / ax <= iy) return hw / ax;
    if (ay > 1e-9 && hh * ax / ay <= ix) return hh / ay;
    const b = ax * ix + ay * iy;
    return b + Math.sqrt(Math.max(0, b * b - (ix * ix + iy * iy - rr * rr)));
  }
  function gapBetween(a, b) {
    const ra = a.rr ?? 0, rb = b.rr ?? 0;
    const dx = Math.abs(a.x - b.x) - (a.hw - ra) - (b.hw - rb);
    const dy = Math.abs(a.y - b.y) - (a.hh - ra) - (b.hh - rb);
    const d = dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy);
    return d - ra - rb;
  }
  function insideOutline(s, px, py, pad = 0) {
    const rr = s.rr ?? 0;
    const dx = Math.max(0, Math.abs(px - s.x) - (s.hw - rr));
    const dy = Math.max(0, Math.abs(py - s.y) - (s.hh - rr));
    const r = rr + pad;
    return dx * dx + dy * dy <= r * r;
  }
  function crosses(s, ax, ay, bx, by) {
    if (ax < s.x - s.hw && bx < s.x - s.hw || ax > s.x + s.hw && bx > s.x + s.hw || ay < s.y - s.hh && by < s.y - s.hh || ay > s.y + s.hh && by > s.y + s.hh) return false;
    let from = 0, to = 1;
    const clip = (p, d, lo, hi) => {
      if (d) {
        from = Math.max(from, Math.min((lo - p) / d, (hi - p) / d));
        to = Math.min(to, Math.max((lo - p) / d, (hi - p) / d));
      }
    };
    clip(ax, bx - ax, s.x - s.hw, s.x + s.hw);
    clip(ay, by - ay, s.y - s.hh, s.y + s.hh);
    for (let i = 0; i <= 8 && from <= to; i++) {
      const t = from + (to - from) * i / 8;
      if (insideOutline(s, ax + t * (bx - ax), ay + t * (by - ay))) return true;
    }
    return false;
  }
  function linesThrough(lines, outlines2) {
    const all = outlines2.filter((o) => Number.isFinite(o.x + o.y)), squares = /* @__PURE__ */ new Map(), out = /* @__PURE__ */ new Set();
    const extent2 = all.reduce((m, o) => Math.max(m, Math.abs(o.x) + o.hw, Math.abs(o.y) + o.hh), 0), side = Math.max(64, extent2 / 100), at = (v) => Math.floor(v / side);
    for (const o of all) for (let i = at(o.x - o.hw); i <= at(o.x + o.hw); i++) for (let j = at(o.y - o.hh); j <= at(o.y + o.hh); j++) {
      const k = i * 1009 + j, had = squares.get(k);
      if (had) had.push(o);
      else squares.set(k, [o]);
    }
    const through = ({ from, to, ax, ay, bx, by }) => {
      const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y = (x) => ay + (x - ax) * (by - ay) / (bx - ax);
      for (let i = at(x0); i <= at(x1); i++) {
        const p = ax === bx ? ay : y(Math.max(x0, i * side)), q = ax === bx ? by : y(Math.min(x1, (i + 1) * side));
        for (let j = at(Math.min(p, q)); j <= at(Math.max(p, q)); j++) if (squares.get(i * 1009 + j)?.some((o) => o.id !== from && o.id !== to && crosses(o, ax, ay, bx, by))) return true;
      }
      return false;
    };
    for (const l of lines) if (Number.isFinite(l.ax + l.ay + l.bx + l.by) && through(l)) out.add(l.id);
    return out;
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function outlinePath(ctx, x, y, s, grow = 0) {
    const hw = s.hw + grow, hh = s.hh + grow, rr = (s.rr ?? 0) + grow;
    if (hw === hh && rr >= hw) {
      ctx.moveTo(x + hw, y);
      ctx.arc(x, y, hw, 0, Math.PI * 2);
    } else roundRectPath(ctx, x - hw, y - hh, 2 * hw, 2 * hh, rr);
  }

  // src/routes.js
  function unionPoint(u, ns) {
    const p = u.ids.map((id) => ns.get(id));
    if (p.some((o) => !o)) return null;
    const bottom = Math.max(...p.map((o) => o.y + o.hh));
    if (u.mode === "solo") return { x: p[0].x, y: bottom, bottom };
    if (u.mode === "side") {
      const [l, r] = p[0].x <= p[1].x ? p : [p[1], p[0]];
      return { x: (l.x + l.hw + r.x - r.hw) / 2, y: (l.y + r.y) / 2, bottom, l, r };
    }
    const at = u.at.map((id) => ns.get(id));
    if (at.some((o) => !o)) return null;
    return { x: (at[0].x + at[1].x) / 2, y: bottom + 8 + 5 * (u.depth ?? 0), bottom };
  }
  function busY(u, up) {
    const y = up.bottom + (u.gap ?? 48) * ((u.lane ?? 0) + 1) / ((u.lanes ?? 1) + 1);
    return u.mode === "under" ? Math.max(y, up.y + 5) : y;
  }
  function clean(pts) {
    const out = [];
    for (const p of pts) {
      const q = out[out.length - 1];
      if (!q || Math.abs(q[0] - p[0]) > 0.4 || Math.abs(q[1] - p[1]) > 0.4) out.push(p);
    }
    return out.length > 1 ? out : pts.slice(0, 2);
  }
  function points(route, ns) {
    if (route.t === "stem") {
      const up = unionPoint(route.u, ns), b2 = ns.get(route.b);
      return up && b2 ? { pts: [[up.x, up.y], [b2.x, b2.y - b2.hh]] } : null;
    }
    if (route.t === "couple" || route.t === "child") {
      const u = route.u, up = unionPoint(u, ns);
      if (!up) return null;
      if (route.t === "couple") {
        if (u.mode === "side") return { pts: [[up.l.x + up.l.hw, up.y], [up.r.x - up.r.hw, up.y]] };
        const a2 = ns.get(route.a ?? u.ids[0]), b2 = ns.get(route.b ?? u.ids[u.ids.length - 1]);
        if (!a2 || !b2) return null;
        const dir = b2.x >= a2.x ? 1 : -1, ax = a2.x + dir * Math.min(a2.hw * 0.4, 12 + 6 * (u.depth ?? 0));
        return { pts: [[ax, a2.y + a2.hh], [ax, up.y], [b2.x, up.y], [b2.x, b2.y + b2.hh]] };
      }
      const c = ns.get(route.child);
      if (!c) return null;
      const by = busY(u, up), top = c.y - c.hh;
      const drop = Math.abs(up.x - c.x) < 0.5 ? [[up.x, up.y], [c.x, top]] : [[up.x, up.y], [up.x, by], [c.x, by], [c.x, top]];
      const p = ns.get(route.parent);
      let lead = [];
      if (p && u.mode === "side") lead = [[p.x < up.x ? p.x + p.hw : p.x - p.hw, up.y]];
      else if (p && u.mode === "under") lead = [[p.x, p.y + p.hh], [p.x, up.y]];
      return { pts: drop, full: [...lead, ...drop], bus: by };
    }
    const a = ns.get(route.a), b = ns.get(route.b);
    if (!a || !b) return null;
    if (route.t === "elbow") {
      const at = route.at ?? 0.5;
      if (route.axis === "y") {
        const s2 = b.y >= a.y ? 1 : -1, y0 = a.y + s2 * a.hh, y1 = b.y - s2 * b.hh, m2 = y0 + (y1 - y0) * at;
        return { pts: Math.abs(a.x - b.x) < 0.5 ? [[a.x, y0], [b.x, y1]] : [[a.x, y0], [a.x, m2], [b.x, m2], [b.x, y1]] };
      }
      const s = b.x >= a.x ? 1 : -1, x0 = a.x + s * a.hw, x1 = b.x - s * b.hw, m = x0 + (x1 - x0) * at;
      return { pts: Math.abs(a.y - b.y) < 0.5 ? [[x0, a.y], [x1, b.y]] : [[x0, a.y], [m, a.y], [m, b.y], [x1, b.y]] };
    }
    if (route.t === "spine") {
      const x = a.x + (route.ox ?? 0), v = b.y >= a.y ? 1 : -1, y0 = a.y + v * a.hh;
      if (Math.abs(b.x - x) < b.hw) return { pts: [[x, y0], [x, b.y - v * b.hh]] };
      const s = b.x > x ? 1 : -1;
      return { pts: [[x, y0], [x, b.y], [b.x - s * b.hw, b.y]] };
    }
    if (route.t === "loop") {
      const s = route.side ?? -1, x = s < 0 ? Math.min(a.x - a.hw, b.x - b.hw) - (route.out ?? 7) : Math.max(a.x + a.hw, b.x + b.hw) + (route.out ?? 7);
      return { pts: [[a.x + s * a.hw, a.y], [x, a.y], [x, b.y], [b.x + s * b.hw, b.y]] };
    }
    if (route.t === "arc") {
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 1) return null;
      const bend = Math.min(90, len * (route.bend ?? 0.18));
      const cx = (a.x + b.x) / 2 - dy / len * bend, cy = (a.y + b.y) / 2 + dx / len * bend;
      const la = Math.hypot(cx - a.x, cy - a.y) || 1, lb = Math.hypot(cx - b.x, cy - b.y) || 1;
      const ra = reach(a, (cx - a.x) / la, (cy - a.y) / la), rb = reach(b, (cx - b.x) / lb, (cy - b.y) / lb);
      const p0 = [a.x + (cx - a.x) / la * ra, a.y + (cy - a.y) / la * ra], p2 = [b.x + (cx - b.x) / lb * rb, b.y + (cy - b.y) / lb * rb];
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, k = 1 - t;
        pts.push([k * k * p0[0] + 2 * k * t * cx + t * t * p2[0], k * k * p0[1] + 2 * k * t * cy + t * t * p2[1]]);
      }
      return { pts, smooth: true };
    }
    return null;
  }
  function routeGeometry(route, ns) {
    const r = points(route, ns);
    if (!r) return null;
    const pts = clean(r.pts), n2 = pts.length;
    const seg = r.smooth ? Math.floor(n2 / 2) : n2 - 1;
    const p = pts[seg - 1], q = pts[seg], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return {
      x1: pts[0][0],
      y1: pts[0][1],
      x2: pts[n2 - 1][0],
      y2: pts[n2 - 1][1],
      mx: (p[0] + q[0]) / 2,
      my: (p[1] + q[1]) / 2,
      ux: (q[0] - p[0]) / len,
      uy: (q[1] - p[1]) / len,
      pts,
      full: r.full ? clean(r.full) : pts,
      smooth: !!r.smooth
    };
  }
  function walk(pts, radius, move, line, curve) {
    move(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
      const a = Math.hypot(x - px, y - py) || 1, b = Math.hypot(nx - x, ny - y) || 1;
      const r = Math.min(radius, a / 2, b / 2);
      line(x - (x - px) / a * r, y - (y - py) / a * r);
      curve(x, y, x + (nx - x) / b * r, y + (ny - y) / b * r);
    }
    const l = pts[pts.length - 1];
    line(l[0], l[1]);
  }
  function tracePath(ctx, g, pts = g.pts, radius = 7) {
    if (!pts) {
      ctx.moveTo(g.x1, g.y1);
      ctx.lineTo(g.x2, g.y2);
      return;
    }
    walk(pts, g.smooth ? 0 : radius, (x, y) => ctx.moveTo(x, y), (x, y) => ctx.lineTo(x, y), (a, b, x, y) => ctx.quadraticCurveTo(a, b, x, y));
  }
  function pathD(pts, radius = 7) {
    const f2 = (v) => Math.round(v * 10) / 10;
    let d = "";
    walk(pts, radius, (x, y) => {
      d += `M${f2(x)} ${f2(y)}`;
    }, (x, y) => {
      d += `L${f2(x)} ${f2(y)}`;
    }, (a, b, x, y) => {
      d += `Q${f2(a)} ${f2(b)} ${f2(x)} ${f2(y)}`;
    });
    return d;
  }

  // src/edges.js
  function pointSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  var PROVENANCE_DASH = {
    recorded: [],
    modelled: [6, 4],
    modeled: [6, 4],
    community: [],
    unknown: [1.5, 3.5]
  };
  function resolveEdgeStyle(edge, theme, state = {}) {
    const fam = edge.family != null ? theme.edgeFamilies?.[edge.family] : null;
    const typ = theme.edgeTypes?.[edge.type];
    const routed = state.routes?.has(edge.id) ? { stroke: theme.link?.stroke ?? theme.edgeTypes?._fallback?.stroke, dash: [], width: theme.link?.width ?? 1.4 } : null;
    const base = fam ?? typ ?? routed ?? theme.edgeFamilies?._default ?? theme.edgeTypes?._fallback ?? { stroke: "#64748b", dash: [3, 3], width: 1, arrow: false };
    const status = edge.status ?? "open";
    const suppressed = status === "suppressed" || status === "excluded";
    let dash = base.dash ?? [];
    if (edge.provenance != null) dash = PROVENANCE_DASH[edge.provenance] ?? PROVENANCE_DASH.unknown;
    const back = state.backEdges?.has(edge.id);
    return {
      stroke: base.stroke,
      width: base.width ?? 1,
      dash,
      arrow: !back && (edge.directed === true || edge.directed == null && !!base.arrow),
      animate: !!base.animate,
      mark: edge.provenance === "community" ? "community" : null,
      strike: status === "disputed",
      uncertain: edge.certainty === "uncertain",
      hidden: suppressed && !state.showSuppressed,
      alpha: suppressed ? 0.4 : 1
    };
  }
  var SINGLE_FROM = 60;
  var PARALLEL_SPACING = 6;
  var ARROW_SIZE = 7;
  function pairEdges(edges, routes) {
    const pairs = /* @__PURE__ */ new Map();
    for (const e of edges) {
      if (routes?.get(e.id)) continue;
      const k = e.from < e.to ? e.from + "\0" + e.to : e.to + "\0" + e.from;
      const arr = pairs.get(k);
      if (arr) arr.push(e);
      else pairs.set(k, [e]);
    }
    return [...pairs.values()];
  }
  function computeEdgeGeometry(edges, nodeState, hasArrow, routes, pairs = pairEdges(edges, routes)) {
    const out = /* @__PURE__ */ new Map();
    if (routes?.size) {
      for (const e of edges) {
        const route = routes.get(e.id);
        if (!route || !nodeState.has(e.from) || !nodeState.has(e.to)) continue;
        const g = routeGeometry(route, nodeState);
        if (g) {
          g.edge = e;
          g.twin = !!route.twin;
          out.set(e.id, g);
        }
      }
    }
    for (const arr of pairs) {
      const n2 = arr.length;
      arr.forEach((e, i) => {
        const a = nodeState.get(e.from), b = nodeState.get(e.to);
        if (!a || !b) return;
        let dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;
        const ux = dx / len, uy = dy / len;
        const sgn = e.from < e.to ? 1 : -1;
        const off2 = n2 > 1 ? (i - (n2 - 1) / 2) * PARALLEL_SPACING * sgn : 0;
        const ox = -uy * off2, oy = ux * off2;
        const ra = a.hw != null ? reach(a, ux, uy) : a.visualRadius ?? 0;
        const rb = (b.hw != null ? reach(b, ux, uy) : b.visualRadius ?? 0) + (hasArrow && hasArrow(e) ? ARROW_SIZE : 0);
        if (len < ra + rb + 2) return;
        const x1 = a.x + ux * ra + ox, y1 = a.y + uy * ra + oy;
        const x2 = b.x - ux * rb + ox, y2 = b.y - uy * rb + oy;
        out.set(e.id, { x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2, ux, uy, edge: e });
      });
    }
    return out;
  }
  function hitTestEdges(px, py, geometry, tolerance = 6, accept) {
    let best = null, bestD = tolerance;
    const entries = geometry instanceof Map ? geometry.entries() : geometry.map((g) => [g.id, g]);
    for (const [id, g] of entries) {
      if (accept && !accept(id)) continue;
      if (g.pts) {
        for (let i = 1; i < g.pts.length; i++) {
          const d2 = pointSegmentDistance(px, py, g.pts[i - 1][0], g.pts[i - 1][1], g.pts[i][0], g.pts[i][1]);
          if (d2 <= bestD) {
            bestD = d2;
            best = id;
          }
        }
        continue;
      }
      if (px < Math.min(g.x1, g.x2) - bestD || px > Math.max(g.x1, g.x2) + bestD || py < Math.min(g.y1, g.y2) - bestD || py > Math.max(g.y1, g.y2) + bestD) continue;
      const d = pointSegmentDistance(px, py, g.x1, g.y1, g.x2, g.y2);
      if (d <= bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  }
  function drawArrowhead(ctx, x1, y1, x2, y2, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const size = ARROW_SIZE;
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(x2, y2);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, size / 2);
    ctx.lineTo(-size, -size / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function getEdgeHash(s1, s2) {
    let hash = 0;
    const str = s1 + s2;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) / 1e3;
  }
  function drawStrike(ctx, g, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([]);
    ctx.beginPath();
    strikePath(ctx, g);
    ctx.stroke();
    ctx.restore();
  }
  function drawCommunityMark(ctx, g, color, bg) {
    const t = 0.3;
    const x = g.x1 + (g.x2 - g.x1) * t, y = g.y1 + (g.y2 - g.y1) * t;
    ctx.save();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }
  function drawQuestion(ctx, x, y, color, bg, font) {
    ctx.save();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `700 9px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", x, y + 0.5);
    ctx.restore();
  }
  function drawEdgeLabel(ctx, g, text2, theme) {
    if (!text2) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = `600 11px ${theme.font}`;
    const w = ctx.measureText(text2).width + 14, h = 20;
    const x = g.mx - w / 2, y = g.my - h - 6;
    ctx.globalAlpha = 1;
    ctx.fillStyle = theme.labelBackground ?? theme.background;
    ctx.strokeStyle = theme.accent ?? theme.centerGlow;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.nodeLabel ?? "#22202b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text2, g.mx, y + h / 2 + 0.5);
    ctx.restore();
  }
  function drawEdges(ctx, edges, nodeState, theme, state = {}) {
    const now = Date.now();
    const styles = state.styles ?? /* @__PURE__ */ new Map();
    if (!state.styles) for (const e of edges) styles.set(e.id ?? e, resolveEdgeStyle(e, theme, state));
    const styleOf = (e) => styles.get(e.id ?? e);
    const geometry = state.geometry ?? computeEdgeGeometry(
      edges.map((e, i) => e.id != null ? e : { ...e, id: `__e${i}` }),
      nodeState,
      (e) => styleOf(e)?.arrow ?? false
    );
    const geoOf = (e, i) => geometry.get(e.id ?? `__e${i}`);
    const active = new Set([state.hoveredEdgeId, state.selectedEdgeId, state.focusedEdgeId].filter(Boolean));
    const styled = /* @__PURE__ */ new Map(), batches = [];
    const extras = [];
    edges.forEach((edge, i) => {
      const st = styleOf(edge);
      if (!st || st.hidden) return;
      const g = geoOf(edge, i);
      if (!g) return;
      const from = nodeState.get(edge.from), to = nodeState.get(edge.to);
      const weight = edge.weight ?? 1;
      let alpha = Math.min(from.opacity, to.opacity) * Math.min(1, weight) * st.alpha;
      if (state.edgeAlpha) alpha *= state.edgeAlpha(edge);
      if (alpha < 0.01) return;
      if (active.has(edge.id)) {
        extras.push({ edge, g, st, alpha, active: true });
        return;
      }
      const width = state.thin || st.width * (edge.weight != null ? Math.max(0.5, weight) : 1);
      const key = state.lod ? st.solidKey ?? (st.solidKey = `${st.stroke}|${width}|`) : st.key ?? (st.key = `${st.stroke}|${width}|${st.dash.join(",")}`);
      const step = Math.round(alpha * 20);
      let steps = styled.get(key);
      if (!steps) styled.set(key, steps = []);
      if (!steps[step]) batches.push(steps[step] = { stroke: st.stroke, width, dash: state.lod ? [] : st.dash, alpha: step / 20, rank: st.rank ?? 0, segs: [] });
      steps[step].segs.push(g);
      if (st.arrow || !state.lod && (st.mark || st.strike || st.uncertain || st.animate)) extras.push({ edge, g, st, alpha, active: false });
    });
    batches.sort((a, b) => a.alpha - b.alpha || a.rank - b.rank);
    for (const b of batches) {
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.stroke;
      ctx.lineWidth = b.width;
      ctx.setLineDash(b.dash);
      if (b.dash.length && b.dash[0] < 2) ctx.lineCap = "round";
      const step = b.segs.length > SINGLE_FROM && !b.segs.some((g) => g.pts) ? 1 : SINGLE_FROM;
      for (let i = 0; i < b.segs.length; i += step) {
        ctx.beginPath();
        for (let j = i; j < Math.min(i + step, b.segs.length); j++) tracePath(ctx, b.segs[j]);
        ctx.stroke();
      }
      ctx.restore();
    }
    const bg = theme.background;
    const accent = theme.accent ?? theme.centerGlow ?? "#0d9488";
    const font = theme.font ?? "sans-serif";
    const marks = /* @__PURE__ */ new Map();
    const bucket = (color, alpha) => {
      const k = color + "|" + Math.round(alpha * 20);
      let m = marks.get(k);
      if (!m) marks.set(k, m = { color, alpha: Math.round(alpha * 20) / 20, arrows: [], community: [], strikes: [], uncertain: [] });
      return m;
    };
    const activeList = [];
    for (const x of extras) {
      if (x.active) {
        activeList.push(x);
        continue;
      }
      const { g, st, alpha, edge } = x;
      const m = bucket(st.stroke, alpha);
      if (st.arrow) m.arrows.push(g);
      if (state.lod) continue;
      if (st.mark === "community") m.community.push(g);
      if (st.strike) m.strikes.push(g);
      if (st.uncertain) m.uncertain.push(g);
      if (st.animate && alpha > 0.05) drawParticle(ctx, edge, g, st, alpha, theme, now);
    }
    for (const m of marks.values()) {
      ctx.save();
      ctx.globalAlpha = m.alpha;
      ctx.setLineDash([]);
      ctx.fillStyle = m.color;
      for (let i = 0; i < m.arrows.length; i += 12) {
        ctx.beginPath();
        for (let j = i; j < Math.min(i + 12, m.arrows.length); j++) arrowPath(ctx, m.arrows[j]);
        ctx.fill();
      }
      if (m.community.length) {
        ctx.beginPath();
        for (const g of m.community) {
          const p = communityPoint(g);
          ctx.moveTo(p.x + 3.2, p.y);
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        }
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = m.color;
        ctx.stroke();
      }
      if (m.strikes.length) {
        ctx.beginPath();
        for (const g of m.strikes) strikePath(ctx, g);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = m.color;
        ctx.stroke();
      }
      if (m.uncertain.length) {
        ctx.beginPath();
        for (const g of m.uncertain) {
          ctx.moveTo(g.mx + 6.5, g.my);
          ctx.arc(g.mx, g.my, 6.5, 0, Math.PI * 2);
        }
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = m.color;
        ctx.stroke();
        ctx.fillStyle = m.color;
        ctx.font = `700 9px ${font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const g of m.uncertain) ctx.fillText("?", g.mx, g.my + 0.5);
      }
      ctx.restore();
    }
    for (const { edge, g, st, alpha } of activeList) {
      ctx.save();
      ctx.globalAlpha = Math.max(alpha, 0.95);
      ctx.strokeStyle = accent;
      ctx.lineWidth = st.width + 1.6;
      ctx.setLineDash(st.dash);
      ctx.beginPath();
      tracePath(ctx, g, g.full);
      ctx.stroke();
      ctx.setLineDash([]);
      if (st.arrow) drawArrowhead(ctx, g.x1, g.y1, g.x2, g.y2, accent);
      if (st.mark === "community") drawCommunityMark(ctx, g, accent, bg);
      if (st.strike) drawStrike(ctx, g, accent);
      if (st.uncertain) drawQuestion(ctx, g.mx, g.my, accent, bg, font);
      ctx.restore();
      if (edge.label && state.words) state.words.push([g, edge.label]);
      else if (edge.label) drawEdgeLabel(ctx, g, edge.label, theme);
    }
  }
  function arrowPath(ctx, g) {
    const s = ARROW_SIZE, ux = g.ux, uy = g.uy;
    const bx = g.x2 - ux * s, by = g.y2 - uy * s;
    ctx.moveTo(g.x2, g.y2);
    ctx.lineTo(bx - uy * s / 2, by + ux * s / 2);
    ctx.lineTo(bx + uy * s / 2, by - ux * s / 2);
    ctx.closePath();
  }
  function communityPoint(g) {
    return { x: g.x1 + (g.x2 - g.x1) * 0.3, y: g.y1 + (g.y2 - g.y1) * 0.3 };
  }
  function strikePath(ctx, g) {
    const px = -g.uy, py = g.ux;
    for (const s of [-3, 3]) {
      const cx = g.mx + g.ux * s, cy = g.my + g.uy * s;
      ctx.moveTo(cx + (px - g.ux * 0.6) * 6, cy + (py - g.uy * 0.6) * 6);
      ctx.lineTo(cx - (px - g.ux * 0.6) * 6, cy - (py - g.uy * 0.6) * 6);
    }
  }
  function drawParticle(ctx, edge, g, st, alpha, theme, now) {
    const t = (now / 2800 + getEdgeHash(edge.from, edge.to)) % 1;
    const px = g.x1 + t * (g.x2 - g.x1), py = g.y1 + t * (g.y2 - g.y1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(px, py, st.width * 1.2 + 1, 0, Math.PI * 2);
    ctx.fillStyle = theme.edgeParticle ?? st.stroke;
    ctx.fill();
    ctx.restore();
  }

  // src/icons.js
  var ICONS = {
    parcel: "M4 8 13 4 20 9 17 19 7 20ZM13 4 11 13 4 8M11 13 17 19",
    person: "M12 4.2a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2ZM5 20c0-3.9 3.1-6.2 7-6.2s7 2.3 7 6.2",
    company: "M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 12.5h3M8 16h3",
    institution: "M4 9.5 12 4l8 5.5ZM6.5 9.5V17M12 9.5V17M17.5 9.5V17M4 20h16M5 17h14",
    charge: "M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.6v2",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
    expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
    shrink: "M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6",
    back: "M10 6l-6 6 6 6M4 12h16"
  };
  var TYPE_ICON = {
    parcel: "parcel",
    land: "parcel",
    building: "parcel",
    unit: "parcel",
    person: "person",
    owner: "person",
    individual: "person",
    company: "company",
    organisation: "company",
    organization: "company",
    bank: "company",
    institution: "institution",
    municipality: "institution",
    state: "institution",
    city: "institution",
    charge: "charge",
    lien: "charge",
    mortgage: "charge",
    easement: "charge"
  };
  var typeIcon = (type) => TYPE_ICON[type] ?? null;

  // src/labels.js
  var CELL = 64;
  var Grid = class {
    constructor() {
      this.cells = /* @__PURE__ */ new Map();
    }
    /** Calls fn with the key of each cell under the box, until one call returns true. */
    _some(b, fn) {
      const x1 = Math.floor(b.x1 / CELL), y0 = Math.floor(b.y0 / CELL), y1 = Math.floor(b.y1 / CELL);
      for (let i = Math.floor(b.x0 / CELL); i <= x1; i++) for (let j = y0; j <= y1; j++) if (fn(i * 100003 + j)) return true;
      return false;
    }
    add(b) {
      this._some(b, (k) => {
        const c = this.cells.get(k);
        if (c) c.push(b);
        else this.cells.set(k, [b]);
      });
    }
    hits(b, ignoreOwner) {
      return this._some(b, (k) => {
        for (const o of this.cells.get(k) ?? []) {
          if (ignoreOwner != null && o.owner === ignoreOwner) continue;
          if (b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) return true;
        }
        return false;
      });
    }
  };
  function truncateToWidth(text2, maxW, measure) {
    if (measure(text2) <= maxW) return text2;
    let lo = 0, hi = text2.length;
    while (lo < hi) {
      const mid = lo + hi + 1 >> 1;
      if (measure(text2.slice(0, mid) + "\u2026") <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return lo === 0 ? "" : text2.slice(0, lo) + "\u2026";
  }
  function placeLabels(items, opts) {
    const measure = opts.measure;
    const pad = opts.pad ?? 2;
    const out = /* @__PURE__ */ new Map();
    const placed = new Grid();
    const discs = new Grid();
    for (const it of items) {
      const hw = it.hw ?? it.r, hh = it.hh ?? it.r;
      discs.add({ x0: it.x - hw, y0: it.y - hh, x1: it.x + hw, y1: it.y + hh, owner: it.id });
    }
    for (const o of opts.obstacles ?? []) discs.add(o);
    const order = items.map((it, i) => ({ it, i })).sort((a, b) => (b.it.fixed ? 1 : 0) - (a.it.fixed ? 1 : 0) || (b.it.priority ?? 0) - (a.it.priority ?? 0) || a.i - b.i);
    const minScale = opts.minScale ?? 0.7;
    for (const { it } of order) {
      if (opts.insideOnly) {
        const fitW = it.fitW ?? Math.max(0, 2 * it.r - 6);
        let size = it.size;
        const floor = it.clip ? it.size : Math.min(it.size, Math.max(opts.minSize ?? 7, Math.round(it.size * minScale * 2) / 2));
        while (size > floor && measure(it.text, size) > fitW) size = Math.max(floor, size - 0.5);
        const t2 = it.fixed && !it.clip ? it.text : truncateToWidth(it.text, fitW, (s) => measure(s, size));
        const w2 = measure(t2, size), h2 = size * 1.15, iy2 = it.insideY ?? 0;
        const b2 = t2 ? { x0: it.x - w2 / 2 - pad, x1: it.x + w2 / 2 + pad, y0: it.y + iy2 - h2 / 2 - pad, y1: it.y + iy2 + h2 / 2 + pad, owner: it.id } : null;
        if (b2) placed.add(b2);
        out.set(it.id, { text: t2, dx: 0, dy: iy2, inside: true, truncated: t2 !== it.text, hidden: !t2, box: b2, size });
        continue;
      }
      const h = it.size * 1.15;
      const w = measure(it.text, it.size);
      const iy = it.insideY ?? 0;
      const box = (dx, dy, ww) => ({
        x0: it.x + dx - ww / 2 - pad,
        x1: it.x + dx + ww / 2 + pad,
        y0: it.y + dy - h / 2 - pad,
        y1: it.y + dy + h / 2 + pad,
        owner: it.id
      });
      if (it.fixed) {
        const t2 = it.clip && it.fitW != null ? truncateToWidth(it.text, it.fitW, (s) => measure(s, it.size)) : it.text;
        const b2 = box(0, iy, t2 === it.text ? w : measure(t2, it.size));
        placed.add(b2);
        out.set(it.id, { text: t2, dx: 0, dy: iy, inside: true, truncated: t2 !== it.text, hidden: false, box: b2 });
        continue;
      }
      const gap = 3, hw = it.hw ?? it.r, hh = it.hh ?? it.r;
      const cands = [
        [0, iy, true],
        [0, hh + h / 2 + gap, false],
        [0, -(hh + h / 2 + gap), false],
        [hw + w / 2 + gap + 1, 0, false],
        [-(hw + w / 2 + gap + 1), 0, false]
      ];
      let done = false;
      for (const [dx, dy, inside2] of cands) {
        if (inside2 && it.fitW != null && w > it.fitW) continue;
        const b2 = box(dx, dy, w);
        if (placed.hits(b2) || discs.hits(b2, it.id)) continue;
        placed.add(b2);
        out.set(it.id, { text: it.text, dx, dy, inside: inside2, truncated: false, hidden: false, box: b2 });
        done = true;
        break;
      }
      if (done) continue;
      const maxW = Math.max(0, 2 * hw - 6);
      const t = truncateToWidth(it.text, maxW, (s) => measure(s, it.size));
      const b = box(0, iy, measure(t, it.size));
      if (t && !placed.hits(b)) {
        placed.add(b);
        out.set(it.id, { text: t, dx: 0, dy: iy, inside: true, truncated: t !== it.text, hidden: false, box: b });
      } else {
        out.set(it.id, { text: "", dx: 0, dy: iy, inside: true, truncated: true, hidden: true, box: null });
      }
    }
    return out;
  }

  // src/textfit.js
  function wrapText(text2, maxW, maxLines, measure) {
    const words = String(text2 ?? "").trim().split(/\s+/).flatMap((w) => w.match(/[^-]*-|[^-]+/g) ?? []);
    if (!words.length) return [];
    const glue = (line2, w) => line2 === "" || line2.endsWith("-") ? line2 + w : `${line2} ${w}`;
    const lines = [];
    let line = "";
    for (let i = 0; i < words.length; i++) {
      const next = glue(line, words[i]);
      if (line === "" || measure(next) <= maxW) {
        line = next;
        continue;
      }
      if (lines.length === maxLines - 1) {
        line = words.slice(i).reduce(glue, line);
        break;
      }
      lines.push(line);
      line = words[i];
    }
    lines.push(line);
    return lines.map((l) => truncateToWidth(l, maxW, measure)).filter(Boolean);
  }
  function inTwo(text2, measure, short = 84) {
    const words = text2.split(/\s+/);
    let best = [text2], w = measure(text2);
    if (w > short) {
      for (let i = 1; i < words.length; i++) {
        const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")], longer = Math.max(...two.map(measure));
        if (longer < w) {
          w = longer;
          best = two;
        }
      }
    }
    return best;
  }

  // src/layouts/kinship.js
  var PARENT = /* @__PURE__ */ new Set(["parent", "parent_of", "father", "mother", "father_of", "mother_of"]);
  var CHILD = /* @__PURE__ */ new Set(["child", "child_of", "son", "daughter", "son_of", "daughter_of"]);
  var PARTNER = /* @__PURE__ */ new Set(["spouse", "spouse_of", "partner", "partner_of", "married", "married_to", "marriage", "husband", "wife", "couple"]);
  function kinOf(edge) {
    for (const key of [edge.type, edge.family]) {
      const k = key == null ? "" : String(key).toLowerCase();
      if (PARENT.has(k)) return "parent";
      if (CHILD.has(k)) return "child";
      if (PARTNER.has(k)) return "partner";
    }
    return null;
  }
  function sexOf(node) {
    const s = String(node?.gender ?? node?.sex ?? "").trim().toUpperCase()[0];
    return s === "M" || s === "F" ? s : "U";
  }
  var yearIn = (v) => {
    const m = /\d{3,4}/.exec(String(v ?? ""));
    return m ? +m[0] : null;
  };
  function birthYear(node) {
    if (node?.birth != null) return yearIn(node.birth);
    const m = /^\D{0,3}(\d{3,4})\s*[–—-]/.exec(String(node?.years ?? ""));
    return m ? +m[1] : null;
  }
  function kinship(graph, opts = {}) {
    const byId = new Map(graph.nodes.map((n2) => [n2.id, n2]));
    const index = new Map(graph.nodes.map((n2, i) => [n2.id, i]));
    const read2 = opts.kinOf ?? kinOf;
    const parents = /* @__PURE__ */ new Map(), children = /* @__PURE__ */ new Map(), partners = /* @__PURE__ */ new Map();
    const edges = [];
    const wed = /* @__PURE__ */ new Map();
    const add = (m, a, b) => {
      const l = m.get(a);
      if (!l) m.set(a, [b]);
      else if (!l.includes(b)) l.push(b);
    };
    const pair2 = (a, b) => a < b ? `${a}\0${b}` : `${b}\0${a}`;
    for (const e of graph.edges) {
      if (e.from === e.to || !byId.has(e.from) || !byId.has(e.to)) continue;
      if (!opts.showSuppressed && (e.status === "suppressed" || e.status === "excluded")) continue;
      const kind = read2(e);
      if (kind === "partner") {
        add(partners, e.from, e.to);
        add(partners, e.to, e.from);
        if (!wed.has(pair2(e.from, e.to))) wed.set(pair2(e.from, e.to), e);
        edges.push({ id: e.id, kind, a: e.from, b: e.to });
      } else if (kind) {
        const [p, c] = kind === "parent" ? [e.from, e.to] : [e.to, e.from];
        add(parents, c, p);
        add(children, p, c);
        edges.push({ id: e.id, kind: "parent", a: p, b: c });
      }
    }
    const byYear = (list, yearOf2) => {
      let last = -Infinity;
      const key = new Map(list.map((x) => {
        const y = yearOf2(x);
        if (y != null) last = y;
        return [x, y ?? last];
      }));
      const at = new Map(list.map((x, i) => [x, i]));
      return list.slice().sort((a, b) => key.get(a) - key.get(b) || at.get(a) - at.get(b));
    };
    const sex = (id) => sexOf(byId.get(id));
    const rank = { M: 0, U: 1, F: 2 };
    const eldestFirst = (ids) => byYear(ids, (id) => byId.get(id)?.order ?? birthYear(byId.get(id)));
    const parentsOf = (id) => (parents.get(id) ?? []).slice().sort((a, b) => rank[sex(a)] - rank[sex(b)] || index.get(a) - index.get(b));
    const families = (id) => {
      const out = new Map((partners.get(id) ?? []).map((p) => [p, { partner: p, kids: [] }]));
      for (const c of eldestFirst(children.get(id) ?? [])) {
        const others = parents.get(c).filter((p) => p !== id);
        const q = others.find((p) => out.has(p)) ?? others[0] ?? null;
        if (!out.has(q)) out.set(q, { partner: q, kids: [] });
        out.get(q).kids.push(c);
      }
      return byYear([...out.values()], (f2) => {
        const e = f2.partner != null ? wed.get(pair2(id, f2.partner)) : null;
        return e?.order ?? yearIn(e?.year ?? e?.date) ?? (f2.kids.length ? birthYear(byId.get(f2.kids[0])) : null);
      });
    };
    const siblings = (id) => {
      const ps = parents.get(id) ?? [];
      const need = Math.min(2, ps.length);
      const seen = /* @__PURE__ */ new Map();
      for (const p of ps) for (const c of children.get(p) ?? []) if (c !== id) seen.set(c, (seen.get(c) ?? 0) + 1);
      return eldestFirst([...seen.keys()].filter((c) => need && seen.get(c) >= need));
    };
    return { byId, edges, sex, eldestFirst, parentsOf, families, siblings, married: (a, b) => wed.has(pair2(a, b)) };
  }

  // src/layouts/ownership.js
  var HOLDS = /* @__PURE__ */ new Set(["owns", "owner", "owner_of", "holds", "holder", "co_owner", "shareholder", "share"]);
  var CHARGE = /* @__PURE__ */ new Set(["lien", "charge", "mortgage", "hipoteka", "easement", "encumbrance", "pledge"]);
  var HEIR = /* @__PURE__ */ new Set(["heir", "heir_of", "possible_heir"]);
  function tieOf(edge) {
    for (const key of [edge.type, edge.family]) {
      const k = key == null ? "" : String(key).toLowerCase();
      if (HOLDS.has(k)) return "holds";
      if (CHARGE.has(k)) return "charge";
      if (HEIR.has(k)) return "heir";
    }
    return null;
  }
  function shareOf(edge) {
    if (edge == null) return null;
    if (Number.isFinite(edge.share)) return edge.share >= 0 && edge.share <= 1 ? edge.share : null;
    const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(String(edge.label ?? ""));
    return m && +m[2] > 0 && +m[1] <= +m[2] ? +m[1] / +m[2] : null;
  }
  var alike = (edges) => edges.filter((e) => e.type === edges[0].type);
  function sizeOf(edges) {
    let sum = 0;
    for (const e of alike(edges)) {
      const v = shareOf(e);
      if (v == null) return null;
      sum += v;
    }
    return sum <= 1 + 1e-9 ? Math.min(1, sum) : null;
  }
  var plainPercent = (v) => `${Math.round(v * 1e3) / 10} %`;
  function shareText(edges, percent = plainPercent) {
    const list = alike(edges);
    const text2 = list.map((e) => String(e.label ?? "").trim() || (shareOf(e) == null ? "" : percent(shareOf(e)))).filter(Boolean).join(" + ");
    return { text: text2, size: sizeOf(edges), all: list.length === edges.length };
  }
  var off = (e, opts) => !opts.showSuppressed && (e.status === "suppressed" || e.status === "excluded");
  function reach2(start, links, open = () => true) {
    const seen = new Set(start), queue = [...seen];
    while (queue.length) for (const id of links.get(queue.pop()) ?? []) if (!seen.has(id) && open(id)) {
      seen.add(id);
      queue.push(id);
    }
    return seen;
  }
  function withoutHeirs(graph, opts = {}) {
    const tie = opts.tieOf ?? tieOf, leads = graph.edges.filter((e) => tie(e) === "heir");
    const omit = new Set(leads.map((e) => e.id)), withheld = /* @__PURE__ */ new Set();
    if (!leads.length) return { graph, omit, withheld };
    const ids = new Set(graph.nodes.map((n2) => n2.id)), near = /* @__PURE__ */ new Map(), led = /* @__PURE__ */ new Map(), held = /* @__PURE__ */ new Set(), heirs = new Set(leads.map((e) => e.from));
    const join = (m, { from: a, to: b }) => {
      for (const [x, y] of [[a, b], [b, a]]) {
        const l = m.get(x);
        if (l) l.push(y);
        else m.set(x, [y]);
      }
    };
    for (const e of graph.edges) {
      if (e.from === e.to || !ids.has(e.from) || !ids.has(e.to)) continue;
      if (omit.has(e.id)) join(led, e);
      else if (!off(e, opts)) {
        join(near, e);
        if (tie(e)) held.add(e.from).add(e.to);
      }
    }
    const record = held.size ? held : reach2(leads.map((e) => e.to).filter((id) => !heirs.has(id)), near);
    const chain = reach2(record, led);
    for (const id of chain) if (!record.has(id)) withheld.add(id);
    for (const id of heirs) if (!chain.has(id)) withheld.add(id);
    const firm = reach2([...record, ...leads.map((e) => e.to).filter((id) => !withheld.has(id))], near, (id) => !withheld.has(id));
    for (const id of reach2(withheld, near, (x) => !firm.has(x))) withheld.add(id);
    for (const e of graph.edges) if (withheld.has(e.from) || withheld.has(e.to)) omit.add(e.id);
    const groups = (graph.groups ?? []).map((g) => ({ g, members: (g.members ?? []).filter((id) => !withheld.has(id)) })).filter(({ g, members }) => members.length || !g.members?.length).map(({ g, members }) => members.length === (g.members ?? []).length ? g : { ...g, members });
    return { graph: { ...graph, nodes: graph.nodes.filter((n2) => !withheld.has(n2.id)), edges: graph.edges.filter((e) => !omit.has(e.id)), groups }, omit, withheld };
  }
  function firstCentre(graph, opts = {}) {
    const tie = opts.tieOf ?? tieOf, tied = /* @__PURE__ */ new Set();
    for (const e of graph.edges) if (e.from !== e.to && !off(e, opts) && ["holds", "charge"].includes(tie(e))) tied.add(e.from).add(e.to);
    return (graph.nodes.find((n2) => tied.has(n2.id)) ?? graph.nodes[0])?.id ?? null;
  }
  var ROOMY = { hero: [256, 92], own: [226, 62], out: [196, 48], charge: [226, 52], gapA: 64, gapB: 44, v: 12, vo: 8 };
  var TIGHT = { hero: [208, 84], own: [196, 58], out: [172, 46], charge: [208, 50], gapA: 28, gapB: 36, v: 10, vo: 6 };
  var COLUMNS = [0, 0.25, 0.5, 0.75, 1];
  var TOGGLE = { w: 32, h: 20, gap: 6, below: 14 };
  var between = (a, b, t) => Array.isArray(a) ? a.map((x, i) => between(x, b[i], t)) : Math.round(a + (b - a) * t);
  var columns = (t) => Object.fromEntries(Object.keys(ROOMY).map((k) => [k, between(ROOMY[k], TIGHT[k], t)]));
  var ORDER = ["heir", "holds", "charge"];
  var ROLE = { heir: "heir", holds: "owner", charge: "charge" };
  function read(graph, opts, center) {
    const at = new Map(graph.nodes.map((n2, i) => [n2.id, i]));
    const tie = opts.tieOf ?? tieOf;
    const ties = new Map(graph.nodes.map((n2) => [n2.id, []]));
    const charged = /* @__PURE__ */ new Set();
    for (const e of graph.edges) {
      if (e.from === e.to || !at.has(e.from) || !at.has(e.to) || off(e, opts)) continue;
      const kind = tie(e);
      ties.get(e.from).push({ id: e.to, e, kind });
      ties.get(e.to).push({ id: e.from, e, kind });
      if (kind === "charge") charged.add(e.from).add(e.to);
    }
    const once = (list) => {
      const seen = /* @__PURE__ */ new Map();
      for (const t of list) {
        const had = seen.get(t.id);
        if (!had) seen.set(t.id, { ...t, all: [t.e] });
        else if (had.kind === t.kind) had.all.push(t.e);
      }
      return [...seen.values()];
    };
    const size = (t) => t.kind === "holds" ? sizeOf(t.all) ?? -1 : -1;
    const sorted = (list) => once(list.slice().sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || size(b) - size(a) || at.get(a.id) - at.get(b.id));
    const mine = ties.get(center);
    let main = sorted(mine.filter((t) => t.kind === "heir" || t.kind === "holds")), charges = once(mine.filter((t) => t.kind === "charge"));
    if (!main.length) {
      charges = once(mine.filter((t) => t.kind === "charge" && t.e.to === center));
      main = once(mine.filter((t) => !charges.some((c) => c.id === t.id)));
    }
    const inner = /* @__PURE__ */ new Set([center, ...main.map((t) => t.id), ...charges.map((t) => t.id)]);
    const outer = new Map(main.map((m) => [m.id, sorted(ties.get(m.id).filter((t) => !inner.has(t.id) && t.kind))]));
    return { main, charges, outer, charged };
  }
  function clusters(main, outer) {
    const group = new Map(main.map((m, i) => [m.id, i]));
    const root = (i) => {
      while (group.get(main[i].id) !== i) i = group.get(main[i].id);
      return i;
    };
    const first = /* @__PURE__ */ new Map();
    main.forEach((m, i) => {
      for (const t of outer.get(m.id)) {
        if (first.has(t.id)) group.set(main[Math.max(root(i), root(first.get(t.id)))].id, Math.min(root(i), root(first.get(t.id))));
        else first.set(t.id, i);
      }
    });
    const out = /* @__PURE__ */ new Map();
    main.forEach((m, i) => {
      const r = root(i);
      if (!out.has(r)) out.set(r, []);
      out.get(r).push(m);
    });
    return [...out.values()];
  }
  function arrange(data, o) {
    const { center, form, open, opened, limit, W, keep } = o;
    const side = /* @__PURE__ */ new Map();
    const pos = /* @__PURE__ */ new Map(), cards = /* @__PURE__ */ new Map(), routes = /* @__PURE__ */ new Map(), toggles = [], again = [];
    const S = form === "stack" ? null : columns(form);
    const main = data.main.slice(0, limit), rest = data.main.slice(limit);
    const below = !!S && !open && W - 18 < 0.94 * (S.hero[0] + 2 * (S.gapA + S.own[0] + TOGGLE.gap + TOGGLE.w));
    const some = S ? 3 : 2;
    const listed = /* @__PURE__ */ new Set();
    const size = (n2, h, gap) => n2 ? n2 * h + (n2 - 1) * gap : 0;
    const count = (m) => {
      const all = data.outer.get(m.id), heirs = all.filter((t) => t.kind === "heir").length;
      const start = open ? Math.min(all.length, Math.max(some, heirs)) : heirs, wish = opened.get(`holdings:${m.id}`);
      return wish ? all.length : wish === false && start === all.length ? heirs : start;
    };
    const along = (t, route) => t.all.forEach((e, i) => routes.set(e.id, i ? { ...route, twin: true } : route));
    const holdingsOf = (m) => {
      const all = data.outer.get(m.id), n2 = count(m), list = [];
      for (const t of all.slice(0, n2)) {
        if (!listed.has(t.id)) {
          listed.add(t.id);
          list.push({ id: t.id, t });
        } else {
          const id = `also:${m.id}:${t.id}`;
          list.push({ id, t, also: true });
          again.push({ id, t, by: m.id });
        }
      }
      toggles.push({ id: `holdings:${m.id}`, of: m.id, hidden: all.slice(n2).map((t) => t.id), opened: opened.get(`holdings:${m.id}`) === true });
      return list;
    };
    const put = (id, x, y, w, h, variant, role, t) => {
      pos.set(id, { x, y });
      cards.set(id, { variant, role, w, h, edge: t?.e.id, links: t?.all, tie: t && (t.kind ?? "link"), main: id === center });
    };
    const putHolding = (x, y, w, h, variant, it) => {
      put(it.id, x, y, w, h, it.t.kind === "charge" && S ? "charge" : variant, it.also ? "also" : it.t.kind, it.t);
      if (it.t.kind === "holds" && data.charged.has(it.t.id)) cards.get(it.id).charged = true;
    };
    const charges = data.charges.map((t) => {
      if (!data.main.some((m) => m.id === t.id)) return { id: t.id, t };
      const id = `also:${center}:${t.id}`;
      again.push({ id, t, by: center });
      return { id, t };
    });
    const spots = /* @__PURE__ */ new Map();
    if (S) {
      const [hw, hh] = S.hero, [ow, oh] = S.own, [tw, th] = S.out, [cw, ch] = S.charge;
      put(center, 0, 0, hw, hh, "hero", "hero");
      const sides = [{ s: -1, h: 0, list: [] }, { s: 1, h: 0, list: [] }];
      const under = (m, n2) => below && !n2 && data.outer.get(m.id).length ? TOGGLE.below : 0;
      const tall = (m, n2) => Math.max(oh, size(n2, th, S.vo)) + under(m, n2);
      for (const c of clusters(main, data.outer)) {
        const half = Math.ceil(c.length / 2), parts = c.length > Math.max(3, main.length * 0.6) ? [c.slice(0, half), c.slice(half)] : [c];
        for (const part of parts) {
          const d = keep?.has(part[0].id) ? sides[keep.get(part[0].id) < 0 ? 0 : 1] : main.length === part.length ? sides[1] : sides[0].h <= sides[1].h ? sides[0] : sides[1];
          for (const m of part) {
            d.list.push(m);
            side.set(m.id, d.s);
            d.h += tall(m, count(m)) + S.v;
          }
        }
      }
      for (const d of sides) {
        d.rows = d.list.map((m) => {
          const list = holdingsOf(m);
          return { m, list, h: tall(m, list.length) };
        });
        d.h = d.rows.reduce((h, r) => h + r.h + S.v, 0);
      }
      const tail = rest.length ? sides[0].h <= sides[1].h ? sides[0] : sides[1] : null;
      for (const d of sides) {
        let y = -(d.h - S.v + (d === tail ? 34 + S.v : 0)) / 2;
        const x = d.s * (hw / 2 + S.gapA + ow / 2), xo = d.s * (hw / 2 + S.gapA + ow + S.gapB + tw / 2);
        for (const { m, list, h } of d.rows) {
          const lower = under(m, list.length), cy2 = y + (h - lower) / 2;
          put(m.id, x, cy2, ow, oh, "side", ROLE[m.kind] ?? "link", m);
          along(m, { t: "elbow", a: center, b: m.id, axis: "x", at: 0.5 });
          let yo = cy2 - size(list.length, th, S.vo) / 2 + th / 2;
          for (const it of list) {
            putHolding(xo, yo, tw, th, "row", it);
            along(it.t, { t: "elbow", a: m.id, b: it.id, axis: "x", at: 0.5 });
            yo += th + S.vo;
          }
          spots.set(m.id, lower ? { x: x + d.s * (ow / 2 - 26), y: cy2 + oh / 2 + 11, inline: true } : { x: x + d.s * (ow / 2 + (list.length ? S.gapB / 2 : TOGGLE.gap + TOGGLE.w / 2)), y: cy2, inline: list.length > 0 });
          y += h + S.v;
        }
        if (d === tail) {
          pos.set("more:holds", { x, y: y + 17 });
          routes.set("stub:more", { t: "elbow", a: center, b: "more:holds", axis: "x", at: 0.5 });
        }
      }
      let cy = hh / 2 + 34 + ch / 2;
      for (const c of charges) {
        put(c.id, 0, cy, cw, ch, "charge", "charge", c.t);
        along(c.t, { t: "spine", a: center, b: c.id });
        cy += ch + 10;
      }
    } else {
      const gutter = 28, cw = Math.max(118, Math.min(240, (W - 20 - gutter) / 2)), oh = 66, ih = 36, gap = 12, vi = 6;
      const full = 2 * cw + gutter, hw = Math.min(full, 320), hh = 84;
      put(center, 0, 0, hw, hh, "hero", "hero");
      const pair2 = charges.length > 1 && full >= 330;
      charges.forEach((c, i) => {
        const row = pair2 ? Math.floor(i / 2) : i, w = pair2 ? (full - 10) / 2 : Math.min(full, 280);
        const x = pair2 && !(i % 2 === 0 && i === charges.length - 1) ? (i % 2 ? 1 : -1) * (w + 10) / 2 : 0;
        put(c.id, x, -(hh / 2 + 24 + 24 + row * 58), w, 48, "charge", "charge", c.t);
        along(c.t, x ? { t: "elbow", a: center, b: c.id, axis: "y", at: 0.5 } : { t: "spine", a: center, b: c.id });
      });
      const cols = [{ s: -1, y: hh / 2 + 22 }, { s: 1, y: hh / 2 + 22 }];
      for (const m of main) {
        const c = cols[keep?.has(m.id) ? keep.get(m.id) < 0 ? 0 : 1 : cols[0].y <= cols[1].y ? 0 : 1], x = c.s * (gutter + cw) / 2;
        side.set(m.id, c.s);
        put(m.id, x, c.y + oh / 2, cw, oh, cw >= 200 ? "side" : "narrow", ROLE[m.kind] ?? "link", m);
        along(m, { t: "spine", a: center, b: m.id });
        c.y += oh;
        const list = holdingsOf(m);
        for (const it of list) {
          c.y += vi;
          putHolding(x + 9, c.y + ih / 2, cw - 18, ih, "line", it);
          along(it.t, { t: "spine", a: m.id, b: it.id, ox: -cw / 2 + 8 });
          c.y += ih;
        }
        if (data.outer.get(m.id).length > list.length || opened.get(`holdings:${m.id}`)) {
          spots.set(m.id, { x: x - cw / 2 + 24, y: c.y + 11, inline: true });
          c.y += 12;
        }
        c.y += gap;
      }
      if (rest.length) {
        const c = cols[0].y <= cols[1].y ? cols[0] : cols[1];
        pos.set("more:holds", { x: c.s * (gutter + cw) / 2, y: c.y + 17 });
        routes.set("stub:more", { t: "spine", a: center, b: "more:holds" });
        c.y += 34;
      }
    }
    return { pos, cards, routes, toggles, spots, again, rest, side };
  }
  function fitOf(r, W, H) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [id, p] of r.pos) {
      const c = r.cards.get(id) ?? { w: 60, h: 34 };
      b[0] = Math.min(b[0], p.x - c.w / 2);
      b[1] = Math.min(b[1], p.y - c.h / 2);
      b[2] = Math.max(b[2], p.x + c.w / 2);
      b[3] = Math.max(b[3], p.y + c.h / 2);
    }
    for (const t of r.toggles) {
      const p = t.hidden.length ? r.spots.get(t.of) : null;
      if (p) {
        b[0] = Math.min(b[0], p.x - TOGGLE.w / 2);
        b[2] = Math.max(b[2], p.x + TOGGLE.w / 2);
        b[3] = Math.max(b[3], p.y + TOGGLE.h / 2);
      }
    }
    return Math.min((W - 18) / (b[2] - b[0]), (H - 18) / (b[3] - b[1]));
  }
  function ownership(input, opts) {
    const { W, H } = opts;
    const out = /* @__PURE__ */ new Map();
    Object.assign(out, { cards: /* @__PURE__ */ new Map(), routes: /* @__PURE__ */ new Map(), links: [], stubs: [], collapsed: /* @__PURE__ */ new Map(), quiet: /* @__PURE__ */ new Set(), omit: /* @__PURE__ */ new Set(), nav: "spatial" });
    let graph = input;
    if (!opts.showHeirs) {
      const known = withoutHeirs(input, opts);
      graph = known.graph;
      out.omit = known.omit;
      for (const id of known.withheld) out.collapsed.set(id, null);
    }
    if (!graph.nodes.length) return out;
    const center = graph.nodes.some((n2) => n2.id === opts.centerId) ? opts.centerId : firstCentre(graph, opts);
    const data = read(graph, opts, center);
    const opened = opts.opened ?? /* @__PURE__ */ new Map();
    const limit = (opts.maxOwners ?? 12) + (opts.sectorExtra?.holds ?? 0);
    const forms = opts.form === "columns" ? COLUMNS : opts.form === "stack" || W < 560 ? ["stack"] : W < H ? [0, 0.5, "stack", 1] : [...COLUMNS, "stack"];
    const opens = opts.holdings === true ? [true] : opts.holdings === false ? [false] : [true, false];
    const tried = [];
    search: for (const open2 of opens) for (const form2 of forms) {
      const r2 = arrange(data, { center, form: form2, open: open2, opened: /* @__PURE__ */ new Map(), limit, W }), fit = fitOf(r2, W, H);
      tried.push({ r: r2, fit, form: form2, open: open2 });
      if (fit >= 0.94) break search;
    }
    const best = tried.find((t) => t.fit >= 0.94) ?? tried.find((t) => t.fit >= 0.9) ?? tried.reduce((a, b) => b.fit > a.fit * (a.open && !b.open ? 1.08 : 1.02) ? b : a);
    const { form, open } = best, r = opened.size ? arrange(data, { center, form, open, opened, limit, W, keep: best.r.side }) : best.r;
    for (const [id, p] of r.pos) out.set(id, { x: W / 2 + p.x, y: H / 2 + p.y });
    for (const [id, c] of r.cards) out.cards.set(id, c);
    for (const [id, route] of r.routes) if (id !== "stub:more") out.routes.set(id, route);
    const byId = new Map(graph.nodes.map((n2) => [n2.id, n2]));
    for (const { id, t, by } of r.again) {
      const n2 = byId.get(t.id);
      out.cards.get(id).face = n2;
      out.stubs.push({
        id,
        type: "stub",
        toggle: "also",
        of: t.id,
        by,
        open: false,
        count: 1,
        members: [],
        label: String(n2.label ?? n2.id),
        share: t.kind === "holds" ? shareText(t.all).text : t.all.map((e) => e.label).filter(Boolean).join(", ")
      });
    }
    if (r.rest.length) {
      const n2 = r.rest.length;
      out.stubs.push({ id: "more:holds", type: "stub", family: "holds", count: n2, members: r.rest.map((m) => m.id), label: `+${n2}`, w: 56, h: 34 });
      out.links.push({ id: "link:more:holds", from: center, to: "more:holds", route: r.routes.get("stub:more"), stem: true });
      for (const m of r.rest) out.collapsed.set(m.id, "more:holds");
    }
    for (const { id, of, hidden, opened: wide } of r.toggles) {
      if (!hidden.length && !wide) continue;
      const spot = r.spots.get(of);
      for (const x of hidden) if (!r.pos.has(x) && !out.collapsed.has(x)) out.collapsed.set(x, id);
      out.set(id, { x: W / 2 + spot.x, y: H / 2 + spot.y });
      out.stubs.push({
        id,
        type: "stub",
        toggle: "holdings",
        of,
        open: !hidden.length,
        count: hidden.length,
        members: hidden,
        label: hidden.length ? `+${hidden.length}` : "\u2212",
        w: TOGGLE.w,
        h: TOGGLE.h
      });
      if (!spot.inline) out.links.push({ id: `link:${id}`, from: of, to: id, route: { t: "elbow", a: of, b: id, axis: "x" }, stem: true });
    }
    const tie = opts.tieOf ?? tieOf;
    for (const e of graph.edges) {
      if (out.routes.has(e.id) || out.omit.has(e.id) || !r.cards.has(e.from) || !r.cards.has(e.to)) continue;
      out.routes.set(e.id, { t: "arc", a: e.from, b: e.to, arrow: !!e.directed && !tie(e) });
      out.quiet.add(e.id);
    }
    for (const id of byId.keys()) if (!r.pos.has(id) && !out.collapsed.has(id)) out.collapsed.set(id, null);
    out.variant = form === "stack" ? "stack" : "columns";
    out.flow = form === "stack" ? "y" : "x";
    out.focus = center;
    return out;
  }

  // src/renderers/card.js
  var lum = (hex) => {
    const v = parseInt(hex.slice(1), 16);
    const c = [v >> 16, v >> 8 & 255, v & 255].map((x) => {
      const s = x / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  function inkOn(fill) {
    if (!/^#[0-9a-f]{6}$/i.test(fill)) return "#ffffff";
    const l = lum(fill);
    return 1.05 / (l + 0.05) >= (l + 0.05) / 0.06 ? "#ffffff" : "#10141c";
  }
  var soft = (c, a) => /^#[0-9a-f]{6}$/i.test(c) ? c + Math.round(a * 255).toString(16).padStart(2, "0") : c;
  function lifeSpan(node) {
    if (node.years) return String(node.years);
    const b = node.birth, d = node.death;
    if (b != null && d != null) return `${b}\u2013${d}`;
    if (b != null) return `* ${b}`;
    if (d != null) return `\u2020 ${d}`;
    return "";
  }
  function initials(label) {
    const w = String(label ?? "").replace(/\(.*?\)/g, " ").split(/[\s-]+/).filter((x) => /^\p{Lu}/u.test(x));
    const list = w.length ? w : [String(label ?? "").trim() || "?"];
    return ([...list[0]][0] + (list.length > 1 ? [...list[list.length - 1]][0] : "")).toUpperCase();
  }
  var nameOf = (node) => String(node.label ?? node.id ?? "").trim() || "?";
  var text = (x, y, t, size, weight, fill, family2, align) => ({ k: "text", x, y, t, size, weight, fill, family: family2, align });
  function stacked(x, lines, align, mid = 0) {
    let y = mid - lines.reduce((s, l) => s + l.lh, 0) / 2;
    return lines.map((l) => {
      const op = text(x, y + l.lh / 2 + l.size * 0.35, l.t, l.size, l.weight ?? 400, l.fill, l.family, align);
      y += l.lh;
      return op;
    });
  }
  function sign(x, y, s, sex, tone, surface) {
    const r = sex === "M" ? s * 0.22 : s / 2;
    return { k: "box", x: x - s / 2, y: y - s / 2, w: s, h: s, r, fill: sex === "U" ? surface : tone, stroke: tone, lw: sex === "U" ? Math.max(1.4, s * 0.06) : 0 };
  }
  function icon(name, x, y, size, color, lw = 1.9) {
    return { k: "path", d: ICONS[name], x: x - size / 2, y: y - size / 2, s: size / 24, stroke: color, lw };
  }
  function cardFace(node, card, env) {
    const { theme } = env;
    const { variant, role, w, h, main } = card;
    if (card.face) node = card.face;
    const again = role === "also";
    const c = theme.card ?? {};
    const font = theme.font, titleFont = theme.titleFont ?? font;
    const hero = variant === "hero";
    const paper = theme.nodeFill ?? "#ffffff", dark = theme.nodeLabel ?? "#22202b", grey = theme.nodeSubLabel ?? "#5b5966";
    const accent = theme.accent ?? theme.centerGlow ?? "#0d9488";
    const fill = hero ? c.heroFill ?? accent : main ? c.mainFill ?? paper : again && theme.nodeFill ? theme.background : c.fill ?? paper;
    const ink2 = hero ? c.heroInk ?? inkOn(fill) : main ? c.mainInk ?? dark : dark;
    const muted = hero ? c.heroMuted ?? ink2 : main ? c.mainMuted ?? grey : grey;
    const L = -w / 2, T = -h / 2;
    const danger = theme.danger ?? "#b3261e";
    const label = nameOf(node), drawn = /* @__PURE__ */ new Set();
    let cut = false;
    const rows = (t, size2, lh, weight, color, family2, width, lines) => {
      t = String(t);
      drawn.add(t);
      for (let s = size2; ; s -= 0.5) {
        const out = wrapText(t, width, lines, (x) => env.measure(x, `${weight} ${s}px ${family2}`));
        const whole = t.endsWith("\u2026") || !out.some((l) => l.endsWith("\u2026"));
        if (!whole && s - 0.5 >= Math.max(10, size2 - 2)) continue;
        if (!whole) cut = true;
        return out.map((l) => ({ t: l, size: s, lh: lh * s / size2, weight, fill: color, family: family2 }));
      }
    };
    const single = (t, size2, lh, weight, color, family2, width) => {
      for (let s = size2; s >= size2 - 2; s -= 0.5) if (env.measure(t, `${weight} ${s}px ${family2}`) <= width) return [{ t, size: s, lh, weight, fill: color, family: family2 }];
      return null;
    };
    const ring = main && !hero ? c.mainRing ?? accent : role === "charge" ? soft(danger, 0.6) : c.line ?? theme.chipStroke ?? "#ddd";
    const body = [
      ...again ? [] : [{ k: "box", x: L, y: T + 2, w, h, r: c.radius ?? 10, fill: c.shadow ?? theme.shadow ?? "rgba(20,20,40,0.1)" }],
      { k: "box", x: L, y: T, w, h, r: c.radius ?? 10, fill, stroke: hero ? null : ring, lw: main ? 2.5 : 1, dash: role === "heir" ? [4, 3] : null }
    ];
    const ops = body.slice();
    const wide = (t, s, weight, family2 = font) => env.measure(t, `${weight} ${s}px ${family2}`);
    const second = (t, size2, lh, color, width) => rows(t, size2, lh, 400, color, font, width, 1);
    const tone = role === "charge" ? danger : typeColor(theme, node.type);
    const mark = role === "charge" ? "charge" : typeIcon(node.type);
    const links = card.links ?? [], tie = card.tie ?? "holds";
    const percent = env.percent ?? ((v) => `${Math.round(v * 1e3) / 10} %`);
    const held = tie === "holds" && links.length ? shareText(links, percent) : null;
    if (held && !held.all) cut = true;
    const share = held?.text ?? "", size = held?.size ?? null;
    const pct = size == null || percent(size) === share ? "" : percent(size);
    const bar = (y) => {
      if (size == null) return;
      const bw = w - 20;
      ops.push({ k: "box", x: L + 10, y, w: bw, h: 3, r: 1.5, fill: soft(tone, 0.2) });
      ops.push({ k: "box", x: L + 10, y, w: Math.max(3, bw * size), h: 3, r: 1.5, fill: tone });
    };
    const right = (big, small, rest, y = 0) => {
      const max = Math.max(w * 0.45, w - rest - 11);
      for (let s = big; share && s >= big - 2; s -= 0.5) {
        const lines = [{ t: share, size: s, lh: s * 1.25, weight: 700, fill: ink2, family: font }];
        if (small && pct) lines.push({ t: pct, size: small, lh: small * 1.3, weight: 400, fill: muted, family: font });
        const need = Math.max(...lines.map((l) => wide(l.t, l.size, l.weight)));
        if (need > max) continue;
        return { w: need + 10, ops: stacked(-L - 11, lines, "right", y) };
      }
      return null;
    };
    const behind = (line, width) => {
      const sw = wide(line.t, line.size, 700);
      if (pct && !line.t.endsWith("\u2026") && sw + 8 + wide(pct, 11, 400) <= width) ops.push(text(line.x + sw + 8, line.y, pct, 11, 400, muted, font));
    };
    const about = (width, s) => {
      const told = tie === "holds" ? [] : links.map((e) => String(e.label ?? "").trim()).filter(Boolean);
      if (!told.length) return node.sub && String(node.sub) !== share ? String(node.sub) : "";
      const all = told.join(", ");
      if (told.length === 1 || wide(all, s, 400) <= width) return all;
      cut = true;
      return `${told[0]} +${told.length - 1}`;
    };
    const noteInk = tie === "charge" && role !== "also" ? danger : muted;
    const noted = variant === "line" && tie !== "holds" ? about(w - 20, 10.5) : "";
    if (role === "kin") {
      const sex = sexOf(node);
      const sx = theme.genderColors?.[sex] ?? theme.genderColors?.U ?? muted;
      const span = lifeSpan(node) || String(node.sub ?? "");
      if (variant === "full") {
        const mx = L + 10 + 18, tx = L + 56, tw = w - 56 - 10;
        ops.push(sign(mx, 0, 36, sex, sx, fill));
        ops.push(text(mx, 14 * 0.35, initials(label), 14, 700, sex === "U" ? sx : inkOn(sx), titleFont, "center"));
        const name = rows(label, 13.5, 16.5, 700, ink2, titleFont, tw, 2);
        const lines = [...name, ...span ? rows(span, 12, 16, 400, muted, font, tw, 1) : []];
        if (name.length === 1 && node.note) lines.push(...rows(node.note, 10.5, 14, 500, muted, font, tw, 1));
        ops.push(...stacked(tx, lines));
      } else if (variant === "compact") {
        const tx = L + 26, tw = w - 26 - 8;
        ops.push(sign(L + 14, 0, 11, sex, sx, fill));
        const lines = [...rows(label, 12.5, 15, 700, ink2, titleFont, tw, 2), ...span ? rows(span, 11.5, 15, 400, muted, font, tw, 1) : []];
        ops.push(...stacked(tx, lines));
      } else {
        ops.push(sign(0, T + 15, 11, sex, sx, fill));
        const lines = [...rows(label, 12, 14.5, 700, ink2, titleFont, w - 8, 3), ...span ? rows(span, 11, 15, 400, muted, font, w - 6, 1) : []];
        ops.push(...stacked(0, lines, "center", 9.5));
      }
    } else if (hero) {
      const big = w >= 180;
      const tx = big ? L + 72 : L + 14, tw = w - (big ? 72 : 14) - 12;
      if (big && mark) {
        ops.push({ k: "box", x: L + 14, y: -23, w: 46, h: 46, r: 10, fill: soft("#ffffff", 0.16) });
        ops.push(icon(mark, L + 37, 0, 30, ink2, 1.7));
      }
      const one = wide(label, 20, 700, titleFont) <= tw;
      const lines = [...rows(label, one ? 20 : 15.5, one ? 25 : 19, 700, ink2, titleFont, tw, one ? 1 : 2)];
      if (node.sub) lines.push(...second(node.sub, 12.5, 17, muted, tw));
      if (node.note) lines.push(...second(node.note, 11.5, 15, muted, tw));
      ops.push(...stacked(tx, lines));
    } else if (variant === "narrow") {
      const tw = w - 20, note = about(tw, 11), foot = share ? 17 : 0;
      const lines = rows(label, 12.5, 15, 700, ink2, titleFont, tw, 2);
      if (note && (lines.length === 1 || !foot)) lines.push(...second(note, 11, 14, noteInk, tw));
      else if (note) cut = true;
      ops.push(...stacked(L + 10, lines, "left", size == null ? -foot / 2 : -foot / 2 - 3));
      if (share) {
        const y = -T - (size == null ? 14 : 19), x = L + (mark ? 28 : 10), sw = -L - 10 - x;
        if (mark) ops.push(icon(mark, L + 17, y, 14, tone, 2.2));
        const [part] = rows(share, 12.5, 15, 700, ink2, font, sw, 1);
        ops.push(text(x, y + part.size * 0.35, part.t, part.size, 700, ink2, font));
        if (pct && wide(part.t, part.size, 700) + wide(pct, 11, 400) + 8 <= sw) ops.push(text(-L - 10, y + 12.5 * 0.35, pct, 11, 400, muted, font, "right"));
      }
      bar(-T - 8);
    } else if (variant === "line" && noted && wide(label, 12, 600) + wide(noted, 11, 400) + 10 > w - 21) {
      ops.push(...stacked(L + 10, [...rows(label, 12, 14.5, again ? 500 : 600, ink2, font, w - 20, 1), ...rows(noted, 10.5, 13, 400, noteInk, font, w - 20, 1)]));
    } else if (variant === "line") {
      const lock = card.charged ? 15 : 0, say = share || (tie === "holds" ? "" : about(w * 0.55 - 11, 11));
      const max = Math.max(w * 0.55, w - 21 - lock - wide(label, 12, 600)) - 11;
      const [part] = say ? rows(say, share ? 12 : 11, 15, share ? 700 : 400, share ? ink2 : noteInk, font, max, 1) : [];
      if (part) ops.push(...stacked(-L - 11, [part], "right"));
      const rw = (part ? wide(part.t, part.size, part.weight) + 10 : 0) + lock;
      const sign2 = mark && w >= 128 && wide(label, 11, 600) <= w - 31 - 11 - rw;
      if (sign2) ops.push(icon(mark, L + 17, 0, 16, tone, 2.1));
      const tx = L + (sign2 ? 31 : 10), name = rows(label, 12, 15, again ? 500 : 600, ink2, font, w - (tx - L) - 11 - rw, 1);
      ops.push(...stacked(tx, name));
      if (card.charged && name[0]) ops.push(icon("charge", tx + wide(name[0].t, name[0].size, 600) + 9, -0.5, 13, danger, 2.4));
    } else if (variant === "row" && w >= 140) {
      if (mark) ops.push(icon(mark, L + 21, 0, 20, tone, 1.9));
      const tx = L + (mark ? 38 : 11), tw = w - (tx - L) - 10, note = about(tw, 11.5);
      const lock = card.charged ? 16 : 0, sw = share ? wide(share, 12.5, 700) : 0;
      const beside = sw > 0 && sw < Math.max(tw * 0.5, tw - lock - 8 - wide(label, 13, 700, titleFont));
      const low = share && !beside ? share : note;
      if (low !== note && note) cut = true;
      const name = rows(label, 13, 15.5, 700, ink2, titleFont, tw - lock - (beside ? sw + 8 : 0), low ? 1 : 2);
      const at = stacked(tx, [...name, ...low ? low === share ? rows(share, 12.5, 15, 700, ink2, font, tw, 1) : second(note, 11.5, 14.5, noteInk, tw) : []]);
      ops.push(...at);
      if (beside) ops.push(text(-L - 10, at[0].y, share, 12.5, 700, ink2, font, "right"));
      else if (share) behind(at[at.length - 1], tw);
      if (lock && name[0]) ops.push(icon("charge", tx + wide(name[0].t, name[0].size, 700, titleFont) + 10, at[0].y - 4.8, 14, danger, 2.3));
    } else {
      const owner = variant === "side";
      const framed = owner || variant === "charge", tile = !framed ? 24 : w < 210 ? 28 : 34;
      const tx = mark && w >= 140 ? L + 9 + tile + (tile === 28 ? 7 : 9) : L + 11;
      if (mark && w >= 140) {
        if (framed) ops.push({ k: "box", x: L + 9, y: -tile / 2, w: tile, h: tile, r: 8, fill: soft(tone, 0.14) });
        ops.push(icon(mark, L + 9 + tile / 2, 0, tile === 34 ? 22 : 20, tone, 1.9));
      }
      const full = w - (tx - L) - 10;
      const whole = (width) => !wrapText(label, width, 2, (x) => env.measure(x, `700 11px ${titleFont}`)).some((l) => l.endsWith("\u2026"));
      let beside = right(owner ? 14.5 : 12.5, owner ? 11 : 0, tx - L + wide(label, 13, 700, titleFont) + 12, owner && size != null ? -2 : 0);
      if (beside && owner && !whole(full - beside.w) && whole(full)) beside = null;
      if (beside) ops.push(...beside.ops);
      const rw = beside?.w ?? 0, tw = full - rw, alone = !!share && !rw, note = about(tw, 11.5);
      const lines = note && single(label, 13, 15.5, 700, ink2, titleFont, tw) || rows(label, 13, 15.5, 700, ink2, titleFont, tw, owner ? 2 : note || alone ? 1 : 2);
      const name = lines.length;
      if (alone) lines.push(...rows(share, 13, 15.5, 700, ink2, font, tw, 1));
      if (note && lines.length < (h < 56 ? 2 : 3)) lines.push(...second(note, 11.5, 14.5, noteInk, tw));
      else if (note) cut = true;
      const room = h - (owner && size != null ? 14 : 10), high = lines.reduce((s, l) => s + l.lh, 0);
      if (high > room) for (const l of lines) l.lh *= room / high;
      const at = stacked(tx, lines, "left", size != null && owner ? -3 : 0);
      ops.push(...at);
      if (alone) behind(at[name], tw);
      if (owner) bar(-T - 8);
    }
    if ([node.reading, lifeSpan(node), node.sub, node.note].some((x) => x && !drawn.has(String(x)))) cut = true;
    let fs = Math.min(22, Math.round(h * 0.31)), large;
    for (const least = fs * 0.75; ; fs--) {
      large = wrapText(label, w - 10, h > 80 ? 3 : 2, (s) => env.measure(s, `700 ${fs}px ${titleFont}`));
      if (fs - 1 < least || !large.some((t) => t.endsWith("\u2026"))) break;
    }
    const far = [...body, ...stacked(0, large.map((t) => ({ t, size: fs, lh: fs * 1.18, weight: 700, fill: ink2, family: titleFont })), "center")];
    return { ops, far, cut };
  }

  // src/strings.js
  var en = {
    view: "View",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to view",
    back: "Back",
    fullscreen: "Full screen",
    exitFullscreen: "Exit full screen",
    wheelHint: "Hold Ctrl and scroll to zoom",
    wheelHintMac: "Hold \u2318 and scroll to zoom",
    touchHint: "Use two fingers to move the graph",
    centre: "centre",
    of: (i, n2) => `${i} of ${n2}`,
    linked: (n2) => `${n2} linked`,
    more: (n2, what) => `${n2} more${what ? ` ${what}` : ""}`,
    showing: (n2) => `Showing ${n2} more`,
    hiding: (n2) => `${n2} hidden`,
    parents: (n2, name) => `Show ${n2 === 1 ? "1 parent" : `${n2} parents`} of ${name}`,
    family: (n2, name) => `Show ${n2} more in the family of ${name}`,
    siblings: (n2, name) => `Show ${n2 === 1 ? "1 sibling" : `${n2} siblings`} of ${name}`,
    partners: (n2, name) => `Show ${n2} more from other marriages of ${name}`,
    recentre: (n2, name) => `Centre on ${name} to see ${n2} more`,
    holdings: (n2, name) => `Show ${n2} more linked to ${name}`,
    also: (n2, name) => `${name}, listed more than once`,
    hide: (name) => `Hide this branch of ${name}`,
    parentOf: (name) => `parent of ${name}`,
    childOf: (name) => `child of ${name}`,
    partnerOf: (name) => `partner of ${name}`,
    holds: (share, name) => share ? `holds ${share} of ${name}` : `holds ${name}`,
    heldBy: (share, name) => share ? `${share} held by ${name}` : `held by ${name}`,
    chargeOn: (what, name) => `${what || "charge"} on ${name}`,
    heirOf: (name) => `possible heir of ${name}`,
    hasHeir: (name) => `possible heir: ${name}`,
    link: "Link",
    spelling: "Spelling",
    spellings: (n2) => `${n2} more spellings`,
    noFurther: "no further links",
    born: "born",
    died: "died",
    graph: "Graph",
    related: (name) => name ? `related to ${name}` : "related",
    uncertain: "uncertain"
  };
  var hr = {
    view: "Prikaz",
    zoomIn: "Pove\u0107aj",
    zoomOut: "Smanji",
    fit: "Prika\u017Ei sve",
    back: "Natrag",
    fullscreen: "Cijeli zaslon",
    exitFullscreen: "Zatvori cijeli zaslon",
    wheelHint: "Za pove\u0107anje dr\u017Eite Ctrl i pomi\u010Dite kota\u010Di\u0107",
    wheelHintMac: "Za pove\u0107anje dr\u017Eite \u2318 i pomi\u010Dite kota\u010Di\u0107",
    touchHint: "Prikaz pomi\u010Dite s dva prsta",
    centre: "u sredi\u0161tu",
    of: (i, n2) => `${i} od ${n2}`,
    linked: (n2) => `povezano: ${n2}`,
    more: (n2, what) => `jo\u0161 ${n2}${what ? ` (${what})` : ""}`,
    showing: (n2) => `Prikazano jo\u0161: ${n2}`,
    hiding: (n2) => `Skriveno: ${n2}`,
    parents: (n2, name) => `Prika\u017Ei roditelje (${n2}): ${name}`,
    family: (n2, name) => `Prika\u017Ei obitelj (jo\u0161 ${n2}): ${name}`,
    siblings: (n2, name) => `Prika\u017Ei bra\u0107u i sestre (${n2}): ${name}`,
    partners: (n2, name) => `Prika\u017Ei druge brakove (jo\u0161 ${n2}): ${name}`,
    recentre: (n2, name) => `Sredi\u0161te na osobu ${name} (jo\u0161 ${n2})`,
    holdings: (n2, name) => `Prika\u017Ei jo\u0161 ${n2}: ${name}`,
    also: (n2, name) => `${name}, navedeno vi\u0161e puta`,
    hide: (name) => `Sakrij granu: ${name}`,
    parentOf: (name) => `roditelj osobe ${name}`,
    childOf: (name) => `dijete osobe ${name}`,
    partnerOf: (name) => `partner osobe ${name}`,
    holds: (share, name) => share ? `udio ${share}: ${name}` : `u vlasni\u0161tvu: ${name}`,
    heldBy: (share, name) => share ? `udio ${share} ima ${name}` : `vlasnik: ${name}`,
    chargeOn: (what, name) => `${what || "teret"}: ${name}`,
    heirOf: (name) => `mogu\u0107i nasljednik osobe ${name}`,
    hasHeir: (name) => `mogu\u0107i nasljednik: ${name}`,
    link: "Veza",
    spelling: "Oblik",
    spellings: (n2) => `jo\u0161 oblika: ${n2}`,
    noFurther: "nema daljnjih veza",
    born: "ro\u0111enje",
    died: "smrt",
    graph: "Graf",
    related: (name) => name ? `povezano: ${name}` : "povezano",
    uncertain: "nesigurno"
  };
  var LOCALES = { en, hr };
  var WORDS = {
    en: { sh: "Serbo-Croatian", hbs: "Serbo-Croatian", cnr: "Montenegrin" },
    hr: { sh: "srpskohrvatski", hbs: "srpskohrvatski", cnr: "crnogorski" }
  };
  function resolveStrings(locale, overrides) {
    const tag = String(locale ?? "en").replace(/[.@].*/, "").replace(/_/g, "-");
    const key = tag.toLowerCase().split("-")[0], own = overrides?.language, said = /* @__PURE__ */ new Map();
    const lists = {};
    const browser = (code) => {
      for (const l of [tag, "en"]) {
        try {
          const word = (lists[l] ?? (lists[l] = new Intl.DisplayNames([l, "en"], { type: "language", fallback: "none" }))).of(code);
          if (word) return word;
        } catch {
        }
      }
      return "";
    };
    const language = (code) => {
      if (!said.has(code)) said.set(code, own?.(code) || (WORDS[key] ?? WORDS.en)[String(code).toLowerCase().split(/[-_]/)[0]] || langTag(code) && browser(langTag(code)) || String(code));
      return said.get(code);
    };
    return { ...en, ...LOCALES[key] ?? {}, ...overrides ?? {}, language };
  }
  var TAGS = /* @__PURE__ */ new Map();
  function langTag(code) {
    if (!TAGS.has(code)) {
      let tag = "";
      try {
        if (/^[a-z]{2,3}([-_]|$)/i.test(code)) tag = Intl.getCanonicalLocales(String(code).replace(/_/g, "-"))[0];
      } catch {
      }
      TAGS.set(code, tag);
    }
    return TAGS.get(code);
  }
  var firstLang = (node) => [node?.lang].flat()[0];
  var languagesOf = (node, s) => (node.langLabel != null ? [String(node.langLabel)] : [node.lang].flat().filter(Boolean).map((code) => namer(s)(code) || String(code))).filter(Boolean);
  var PLAIN = /* @__PURE__ */ new Map();
  function namer(s) {
    const key = s.language ? null : Object.keys(LOCALES).find((k) => LOCALES[k] === s);
    if (key && !PLAIN.has(key)) PLAIN.set(key, resolveStrings(key).language);
    return s.language ?? PLAIN.get(key) ?? String;
  }
  function namesIn(text2, nodes) {
    const names = nodes.flatMap((n2) => {
      const lang = langTag(firstLang(n2)), t = String(n2?.label ?? "").trim();
      return [{ t, lang }, { t: String(n2?.reading ?? "").trim(), lang: lang && `${lang.split("-")[0]}-Latn`, of: t }];
    }).filter((n2) => n2.t);
    const out = [], letter = /[\p{L}\p{M}\p{N}]/u;
    let rest = String(text2 ?? ""), last = null;
    const behind = (n2, at) => rest.slice(0, at) === " (" || rest.slice(0, at) === ", " && /^(,|$)/.test(rest.slice(at + n2.t.length));
    const rank = (n2, at) => !n2.of ? 1 : n2.of === last && behind(n2, at) ? 2 : 0;
    while (names.length) {
      let at = -1, who = -1;
      names.forEach(({ t }, k) => {
        let i = rest.indexOf(t);
        while (i >= 0 && (i && letter.test(rest[i - 1]) || letter.test(rest[i + t.length] ?? " "))) i = rest.indexOf(t, i + 1);
        if (i < 0) return;
        const longer = who < 0 ? 0 : t.length - names[who].t.length;
        if (who < 0 || i < at || i === at && (longer > 0 || !longer && rank(names[k], i) > rank(names[who], i))) {
          at = i;
          who = k;
        }
      });
      if (who < 0) break;
      const [name] = names.splice(who, 1);
      names.push(name);
      if (at) out.push(rest.slice(0, at));
      out.push(name.lang ? { t: name.t, lang: name.lang } : name.t);
      last = name.of ? null : name.t;
      rest = rest.slice(at + name.t.length);
    }
    if (rest) out.push(rest);
    return out;
  }

  // src/looks.js
  var EN = resolveStrings("en");
  var INK = "#22202b";
  var MUTED = "rgba(34,32,43,0.66)";
  var PILL_MAX = 168;
  var CENTRE_MAX = 300;
  var BASE_R = { attestation: 8, concept: 18, referent: 20, element: 12, stub: 16 };
  function visualRadius(node, isCenter) {
    const base = isCenter ? 38 : BASE_R[node ? node.type : "text"] ?? 22;
    return base * (0.7 + 0.6 * (node?.popularity ?? 0.5));
  }
  function labelFontSize(node, isCenter) {
    const size = isCenter ? 19 : String(node.label ?? "").length > 7 ? 10.5 : 13;
    return Math.round(size * (0.85 + 0.3 * (node.popularity ?? 0.5)) * 2) / 2;
  }
  var OWN = /* @__PURE__ */ new Set(["concept", "referent", "attestation"]);
  function ringColor(node, env) {
    const { theme } = env;
    if (OWN.has(node.type)) return theme.nodeTypes?.[node.type]?.stroke ?? theme.accent;
    if (theme.ringBy === "family") {
      const c = theme.edgeFamilies?.[node.family ?? env.family]?.stroke;
      if (c) return c;
    }
    if (node.type === "given" && node.gender && theme.genderColors?.[node.gender]) return theme.genderColors[node.gender];
    return langColor(theme, firstLang(node));
  }
  var lineFont = (l, size, theme) => `${l.italic ? "italic " : ""}${l.weight} ${size}px ${theme.font}`;
  function stack(lines) {
    const total = lines.reduce((s, l) => s + l.lh, 0);
    const rest = total - lines[0].lh;
    let y = -total / 2, z = -rest / 2;
    return lines.map((l, i) => {
      const o = { ...l, y: y + l.lh / 2 + l.size * 0.35, mid: y + l.lh / 2, alone: z + l.lh / 2 + l.size * 0.35 };
      y += l.lh;
      if (i) z += l.lh;
      return o;
    });
  }
  function fitsDisc(lines, r, pad) {
    return lines.every((l) => {
      const far = Math.abs(l.mid) + l.size * 0.42;
      return far < r && l.w / 2 + pad <= Math.sqrt(r * r - far * far);
    });
  }
  function discLook(node, env) {
    const { theme, isCenter } = env;
    const type = node.type;
    const r = visualRadius(node, isCenter);
    const hero = isCenter && !!theme.centerFill && !OWN.has(type);
    const ink2 = hero ? theme.centerInk : theme.nodeLabel ?? INK;
    const muted = hero ? theme.centerSub ?? ink2 : theme.nodeSubLabel ?? MUTED;
    const line = (t, size2, weight, fill, italic = false) => {
      const font = lineFont({ italic, weight }, size2, theme);
      return { t, size: size2, weight, fill, italic, lh: size2 * 1.2, font, w: env.measure(t, font) };
    };
    const quiet = type === "concept" || type === "element";
    const widen = env.widen || hero;
    let size = widen && !isCenter ? Math.max(12, Math.round(13 * (0.85 + 0.3 * (node.popularity ?? 0.5)) * 2) / 2) : labelFontSize(node, isCenter);
    let main = line(String(node.label ?? ""), size, quiet ? 500 : 700, ink2, quiet);
    if (widen && isCenter) while (size > 11 && main.w > CENTRE_MAX - 32) main = line(main.t, size -= 0.5, main.weight, ink2, quiet);
    const extra = [], most = (isCenter ? CENTRE_MAX : PILL_MAX) - 28, wide = (px) => (t) => env.measure(t, lineFont({ weight: 500 }, px, theme));
    const add = (t, px) => {
      if (t) extra.push(line(widen ? truncateToWidth(t, most, wide(px)) : t, px, 500, muted));
    };
    add(node.reading && String(node.reading), isCenter ? 12 : 11);
    const langs = languagesOf(node, env.strings ?? EN), lpx = isCenter ? 11.5 : 10.5, some = (n3) => langs.slice(0, n3).join(", ") + (n3 < langs.length ? ` +${langs.length - n3}` : "");
    let n2 = isCenter ? langs.length : 1;
    while (n2 > 1 && wide(lpx)(some(n2)) > most) n2--;
    add(widen || !langTag(firstLang(node)) ? some(n2) : firstLang(node).toUpperCase(), lpx);
    const ipx = isCenter ? 11 : 10, leaning = (t) => env.measure(t, lineFont({ italic: true, weight: 400 }, ipx, theme));
    if (node.ipa) extra.push(line(`/${widen ? truncateToWidth(String(node.ipa), most - leaning("//"), leaning) : node.ipa}/`, ipx, 400, muted, true));
    const look = {
      kind: "disc",
      r,
      hw: r,
      hh: r,
      rr: r,
      hero,
      fill: hero ? theme.centerFill : theme.nodeFill ?? "#ffffff",
      ring: hero ? null : ringColor(node, env),
      lw: isCenter ? 2.6 : 1.6,
      dash: OWN.has(type) && type !== "attestation" ? theme.nodeTypes?.[type]?.dash ?? null : null,
      alpha: type === "element" ? theme.nodeTypes?.element?.opacity ?? 1 : 1,
      fitW: 2 * r - 4
    };
    if (type === "attestation") {
      look.lines = stack([main]);
      look.below = true;
      look.foot = { w: main.w, h: 16 };
      return look;
    }
    const shaped = type === "surname" || quiet || type === "referent";
    const options = [...extra.map((_, i) => [main, ...extra.slice(0, extra.length - i)]), ...!widen && node.reading && extra[1] ? [[main, extra[1]]] : [], [main]];
    if (!shaped) {
      for (const o of options) {
        const lines2 = stack(o);
        if (fitsDisc(lines2, r, 3)) {
          look.lines = lines2;
          if (o.length === options[0].length || !widen) return look;
          break;
        }
      }
    }
    if (!widen && !shaped) {
      const sub = r >= 20 && extra.find((l) => l.w <= 2 * r - 8);
      look.lines ?? (look.lines = stack(sub ? [main, sub] : [main]));
      return look;
    }
    const half = extra.length > 1 && node.reading && !isCenter ? 25 : Math.max(17, Math.min(r, isCenter ? 34 : 24));
    const lines = stack(isCenter ? options[0] : options.find((o) => o.reduce((s, l) => s + l.lh, 0) <= 2 * half - 3) ?? [main]);
    const tall = lines.reduce((s, l) => s + l.lh, 0);
    look.hh = Math.max(shaped ? 14 : half, tall / 2 + 4);
    const text2 = Math.min((isCenter ? CENTRE_MAX : PILL_MAX) - 24, Math.max(...lines.map((l) => l.w))), rr = look.rr = type === "surname" ? Math.min(9, look.hh) : look.hh;
    const need = lines.map((l) => l.w / 2 + 5 + rr - Math.sqrt(Math.max(0, rr * rr - Math.max(0, Math.abs(l.mid) + l.size * 0.4 - look.hh + rr) ** 2)));
    look.hw = Math.max(look.hh, text2 / 2 + (isCenter ? 16 : 12), Math.min((isCenter ? CENTRE_MAX : PILL_MAX) / 2, Math.max(...need)));
    look.fitW = 2 * look.hw - 18;
    look.lines = lines;
    return look;
  }
  function stubLook(node, env) {
    const { theme } = env;
    const toggle = !!node.toggle;
    const label = String(node.label ?? `+${node.count ?? ""}`);
    const size = 11.5;
    const font = lineFont({ weight: 700 }, size, theme), w = env.measure(label, font);
    const hh = (node.h ?? 26) / 2, hw = Math.max(node.w ? node.w / 2 : 0, hh, w / 2 + (toggle ? 7 : 11));
    const accent = theme.accent ?? theme.centerGlow, tone = toggle ? theme.link?.stroke ?? accent : accent;
    return {
      kind: "stub",
      hw,
      hh,
      rr: hh,
      r: hh,
      fill: theme.nodeFill ?? "#ffffff",
      ring: tone,
      lw: 1.3,
      dash: toggle ? null : [3, 2.5],
      lines: stack([{ t: label, size, weight: 700, fill: toggle || !theme.accent ? theme.nodeLabel ?? INK : tone, lh: size * 1.2, font, w }]),
      alpha: 1
    };
  }
  function nodeLook(node, env) {
    if (env.card) {
      const { w, h } = env.card, face = cardFace(node, env.card, env);
      return { kind: "card", hw: w / 2, hh: h / 2, rr: env.theme.card?.radius ?? 10, ...face };
    }
    if (node.type === "stub") return stubLook(node, env);
    if (node.type === "flag" || node.type === "image") {
      const r = visualRadius(node, env.isCenter);
      const foot = node.label ? { w: env.measure(String(node.label), `600 12px ${env.theme.font}`), h: 18 } : null;
      return { kind: node.type, r, hw: r, hh: r, rr: r, foot, fill: env.theme.nodeFill ?? "#ffffff", ring: env.theme.nodeTypes?.[node.type]?.stroke, lw: env.isCenter ? 2.4 : 1.6 };
    }
    return discLook(node, env);
  }

  // src/renderers/text.js
  var push = (map, key, v) => {
    const l = map.get(key);
    if (l) l.push(v);
    else map.set(key, [v]);
  };
  function drawLooks(ctx, items, theme, o = {}) {
    const levels = /* @__PURE__ */ new Map();
    for (const it of items) {
      const a = Math.round(it.opacity * it.look.alpha * 20) / 20;
      if (a > 0) push(levels, a, it);
    }
    ctx.save();
    ctx.setLineDash([]);
    for (const [alpha, all] of [...levels].sort((a, b) => a[0] - b[0])) {
      ctx.globalAlpha = alpha;
      const list = !o.sprite ? all : all.filter(({ look, x, y }) => {
        const s = o.sprite(look);
        if (s) ctx.drawImage(s.canvas, x - s.half, y - s.half, 2 * s.half, 2 * s.half);
        return !s;
      });
      ctx.beginPath();
      for (const { look, x, y } of list) outlinePath(ctx, x, y + 2, look, 0.4);
      ctx.fillStyle = theme.shadow ?? "rgba(30,30,45,0.12)";
      ctx.fill();
      const fills = /* @__PURE__ */ new Map(), rings2 = /* @__PURE__ */ new Map();
      for (const it of list) {
        push(fills, it.look.fill, it);
        if (it.look.ring) push(rings2, `${it.look.ring}|${it.look.lw}|${it.look.dash ?? ""}`, it);
      }
      for (const [fill, group] of fills) {
        ctx.beginPath();
        for (const { look, x, y } of group) outlinePath(ctx, x, y, look);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      for (const group of rings2.values()) {
        const { ring, lw, dash } = group[0].look;
        ctx.beginPath();
        for (const { look, x, y } of group) outlinePath(ctx, x, y, look);
        ctx.strokeStyle = ring;
        ctx.lineWidth = lw;
        ctx.setLineDash(dash ?? []);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      drawText(ctx, all, theme, o);
    }
    ctx.restore();
  }
  function drawText(ctx, list, theme, o) {
    const inside2 = /* @__PURE__ */ new Map(), outside = [];
    for (const it of list) {
      const { look, lp, x, y } = it;
      if (!look.lines || o.noText?.(it)) continue;
      const out = look.below || lp && !lp.inside && !lp.hidden;
      look.lines.forEach((l, i) => {
        if (i && o.noSub) return;
        const size = !i && lp?.size ? lp.size : l.size, font = size === l.size ? l.font : lineFont(l, size, theme);
        if (i) {
          push(inside2, font, [l.t, x, y + (out || lp?.hidden ? l.alone : l.y), l.fill]);
          return;
        }
        if (look.below) outside.push([l.t, x, y + look.hh + 13, theme.nodeLabel ?? l.fill, font]);
        else if (lp?.hidden) return;
        else if (out) outside.push([lp.text, x + lp.dx, y + lp.dy + size * 0.35, theme.nodeLabel ?? l.fill, font]);
        else push(inside2, font, [lp ? lp.text : l.t, x, y + l.y, l.fill]);
      });
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    let fill = "";
    for (const [font, texts] of inside2) {
      ctx.font = font;
      for (const [t, x, y, f2] of texts) {
        if (f2 !== fill) ctx.fillStyle = fill = f2;
        ctx.fillText(t, x, y);
      }
    }
    if (!outside.length) return;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = theme.labelBackground ?? theme.background;
    for (const [t, x, y, f2, font] of outside) {
      ctx.font = font;
      ctx.strokeText(t, x, y);
      ctx.fillStyle = f2;
      ctx.fillText(t, x, y);
    }
  }

  // src/assets.js
  var listeners = /* @__PURE__ */ new Set();
  function onAsset(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
  var tell = () => {
    for (const fn of listeners) fn();
  };
  function assetReady(fadeMs = 0) {
    tell();
    if (listeners.size) for (let t = 40; t < fadeMs + 40; t += 40) setTimeout(tell, t);
  }

  // src/flagStore.js
  var BASE = "/flags/";
  var cache = /* @__PURE__ */ new Map();
  var FADE_MS = 220;
  function configureFlagBase(path) {
    if (typeof path === "string" && path) BASE = path.endsWith("/") ? path : path + "/";
  }
  function resolveFlagUrl(val) {
    if (!val) return "";
    if (val.startsWith("http://") || val.startsWith("https://")) return val;
    return `${BASE}${val.toLowerCase()}.svg`;
  }
  function loadOne(iso) {
    const key = String(iso).toLowerCase();
    const hit = cache.get(key);
    if (hit) return hit.promise;
    const entry = { status: "loading", img: null, loadedAt: 0 };
    entry.promise = new Promise((resolve) => {
      if (typeof Image === "undefined") {
        entry.status = "error";
        resolve();
        return;
      }
      const img = new Image();
      img.onload = () => {
        entry.img = img;
        entry.status = "loaded";
        entry.loadedAt = Date.now();
        assetReady(FADE_MS);
        resolve();
      };
      img.onerror = () => {
        entry.status = "error";
        resolve();
      };
      img.src = resolveFlagUrl(iso);
    });
    cache.set(key, entry);
    return entry.promise;
  }
  function preload(isoList) {
    const uniq = [...new Set((isoList || []).filter(Boolean).map((s) => String(s).toLowerCase()))];
    return Promise.all(uniq.map(loadOne)).then(() => void 0);
  }
  function getFlag(iso) {
    if (!iso) return null;
    const key = String(iso).toLowerCase();
    const entry = cache.get(key);
    if (!entry) {
      loadOne(iso);
      return null;
    }
    if (entry.status !== "loaded") return null;
    const alpha = entry.loadedAt ? Math.min(1, (Date.now() - entry.loadedAt) / FADE_MS) : 1;
    return { img: entry.img, alpha };
  }
  function clearFlagCache() {
    cache.clear();
  }

  // src/renderers/flag.js
  var disc = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };
  function paintFlagDisc(ctx, iso, x, y, r, f2 = getFlag(iso)) {
    if (!f2) return;
    ctx.save();
    ctx.globalAlpha *= f2.alpha;
    disc(ctx, x, y, r);
    ctx.clip();
    ctx.drawImage(f2.img, x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
  function drawFlagNode(ctx, node, look, x, y, theme, noText) {
    const r = look.r;
    disc(ctx, x, y + 2, r + 0.5);
    ctx.fillStyle = theme.shadow ?? "rgba(30,30,45,0.12)";
    ctx.fill();
    disc(ctx, x, y, r);
    ctx.fillStyle = theme.badgeBacking ?? "#ffffff";
    ctx.fill();
    paintFlagDisc(ctx, node.imageUrl || node.iso2 || node.id, x, y, r);
    disc(ctx, x, y, r);
    ctx.strokeStyle = look.ring;
    ctx.lineWidth = look.lw;
    ctx.setLineDash([]);
    ctx.stroke();
    if (noText) return;
    ctx.font = `500 11px ${theme.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = theme.labelBackground ?? theme.background;
    ctx.strokeText(node.label ?? "", x, y + r + 14);
    ctx.fillStyle = theme.nodeLabel ?? "#22202b";
    ctx.fillText(node.label ?? "", x, y + r + 14);
  }
  function hasBadges(node) {
    return !!(node.countriesData || node.flags?.length || node.countries?.length);
  }
  function badgeSpots(node, look) {
    if (node.countriesData) {
      const top = Object.entries(node.countriesData).filter(([k, d2]) => k !== "world" && (d2?.bearers ?? 0) > 0).sort((a, b) => b[1].bearers - a[1].bearers).slice(0, 3);
      return top.map(([iso, d2], i) => {
        const a = i / top.length * Math.PI * 2 - Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a);
        const r = 4 + 4 * Math.sqrt(d2.bearers / top[0][1].bearers);
        const dist = reach(look, ux, uy) + r + 4;
        return { iso: iso.toUpperCase(), x: ux * dist, y: uy * dist, r };
      });
    }
    const list = (node.flags?.length ? node.flags : node.countries ?? []).filter(Boolean).slice(0, 3);
    const d = reach(look, Math.SQRT1_2, -Math.SQRT1_2) * Math.SQRT1_2;
    return list.map((iso, i) => ({ iso, x: d + (i - (list.length - 1) / 2) * 11, y: -d, r: 8 }));
  }
  function drawBadges(ctx, node, look, x, y, theme) {
    for (const b of badgeSpots(node, look)) drawFlagOrb(ctx, b.iso, x + b.x, y + b.y, b.r, theme);
  }
  function drawFlagOrb(ctx, iso, x, y, r, theme) {
    const f2 = getFlag(iso);
    if (!f2) return;
    disc(ctx, x, y, r + 1);
    ctx.fillStyle = theme.badgeBacking ?? "#ffffff";
    ctx.fill();
    paintFlagDisc(ctx, iso, x, y, r, f2);
    disc(ctx, x, y, r + 1);
    ctx.strokeStyle = theme.badgeBorder ?? "rgba(20,20,30,0.14)";
    ctx.lineWidth = 0.8;
    ctx.setLineDash([]);
    ctx.stroke();
  }

  // src/renderers/image.js
  var cache2 = /* @__PURE__ */ new Map();
  function drawImageNode(ctx, node, look, x, y, theme, noText) {
    const r = look.r;
    const bitmap = cache2.get(node.imageUrl);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (bitmap && bitmap !== "loading" && bitmap !== "error") {
      ctx.save();
      ctx.clip();
      ctx.drawImage(bitmap, x - r, y - r, r * 2, r * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = theme.nodeFill ?? "#020f20";
      ctx.fill();
      drawInitials(ctx, node.label, x, y, r, theme);
      if (node.imageUrl && !bitmap) load(node.imageUrl);
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = look.ring;
    ctx.lineWidth = look.lw;
    ctx.setLineDash([]);
    ctx.stroke();
    if (noText || !node.label) return;
    ctx.font = `600 12px ${theme.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = theme.labelBackground ?? theme.background;
    ctx.strokeText(node.label, x, y + r + 15);
    ctx.fillStyle = theme.nodeLabel ?? "#22202b";
    ctx.fillText(node.label, x, y + r + 15);
  }
  function drawInitials(ctx, label, x, y, r, theme) {
    const initials2 = String(label ?? "?").split(" ").map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
    ctx.fillStyle = theme.centerGlow;
    ctx.font = `700 ${Math.round(r * 0.6)}px ${theme.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials2, x, y);
  }
  function load(url) {
    cache2.set(url, "loading");
    fetch(url).then((r) => r.blob()).then((blob) => createImageBitmap(blob)).then((bitmap) => {
      cache2.set(url, bitmap);
      assetReady();
    }).catch(() => cache2.set(url, "error"));
  }

  // src/svg.js
  function escapeXml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
  }
  var f = (v) => Math.round(v * 10) / 10;
  function sceneToSVG(scene) {
    const out = [];
    const font = escapeXml(scene.font ?? "sans-serif");
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${f(scene.W)}" height="${f(scene.H)}" viewBox="${f(scene.vx ?? 0)} ${f(scene.vy ?? 0)} ${f(scene.W)} ${f(scene.H)}" font-family="${font}">`);
    out.push(`<rect x="${f(scene.vx ?? 0)}" y="${f(scene.vy ?? 0)}" width="${f(scene.W)}" height="${f(scene.H)}" ${ink("fill", scene.background)}/>`);
    out.push('<g class="mg-hulls">');
    for (const h of scene.hulls ?? []) {
      out.push(`<path d="${h.d}" ${ink("fill", h.color, h.alpha)} fill-rule="evenodd" ${ink("stroke", h.color, Math.min(1, h.alpha * 3))} stroke-width="1"/>`);
      if (h.label) out.push(`<text x="${f(h.lx)}" y="${f(h.ly - 4)}" text-anchor="middle" font-size="11" font-weight="600" ${ink("fill", h.color, h.labelAlpha)}>${escapeXml(h.label)}</text>`);
    }
    out.push("</g>");
    const words = [];
    out.push('<g class="mg-edges">');
    for (const e of scene.edges ?? []) {
      const dash = e.dash && e.dash.length ? ` stroke-dasharray="${e.dash.join(" ")}"` : "";
      const pen = `${ink("stroke", e.stroke, e.alpha)} stroke-width="${f(e.width)}"${dash}`;
      if (e.d) out.push(`<path d="${e.d}" fill="none" ${pen}/>`);
      else out.push(`<line x1="${f(e.x1)}" y1="${f(e.y1)}" x2="${f(e.x2)}" y2="${f(e.y2)}" ${pen}/>`);
      const ux = e.ux ?? (e.x2 - e.x1) / (Math.hypot(e.x2 - e.x1, e.y2 - e.y1) || 1), uy = e.uy ?? (e.y2 - e.y1) / (Math.hypot(e.x2 - e.x1, e.y2 - e.y1) || 1);
      if (e.arrow) {
        const a = Math.atan2(uy, ux), s = 7;
        const p = (dx, dy) => `${f(e.x2 + dx * Math.cos(a) - dy * Math.sin(a))},${f(e.y2 + dx * Math.sin(a) + dy * Math.cos(a))}`;
        out.push(`<polygon points="${p(0, 0)} ${p(-s, s / 2)} ${p(-s, -s / 2)}" ${ink("fill", e.stroke, e.alpha)}/>`);
      }
      const mx = e.mx ?? (e.x1 + e.x2) / 2, my = e.my ?? (e.y1 + e.y2) / 2;
      if (e.strike) {
        const px = -uy * 6, py = ux * 6;
        out.push(`<line x1="${f(mx + px)}" y1="${f(my + py)}" x2="${f(mx - px)}" y2="${f(my - py)}" ${ink("stroke", e.stroke)} stroke-width="1.6"/>`);
      }
      if (e.uncertain) {
        out.push(`<circle cx="${f(mx)}" cy="${f(my)}" r="6.5" ${ink("fill", scene.background)} ${ink("stroke", e.stroke)}/>`);
        out.push(`<text x="${f(mx)}" y="${f(my + 3)}" text-anchor="middle" font-size="9" font-weight="700" ${ink("fill", e.stroke)}>?</text>`);
      }
      if (e.label) {
        if (e.labelW) words.push(`<rect x="${f(mx - e.labelW / 2)}" y="${f(my - 26)}" width="${f(e.labelW)}" height="20" rx="10" ${ink("fill", scene.plate ?? scene.background)} ${ink("stroke", scene.accent)}/>`);
        words.push(`<text x="${f(mx)}" y="${f(my - 12)}" text-anchor="middle" font-size="11" font-weight="600" ${ink("fill", scene.ink)}>${escapeXml(e.label)}</text>`);
      }
    }
    out.push("</g>");
    out.push('<g class="mg-nodes">');
    for (const n2 of scene.nodes ?? []) {
      const op = n2.alpha != null && n2.alpha < 1 ? ` opacity="${Math.round(n2.alpha * 100) / 100}"` : "";
      if (n2.ops) {
        out.push(`<g data-id="${escapeXml(n2.id)}" transform="translate(${f(n2.x)} ${f(n2.y)})"${op}>${opsToSVG(n2.ops)}</g>`);
        continue;
      }
      out.push(`<g data-id="${escapeXml(n2.id)}"${op}>`);
      if (n2.shape === "pill") {
        out.push(`<rect x="${f(n2.x - n2.w / 2)}" y="${f(n2.y - n2.h / 2)}" width="${f(n2.w)}" height="${f(n2.h)}" rx="${f(n2.h / 2)}" ${ink("fill", n2.fill)} ${ink("stroke", n2.stroke)} stroke-width="${f(n2.strokeWidth ?? 1.4)}"/>`);
      } else {
        out.push(`<circle cx="${f(n2.x)}" cy="${f(n2.y)}" r="${f(n2.r)}" ${ink("fill", n2.fill)} ${ink("stroke", n2.stroke)} stroke-width="${f(n2.strokeWidth ?? 1.6)}"/>`);
      }
      if (n2.label) {
        out.push(`<text x="${f(n2.labelX ?? n2.x)}" y="${f(n2.labelY ?? n2.y)}" text-anchor="middle" dominant-baseline="middle" font-size="${f(n2.labelSize ?? 12)}" font-weight="700" ${ink("fill", n2.ink)}>${escapeXml(n2.label)}</text>`);
      }
      if (n2.sub) {
        out.push(`<text x="${f(n2.x)}" y="${f(n2.subY ?? n2.y + 11)}" text-anchor="middle" dominant-baseline="middle" font-size="7" font-weight="500" ${ink("fill", n2.subInk ?? n2.ink)}>${escapeXml(n2.sub)}</text>`);
      }
      out.push("</g>");
    }
    out.push("</g>");
    if (scene.captions?.length) {
      out.push('<g class="mg-captions">');
      for (const c of scene.captions) out.push(`<text x="${f(c.x)}" y="${f(c.y + 4)}" text-anchor="middle" font-size="11.5" font-weight="700" ${ink("fill", c.fill, c.alpha)}>${escapeXml(c.t)}</text>`);
      out.push("</g>");
    }
    out.push('<g class="mg-chips">');
    for (const c of scene.chips ?? []) {
      out.push(`<rect x="${f(c.x)}" y="${f(c.y)}" width="${f(c.w)}" height="${f(c.h)}" rx="${f(c.h / 2)}" ${ink("fill", c.fill)} ${ink("stroke", c.stroke)} stroke-width="0.9"/>`);
      out.push(`<text x="${f(c.x + c.w / 2)}" y="${f(c.y + c.h / 2)}" text-anchor="middle" dominant-baseline="middle" font-size="${c.size ?? 9}" font-weight="500" ${ink("fill", c.ink)}>${escapeXml(c.label)}</text>`);
    }
    out.push("</g>");
    out.push(...words, "</svg>");
    return out.join("\n");
  }

  // src/ops.js
  var paths = /* @__PURE__ */ new Map();
  function path2d(d) {
    if (typeof Path2D === "undefined") return null;
    let p = paths.get(d);
    if (!p) paths.set(d, p = new Path2D(d));
    return p;
  }
  function paintOps(ctx, ops) {
    let font = "";
    ctx.setLineDash([]);
    ctx.textBaseline = "alphabetic";
    for (const o of ops) {
      if (o.k === "box") {
        ctx.beginPath();
        roundRectPath(ctx, o.x, o.y, o.w, o.h, o.r ?? 0);
        if (o.fill) {
          ctx.fillStyle = o.fill;
          ctx.fill();
        }
        if (o.stroke && o.lw !== 0) {
          ctx.strokeStyle = o.stroke;
          ctx.lineWidth = o.lw ?? 1;
          if (o.dash) ctx.setLineDash(o.dash);
          ctx.stroke();
          if (o.dash) ctx.setLineDash([]);
        }
      } else if (o.k === "text") {
        const f2 = o.f ?? (o.f = `${o.italic ? "italic " : ""}${o.weight ?? 400} ${o.size}px ${o.family}`);
        if (f2 !== font) {
          ctx.font = f2;
          font = f2;
        }
        ctx.fillStyle = o.fill;
        ctx.textAlign = o.align ?? "left";
        ctx.fillText(o.t, o.x, o.y);
      } else if (o.k === "path") {
        const p = path2d(o.d);
        if (!p) continue;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.scale(o.s ?? 1, o.s ?? 1);
        if (o.fill) {
          ctx.fillStyle = o.fill;
          ctx.fill(p);
        }
        if (o.stroke) {
          ctx.strokeStyle = o.stroke;
          ctx.lineWidth = o.lw ?? 1.8;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke(p);
        }
        ctx.restore();
      }
    }
  }
  var n = (v) => Math.round(v * 100) / 100;
  var ANCHOR = { center: "middle", right: "end" };
  function ink(kind, c, alpha) {
    if (c === "transparent") return `${kind}="none"`;
    const hex = /^(#[\da-f]{6})([\da-f]{2})$/i.exec(c), rgba = /^rgba\(((?:[\d.%\s]+,){2}[\d.%\s]+)(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
    const all = Math.round(1e3 * (alpha ?? 1) * (hex ? parseInt(hex[2], 16) / 255 : rgba?.[2] ?? 1)) / 1e3;
    return `${kind}="${hex?.[1] ?? (rgba ? `rgb(${rgba[1]})` : escapeXml(c))}"${all < 1 ? ` ${kind}-opacity="${all}"` : ""}`;
  }
  function opsToSVG(ops) {
    return ops.map((o) => {
      const paint = (o.fill ? ink("fill", o.fill) : 'fill="none"') + (o.stroke && o.lw !== 0 ? ` ${ink("stroke", o.stroke)} stroke-width="${n(o.lw ?? 1)}"${o.dash ? ` stroke-dasharray="${o.dash.join(" ")}"` : ""}` : "");
      if (o.k === "box") return `<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" rx="${n(Math.min(o.r ?? 0, o.w / 2, o.h / 2))}" ${paint}/>`;
      if (o.k === "path") return `<path d="${o.d}" transform="translate(${n(o.x)} ${n(o.y)}) scale(${n(o.s ?? 1)})" stroke-linecap="round" stroke-linejoin="round" ${paint}/>`;
      const anchor = ANCHOR[o.align] ? ` text-anchor="${ANCHOR[o.align]}"` : "";
      return `<text x="${n(o.x)}" y="${n(o.y)}"${anchor} font-size="${n(o.size)}" font-weight="${o.weight ?? 400}"${o.italic ? ' font-style="italic"' : ""} font-family="${escapeXml(o.family)}" ${ink("fill", o.fill)}>${escapeXml(o.t)}</text>`;
    }).join("");
  }

  // src/chips.js
  var CHIP_H = 20;
  var CHIP_FONT_PX = 11;
  function layoutChips(chips, x, y, r, opts) {
    if (!chips || !chips.length) return [];
    const max = opts.max ?? 4;
    const gap = opts.gap ?? 4;
    const padX = opts.padX ?? 7;
    const h = CHIP_H;
    const shown = chips.filter((c) => c && (opts.showSuppressed || c.status !== "suppressed" && c.status !== "excluded"));
    if (!shown.length) return [];
    let list = shown;
    if (shown.length > max) {
      const keep = shown.slice(0, Math.max(0, max - 1));
      const rest = shown.slice(keep.length);
      list = [...keep, { id: "+more", label: `+${rest.length}`, overflow: true, count: rest.length, hidden: rest }];
    }
    const items = list.map((c) => ({ chip: c, w: Math.ceil(opts.measure(String(c.label ?? "")) + padX * 2), h }));
    const rowWidth = opts.rowWidth ?? Math.max(2 * r + 70, 170);
    const rows = [];
    let cur = [], curW = 0;
    for (const it of items) {
      const add = (cur.length ? gap : 0) + it.w;
      if (cur.length && curW + add > rowWidth) {
        rows.push({ items: cur, w: curW });
        cur = [];
        curW = 0;
      }
      curW += (cur.length ? gap : 0) + it.w;
      cur.push(it);
    }
    if (cur.length) rows.push({ items: cur, w: curW });
    const out = [];
    let top = y + r + 6;
    for (const row of rows) {
      let left = x - row.w / 2;
      for (const it of row.items) {
        out.push({ chip: it.chip, x: left, y: top, w: it.w, h });
        left += it.w + gap;
      }
      top += h + gap;
    }
    return out;
  }
  function hitTestChips(px, py, boxes, pad = 0) {
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad) {
        return { nodeId: b.nodeId, chip: b.chip };
      }
    }
    return null;
  }
  function drawChip(ctx, box, theme, state = {}) {
    const { x, y, w, h, chip } = box;
    const active = state.active;
    ctx.save();
    ctx.setLineDash(chip.overflow ? [2, 2] : []);
    ctx.beginPath();
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = active ? theme.accent ?? theme.centerGlow : theme.chipFill ?? theme.nodeFill ?? "#fff";
    ctx.fill();
    ctx.lineWidth = active ? 1.4 : 0.9;
    ctx.strokeStyle = active ? theme.accent ?? theme.centerGlow : theme.chipStroke ?? theme.badgeBorder ?? "rgba(20,20,30,0.2)";
    ctx.stroke();
    ctx.fillStyle = active ? theme.chipActiveInk ?? "#fff" : theme.chipInk ?? theme.nodeLabel ?? "#22202b";
    ctx.font = `500 ${CHIP_FONT_PX}px ${theme.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(chip.label ?? ""), x + w / 2, y + h / 2 + 0.5);
    if (chip.status === "disputed" || chip.status === "suppressed" || chip.status === "excluded") {
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h / 2);
      ctx.lineTo(x + w - 4, y + h / 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawChipBatch(ctx, boxes, theme) {
    const buckets = /* @__PURE__ */ new Map();
    for (const b of boxes) {
      const a = Math.round((b.opacity ?? 1) * 20) / 20;
      if (a <= 0) continue;
      let l = buckets.get(a);
      if (!l) buckets.set(a, l = []);
      l.push(b);
    }
    const rr = (b) => roundRectPath(ctx, b.x, b.y, b.w, b.h, b.h / 2);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 ${CHIP_FONT_PX}px ${theme.font}`;
    for (const [a, list] of buckets) {
      ctx.globalAlpha = a;
      ctx.beginPath();
      for (const b of list) rr(b);
      ctx.fillStyle = theme.chipFill ?? theme.nodeFill ?? "#fff";
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = theme.chipStroke ?? theme.badgeBorder ?? "rgba(20,20,30,0.2)";
      ctx.beginPath();
      let dashed = false;
      for (const b of list) {
        if (b.chip.overflow) dashed = true;
        else rr(b);
      }
      ctx.setLineDash([]);
      ctx.stroke();
      if (dashed) {
        ctx.beginPath();
        for (const b of list) if (b.chip.overflow) rr(b);
        ctx.setLineDash([2, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = theme.chipInk ?? theme.nodeLabel ?? "#22202b";
      let struck = false;
      for (const b of list) {
        ctx.fillText(String(b.chip.label ?? ""), b.x + b.w / 2, b.y + b.h / 2 + 0.5);
        const st = b.chip.status;
        if (st === "disputed" || st === "suppressed" || st === "excluded") struck = true;
      }
      if (struck) {
        ctx.beginPath();
        for (const b of list) {
          const st = b.chip.status;
          if (st !== "disputed" && st !== "suppressed" && st !== "excluded") continue;
          ctx.moveTo(b.x + 4, b.y + b.h / 2);
          ctx.lineTo(b.x + b.w - 4, b.y + b.h / 2);
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // src/hulls.js
  function convexHull(points2) {
    const pts = points2.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (pts.length <= 2) return pts;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    }
    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }
  function hullPolygon(circles, pad = 12, samples = 12) {
    const pts = [];
    for (const c of circles) {
      const R = c.r + pad;
      for (let i = 0; i < samples; i++) {
        const a = i / samples * Math.PI * 2;
        pts.push([c.x + R * Math.cos(a), c.y + R * Math.sin(a)]);
      }
    }
    return convexHull(pts);
  }
  function outlineCircles(o) {
    const ix = o.hw - o.rr, iy = o.hh - o.rr, out = [];
    for (const sx of ix > 0.5 ? [-1, 1] : [0]) for (const sy of iy > 0.5 ? [-1, 1] : [0]) out.push({ x: o.x + sx * ix, y: o.y + sy * iy, r: o.rr });
    return out;
  }
  var CLEAR = 5;
  var ROUND = 26;
  var REACH = 60;
  var FAR = 1e4;
  function soft2(a, b, k) {
    const h = k - Math.abs(a - b);
    return Math.min(a, b) - (h > 0 ? h * h / (4 * k) : 0);
  }
  function groupAreas(own, others, pad = 12, tight = false, mates = []) {
    if (!own.length) return [];
    const poly = hullPolygon(own.flatMap(outlineCircles), pad), n2 = poly.length;
    if (n2 < 3) return [];
    const sides = new Float64Array(n2 * 4);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < n2; i++) {
      const [x, y] = poly[i], [u, v] = poly[(i + 1) % n2], l = Math.hypot(u - x, v - y);
      sides.set([x, y, (u - x) / l, (v - y) / l], i * 4);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    const reaches = (o) => {
      if (o.x + o.hw < x0 - CLEAR || o.x - o.hw > x1 + CLEAR || o.y + o.hh < y0 - CLEAR || o.y - o.hh > y1 + CLEAR) return false;
      for (let s = 0; s < sides.length; s += 4) {
        const ux = sides[s + 2], uy = sides[s + 3];
        if (ux * (o.y - sides[s + 1]) - uy * (o.x - sides[s]) + Math.abs(uy) * (o.hw - o.rr) + Math.abs(ux) * (o.hh - o.rr) + o.rr < -CLEAR) return false;
      }
      return true;
    };
    const strangers = others.filter(reaches), among = strangers.concat(mates.filter(reaches));
    if (!among.length) return [{ own, rings: [poly] }];
    const size = (x1 - x0) * (y1 - y0), least = own.reduce((m, o) => Math.min(m, o.hw, o.hh), Infinity) + pad;
    const cell = Math.max(2, Math.sqrt(size / 1e6), Math.min(1.2 * least, Math.max(5, Math.min(10, Math.sqrt(size / 5e3)))));
    const left = x0 - 1.5 * cell, top = y0 - 1.5 * cell, w = Math.ceil((x1 - left) / cell) + 3, h = Math.ceil((y1 - top) / cell) + 3;
    const member = new Float32Array(w * h).fill(FAR), other = new Float32Array(w * h).fill(FAR), edge = new Float32Array(w * h).fill(FAR);
    const crowd = tight || strangers.length > 2 * own.length;
    const near = (o, r, nearest, line) => {
      const i0 = Math.max(0, Math.floor((o.x - o.hw - r - left) / cell)), i1 = Math.min(w - 1, Math.ceil((o.x + o.hw + r - left) / cell));
      const j0 = Math.max(0, Math.floor((o.y - o.hh - r - top) / cell)), j1 = Math.min(h - 1, Math.ceil((o.y + o.hh + r - top) / cell));
      for (let j = j0; j <= j1; j++) {
        const dy = Math.abs(top + j * cell - o.y) - o.hh + o.rr;
        for (let i = i0, k = j * w + i0; i <= i1; i++, k++) {
          const dx = Math.abs(left + i * cell - o.x) - o.hw + o.rr, d = (dx > 0 && dy > 0 ? Math.sqrt(dx * dx + dy * dy) : Math.max(dx, dy)) - o.rr;
          if (d < nearest[k]) nearest[k] = d;
          if (line) line[k] = soft2(line[k], d - CLEAR, ROUND);
        }
      }
    };
    for (const o of among) near(o, CLEAR + ROUND, other, edge);
    for (const o of own) near(o, Math.max(pad + CLEAR, crowd ? REACH : 0) + ROUND, member);
    const from = new Float32Array(h).fill(-Infinity), to = new Float32Array(h).fill(Infinity);
    for (let j = 0; j < h; j++) for (let s = 0; s < sides.length; s += 4) {
      const uy = sides[s + 3], c = sides[s + 2] * (top + j * cell - sides[s + 1]) + uy * sides[s] - ROUND;
      if (uy > 1e-9) to[j] = Math.min(to[j], c / uy);
      else if (uy < -1e-9) from[j] = Math.max(from[j], c / uy);
      else if (c < 0) to[j] = -Infinity;
    }
    const depth = (k) => {
      const i = k % w, j = (k - i) / w, x = left + i * cell, y = top + j * cell, m = member[k], e = edge[k];
      let d = FAR;
      if (x < from[j] || x > to[j]) for (let s = 0; s < sides.length && d > -2 * cell; s += 4) d = Math.min(d, sides[s + 2] * (y - sides[s + 1]) - sides[s + 3] * (x - sides[s]));
      const cut = soft2(crowd ? soft2(d, REACH - m, ROUND) : d, e, ROUND), round = Math.min(pad - m, (other[k] - m) / 2), blend = 14 * Math.max(0, Math.min(1, 1 - e / ROUND));
      return Math.min(-soft2(-cut, -round, blend), other[k] - Math.min(CLEAR, m));
    };
    const D = new Float32Array(w * h).fill(NaN), part = new Int32Array(w * h), todo = new Int32Array(w * h), parts = [];
    const at = (k) => D[k] === D[k] ? D[k] : D[k] = depth(k);
    for (const o of own) {
      const k = Math.floor((o.y - top) / cell) * w + Math.floor((o.x - left) / cell);
      const start = [k, k + 1, k + w, k + w + 1].reduce((a, b) => at(b) > at(a) ? b : a);
      if (at(start) <= 0) continue;
      if (part[start]) {
        parts[part[start] - 1].push(o);
        continue;
      }
      const p = parts.push([o]);
      let n3 = 0;
      const go = (c) => {
        if (!part[c] && at(c) > 0) {
          part[c] = p;
          todo[n3++] = c;
        }
      };
      go(start);
      while (n3) {
        const c = todo[--n3];
        go(c - 1);
        go(c + 1);
        go(c - w);
        go(c + w);
      }
    }
    if (parts.length > 1) return parts.flatMap((some) => groupAreas(some, strangers, pad, crowd, mates.concat(...parts.filter((p) => p !== some)))).sort((a, b) => b.own.length - a.own.length);
    for (let k = 0; k < D.length; k++) if (!part[k] && !(D[k] <= 0)) D[k] = -1;
    const space = (r) => Math.abs(r.reduce((s, p, i) => {
      const q = r[(i + 1) % r.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0)) / 2;
    const rings2 = outlines(D, w, h).map((r) => sparse(r.map(([i, j]) => [left + i * cell, top + j * cell]))).filter((r) => r.length > 2).sort((a, b) => space(b) - space(a));
    return parts.length && rings2.length ? [{ own: parts[0], rings: rings2.filter((r, i) => !i || space(r) > 150) }] : [];
  }
  function inside(ring, x, y) {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const ay = ring[i][1], by = ring[j][1];
      if (ay > y !== by > y && x < (ring[j][0] - ring[i][0]) * (y - ay) / (by - ay) + ring[i][0]) odd = !odd;
    }
    return odd;
  }
  function extent(line) {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const [x, y] of line) {
      b.x0 = Math.min(b.x0, x);
      b.y0 = Math.min(b.y0, y);
      b.x1 = Math.max(b.x1, x);
      b.y1 = Math.max(b.y1, y);
    }
    return b;
  }
  function outlines(D, w, h) {
    const next = new Int32Array(w * h * 2).fill(-1), starts = [], out = [];
    const pass = (a, b) => Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1);
    const spot = (key) => {
      const down = key % 2, a = (key - down) / 2, t = D[a] / (D[a] - D[a + (down ? w : 1)]), i = a % w, j = (a - i) / w;
      return down ? [i, j + t] : [i + t, j];
    };
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i, on = D[a] > 0;
      if (on === D[a + 1] > 0 && on === D[a + w] > 0 && on === D[a + w + 1] > 0) continue;
      const c = [a, a + 1, a + w + 1, a + w], out2 = [], into = [];
      for (let k = 0; k < 4; k++) {
        const x = D[c[k]] > 0, y = D[c[(k + 1) % 4]] > 0;
        if (x && !y) out2.push(k);
        else if (y && !x) into.push(k);
      }
      const at = (k) => pass(c[k], c[(k + 1) % 4]), full = out2.length > 1 && D[c[0]] + D[c[1]] + D[c[2]] + D[c[3]] > 0;
      for (const k of out2) {
        next[at(k)] = at(out2.length === 1 ? into[0] : (k + (full ? 1 : 3)) % 4);
        starts.push(at(k));
      }
    }
    for (const start of starts) {
      const ring = [];
      for (let k = start; next[k] >= 0; ) {
        ring.push(spot(k));
        const to = next[k];
        next[k] = -1;
        k = to;
      }
      if (ring.length) out.push(ring);
    }
    return out;
  }
  function sparse(ring) {
    const out = [], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), step = Math.min(7, ring.reduce((s, p, i) => s + far(p, ring[(i + 1) % ring.length]), 0) / 16);
    for (const p of ring) if (!out.length || far(p, out[out.length - 1]) >= step) out.push(p);
    return out;
  }
  function roundCorners(ring) {
    const n2 = ring.length;
    return n2 < 3 ? [] : ring.map((p, i) => {
      const towards = (q) => {
        const k = Math.min(0.5, 12 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1));
        return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      };
      return [towards(ring[(i + n2 - 1) % n2]), p, towards(ring[(i + 1) % n2])];
    });
  }
  function traceCurve(ctx, curve) {
    curve.forEach(([s, p, e], i) => {
      if (i) ctx.lineTo(s[0], s[1]);
      else ctx.moveTo(s[0], s[1]);
      ctx.quadraticCurveTo(p[0], p[1], e[0], e[1]);
    });
    if (curve.length) ctx.closePath();
  }
  function curveD(curve) {
    const f2 = (p) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`;
    let d = "", at = "";
    for (const [s, p, e] of curve) {
      const from = f2(s);
      if (from !== at) d += (d ? "L" : "M") + from;
      at = f2(e);
      d += `Q${f2(p)} ${at}`;
    }
    return d && `${d}Z`;
  }
  function hullLabelSpot(poly, w, taken = [], rate = () => 0) {
    const hw = w / 2, hh = 7, { x0, y0, x1, y1 } = extent(poly);
    const near = taken.filter((b) => b.x + b.hw > x0 - w - 12 && b.x - b.hw < x1 + w + 12 && b.y + b.hh > y0 - 28 && b.y - b.hh < y1 + 28);
    const sides = poly.map((p, i) => {
      const q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return { p, q, l, ux: (q[1] - p[1]) / l, uy: (p[0] - q[0]) / l };
    });
    const line = sides.flatMap(({ p, q, l, ux, uy }) => {
      const n2 = Math.ceil(l / 160);
      return Array.from({ length: l < 12 ? 0 : 2 * n2 - 1 }, (_, j) => {
        const t = 0.5 + (j % 2 ? -1 : 1) * Math.ceil(j / 2) / (2 * n2);
        return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, ux, uy];
      });
    });
    sides.forEach((s, i) => {
      const r = sides[(i || sides.length) - 1], up = s.ux * r.ux < 0 ? { ux: 0, uy: Math.sign(s.uy + r.uy) } : Math.abs(r.ux) < Math.abs(s.ux) ? r : s;
      line.push([...s.p, up.ux, up.uy]);
    });
    const steep = Math.max(8, hw / 8), aside = (u) => Math.max(-1, Math.min(1, steep * u));
    let best = null, least = Infinity;
    for (const [x, y, ux, uy] of line.sort((a, b) => Math.abs(a[2]) - Math.abs(b[2]))) {
      const at = { x: x + 4 * ux + hw * aside(ux), y: y + 4 * uy + hh * aside(uy), hw };
      if (least === 0 && at.y > best.y - 4) continue;
      if (near.some((b) => Math.abs(b.x - at.x) < b.hw + hw + 4 && Math.abs(b.y - at.y) < b.hh + hh + 2)) continue;
      const r = rate(at);
      if (r < least || r === least && best && at.y < best.y - 4) {
        best = at;
        least = r;
      }
    }
    return best;
  }

  // src/view.js
  function fitTo(b, v) {
    const w = Math.max(40, v.W - v.pad.l - v.pad.r), h = Math.max(40, v.H - v.pad.t - v.pad.b);
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const ideal = Math.min(w / bw, h / bh);
    const whole = ideal >= v.min - 1e-6, scale = whole ? Math.min(v.max, ideal) : v.part ?? v.min;
    const axis = (lo, hi, size, off2, at) => {
      const len = (hi - lo) * scale;
      if (len <= size + 0.5) return off2 + (size - len) / 2 - lo * scale;
      return Math.min(off2 - lo * scale, Math.max(off2 + size - hi * scale, off2 + size / 2 - at * scale));
    };
    return {
      scale,
      whole,
      panX: axis(b.x0, b.x1, w, v.pad.l, v.anchor.x),
      panY: axis(b.y0, b.y1, h, v.pad.t, v.anchor.y)
    };
  }
  function nudge(view, b, v, ok) {
    const s = view.scale, most = {
      panX: [v.pad.l - b.x0 * s, v.W - v.pad.r - b.x1 * s],
      panY: [v.pad.t - b.y0 * s, v.H - v.pad.b - b.y1 * s]
    };
    if (ok(view)) return view;
    for (let k = 1; k <= 8; k++) for (const axis of ["panY", "panX"]) for (const end of most[axis]) {
      const moved = { ...view, [axis]: view[axis] + (end - view[axis]) * k / 8 };
      if (ok(moved)) return moved;
    }
  }
  function clampPan(view, b, W, H, keep = 80) {
    const { scale } = view;
    const k = (len) => Math.min(keep, len * scale / 2);
    return {
      scale,
      panX: Math.min(W - k(b.x1 - b.x0) - b.x0 * scale, Math.max(k(b.x1 - b.x0) - b.x1 * scale, view.panX)),
      panY: Math.min(H - k(b.y1 - b.y0) - b.y0 * scale, Math.max(k(b.y1 - b.y0) - b.y1 * scale, view.panY))
    };
  }
  function mixView(a, b, t) {
    const scale = a.scale * (b.scale / a.scale) ** t;
    const k = Math.abs(b.scale - a.scale) > 1e-6 ? (scale - a.scale) / (b.scale - a.scale) : t;
    return { scale, panX: a.panX + (b.panX - a.panX) * k, panY: a.panY + (b.panY - a.panY) * k };
  }

  // src/renderer.js
  var DEFAULT_PERF = {
    maxDpr: 2,
    // cap device pixel ratio (fill cost grows with dpr²)
    labelMinScale: 0.5,
    // below this zoom, only the centre keeps its label
    cardMinScale: 0.6,
    // below this zoom, cards show just the name, in large letters
    chipMinScale: 0.6,
    // below this zoom, chips are not drawn
    widenMaxNodes: 400,
    // up to this many nodes, a disc grows into a pill to fit its name
    floatMaxNodes: 80,
    // the theme's resting float is switched off above this many nodes
    floatMs: 4e3,
    // and it fades out after this long; then nothing is redrawn until something happens
    layerCache: true,
    // when nothing moves, the scene is drawn once to an offscreen layer and blitted
    layerMaxPixels: 3,
    // layer budget, in multiples of the on-screen canvas area
    layerMinMs: 2,
    // scenes that draw faster than this are not worth a layer
    motionLOD: true,
    // while a large scene animates: no chips, sub-labels, edge marks or areas behind groups, dashes drawn solid
    lodMinNodes: 150
  };
  var FRAME = 1e3 / 60;
  var LAYER_SIDE = 8192;
  var LAYER_AREA = 4096 * 4096;
  var clock = () => typeof performance !== "undefined" ? performance.now() : Date.now();
  var BESIDE = 20;
  var CAPTION_PX = 11.5;
  var captionLines = (c) => (c.lines ?? [c.t]).map((t, i, all) => ({ t, y: c.y + (i - (all.length - 1) / 2) * 13 }));
  var sideOf = (look, lp) => BESIDE + Math.max(look.hw, look.foot ? look.foot.w / 2 : 0, lp?.box && !lp.inside ? Math.abs(lp.dx) + (lp.box.x1 - lp.box.x0) / 2 : 0);
  var belongs = (n2, set) => set.has(n2.id) || (n2.type !== "stub" ? false : n2.toggle === "also" ? set.has(n2.of) : n2.toggle ? null : !!n2.members?.length && n2.members.every((id) => set.has(id)));
  var hits = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  var Renderer = class {
    /**
     * @param {HTMLElement} container
     * @param {object}      theme  resolveTheme() output
     * @param {object}      [perf] overrides of DEFAULT_PERF
     */
    constructor(container, theme, perf = {}) {
      this.theme = theme;
      this.perf = { ...DEFAULT_PERF, ...perf };
      this.canvas = document.createElement("canvas");
      this.canvas.style.cssText = "width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;";
      container.appendChild(this.canvas);
      this.ctx = this.canvas.getContext("2d");
      this._rafId = null;
      this._running = false;
      this._panX = 0;
      this._panY = 0;
      this._scale = 1;
      this.springNodes = /* @__PURE__ */ new Map();
      this.nodes = [];
      this.edges = [];
      this.groups = [];
      this.links = [];
      this.captions = [];
      this.cards = null;
      this.routes = null;
      this.families = null;
      this.quiet = null;
      this.guide = null;
      this.centerId = null;
      this._loading = false;
      this.hoveredId = null;
      this.focusedId = null;
      this.selectedId = null;
      this.hoveredEdgeId = null;
      this.selectedEdgeId = null;
      this.focusedEdgeId = null;
      this.hoveredChip = null;
      this.focusedChip = null;
      this.trail = null;
      this.highlightSet = null;
      this.nodeAlpha = null;
      this.edgeAlpha = null;
      this.labelPlacement = /* @__PURE__ */ new Map();
      this.backEdges = /* @__PURE__ */ new Set();
      this.showSuppressed = false;
      this.chipsFor = "all";
      this.chipMax = 4;
      this.showRings = true;
      this.widen = true;
      this.percent = void 0;
      this.strings = void 0;
      this.reducedMotion = false;
      this.onFrame = null;
      this.nodeState = /* @__PURE__ */ new Map();
      this.edgeGeom = /* @__PURE__ */ new Map();
      this.linkGeom = /* @__PURE__ */ new Map();
      this.chipBoxes = [];
      this._styles = null;
      this._pairs = null;
      this._looks = /* @__PURE__ */ new Map();
      this._chipCache = /* @__PURE__ */ new Map();
      this._areas = null;
      this._measureCache = /* @__PURE__ */ new Map();
      this._measure = (t, f2) => this.measure(t, f2);
      this._dirty = true;
      this._sceneVersion = 0;
      this.looksVersion = 0;
      this._motionSeq = 0;
      this._slowFrames = 0;
      this._thin = false;
      this._geomKey = null;
      this._layer = null;
      this._spare = null;
      this._tidy = false;
      this._drawCost = 0;
      this._lastScaleChange = -1e9;
      this._lastScale = 1;
      this._floatUntil = 0;
      this._stirred = false;
      this._viewAnim = null;
      this.interacting = false;
      this.W = 0;
      this.H = 0;
      this.onResize = null;
      this._watchDpr();
      this._resize();
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(container);
      this._offAsset = onAsset(() => this.invalidate());
    }
    // ── Waking and sleeping ──────────────────────────────────────────────────
    /** The scene changed (data, styles, labels, filter, theme): redraw and drop the cached layer. */
    invalidate() {
      this._sceneVersion++;
      this._dirty = true;
      this.wake();
    }
    /** Only overlays or the view changed (hover, focus, selection, pan): the cached layer stays valid. */
    invalidateOverlay() {
      this._dirty = true;
      this.wake();
    }
    /** Looks and edge styles depend on theme, centre, showSuppressed and backEdges: recompute lazily. */
    invalidateStyles() {
      this._looks.clear();
      this.invalidateScene();
    }
    /** Another scene under the same theme: nodes whose circumstances are as before keep their look. */
    invalidateScene() {
      this._styles = this._pairs = null;
      this._chipCache.clear();
      this.looksVersion++;
      this.invalidate();
    }
    /** A node's record was changed in place. */
    forgetLook(id) {
      this._looks.delete(id);
    }
    /** Nodes got new targets: let the resting float run again for a while. */
    stir() {
      this._stirred = true;
      this.invalidate();
    }
    get loading() {
      return this._loading;
    }
    set loading(on) {
      this._loading = !!on;
      this.invalidateOverlay();
    }
    start() {
      this._running = true;
      this.wake();
    }
    /** Ask for a frame. At rest no frame is scheduled, so an idle graph costs nothing. */
    wake() {
      if (!this._running || this._rafId != null) return;
      this._rafId = requestAnimationFrame((now) => {
        this._rafId = null;
        this.frame(now);
        if (this._busy || this._dirty) this.wake();
        else this._lastFrame = null;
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
        for (const [text2, w] of of) if (Math.abs(this.ctx.measureText(text2).width - w) > 0.01) return false;
      }
      return true;
    }
    /** Cached text width for a CSS font string. */
    measure(text2, font) {
      let of = this._measureCache.get(font);
      if (!of || of.size > 5e3) this._measureCache.set(font, of = /* @__PURE__ */ new Map());
      let w = of.get(text2);
      if (w == null) {
        this.ctx.font = font;
        of.set(text2, w = this.ctx.measureText(text2).width);
      }
      return w;
    }
    /** Follow the device pixel ratio (another monitor, browser zoom). */
    _watchDpr() {
      const w = typeof window !== "undefined" ? window : null;
      const raw = w?.devicePixelRatio || 1;
      this._dpr = Math.min(this.perf.maxDpr, raw);
      this._dprQuery?.removeEventListener?.("change", this._onDpr);
      this._onDpr = () => {
        this._watchDpr();
        this._resize();
        this.invalidate();
      };
      try {
        this._dprQuery = w?.matchMedia?.(`(resolution: ${raw}dppx)`);
        this._dprQuery?.addEventListener?.("change", this._onDpr);
      } catch {
      }
    }
    _resize() {
      const dpr = this._dpr;
      const W = this.canvas.offsetWidth || this.canvas.parentElement?.offsetWidth || 600;
      const H = this.canvas.offsetHeight || this.canvas.parentElement?.offsetHeight || 400;
      if (W === this.W && H === this.H && this.canvas.width === Math.round(W * dpr)) return;
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
      const was = { W: this.W, H: this.H };
      this.W = W;
      this.H = H;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.invalidate();
      if (this.onResize && (was.W !== W || was.H !== H)) this.onResize(W, H, was);
      if (this._running && was.W) this.frame();
    }
    get containerSize() {
      return { W: this.W, H: this.H };
    }
    // ── View ─────────────────────────────────────────────────────────────────
    get view() {
      return { panX: this._panX, panY: this._panY, scale: this._scale };
    }
    setView(v) {
      this._panX = v.panX;
      this._panY = v.panY;
      this._scale = v.scale;
      this.invalidateOverlay();
    }
    /** Move to a view over `ms` (at once under reduced motion). */
    animateView(to, ms = 320) {
      const from = this.view;
      const far = Math.abs(to.panX - from.panX) + Math.abs(to.panY - from.panY) > 0.5 || Math.abs(to.scale / from.scale - 1) > 1e-3;
      this._viewAnim = null;
      if (!far || this.reducedMotion || !ms || !this._running) {
        this.setView(to);
        return;
      }
      this._viewAnim = { from, to, ms, t0: null };
      this.invalidateOverlay();
    }
    /** Where the view is heading (or is). */
    get viewTarget() {
      return this._viewAnim ? this._viewAnim.to : this.view;
    }
    _stepView(now) {
      const a = this._viewAnim;
      if (!a) return;
      a.t0 ?? (a.t0 = now);
      const t = Math.min(1, Math.max(0, (now - a.t0) / a.ms));
      const v = t === 1 ? a.to : mixView(a.from, a.to, 1 - (1 - t) ** 3);
      this._panX = v.panX;
      this._panY = v.panY;
      this._scale = v.scale;
      if (t === 1) this._viewAnim = null;
      this._dirty = true;
    }
    // ── Frame ────────────────────────────────────────────────────────────────
    /** One animation step + draw when needed. Exposed for tests/benchmarks. */
    frame(now = clock()) {
      const gap = this._lastFrame == null ? FRAME : now - this._lastFrame, steps = Math.max(0, Math.min(15, gap / FRAME));
      this._lastFrame = now;
      let moving = false, floating = false;
      if (this.reducedMotion) {
        for (const s of this.springNodes.values()) {
          if (s.x !== s.targetX || s.y !== s.targetY || s.opacity !== s.targetOpacity) {
            s.x = s.targetX;
            s.y = s.targetY;
            s.opacity = s.targetOpacity;
            s.vx = s.vy = s.vOpacity = 0;
            moving = true;
          }
        }
      } else if (this.interacting && this.nodes.length <= this.perf.floatMaxNodes && this._settled()) {
        for (const s of this.springNodes.values()) {
          s.vx = 0;
          s.vy = 0;
        }
      } else {
        floating = this._float(now, steps);
        tickSprings(this.springNodes, this.theme.spring, this.theme.opacitySpring, steps);
        moving = floating || settleSprings(this.springNodes);
      }
      for (const [id, s] of this.springNodes) {
        if (s.opacity < 0.01 && s.targetOpacity === 0) this.springNodes.delete(id);
      }
      if (moving) this._motionSeq++;
      else if (this._movingNow) this._dirty = true;
      if (this._movingNow) this._keepPace(gap, moving);
      this._movingNow = moving;
      this._stepView(now);
      if (this._scale !== this._lastScale) {
        this._lastScale = this._scale;
        this._lastScaleChange = now;
      }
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
      if (this._stirred) {
        this._stirred = false;
        this._floatUntil = now + this.perf.floatMs;
        this._floatT0 ?? (this._floatT0 = now);
      }
      const left = this._floatUntil - now;
      const fl = this.theme.float ?? (this.theme.spring.idleNoise ? { amp: this.theme.spring.idleNoise * 0.9, speed: 0.02 } : null);
      if (left <= 0 || !fl?.amp || this.cards || this.springNodes.size < 2 || this.nodes.length > this.perf.floatMaxNodes) return false;
      const amp = fl.amp * Math.min(1, left / 1200) * steps, t = (now - this._floatT0) / FRAME * fl.speed;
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
    lookOf(n2) {
      let had = this._looks.get(n2.id);
      if (had?.version === this.looksVersion) return had.look;
      const card = this.cards?.get(n2.id), isCenter = n2.id === this.centerId, widen = this.widen, family2 = this.families?.get(n2.id);
      if (!had || had.n !== n2 || had.card !== card || had.isCenter !== isCenter || had.widen !== widen || had.family !== family2) {
        const look = nodeLook(n2, {
          theme: this.theme,
          measure: this._measure,
          isCenter,
          widen,
          family: family2,
          card,
          percent: this.percent,
          strings: this.strings
        });
        this._looks.set(n2.id, had = { n: n2, card, isCenter, widen, family: family2, look });
      }
      had.version = this.looksVersion;
      return had.look;
    }
    _styleMap() {
      if (!this._styles) {
        const st = /* @__PURE__ */ new Map(), colours = /* @__PURE__ */ new Map();
        const state = { showSuppressed: this.showSuppressed, backEdges: this.backEdges, routes: this.routes };
        let animated = false;
        for (const e of this.edges) {
          const s = resolveEdgeStyle(e, this.theme, state), route = this.routes?.get(e.id);
          if (route && !route.arrow) s.arrow = false;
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
      const inHand = this.chipsFor === "focus" ? `${this.hoveredId}|${this.focusedId}|${this.hoveredChip?.nodeId}` : "";
      const key = `${this._motionSeq}|${this._sceneVersion}|${chips}|${inHand}`;
      if (key === this._geomKey) return;
      this._geomKey = key;
      const ns = this.nodeState;
      const live = /* @__PURE__ */ new Set();
      for (const n2 of this.nodes) {
        const s = this.springNodes.get(n2.id);
        if (!s) continue;
        live.add(n2.id);
        const look = this.lookOf(n2);
        let o = ns.get(n2.id);
        if (!o) ns.set(n2.id, o = { x: 0, y: 0, opacity: 1 });
        o.x = s.x;
        o.y = s.y;
        o.opacity = Math.max(0, Math.min(1, s.opacity)) * (this.nodeAlpha ? this.nodeAlpha(n2.id) : 1);
        o.hw = look.hw;
        o.hh = look.hh;
        o.rr = look.rr;
        o.visualRadius = look.r ?? Math.max(look.hw, look.hh);
      }
      for (const id of ns.keys()) if (!live.has(id)) ns.delete(id);
      const styles = this._styleMap();
      this._pairs ?? (this._pairs = pairEdges(this.edges, this.routes));
      this.edgeGeom = computeEdgeGeometry(this.edges, ns, (e) => styles.get(e.id)?.arrow ?? false, this.routes, this._pairs);
      this.linkGeom = /* @__PURE__ */ new Map();
      for (const l of this.links) {
        const g = ns.has(l.from) && ns.has(l.to) ? routeGeometry(l.route, ns) : null;
        if (g) this.linkGeom.set(l.id, g);
      }
      this._updateChips(chips);
    }
    _chipsVisibleFor(n2) {
      if (!n2.chips || !n2.chips.length || this.chipsFor === "none") return false;
      if (this.chipsFor === "focus") {
        return n2.id === this.centerId || n2.id === this.hoveredId || n2.id === this.focusedId || this.hoveredChip && this.hoveredChip.nodeId === n2.id;
      }
      return true;
    }
    /** Chip boxes relative to a node, cached per node until styles change. */
    chipOffsets(n2) {
      const c = this._chipCache.get(n2.id);
      if (c && c.chips === n2.chips) return c.boxes;
      const look = this.lookOf(n2);
      const font = `500 ${CHIP_FONT_PX}px ${this.theme.font}`;
      const boxes = layoutChips(n2.chips, 0, 0, look.hh, {
        max: this.chipMax,
        showSuppressed: this.showSuppressed,
        rowWidth: Math.max(2 * look.hw + 50, 170),
        measure: (t) => this.measure(t, font)
      });
      this._chipCache.set(n2.id, { chips: n2.chips, boxes });
      return boxes;
    }
    _updateChips(on) {
      const out = [];
      if (on) {
        for (const n2 of this.nodes) {
          if (!this._chipsVisibleFor(n2)) continue;
          const o = this.nodeState.get(n2.id);
          if (!o || o.opacity < 0.3) continue;
          for (const b of this.chipOffsets(n2)) {
            out.push({ nodeId: n2.id, chip: b.chip, x: o.x + b.x, y: o.y + b.y, w: b.w, h: b.h, opacity: o.opacity });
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
      const add = (x0, y0, x1, y1) => {
        b.x0 = Math.min(b.x0, x0);
        b.y0 = Math.min(b.y0, y0);
        b.x1 = Math.max(b.x1, x1);
        b.y1 = Math.max(b.y1, y1);
      };
      for (const n2 of this.nodes) {
        const o = this.nodeState.get(n2.id);
        if (!o || o.opacity < 0.01) continue;
        const side = sideOf(this.lookOf(n2));
        add(o.x - side, o.y - o.hh - 26, o.x + side, o.y + o.hh + 26);
      }
      for (const c of this.chipBoxes) add(c.x - 4, c.y - 4, c.x + c.w + 4, c.y + c.h + 4);
      for (const c of this.captions) add(c.x - c.hw - 4, c.y - c.hh - 4, c.x + c.hw + 4, c.y + c.hh + 4);
      for (const p of this.labelPlacement.values()) if (p.box && !p.inside) add(p.box.x0, p.box.y0, p.box.x1, p.box.y1);
      for (const [id, g] of [...this.edgeGeom, ...this.linkGeom]) {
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
          if (!cached && this._cacheable()) this._layerSoon();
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
      if (!lod) this._drawHulls(ctx);
      else if (this.groups?.length) this._groupAreas(1);
      this._drawLinks(ctx);
      const seen = (g) => {
        if (g.pts) {
          const p = g.pts;
          let x0 = p[0][0], x1 = x0, y0 = p[0][1], y1 = y0;
          for (const [x, y] of p) {
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
          return x0 - 8 < clip.x1 && x1 + 8 > clip.x0 && y0 - 8 < clip.y1 && y1 + 8 > clip.y0;
        }
        return Math.min(g.x1, g.x2) - 8 < clip.x1 && Math.max(g.x1, g.x2) + 8 > clip.x0 && Math.min(g.y1, g.y2) - 8 < clip.y1 && Math.max(g.y1, g.y2) + 8 > clip.y0;
      };
      const styles = this._styleMap();
      drawEdges(ctx, this.edges.filter((e) => {
        const g = this.edgeGeom.get(e.id);
        return g && !g.twin && (!styles.get(e.id).quiet || this.inHand(e)) && seen(g);
      }), this.nodeState, this.theme, {
        geometry: this.edgeGeom,
        styles,
        edgeAlpha: this.edgeAlpha,
        lod,
        thin: lod && this._thin ? 0.99 / (this._scale * this._dpr) : 0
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
      if (!this.quiet?.size || (this.hoveredId ?? this.focusedId ?? this.selectedId ?? this.hoveredEdgeId ?? this.selectedEdgeId ?? this.focusedEdgeId) == null) return "";
      return this.edges.filter((e) => this.quiet.has(e.id) && this.inHand(e)).map((e) => e.id).join();
    }
    /** Hovered / selected / focused edges and chips, the way to the centre, highlight, hover and focus rings. */
    _drawOverlay(ctx, lod = false) {
      this._drawTrail(ctx);
      const ids = [this.hoveredEdgeId, this.selectedEdgeId, this.focusedEdgeId].filter(Boolean), words = [];
      if (ids.length) {
        const set = new Set(ids);
        drawEdges(ctx, this.edges.filter((e) => set.has(e.id)), this.nodeState, this.theme, {
          geometry: this.edgeGeom,
          styles: this._styleMap(),
          edgeAlpha: this.edgeAlpha,
          hoveredEdgeId: this.hoveredEdgeId,
          selectedEdgeId: this.selectedEdgeId,
          focusedEdgeId: this.focusedEdgeId,
          words
        });
      }
      if (ids.length || this.trail) this._drawAbove(ctx, /* @__PURE__ */ new Set([...this.trail?.edges ?? [], ...ids]), lod);
      for (const [g, label] of words) drawEdgeLabel(ctx, g, label, this.theme);
      if (this.trail) {
        for (const id of this.trail.nodes) if (id !== this.centerId && id !== this.hoveredId && id !== this.selectedId) this._ring(ctx, id, 0.5, this.theme.path ?? this.theme.accent, 0.9, 1.8);
      }
      const hc = this.hoveredChip, fc = this.focusedChip;
      if (hc || fc) {
        for (const b of this.chipBoxes) {
          const active = hc && hc.nodeId === b.nodeId && hc.chipId === b.chip.id || fc && fc.nodeId === b.nodeId && fc.chipId === b.chip.id;
          if (!active) continue;
          ctx.save();
          ctx.globalAlpha = b.opacity;
          drawChip(ctx, b, this.theme, { active: true });
          ctx.restore();
        }
      }
      const { theme } = this, accent = theme.accent ?? theme.centerGlow;
      const both = (id) => [id, ...this.repeats?.get(id) ?? []];
      if (this.highlightSet) for (const id of this.highlightSet) this._ring(ctx, id, 3.5, accent, 0.9, 2.2);
      if (this.selectedId) for (const id of both(this.selectedId)) this._ring(ctx, id, 2.5, theme.path ?? accent, 1, 2.6);
      if (this.hoveredId && this.hoveredId !== this.selectedId) this._ring(ctx, this.hoveredId, 2.5, theme.path ?? accent, 0.6, 2);
      if (this.focusedId) this._ring(ctx, this.focusedId, 6.5, theme.focusRing ?? accent, 1, 2.2);
    }
    _cacheable() {
      return this.perf.layerCache && !this._movingNow && !this._loading && !this._animatedEdges && this.nodes.length > 0 && this._drawCost > this.perf.layerMinMs;
    }
    /** Make the layer, or put it right, once nothing has happened for a moment. */
    _layerSoon() {
      clearTimeout(this._crispTimer);
      this._crispTimer = setTimeout(() => {
        this._tidy = true;
        this.invalidateOverlay();
      }, 160);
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
      if (this._boundsKey !== key) {
        this._boundsKey = key;
        this._bounds = this._sceneBounds();
      }
      const all = this._bounds;
      const L = this._layer?.key === key ? this._layer : null, tidy = this._tidy;
      this._tidy = false;
      const holds = (m) => {
        const v = this.viewRect(m);
        return Math.max(v.x0, all.x0) >= L.x0 - 0.5 && Math.min(v.x1, all.x1) <= L.x1 + 0.5 && Math.max(v.y0, all.y0) >= L.y0 - 0.5 && Math.min(v.y1, all.y1) <= L.y1 + 0.5;
      };
      if (L && holds(0)) {
        const zooming = this._viewAnim || (this._now ?? 0) - this._lastScaleChange < 140;
        const good = L.scale === sc ? !L.margin || holds(L.margin / 2) : false;
        if (good) return L;
        if (L.scale === sc ? !tidy : zooming && sc / L.scale > 0.4 && sc / L.scale < 2.6) {
          this._layerSoon();
          return L;
        }
      }
      const snap = ({ x0, y0, x1, y1 }) => {
        const x = (this._panX + x0 * sc) * dpr, y = (this._panY + y0 * sc) * dpr;
        return { x0: x0 - (x - Math.floor(x)) / k, y0: y0 - (y - Math.floor(y)) / k, x1, y1 };
      };
      let b = snap(all), pw = Math.ceil((b.x1 - b.x0) * k), ph = Math.ceil((b.y1 - b.y0) * k), margin = 0;
      const { width: cw, height: ch } = this.canvas, room = Math.min(this.perf.layerMaxPixels * cw * ch, Math.max(LAYER_AREA, 1.21 * cw * ch));
      if (pw * ph > room || pw > LAYER_SIDE || ph > LAYER_SIDE) {
        margin = Math.max(0, Math.min((Math.sqrt(room / (cw * ch)) - 1) / 2 - 5e-3, (LAYER_SIDE / Math.max(cw, ch) - 1) / 2));
        const v = snap(this.viewRect(margin));
        pw = Math.floor(W * dpr * (1 + 2 * margin));
        ph = Math.floor(H * dpr * (1 + 2 * margin));
        b = { x0: v.x0, y0: v.y0, x1: v.x0 + pw / k, y1: v.y0 + ph / k };
      }
      if (!(pw > 0 && ph > 0) || pw > LAYER_SIDE || ph > LAYER_SIDE) return null;
      if (margin && L?.margin === margin && L.scale === sc && L.canvas.width === pw && L.canvas.height === ph && this._slideLayer(L, b, k)) return L;
      const canvas = this._layer?.canvas ?? document.createElement("canvas");
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const ctx = canvas.getContext("2d");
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
      const canvas = this._spare ?? document.createElement("canvas");
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext("2d");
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
      grad.addColorStop(1, aura.replace(/[\d.]+\)$/, "0)"));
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
      [0.22, 0.38, 0.5].forEach((f2, i) => {
        ctx.globalAlpha = 0.14 - i * 0.03;
        ctx.beginPath();
        ctx.ellipse(this.W / 2, this.H / 2, g.rx * f2, g.ry * f2, 0, 0, Math.PI * 2);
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
          far = Math.max(far, Math.hypot(s.x - s.targetX, 3 * s.vx), Math.hypot(s.y - s.targetY, 3 * s.vy));
        }
        alpha *= Math.max(0, Math.min(1, (40 - far) / 32));
        if (alpha < 0.01) continue;
        areas ?? (areas = this._groupAreas());
        const mine = (areas.get(g.id) ?? []).map((a) => ({ group: g, ...a, alpha: Math.min(alpha, Math.max(...Array.from(a.own, (id) => this.nodeState.get(id)?.opacity ?? 0))) }));
        const main = mine.find((a) => a.at && a.alpha === alpha) ?? mine.find((a) => a.at);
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
      for (const n2 of this.nodes) {
        const s = this.springNodes.get(n2.id);
        if (!s || s.targetOpacity * (this.nodeAlpha ? this.nodeAlpha(n2.id) : 1) < 0.05) continue;
        nodes.push({ n: n2, x: s.targetX, y: s.targetY });
        key += `;${n2.id},${Math.round(s.targetX * 4)},${Math.round(s.targetY * 4)}`;
      }
      const state = { key, groups: this.groups, captions: this.captions, labels: this.labelPlacement }, { sight } = this;
      if (Object.keys(state).some((k) => state[k] !== this._areas?.[k])) this._areas = { ...state, sight, of: /* @__PURE__ */ new Map(), todo: [...this.groups] };
      else if (this._areas.sight !== sight) {
        if (!this._areas.todo) for (const a of [...this._areas.of.values()].flat()) a.at = null;
        Object.assign(this._areas, { sight, todo: this._areas.todo ?? [] });
      }
      const { of, todo } = this._areas;
      if (!todo) return of;
      for (const q of nodes) {
        const { n: n2, x, y } = q, k = this.lookOf(n2), lp = this.labelPlacement.get(n2.id);
        const add = (x02, y02, x12, y12) => q.boxes.push({ x: (x02 + x12) / 2, y: (y02 + y12) / 2, hw: (x12 - x02) / 2, hh: (y12 - y02) / 2, rr: 0 });
        q.boxes = [{ id: n2.id, x, y, hw: k.hw, hh: k.hh, rr: k.rr }];
        if (k.foot) add(x - k.foot.w / 2, y + k.hh, x + k.foot.w / 2, y + k.hh + k.foot.h);
        if (lp?.box && !lp.inside) add(lp.box.x0, lp.box.y0, lp.box.x1, lp.box.y1);
        if (n2.chips?.length && (this.chipsFor === "all" || this.chipsFor === "focus" && n2.id === this.centerId)) for (const b of this.chipOffsets(n2)) add(x + b.x, y + b.y, x + b.x + b.w, y + b.y + b.h);
      }
      while (todo.length) {
        if (steps-- < 1) return null;
        const g = todo.shift(), set = new Set(g.members), own = [], others = [];
        for (const { n: n2, boxes } of nodes) {
          const is = belongs(n2, set);
          if (is) own.push(boxes[0]);
          else if (is === false) others.push(...boxes);
        }
        of.set(g.id, groupAreas(own, others, g.padding ?? 12).map(({ own: own2, rings: rings2 }) => ({ own: new Set(own2.map((o) => o.id)), rings: rings2, curves: rings2.map(roundCorners), at: null })));
      }
      if (steps-- < 1) return null;
      const spots = this.groups.flatMap((g) => g.label ? of.get(g.id).map((area, rank) => ({ g, area, rank, box: extent(area.rings[0]) })) : []).sort((a, b) => a.rank - b.rank);
      const taken = [...this.captions, ...nodes.flatMap((q) => q.boxes)], up = 19 + Math.max(12, ...this.groups.map((g) => g.padding ?? 12));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const { boxes } of nodes) for (const b of boxes) {
        x0 = Math.min(x0, b.x - b.hw - 12);
        y0 = Math.min(y0, b.y - b.hh - up);
        x1 = Math.max(x1, b.x + b.hw + 12);
        y1 = Math.max(y1, b.y + b.hh + 12);
      }
      const over = (q, x, y, hw) => x + hw > q.x0 && x - hw < q.x1 && y + 7 > q.y0 && y - 7 < q.y1, whole = (q, x, y, hw) => x - hw >= q.x0 && x + hw <= q.x1 && y - 7 >= q.y0 && y + 7 <= q.y1;
      const rate = ({ g, area }, { x, y, hw }, most) => {
        let r = (x - hw < x0 || x + hw > x1 || y - 7 < y0 - 12 || y + 7 > y1 ? 8 : 0) + (y - 7 < y0 ? 2 : 0), mine = Infinity, other = Infinity;
        if (sight && (!whole(sight.window, x, y, hw) || sight.buttons && over(sight.buttons, x, y, hw))) r += 8;
        if (this.captions.some((c) => Math.abs(c.y - y) < c.hh + 7 && Math.abs(c.x - x) < c.hw + hw + 16)) r += 2;
        if (r > most) return Infinity;
        const text2 = { x0: x - hw, y0: y, x1: x + hw, y1: y };
        if (spots.some((s) => s.g !== g && hits(s.box, text2) && [-hw, 0, hw].some((dx) => inside(s.area.rings[0], x + dx, y)))) r += 4;
        if (r > most) return Infinity;
        for (const { boxes: [o] } of nodes) {
          const d = Math.hypot(Math.max(0, Math.abs(x - o.x) - hw - o.hw + o.rr), Math.max(0, Math.abs(y - o.y) - 7 - o.hh + o.rr)) - o.rr;
          if (area.own.has(o.id)) mine = Math.min(mine, d);
          else other = Math.min(other, d);
        }
        if (mine > other) r += 1;
        return r > most ? Infinity : r;
      };
      const place = (spot, ...how) => hullLabelSpot(convexHull(spot.area.rings[0]), this.measure(String(spot.g.label), `600 11px ${this.theme.font}`), ...how);
      const put = (spot, at) => {
        if (at) taken.push({ ...spot.area.at = at, hh: 7 });
      };
      for (const spot of spots) put(spot, place(spot, taken, (at) => rate(spot, at, spot.rank ? 0 : 3)));
      for (const g of this.groups) if (g.label && of.get(g.id).length && of.get(g.id).every((a) => !a.at)) {
        const all = spots.filter((s) => s.g === g), free = all.map((s) => ({ s, at: place(s, taken, (at) => rate(s, at, Infinity)) })).filter((x) => x.at);
        const best = free.sort((a, b) => rate(a.s, a.at, Infinity) - rate(b.s, b.at, Infinity))[0];
        if (best) put(best.s, best.at);
        else all[0].area.at = place(all[0]);
      }
      this._areas.todo = null;
      return of;
    }
    _drawHulls(ctx) {
      if (!this.groups || !this.groups.length) return;
      const theme = this.theme;
      const a = theme.hullAlpha ?? 0.08;
      for (const h of this.hullShapes()) {
        const color = h.group.color ?? theme.hullColor ?? theme.accent ?? "#0d9488";
        ctx.save();
        ctx.beginPath();
        for (const curve of h.curves) traceCurve(ctx, curve);
        ctx.globalAlpha = a * h.alpha;
        ctx.fillStyle = color;
        ctx.fill("evenodd");
        ctx.globalAlpha = Math.min(1, a * 3) * h.alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
        ctx.stroke();
        if (h.at && this._scale >= this.perf.labelMinScale) {
          ctx.globalAlpha = Math.min(1, 0.95 * h.labelAlpha);
          ctx.fillStyle = color;
          ctx.font = `600 11px ${theme.font}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(h.group.label), h.at.x, h.at.y);
        }
        ctx.restore();
      }
    }
    /** Lines that are not data: stems to toggles, and couples known only from a shared child (dashed). */
    _drawLinks(ctx) {
      if (!this.linkGeom.size) return;
      const link = this.theme.link ?? { stroke: this.theme.edgeTypes?._fallback?.stroke ?? "#8b9ab3", width: 1.4 };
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
      ctx.lineJoin = "round";
      ctx.setLineDash([]);
      ctx.beginPath();
      for (const id of t.edges) {
        const g = this.edgeGeom.get(id);
        if (g) tracePath(ctx, g, g.full);
      }
      ctx.stroke();
      ctx.restore();
    }
    /** A line in hand is in front of other lines, but not of the nodes, headings and spellings that it runs behind. Pale ones stay as they are: drawn twice they would be stronger. */
    _drawAbove(ctx, ids, lod) {
      const lines = this.edges.filter((e) => ids.has(e.id) && this.edgeGeom.has(e.id)).map((e) => {
        const g = this.edgeGeom.get(e.id);
        return { ends: [e.from, e.to], pts: g.full ?? g.pts ?? [[g.x1, g.y1], [g.x2, g.y2]] };
      });
      const met = ({ x: bx, y: by, hw, hh, rr = 0 }, id) => {
        const box = { x: bx, y: by, hw: hw + 2, hh: hh + 2, rr: rr + 2 };
        return lines.some(({ ends, pts }) => !ends.includes(id) && pts.some(([x, y], i) => i > 0 && crosses(box, ...pts[i - 1], x, y)));
      };
      const over = new Set(this.nodes.filter((n2) => {
        const o = this.nodeState.get(n2.id);
        return o && o.opacity >= 0.5 && met(o, n2.id);
      }).map((n2) => n2.id));
      if (over.size) this._drawNodes(ctx, this.viewRect(), lod, over);
      this._drawCaptions(ctx, (c) => !(this.captionAlpha?.(c.family) < 0.5) && met(c));
      const chips = lod ? [] : this.chipBoxes.filter((b) => b.opacity >= 0.5 && met({ x: b.x + b.w / 2, y: b.y + b.h / 2, hw: b.w / 2, hh: b.h / 2, rr: b.h / 2 }));
      if (chips.length) drawChipBatch(ctx, chips, this.theme);
    }
    /** `only`: a set of ids, or all. */
    _drawNodes(ctx, clip, lod, only = null) {
      const small = this._scale < this.perf.labelMinScale, far = this._scale < this.perf.cardMinScale;
      const names = [], rest = [];
      let centre = null;
      for (const node of this.nodes) {
        const o = this.nodeState.get(node.id);
        if (!o || o.opacity < 0.01 || only && !only.has(node.id)) continue;
        const look = this.lookOf(node), lp = this.labelPlacement.get(node.id) ?? null, side = sideOf(look, lp);
        if (!hits({ x0: o.x - side, y0: o.y - o.hh - 40, x1: o.x + side, y1: o.y + o.hh + 40 }, clip)) continue;
        const it = { node, look, x: o.x, y: o.y, opacity: o.opacity, lp };
        if (node.id === this.centerId) centre = it;
        else if (it.look.kind === "disc" || it.look.kind === "stub") names.push(it);
        else rest.push(it);
      }
      const noText = (it) => small && it.node.id !== this.centerId && it.look.kind !== "stub";
      const one = (it) => {
        const { node, look, x, y } = it;
        if (look.kind === "disc" || look.kind === "stub") {
          drawLooks(ctx, [it], this.theme, { noText });
          return;
        }
        ctx.save();
        ctx.globalAlpha = it.opacity;
        if (look.kind === "card") {
          ctx.translate(x, y);
          paintOps(ctx, far ? look.far : look.ops);
        } else if (look.kind === "flag") drawFlagNode(ctx, node, look, x, y, this.theme, noText(it));
        else drawImageNode(ctx, node, look, x, y, this.theme, noText(it));
        ctx.restore();
      };
      for (const it of rest) one(it);
      if (names.length) drawLooks(ctx, names, this.theme, { noText, noSub: lod, sprite: lod ? (look) => this._sprite(look) : null });
      if (!small) {
        for (const it of names) if (hasBadges(it.node)) {
          ctx.save();
          ctx.globalAlpha = it.opacity;
          drawBadges(ctx, it.node, it.look, it.x, it.y, this.theme);
          ctx.restore();
        }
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
      if (this._spriteKey !== `${px}|${this.theme.shadow}`) {
        this._spriteKey = `${px}|${this.theme.shadow}`;
        this._sprites = /* @__PURE__ */ new Map();
      }
      const key = `${r}|${look.fill}|${look.ring}|${look.lw}`;
      let s = this._sprites.get(key);
      if (!s) {
        const size = Math.ceil((r + look.lw + 3) * 2 * px), canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const c = canvas.getContext("2d");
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
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = [theme.background, theme.labelBackground].find((c) => c && c !== "transparent") ?? "transparent";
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
      ctx.lineWidth = width;
      ctx.setLineDash([]);
      ctx.beginPath();
      outlinePath(ctx, o.x, o.y, o, extra);
      ctx.stroke();
      ctx.restore();
    }
    _drawSpinner(ctx, x, y) {
      const t = this.reducedMotion ? 0 : clock() / 1e3;
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = this.theme.centerGlow;
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x, y, 20, t * 4, t * 4 + 4.2);
      ctx.stroke();
      ctx.restore();
    }
    /** Label placement inputs for the names of the current scene at the given positions. */
    labelItems(positions) {
      const items = [];
      for (const n2 of this.nodes) {
        const look = this.lookOf(n2);
        const p = positions.get(n2.id);
        if (look.kind !== "disc" || look.below || !p) continue;
        items.push({
          id: n2.id,
          x: p.x,
          y: p.y,
          r: look.r,
          hw: look.hw,
          hh: look.hh,
          text: look.lines[0].t,
          size: look.lines[0].size,
          insideY: look.lines[0].mid,
          fixed: n2.id === this.centerId,
          clip: look.hero,
          fitW: look.fitW,
          priority: n2.importance ?? n2.popularity ?? 0.5
        });
      }
      return items;
    }
    // ── Export ───────────────────────────────────────────────────────────────
    /** An export shows the graph the way it comes to rest, not a moment of its movement: run `fn` with everything in place. */
    _atRest(fn) {
      const { _panX, _panY, _scale, _movingNow } = this, was = [...this.springNodes.values()].map((s) => [s, { ...s }]);
      for (const [s] of was) {
        s.x = s.targetX;
        s.y = s.targetY;
        s.opacity = s.targetOpacity;
        s.vx = s.vy = 0;
      }
      const { panX, panY, scale } = this.viewTarget;
      this._panX = panX;
      this._panY = panY;
      this._scale = scale;
      this._movingNow = false;
      this._geomKey = null;
      try {
        return fn();
      } finally {
        for (const [s, before] of was) Object.assign(s, before);
        Object.assign(this, { _panX, _panY, _scale, _movingNow, _geomKey: null });
      }
    }
    /** A resolved, renderer-independent description of the graph at rest (for SVG export). */
    snapshotScene(o) {
      return this._atRest(() => this._snapshot(o));
    }
    _snapshot({ fit = true, margin = 24 } = {}) {
      this._updateGeometry();
      const theme = this.theme;
      const styles = this._styleMap();
      const ink2 = theme.nodeLabel ?? "#22202b";
      const scene = {
        W: this.W,
        H: this.H,
        vx: 0,
        vy: 0,
        background: theme.background,
        font: theme.font,
        ink: ink2,
        plate: theme.labelBackground ?? theme.background,
        accent: theme.accent ?? theme.centerGlow,
        hulls: [],
        edges: [],
        nodes: [],
        chips: [],
        captions: []
      };
      const ha = theme.hullAlpha ?? 0.08;
      for (const h of this.hullShapes()) {
        scene.hulls.push({
          d: h.curves.map(curveD).join(""),
          color: h.group.color ?? theme.hullColor ?? theme.accent,
          alpha: ha * h.alpha,
          label: h.at ? h.group.label : void 0,
          labelAlpha: h.labelAlpha,
          lx: h.at?.x,
          ly: h.at ? h.at.y + 7 : 0
        });
      }
      const link = theme.link ?? { stroke: "#8b9ab3", width: 1.4 };
      for (const l of this.links) {
        const g = this.linkGeom.get(l.id);
        if (g) scene.edges.push({ d: pathD(g.pts), stroke: link.stroke, width: link.width ?? 1.5, dash: l.implied ? [3, 3] : [], alpha: 1 });
      }
      const active = new Set([this.hoveredEdgeId, this.selectedEdgeId, this.focusedEdgeId].filter(Boolean));
      for (const e of this.edges) {
        const st = styles.get(e.id), g = this.edgeGeom.get(e.id);
        if (!st || st.hidden || !g || g.twin || st.quiet && !this.inHand(e)) continue;
        const a = this.nodeState.get(e.from), b = this.nodeState.get(e.to);
        const alpha = Math.min(a.opacity, b.opacity) * st.alpha * (this.edgeAlpha ? this.edgeAlpha(e) : 1);
        if (alpha < 0.01) continue;
        scene.edges.push({
          x1: g.x1,
          y1: g.y1,
          x2: g.x2,
          y2: g.y2,
          mx: g.mx,
          my: g.my,
          ux: g.ux,
          uy: g.uy,
          d: g.pts ? pathD(g.pts, g.smooth ? 0 : 7) : void 0,
          dash: st.dash,
          arrow: st.arrow,
          strike: st.strike,
          uncertain: st.uncertain,
          ...active.has(e.id) ? {
            stroke: scene.accent ?? st.stroke,
            width: st.width + 1.6,
            alpha: Math.max(alpha, 0.95),
            // as drawEdges and drawEdgeLabel have it
            label: e.label,
            labelW: e.label ? this.measure(String(e.label), `600 11px ${theme.font}`) + 14 : 0
          } : { stroke: st.stroke, width: st.width, alpha }
        });
      }
      const order = [...this.nodes].sort((a, b) => (a.id === this.centerId) - (b.id === this.centerId));
      for (const n2 of order) {
        const o = this.nodeState.get(n2.id);
        if (!o || o.opacity < 0.01) continue;
        const look = this.lookOf(n2);
        const node = { id: n2.id, x: o.x, y: o.y, r: o.visualRadius, hw: look.hw, hh: look.hh, alpha: o.opacity * (look.alpha ?? 1) };
        node.ops = look.ops ?? nameOps(n2, look, this.labelPlacement.get(n2.id), theme);
        scene.nodes.push(node);
      }
      for (const c of this.captions) for (const l of captionLines(c)) scene.captions.push({ x: c.x, y: l.y, t: l.t, fill: theme.edgeFamilies?.[c.family]?.stroke ?? ink2, alpha: this.captionAlpha?.(c.family) ?? 1 });
      for (const b of this.chipBoxes) {
        scene.chips.push({
          x: b.x,
          y: b.y,
          w: b.w,
          h: b.h,
          label: b.chip.label,
          size: CHIP_FONT_PX,
          fill: theme.chipFill ?? "#fff",
          stroke: theme.chipStroke ?? "rgba(20,20,30,0.2)",
          ink: theme.chipInk ?? ink2
        });
      }
      if (fit && scene.nodes.length) {
        const b = this._sceneBounds();
        for (const e of scene.edges) if (e.labelW) {
          b.x0 = Math.min(b.x0, e.mx - e.labelW / 2);
          b.x1 = Math.max(b.x1, e.mx + e.labelW / 2);
          b.y0 = Math.min(b.y0, e.my - 26);
        }
        scene.vx = b.x0 - margin + BESIDE;
        scene.vy = b.y0 - margin + 14;
        scene.W = b.x1 - b.x0 + 2 * (margin - BESIDE);
        scene.H = b.y1 - b.y0 + 2 * margin - 28;
      }
      return scene;
    }
    /** Render the current view into a new canvas at `scale` × logical size. */
    renderToCanvas(scale = 2) {
      const c = document.createElement("canvas");
      c.width = Math.round(this.W * scale);
      c.height = Math.round(this.H * scale);
      const ctx = c.getContext("2d");
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      this._atRest(() => this._draw(ctx, this.W, this.H, { overlays: false }));
      return c;
    }
    destroy() {
      this.stop();
      this._offAsset();
      this._dprQuery?.removeEventListener?.("change", this._onDpr);
      this._ro.disconnect();
      this._layer = this._spare = null;
      this.canvas.remove();
    }
  };
  function nameOps(node, look, lp, theme) {
    const ops = [{ k: "box", x: -look.hw, y: -look.hh, w: 2 * look.hw, h: 2 * look.hh, r: look.rr, fill: look.fill, stroke: look.ring, lw: look.ring ? look.lw : 0, dash: look.dash }];
    const text2 = (t, x, y, l, size = l.size) => ops.push({ k: "text", x, y, t, size, weight: l.weight, family: theme.font, fill: l.fill, align: "center", italic: l.italic });
    if (!look.lines) {
      if (node.label) text2(node.label, 0, look.hh + 14, { size: 11, weight: 500, fill: theme.nodeLabel ?? "#22202b" });
      return ops;
    }
    const out = look.below || lp && !lp.inside && !lp.hidden;
    look.lines.forEach((l, i) => {
      if (i) text2(l.t, 0, out || lp?.hidden ? l.alone : l.y, l);
      else if (look.below) text2(l.t, 0, look.hh + 13, { ...l, fill: theme.nodeLabel ?? l.fill });
      else if (lp?.hidden) return;
      else if (out) text2(lp.text, lp.dx, lp.dy + (lp.size ?? l.size) * 0.35, { ...l, fill: theme.nodeLabel ?? l.fill }, lp.size);
      else text2(lp ? lp.text : l.t, 0, l.y, l, lp?.size);
    });
    return ops;
  }

  // src/ui.js
  var CSS2 = `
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
  var sheet = null;
  function adoptStyles(el) {
    const root = el.isConnected && el.getRootNode ? el.getRootNode() : document;
    try {
      if (typeof CSSStyleSheet !== "undefined" && root.adoptedStyleSheets) {
        if (!sheet) {
          sheet = new CSSStyleSheet();
          sheet.replaceSync(CSS2);
        }
        if (![...root.adoptedStyleSheets].includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      }
    } catch {
    }
    const host = root.head ?? (root === document ? null : root);
    if (!host || host.querySelector("style[data-mondograph]")) return;
    const s = document.createElement("style");
    s.setAttribute("data-mondograph", "");
    s.textContent = CSS2;
    host.appendChild(s);
  }
  function uiVars(theme) {
    const v = {
      bg: theme.nodeFill ?? theme.background,
      ink: theme.nodeLabel ?? "#e8eef6",
      muted: theme.nodeSubLabel ?? theme.uiMuted ?? "inherit",
      line: theme.card?.line ?? theme.chipStroke ?? "rgba(127,127,127,.35)",
      shadow: theme.shadow ?? "rgba(0,0,0,.2)",
      hover: "color-mix(in srgb, currentColor 9%, transparent)",
      focus: theme.focusRing ?? theme.accent,
      font: theme.font
    };
    return Object.entries(v).map(([k, x]) => `--mgu-${k}:${x}`).join(";");
  }
  var svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ICONS[name]}"/></svg>`;
  var EDGE = 12;
  var Controls = class {
    /**
     * @param {HTMLElement} container
     * @param {{zoom:(dir:1|-1)=>void, fit:()=>void, fullscreen:()=>void, back:()=>void}} host
     * @param {{strings:object, zoom?:boolean, fit?:boolean, fullscreen?:boolean, back?:boolean, position?:string}} o
     */
    constructor(container, host, o) {
      adoptStyles(container);
      this.o = o;
      this.el = document.createElement("div");
      this.el.className = "mg-ui mg-controls";
      this.el.setAttribute("role", "group");
      this.buttons = {};
      const add = (key, icon2, label, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = svg(icon2);
        b.addEventListener("click", fn);
        this.el.appendChild(b);
        this.buttons[key] = b;
        this._name(b, label);
      };
      const s = o.strings;
      this.el.setAttribute("aria-label", s.view);
      if (o.back) add("back", "back", s.back, () => host.back());
      if (o.zoom !== false) {
        add("in", "plus", s.zoomIn, () => host.zoom(1));
        add("out", "minus", s.zoomOut, () => host.zoom(-1));
      }
      if (o.fit !== false) add("fit", "fit", s.fit, () => host.fit());
      if (o.fullscreen !== false) add("full", "expand", s.fullscreen, () => host.fullscreen());
      container.appendChild(this.el);
      this.coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)")?.matches;
      this.row = false;
    }
    _name(b, label) {
      b.setAttribute("aria-label", label);
      b.title = label;
    }
    setTheme(vars) {
      this.vars = vars;
      this._style();
    }
    _style() {
      const p = this.o.position ?? "bottom-right", v = p.startsWith("top") ? "top" : "bottom", h = p.endsWith("left") ? "left" : "right";
      const safe = (side) => this.full ? `calc(${EDGE}px + env(safe-area-inset-${side},0px))` : `${EDGE}px`;
      this.el.style.cssText = `${this.vars};${v}:${safe(v)};${h}:${safe(h)}`;
      this.el.className = `mg-ui mg-controls${this.row ? " mg-row" : ""}`;
    }
    /**
     * Take from the longer side: lie flat in a tall narrow graph, stand upright otherwise, unless it is too
     * low for that. `keep`: stay as they are if there is room.
     */
    arrange(W, H, keep = false) {
      const low = H < this._length() + 2 * EDGE, row = low || (keep ? this.row : W < 560 && H > 1.35 * W);
      if (row !== this.row) {
        this.row = row;
        this._style();
      }
    }
    /** From end to end: the buttons with the lines between and around them. */
    _length() {
      const n2 = Object.keys(this.buttons).length;
      return n2 * (this.coarse ? 44 : 36) + n2 + 1;
    }
    /** The screen rectangle the buttons cover, with some air. */
    box(W, H) {
      const n2 = Object.keys(this.buttons).length;
      if (!n2) return null;
      const p = this.o.position ?? "bottom-right", left = p.endsWith("left"), top = p.startsWith("top");
      const css = this.full && typeof getComputedStyle !== "undefined" ? getComputedStyle(this.el) : null, off2 = (side) => parseFloat(css?.[side]) || EDGE;
      const size = (this.coarse ? 44 : 36) + 2, long = this._length();
      const w = (this.row ? long : size) + off2(left ? "left" : "right") + 6, h = (this.row ? size : long) + off2(top ? "top" : "bottom") + 6;
      return { x0: left ? 0 : W - w, x1: left ? w : W, y0: top ? 0 : H - h, y1: top ? h : H, w, h, left, top };
    }
    sync({ canBack, full, atMin, atMax }) {
      const { back, in: zin, out, full: f2 } = this.buttons, s = this.o.strings;
      if (back) back.disabled = !canBack;
      if (zin) zin.disabled = !!atMax;
      if (out) out.disabled = !!atMin;
      if (f2 && this.full !== full) {
        this.full = full;
        f2.innerHTML = svg(full ? "shrink" : "expand");
        this._name(f2, full ? s.exitFullscreen : s.fullscreen);
        this._style();
      }
    }
    destroy() {
      this.el.remove();
    }
  };
  var Hint = class {
    constructor(container) {
      adoptStyles(container);
      this.el = document.createElement("div");
      this.el.className = "mg-ui mg-hint";
      this.el.setAttribute("aria-hidden", "true");
      container.appendChild(this.el);
    }
    setTheme(vars) {
      this.el.style.cssText = vars;
    }
    show(text2, ms = 1400) {
      this.el.textContent = text2;
      this.el.className = "mg-ui mg-hint mg-on";
      clearTimeout(this._t);
      this._t = setTimeout(() => this.hide(), ms);
    }
    hide() {
      clearTimeout(this._t);
      this.el.className = "mg-ui mg-hint";
    }
    destroy() {
      clearTimeout(this._t);
      this.el.remove();
    }
  };
  var FullScreen = class {
    constructor(el, onChange) {
      this.el = el;
      this.on = false;
      this._saved = null;
      this._change = () => {
        const at = [el.getRootNode?.(), document].map((r) => r?.fullscreenElement ?? r?.webkitFullscreenElement), on = at.includes(el);
        if (this._saved == null && on !== this.on) {
          this.on = on;
          onChange(on);
        }
      };
      this._key = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          this.exit();
        }
      };
      this._notify = onChange;
      document.addEventListener?.("fullscreenchange", this._change);
      document.addEventListener?.("webkitfullscreenchange", this._change);
    }
    toggle() {
      if (this.on) this.exit();
      else this.enter();
    }
    enter() {
      const { el } = this, ask = el.requestFullscreen ?? el.webkitRequestFullscreen;
      const allowed = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
      if (this._asking) return;
      if (!ask || !allowed) {
        this._cover();
        return;
      }
      const p = ask.call(el);
      if (!p?.then) return;
      this._asking = true;
      p.then(() => {
        this._asking = false;
        if (this._gone) this._leave();
      }, () => {
        this._asking = false;
        if (!this._gone) this._cover();
      });
    }
    _leave() {
      (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document);
    }
    _cover() {
      if (this._saved) return;
      const root = document.documentElement;
      this._saved = { css: this.el.style.cssText, overflow: root.style.overflow };
      this.el.style.cssText += ";position:fixed;inset:0;width:auto;height:auto;min-width:0;min-height:0;max-width:none;max-height:none;margin:0;border:0;border-radius:0;z-index:2147483000";
      root.style.overflow = "hidden";
      document.addEventListener("keydown", this._key, true);
      this.on = true;
      this._notify(true);
    }
    exit() {
      if (this._saved) {
        this.el.style.cssText = this._saved.css;
        document.documentElement.style.overflow = this._saved.overflow;
        this._saved = null;
        document.removeEventListener("keydown", this._key, true);
        this.on = false;
        this._notify(false);
      } else if (this.on) this._leave();
    }
    destroy() {
      this._gone = true;
      if (this.on) this.exit();
      document.removeEventListener?.("fullscreenchange", this._change);
      document.removeEventListener?.("webkitfullscreenchange", this._change);
    }
  };
  function pageScrolls(el) {
    if (typeof getComputedStyle === "undefined") return false;
    const root = document.scrollingElement;
    for (let p = el.parentElement; p && p !== root && p !== document.body; p = p.parentElement) {
      if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return true;
    }
    if (!root || root.scrollHeight <= root.clientHeight + 1) return false;
    return !/hidden|clip/.test(getComputedStyle(document.documentElement).overflowY ?? "") && !/hidden|clip/.test(document.body ? getComputedStyle(document.body).overflowY ?? "" : "");
  }

  // src/tooltip.js
  var EN2 = resolveStrings("en");
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function defaultTooltip(node, said = [], strings = EN2) {
    const ipa = node.ipa ?? node.meta?.ipa, tag = langTag(firstLang(node));
    const facts = [...said, node.reading, languagesOf(node, strings).join(", "), lifeSpan(node), node.sub, node.note, ipa ? `/${String(ipa).replace(/^\/|\/$/g, "")}/` : "", node.quality != null ? `quality: ${node.quality}` : ""].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
    return `<strong dir="auto"${tag ? ` lang="${tag}"` : ""}>${escapeHtml(nameOf(node))}</strong>${facts.length ? `<div class="mg-dim">${facts.map(escapeHtml).join(" \xB7 ")}</div>` : ""}`;
  }
  var Tooltip = class {
    constructor(container, strings) {
      adoptStyles(container);
      this._box = container;
      this._strings = strings;
      this._el = document.createElement("div");
      this._el.className = "mg-ui mg-tip";
      this._el.setAttribute("aria-hidden", "true");
      container.appendChild(this._el);
      this._renderFn = defaultTooltip;
      this._html = null;
    }
    /** Override the default HTML renderer. */
    setRenderFn(fn) {
      this._renderFn = fn;
    }
    setTheme(vars) {
      this._vars = vars;
      this._el.style.cssText = vars;
    }
    show(node, x, y, said) {
      this.showHTML(this._renderFn === defaultTooltip ? defaultTooltip(node, said, this._strings) : this._renderFn(node), x, y);
    }
    /** Show caller-rendered HTML (already escaped) beside a canvas position, always inside the graph. */
    showHTML(html, x, y) {
      if (!html) {
        this.hide();
        return;
      }
      if (html !== this._html) {
        this._el.innerHTML = html;
        this._html = html;
      }
      const W = this._box.clientWidth || this._box.offsetWidth, H = this._box.clientHeight || this._box.offsetHeight;
      const w = this._el.offsetWidth, h = this._el.offsetHeight;
      const left = x + 18 + w <= W - 8 ? x + 18 : x - 18 - w >= 8 ? x - 18 - w : Math.max(8, Math.min(W - w - 8, x - w / 2));
      const top = y + 14 + h <= H - 8 ? y + 14 : Math.max(8, y - 14 - h);
      this._el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
      this._el.className = "mg-ui mg-tip mg-on";
    }
    hide() {
      this._el.className = "mg-ui mg-tip";
    }
    /** Hide it and keep nothing of it in the page. */
    clear() {
      this.hide();
      this._el.innerHTML = "";
      this._html = null;
    }
    destroy() {
      this._el.remove();
    }
  };

  // src/layout.js
  var RING_RADIUS_FACTORS = [0, 0.22, 0.38, 0.5];
  var RING_START_ANGLES = [-Math.PI / 2, -Math.PI * 0.7, -Math.PI / 2];
  function computeRings(centerId, nodes, edges) {
    const adj = new Map(nodes.map((n2) => [n2.id, []]));
    for (const e of edges) {
      adj.get(e.from)?.push(e.to);
      adj.get(e.to)?.push(e.from);
    }
    const dist = /* @__PURE__ */ new Map([[centerId, 0]]);
    const queue = [centerId];
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      for (const nb of adj.get(cur) ?? []) {
        if (!dist.has(nb)) {
          dist.set(nb, Math.min(dist.get(cur) + 1, 3));
          queue.push(nb);
        }
      }
    }
    return dist;
  }
  function yearOf(period) {
    if (typeof period === "number") return Number.isFinite(period) ? period : null;
    const m = /\d{3,4}/.exec(String(period ?? ""));
    return m ? +m[0] : null;
  }
  function computeTargets(centerId, nodes, edges, W, H, stretch = { x: 1, y: 1 }) {
    const rings2 = computeRings(centerId, nodes, edges);
    const cx = W / 2, cy = H / 2;
    const minDim = Math.min(W, H);
    const nowYear = (/* @__PURE__ */ new Date()).getFullYear();
    const byRing = [[], [], [], []];
    for (const node of nodes) {
      let ring = rings2.get(node.id) ?? 3;
      const year = yearOf(node.period);
      if (year != null && ring > 0) ring = Math.min(ring + Math.max(0, Math.floor((nowYear - year) / 500)), 3);
      byRing[ring].push(node.id);
    }
    const targets = /* @__PURE__ */ new Map();
    targets.set(centerId, { x: cx, y: cy });
    for (let d = 1; d <= 3; d++) {
      const ring = byRing[d];
      if (!ring.length) continue;
      const r = minDim * RING_RADIUS_FACTORS[d];
      const start = RING_START_ANGLES[d - 1];
      const step = 2 * Math.PI / ring.length;
      ring.forEach((id, i) => {
        const angle = start + step * i;
        targets.set(id, { x: cx + r * stretch.x * Math.cos(angle), y: cy + r * stretch.y * Math.sin(angle) });
      });
    }
    return targets;
  }

  // src/layouts/rings.js
  function rings(graph, opts) {
    return computeTargets(opts.centerId, graph.nodes, graph.edges, opts.W, opts.H, opts.stretch);
  }

  // src/graphutil.js
  function normalizeEdges(edges) {
    const seen = /* @__PURE__ */ new Map();
    const out = [];
    for (const e of edges || []) {
      const from = e.from ?? e.src;
      const to = e.to ?? e.dst;
      if (from == null || to == null) continue;
      const type = e.type ?? e.predicate;
      let id = e.id ?? e.assertionId ?? `${from}|${type ?? e.family ?? ""}|${to}`;
      id = String(id);
      const n2 = seen.get(id) ?? 0;
      seen.set(id, n2 + 1);
      if (n2 > 0) id = `${id}#${n2}`;
      out.push({ ...e, id, from: String(from), to: String(to), type });
    }
    return out;
  }
  function normalizeNodes(nodes) {
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const n2 of nodes || []) {
      if (n2 == null || n2.id == null) continue;
      const id = String(n2.id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ ...n2, id, label: n2.label ?? n2.form ?? id });
    }
    return out;
  }
  function adjacency(nodes, edges) {
    const adj = new Map(nodes.map((n2) => [n2.id, []]));
    for (const e of edges) {
      if (!adj.has(e.from) || !adj.has(e.to) || e.from === e.to) continue;
      adj.get(e.from).push({ other: e.to, edge: e });
      adj.get(e.to).push({ other: e.from, edge: e });
    }
    return adj;
  }
  function bfs(centerId, nodes, edges) {
    const adj = adjacency(nodes, edges);
    const dist = /* @__PURE__ */ new Map();
    const parent = /* @__PURE__ */ new Map();
    if (!adj.has(centerId)) return { dist, parent, adj };
    dist.set(centerId, 0);
    const queue = [centerId];
    for (let qi = 0; qi < queue.length; qi++) {
      const cur = queue[qi];
      for (const { other, edge } of adj.get(cur)) {
        if (dist.has(other)) continue;
        dist.set(other, dist.get(cur) + 1);
        parent.set(other, { id: cur, edge });
        queue.push(other);
      }
    }
    return { dist, parent, adj };
  }

  // src/layouts/sectors.js
  var TAU = Math.PI * 2;
  function priorityOf(n2) {
    return n2.importance ?? n2.popularity ?? 0;
  }
  function sectors(graph, opts) {
    const { W, H, centerId } = opts;
    const nodes = graph.nodes, edges = graph.edges;
    const maxPerSector = Math.max(1, opts.maxPerSector ?? Infinity);
    const extra = opts.sectorExtra ?? {};
    const minGap = opts.minLabelGap ?? 64;
    const gap = opts.sectorGap ?? 0.08;
    const minAngle = opts.minSectorAngle ?? Math.PI / 18;
    const startAngle = opts.startAngle ?? -Math.PI / 2;
    const maxRing = opts.maxRing ?? 3;
    const maxRows = opts.maxRows ?? 3;
    const rowStep = opts.rowStep ?? 30;
    const margin = opts.margin ?? 40;
    const order = opts.sectorOrder ?? [];
    const cx = W / 2, cy = H / 2;
    const sx = opts.stretch?.x ?? 1, sy = opts.stretch?.y ?? 1;
    const out = /* @__PURE__ */ new Map();
    out.stretch = { x: sx, y: sy };
    out.stubs = [];
    out.collapsed = /* @__PURE__ */ new Map();
    out.family = /* @__PURE__ */ new Map();
    out.sectors = [];
    const index = new Map(nodes.map((n2, i) => [n2.id, i]));
    if (index.has(centerId)) out.set(centerId, { x: cx, y: cy });
    const { dist, parent } = bfs(centerId, nodes, edges);
    const seenFam = /* @__PURE__ */ new Map();
    const famRank = (f2) => {
      const i = order.indexOf(f2);
      if (i >= 0) return i;
      if (!seenFam.has(f2)) seenFam.set(f2, seenFam.size);
      return order.length + seenFam.get(f2);
    };
    const edgeFam = (e) => String(e.family ?? e.type ?? "_other");
    const centreFam = /* @__PURE__ */ new Map();
    for (const e of edges) {
      let other = null;
      if (e.from === centerId) other = e.to;
      else if (e.to === centerId) other = e.from;
      if (other == null || other === centerId) continue;
      const f2 = edgeFam(e);
      famRank(f2);
      const cur = centreFam.get(other);
      if (cur == null || famRank(f2) < famRank(cur)) centreFam.set(other, f2);
    }
    const others = nodes.filter((n2) => n2.id !== centerId);
    const byDist = [...others].sort((a2, b) => (dist.get(a2.id) ?? Infinity) - (dist.get(b.id) ?? Infinity) || index.get(a2.id) - index.get(b.id));
    for (const n2 of byDist) {
      let f2;
      if (opts.familyOf) f2 = opts.familyOf(n2);
      if (f2 == null) f2 = n2.family;
      if (f2 == null) f2 = centreFam.get(n2.id);
      if (f2 == null) {
        const p = parent.get(n2.id);
        if (p && p.id !== centerId) f2 = out.family.get(p.id);
        else if (p) f2 = edgeFam(p.edge);
      }
      if (f2 == null) f2 = "_other";
      f2 = String(f2);
      famRank(f2);
      out.family.set(n2.id, f2);
    }
    const ringOf = (n2) => {
      if (n2.ring != null) return Math.max(1, Math.min(maxRing, n2.ring));
      const d = dist.get(n2.id);
      return d == null ? maxRing : Math.max(1, Math.min(maxRing, d));
    };
    const groups = /* @__PURE__ */ new Map();
    for (const n2 of others) {
      const f2 = out.family.get(n2.id);
      if (!groups.has(f2)) groups.set(f2, []);
      groups.get(f2).push(n2);
    }
    const fams = [...groups.keys()].sort((a2, b) => famRank(a2) - famRank(b));
    const sectorItems = [];
    let maxRingUsed = 1;
    for (const f2 of fams) {
      const list = groups.get(f2).slice().sort((a2, b) => ringOf(a2) - ringOf(b) || priorityOf(b) - priorityOf(a2) || index.get(a2.id) - index.get(b.id));
      const cap = maxPerSector + (extra[f2] ?? 0);
      const visible = list.slice(0, cap);
      const hidden = list.slice(cap);
      const items = visible.map((n2) => ({ id: n2.id, ring: ringOf(n2) }));
      let stub = null;
      if (hidden.length) {
        const ring = Math.max(...items.map((i) => i.ring));
        stub = {
          id: `more:${f2}`,
          type: "stub",
          family: f2,
          count: hidden.length,
          members: hidden.map((n2) => n2.id),
          label: `+${hidden.length}`,
          ring
        };
        out.stubs.push(stub);
        for (const n2 of hidden) out.collapsed.set(n2.id, stub.id);
        out.family.set(stub.id, f2);
        items.push({ id: stub.id, ring });
      }
      for (const it of items) maxRingUsed = Math.max(maxRingUsed, it.ring);
      sectorItems.push({ family: f2, items, collapsed: hidden.length });
    }
    if (!sectorItems.length) return out;
    const k = sectorItems.length;
    const g = k > 1 ? gap : 0;
    const avail = TAU - g * k;
    const base = Math.min(minAngle, avail / k);
    const total = sectorItems.reduce((s, x) => s + x.items.length, 0);
    const widths = sectorItems.map((x) => base + (avail - base * k) * x.items.length / total);
    const R = Math.max(40, Math.min(W, H) / 2 - margin);
    const radius = typeof opts.ringRadius === "function" ? (r) => opts.ringRadius(r, R, maxRingUsed) : (r) => {
      const inner = Math.max(R * 0.4, Math.min(96, R * 0.8));
      return maxRingUsed <= 1 ? Math.max(R * 0.62, inner) : inner + (R - inner) * (r - 1) / (maxRingUsed - 1);
    };
    let a = startAngle - widths[0] / 2;
    sectorItems.forEach((sec, si) => {
      const w = widths[si];
      out.sectors.push({ family: sec.family, start: a, end: a + w, count: sec.items.length, collapsed: sec.collapsed });
      const byRing = /* @__PURE__ */ new Map();
      for (const it of sec.items) {
        if (!byRing.has(it.ring)) byRing.set(it.ring, []);
        byRing.get(it.ring).push(it.id);
      }
      for (const [ring, ids] of [...byRing.entries()].sort((p, q) => p[0] - q[0])) {
        const r = radius(ring);
        const n2 = ids.length;
        const mid = a + w / 2;
        const perNode = w * r * Math.hypot(sx * Math.sin(mid), sy * Math.cos(mid)) / n2;
        const rows = Math.max(1, Math.min(maxRows, Math.ceil(minGap / Math.max(1e-6, perNode))));
        ids.forEach((id, i) => {
          const ang = a + w * (i + 0.5) / n2;
          const rr = r + (rows > 1 ? (i % rows - (rows - 1) / 2) * rowStep : 0);
          out.set(id, { x: cx + rr * sx * Math.cos(ang), y: cy + rr * sy * Math.sin(ang) });
        });
      }
      a += w + g;
    });
    return out;
  }

  // src/layouts/layered.js
  function layered(graph, opts) {
    const nodes = graph.nodes;
    const ids = nodes.map((n2) => n2.id);
    const index = new Map(ids.map((id, i) => [id, i]));
    const isDirected = opts.isDirected ?? ((e) => e.directed === true);
    const sweeps = opts.sweeps ?? 4;
    const LR = opts.direction === "LR";
    const W = LR ? opts.H : opts.W, H = LR ? opts.W : opts.H;
    const margin = opts.margin ?? 48;
    const out = /* @__PURE__ */ new Map();
    out.layers = /* @__PURE__ */ new Map();
    out.backEdges = /* @__PURE__ */ new Set();
    if (!nodes.length) return out;
    const usable = graph.edges.filter((e) => index.has(e.from) && index.has(e.to) && e.from !== e.to);
    const directed = usable.filter((e) => isDirected(e));
    const outAdj = new Map(ids.map((id) => [id, []]));
    for (const e of directed) outAdj.get(e.from).push(e);
    const state = /* @__PURE__ */ new Map();
    const roots = opts.centerId != null && index.has(opts.centerId) ? [opts.centerId, ...ids.filter((id) => id !== opts.centerId)] : ids;
    for (const root of roots) {
      if (state.has(root)) continue;
      const stack2 = [[root, 0]];
      state.set(root, 1);
      while (stack2.length) {
        const top = stack2[stack2.length - 1];
        const list = outAdj.get(top[0]);
        if (top[1] >= list.length) {
          state.set(top[0], 2);
          stack2.pop();
          continue;
        }
        const e = list[top[1]++];
        const st = state.get(e.to);
        if (st === 1) out.backEdges.add(e.id);
        else if (st == null) {
          state.set(e.to, 1);
          stack2.push([e.to, 0]);
        }
      }
    }
    const dag = directed.filter((e) => !out.backEdges.has(e.id));
    const indeg = new Map(ids.map((id) => [id, 0]));
    const succ = new Map(ids.map((id) => [id, []]));
    const hasDir = /* @__PURE__ */ new Set();
    for (const e of dag) {
      indeg.set(e.to, indeg.get(e.to) + 1);
      succ.get(e.from).push(e.to);
      hasDir.add(e.from);
      hasDir.add(e.to);
    }
    const layer = /* @__PURE__ */ new Map();
    const queue = ids.filter((id) => indeg.get(id) === 0);
    for (const id of queue) layer.set(id, 0);
    for (let qi = 0; qi < queue.length; qi++) {
      const u = queue[qi];
      for (const v of succ.get(u)) {
        layer.set(v, Math.max(layer.get(v) ?? 0, layer.get(u) + 1));
        indeg.set(v, indeg.get(v) - 1);
        if (indeg.get(v) === 0) queue.push(v);
      }
    }
    const undAdj = new Map(ids.map((id) => [id, []]));
    for (const e of usable) {
      undAdj.get(e.from).push(e.to);
      undAdj.get(e.to).push(e.from);
    }
    const placed = new Set(ids.filter((id) => hasDir.has(id)));
    const bq = ids.filter((id) => placed.has(id));
    for (let qi = 0; qi < bq.length; qi++) {
      const u = bq[qi];
      for (const v of undAdj.get(u)) {
        if (placed.has(v)) continue;
        placed.add(v);
        layer.set(v, layer.get(u));
        bq.push(v);
      }
    }
    for (const id of ids) if (!placed.has(id)) layer.set(id, 0);
    const minL = Math.min(...layer.values());
    for (const id of ids) layer.set(id, layer.get(id) - minL);
    const L = Math.max(...layer.values()) + 1;
    const layers = Array.from({ length: L }, () => []);
    for (const id of ids) layers[layer.get(id)].push(id);
    const pos = /* @__PURE__ */ new Map();
    const reindex = (l) => layers[l].forEach((id, i) => pos.set(id, i));
    for (let l = 0; l < L; l++) reindex(l);
    const sweep = (l, above) => {
      const bary = /* @__PURE__ */ new Map();
      for (const id of layers[l]) {
        let sum = 0, cnt = 0;
        for (const v of undAdj.get(id)) {
          const lv = layer.get(v);
          if (above ? lv < l : lv > l) {
            sum += pos.get(v) / Math.max(1, layers[lv].length - 1 || 1);
            cnt++;
          }
        }
        bary.set(id, cnt ? sum / cnt : pos.get(id) / Math.max(1, layers[l].length - 1 || 1));
      }
      layers[l].sort((a, b) => bary.get(a) - bary.get(b) || pos.get(a) - pos.get(b));
      reindex(l);
    };
    for (let s = 0; s < sweeps; s++) {
      for (let l = 1; l < L; l++) sweep(l, true);
      for (let l = L - 2; l >= 0; l--) sweep(l, false);
    }
    const cx = W / 2, cy = H / 2;
    const layerGap = L > 1 ? Math.min(opts.layerGap ?? 120, (H - 2 * margin) / (L - 1)) : 0;
    for (let l = 0; l < L; l++) {
      const row = layers[l];
      const n2 = row.length;
      const nodeGap = n2 > 1 ? Math.min(opts.nodeGap ?? 120, (W - 2 * margin) / (n2 - 1)) : 0;
      const y = cy + (l - (L - 1) / 2) * layerGap;
      row.forEach((id, i) => {
        const x = cx + (i - (n2 - 1) / 2) * nodeGap;
        out.set(id, LR ? { x: y, y: x } : { x, y });
        out.layers.set(id, l);
      });
    }
    return out;
  }

  // src/layouts/similarity.js
  function similarity(graph, opts) {
    const { W, H, centerId } = opts;
    const cx = W / 2, cy = H / 2;
    const margin = opts.margin ?? 40;
    const R = Math.max(40, Math.min(W, H) / 2 - margin);
    const rMin = Math.min(R, opts.minRadius ?? Math.max(56, R * 0.18));
    const startAngle = opts.startAngle ?? -Math.PI / 2;
    const sx = opts.stretch?.x ?? 1, sy = opts.stretch?.y ?? 1;
    const edgeScore = /* @__PURE__ */ new Map();
    for (const e of graph.edges) {
      const other = e.from === centerId ? e.to : e.to === centerId ? e.from : null;
      if (other == null) continue;
      const s = e.score ?? e.weight;
      if (s != null && !(edgeScore.get(other) >= s)) edgeScore.set(other, s);
    }
    const clamp2 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
    const out = /* @__PURE__ */ new Map();
    out.radius = /* @__PURE__ */ new Map();
    out.score = /* @__PURE__ */ new Map();
    const index = new Map(graph.nodes.map((n3, i) => [n3.id, i]));
    if (index.has(centerId)) out.set(centerId, { x: cx, y: cy });
    const others = graph.nodes.filter((n3) => n3.id !== centerId).map((n3) => {
      let s = opts.scoreOf ? opts.scoreOf(n3) : void 0;
      if (s == null) s = n3.score;
      if (s == null) s = edgeScore.get(n3.id);
      return { id: n3.id, s: clamp2(s ?? 0) };
    });
    others.sort((a, b) => b.s - a.s || index.get(a.id) - index.get(b.id));
    const n2 = others.length, step = n2 > 150 && opts.declutter !== false ? Math.PI * (3 - Math.sqrt(5)) : Math.PI * 2 / Math.max(1, n2);
    others.forEach((o, i) => {
      const r = rMin + (1 - o.s) * (R - rMin);
      const ang = startAngle + i * step;
      out.set(o.id, { x: cx + r * sx * Math.cos(ang), y: cy + r * sy * Math.sin(ang) });
      out.radius.set(o.id, r);
      out.score.set(o.id, o.s);
    });
    return out;
  }

  // src/layouts/family.js
  var TREE_CARDS = {
    full: { w: 208, h: 64, gap: 16, couple: 14, branch: 34, row: 60 },
    compact: { w: 148, h: 58, gap: 12, couple: 10, branch: 26, row: 52 },
    tall: { w: 86, h: 84, gap: 8, couple: 6, branch: 16, row: 46 }
  };
  var Block = class {
    constructor() {
      this.items = [];
      this.l = /* @__PURE__ */ new Map();
      this.r = /* @__PURE__ */ new Map();
    }
    put(id, x, gen, hw) {
      this.items.push({ id, x, gen });
      this.l.set(gen, Math.min(this.l.get(gen) ?? Infinity, x - hw));
      this.r.set(gen, Math.max(this.r.get(gen) ?? -Infinity, x + hw));
    }
    absorb(b, dx) {
      for (const i of b.items) this.items.push({ id: i.id, x: i.x + dx, gen: i.gen });
      for (const [g, v] of b.l) this.l.set(g, Math.min(this.l.get(g) ?? Infinity, v + dx));
      for (const [g, v] of b.r) this.r.set(g, Math.max(this.r.get(g) ?? -Infinity, v + dx));
    }
    /** Shift that puts `b` just right (or left) of this block in every generation they share. */
    rightOf(b, gap) {
      let d = -Infinity;
      for (const [g, l] of b.l) if (this.r.has(g)) d = Math.max(d, this.r.get(g) + gap - l);
      return d === -Infinity ? 0 : d;
    }
    leftOf(b, gap) {
      let d = Infinity;
      for (const [g, r] of b.r) if (this.l.has(g)) d = Math.min(d, this.l.get(g) - gap - r);
      return d === Infinity ? 0 : d;
    }
  };
  function arrange2(kin, o) {
    const { m, center, up, down, opened } = o;
    const hw = m.w / 2, step = m.w + m.couple;
    const taken = /* @__PURE__ */ new Set();
    const unions = [];
    const toggles = [];
    const above = /* @__PURE__ */ new Map();
    const outside = [];
    const free = (ids) => ids.filter((id) => id != null && !taken.has(id));
    const isOpen = (id, byDefault) => opened.get(id) ?? byDefault;
    const toggle = (kind, of, hidden, open, extra) => {
      const id = `${kind}:${of}`;
      if (!open && hidden.length) toggles.push({ id, kind, of, members: hidden, open: false, ...extra });
      else if (open && opened.get(id)) toggles.push({ id, kind, of, members: [], open: true, ...extra });
    };
    const union = (ids, gen, over = {}) => {
      const u = { ids, mode: ids.length === 1 ? "solo" : "side", at: ids, depth: 0, gap: m.row, gen, kids: [], ...over };
      unions.push(u);
      return u;
    };
    function descend(id, gen, level, withPartner) {
      taken.add(id);
      const b = new Block();
      b.put(id, 0, gen, hw);
      const fams = kin.families(id);
      const open = isOpen(`family:${id}`, level > 0);
      const near = withPartner || open ? fams.filter((f2) => f2.partner != null && !taken.has(f2.partner)) : [];
      for (const f2 of near) taken.add(f2.partner);
      toggle("family", id, open ? [] : free([...new Set(fams.flatMap((f2) => [f2.partner, ...f2.kids]))]), open);
      const sides = [[], []];
      if (near.length === 1) sides[kin.sex(id) === "F" && kin.sex(near[0].partner) === "M" ? 0 : 1].push(near[0]);
      else near.forEach((f2, i) => sides[i % 2].push(f2));
      const groups = [[], []];
      sides.forEach((list2, k) => list2.forEach((f2, i) => {
        const s = k ? 1 : -1;
        b.put(f2.partner, s * (i + 1) * step, gen, hw);
        const u = union([id, f2.partner], gen, i ? { mode: "under", at: [list2[i - 1].partner, f2.partner], depth: i } : {});
        groups[k].push({ u, mx: s * (i + 0.5) * step, kids: f2.kids });
      }));
      const alone = fams.filter((f2) => !near.includes(f2)).flatMap((f2) => f2.kids);
      const middle = open && free(alone).length ? [{ u: union([id], gen), mx: 0, kids: alone }] : [];
      if (!open) return b;
      let kids = null, sum = 0, n2 = 0;
      for (const g of [...groups[0].reverse(), ...middle, ...groups[1]]) {
        const xs = [];
        for (const k of g.kids) {
          if (taken.has(k)) continue;
          const c = descend(k, gen + 1, level - 1, true);
          const dx = kids ? kids.rightOf(c, xs.length ? m.gap : m.branch) : 0;
          (kids ?? (kids = new Block())).absorb(c, dx);
          xs.push(dx);
          g.u.kids.push(k);
        }
        if (xs.length) {
          sum += (xs[0] + xs[xs.length - 1]) / 2 - g.mx;
          n2++;
        }
      }
      if (kids) b.absorb(kids, -sum / n2);
      return b;
    }
    function ascend(id, gen, level, side) {
      const ps = free(kin.parentsOf(id));
      const open = isOpen(`parents:${id}`, level > 0);
      toggle("parents", id, open ? [] : ps, open);
      if (!open || !ps.length) return null;
      for (const p of ps) taken.add(p);
      const b = new Block(), n2 = ps.length, row = gen - 1;
      ps.forEach((p, i) => b.put(p, (i - (n2 - 1) / 2) * step, row, hw));
      const u = union(ps, row, n2 > 2 ? { mode: "under", at: [ps[0], ps[n2 - 1]] } : {});
      u.kids.push(id);
      above.set(id, u);
      let tops = null, drift = 0, cnt = 0;
      ps.forEach((p, i) => {
        const s = side || (n2 > 1 ? i < n2 / 2 ? -1 : 1 : kin.sex(p) === "F" ? 1 : -1);
        const t = ascend(p, row, level - 1, s);
        if (t) {
          const want = (i - (n2 - 1) / 2) * step;
          const at = tops ? Math.max(want, tops.rightOf(t, m.branch)) : want;
          (tops ?? (tops = new Block())).absorb(t, at);
          drift += at - want;
          cnt++;
          const sibs = free(kin.siblings(p));
          const shown = isOpen(`siblings:${p}`, false);
          toggle("siblings", p, shown ? [] : sibs, shown);
          if (shown) for (const q of sibs) {
            if (taken.has(q)) continue;
            const c = descend(q, row, 0, false);
            above.get(p).kids.push(q);
            if (c.l.size > 1 || c.items.length > 1) outside.push({ b: c, s, gen: row });
            else if (n2 > 1 ? i < n2 / 2 : s < 0) b.absorb(c, b.l.get(row) - m.gap - hw);
            else b.absorb(c, b.r.get(row) + m.gap + hw);
          }
        }
        const others = kin.families(p).filter((f2) => !f2.kids.includes(id) && !ps.includes(f2.partner));
        const hidden = free([...new Set(others.flatMap((f2) => [f2.partner, ...f2.kids]))]);
        const wide = isOpen(`partners:${p}`, gen === 0 && o.siblings);
        toggle("partners", p, wide ? [] : hidden, wide, { s });
        if (wide) for (const f2 of others) outside.push({ marriage: f2, of: p, s, gen: row });
      });
      if (tops) b.absorb(tops, -drift / cnt);
      return b;
    }
    const all = new Block();
    all.absorb(descend(center, 0, down, true), 0);
    const trunk = ascend(center, 0, up, 0);
    if (trunk) {
      all.absorb(trunk, 0);
      const sibs = free(kin.siblings(center));
      const shown = isOpen(`siblings:${center}`, o.siblings);
      toggle("siblings", center, shown ? [] : sibs, shown);
      if (shown) {
        const order = kin.eldestFirst([center, ...sibs]), at = order.indexOf(center);
        const beside = (id, side) => {
          if (taken.has(id)) return;
          const c = descend(id, 0, 0, false);
          all.absorb(c, all[side](c, m.gap));
          above.get(center).kids.push(id);
        };
        for (let i = at - 1; i >= 0; i--) beside(order[i], "leftOf");
        for (let i = at + 1; i < order.length; i++) beside(order[i], "rightOf");
      }
    }
    const hang = (b, s) => all.absorb(b, s < 0 ? all.leftOf(b, m.branch) : all.rightOf(b, m.branch));
    outside.sort((a, b) => b.gen - a.gen);
    for (const w of outside) {
      if (w.b) {
        hang(w.b, w.s);
        continue;
      }
      const { partner, kids } = w.marriage;
      const has = partner != null && !taken.has(partner);
      if (has) {
        taken.add(partner);
        const c = new Block();
        c.put(partner, 0, w.gen, hw);
        all.absorb(c, w.s < 0 ? all.l.get(w.gen) - m.couple - hw : all.r.get(w.gen) + m.couple + hw);
      }
      const mine = free(kids);
      if (!mine.length && !has) continue;
      const u = union(has ? [w.of, partner] : [w.of], w.gen);
      for (const k of w.s < 0 ? mine.reverse() : mine) {
        if (taken.has(k)) continue;
        const c = descend(k, w.gen + 1, 0, false);
        hang(c, w.s);
        u.kids.push(k);
      }
    }
    for (const t of toggles) t.members = free(t.members);
    const list = toggles.filter((t) => t.open || t.members.length);
    const counted = new Set(list.flatMap((t) => t.members));
    for (const { id } of all.items) {
      const more = free([.../* @__PURE__ */ new Set([...kin.parentsOf(id), ...kin.families(id).flatMap((f2) => [f2.partner, ...f2.kids])])]).filter((x) => !counted.has(x));
      if (!more.length) continue;
      more.forEach((x) => counted.add(x));
      list.push({ id: `centre:${id}`, kind: "recentre", of: id, members: more, open: false });
    }
    return { block: all, unions, toggles: list, above, taken };
  }
  function assignLanes(unions, at) {
    const rows = /* @__PURE__ */ new Map();
    for (const u of unions) {
      if (!u.kids.length) continue;
      const x = u.mode === "solo" ? at(u.ids[0]) : (at(u.at[0]) + at(u.at[u.at.length - 1])) / 2;
      const xs = u.kids.map(at);
      const it = { u, x, lo: Math.min(x, ...xs), hi: Math.max(x, ...xs), under: [], lane: 0 };
      if (!rows.has(u.gen)) rows.set(u.gen, []);
      rows.get(u.gen).push(it);
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      const group = row.map((_, i) => i);
      const root = (i) => {
        while (group[i] !== i) i = group[i];
        return i;
      };
      for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) {
        const a = row[i], b = row[j];
        if (a.lo > b.hi + 6 || b.lo > a.hi + 6) continue;
        group[root(i)] = root(j);
        const top = a.lo <= b.lo && a.hi >= b.hi ? a : b.lo <= a.lo && b.hi >= a.hi ? b : a.hi > b.x - 4 ? b : a;
        top.under.push(top === a ? b : a);
      }
      for (let pass = 0; pass < row.length; pass++) {
        let moved = false;
        for (const t of row) for (const v of t.under) if (v.lane <= t.lane && t.lane < row.length) {
          v.lane = t.lane + 1;
          moved = true;
        }
        if (!moved) break;
      }
      const lanes = /* @__PURE__ */ new Map();
      row.forEach((t, i) => lanes.set(root(i), Math.max(lanes.get(root(i)) ?? 1, t.lane + 1)));
      row.forEach((t, i) => {
        t.u.lane = t.lane;
        t.u.lanes = lanes.get(root(i));
      });
    }
  }
  function family(graph, opts) {
    const { W, H } = opts;
    const out = /* @__PURE__ */ new Map();
    out.cards = /* @__PURE__ */ new Map();
    out.routes = /* @__PURE__ */ new Map();
    out.links = [];
    out.stubs = [];
    out.collapsed = /* @__PURE__ */ new Map();
    out.generation = /* @__PURE__ */ new Map();
    out.nav = "spatial";
    out.flow = "y";
    if (!graph.nodes.length) return out;
    const kin = kinship(graph, opts);
    const center = kin.byId.has(opts.centerId) ? opts.centerId : graph.nodes[0].id;
    const phone = W < 560;
    const opened = opts.opened ?? /* @__PURE__ */ new Map();
    const limit = opts.maxPeople ?? 80;
    const names = opts.cardSize && opts.cardSize !== "auto" ? [opts.cardSize] : phone ? ["compact", "tall"] : ["full", "compact", "tall"];
    const wanted = H < 460 && !phone && !opts.cardSize ? ["compact"] : names;
    let best = null;
    const siblings = opts.siblings !== false;
    for (const name2 of wanted) {
      const m2 = { ...TREE_CARDS[name2] ?? TREE_CARDS.full, ...opts.spacing ?? {} };
      let up = opts.up ?? (phone ? 2 : 4), down = opts.down ?? (phone ? 2 : 3), r2;
      for (; ; ) {
        r2 = arrange2(kin, { m: m2, center, up, down, opened: /* @__PURE__ */ new Map(), siblings });
        if (r2.taken.size <= limit || up <= 1 && down <= 1) break;
        const count = /* @__PURE__ */ new Map();
        for (const { gen } of r2.block.items) count.set(gen, (count.get(gen) ?? 0) + 1);
        up = Math.min(up, Math.max(1, -Math.min(...count.keys())));
        down = Math.min(down, Math.max(1, ...count.keys()));
        let left = r2.taken.size;
        do {
          if (down >= up) left -= count.get(down--) ?? 0;
          else left -= count.get(-up--) ?? 0;
        } while (left > limit && (up > 1 || down > 1));
      }
      const xs = r2.block.items.map((i) => i.x), gs = r2.block.items.map((i) => i.gen);
      const w = Math.max(...xs) - Math.min(...xs) + m2.w, h = (Math.max(...gs) - Math.min(...gs)) * (m2.h + m2.row) + m2.h + 28;
      const fit = Math.min((W - 24) / w, (H - 24) / h);
      if (!best || fit > best.fit * 1.05) best = { r: r2, m: m2, name: name2, fit, up, down };
      if (fit >= 0.92) break;
    }
    const { m, name } = best, r = opened.size ? arrange2(kin, { m, center, up: best.up, down: best.down, opened, siblings }) : best.r;
    const pos = new Map(r.block.items.map((i) => [i.id, i]));
    const at = (id) => pos.get(id).x;
    const rowH = m.h + m.row;
    const X = (x) => W / 2 + x, Y = (gen) => H / 2 + gen * rowH;
    for (const u of r.unions) {
      if (u.mode !== "side") continue;
      const [a, b] = [at(u.ids[0]), at(u.ids[1])].sort((p, q) => p - q);
      if (r.block.items.some((i) => i.gen === u.gen && i.x > a + 1 && i.x < b - 1)) u.mode = "under";
    }
    assignLanes(r.unions, at);
    for (const { id, x, gen } of r.block.items) {
      out.set(id, { x: X(x), y: Y(gen) });
      out.generation.set(id, gen);
      out.cards.set(id, { variant: name, role: "kin", w: m.w, h: m.h, main: id === center });
    }
    const couple = /* @__PURE__ */ new Map(), drop = /* @__PURE__ */ new Map();
    r.unions.forEach((u, i) => {
      u.no = i;
    });
    for (const u of r.unions) {
      for (let i = 1; i < u.ids.length; i++) couple.set(`${u.ids[i - 1]}\0${u.ids[i]}`, u);
      for (const k of u.kids) for (const p of u.ids) drop.set(`${p}\0${k}`, u);
    }
    const drawn = /* @__PURE__ */ new Set();
    for (const e of kin.edges) {
      if (!pos.has(e.a) || !pos.has(e.b)) continue;
      if (e.kind === "parent") {
        const u = drop.get(`${e.a}\0${e.b}`);
        out.routes.set(e.id, u ? { t: "child", u, parent: e.a, child: e.b, twin: drawn.has(`${u.no}|${e.b}`) } : { t: "arc", a: e.a, b: e.b, arrow: true });
        if (u) drawn.add(`${u.no}|${e.b}`);
      } else {
        const u = couple.get(`${e.a}\0${e.b}`) ?? couple.get(`${e.b}\0${e.a}`);
        out.routes.set(e.id, u ? { t: "couple", u, a: e.a, b: e.b } : { t: "arc", a: e.a, b: e.b });
      }
    }
    for (const u of r.unions) {
      for (let i = 1; i < u.ids.length; i++) {
        const [a, b] = [u.ids[i - 1], u.ids[i]];
        if (!kin.married(a, b)) out.links.push({ id: `link:${a}|${b}`, from: a, to: b, route: { t: "couple", u, a, b }, implied: true });
      }
    }
    const TH = name === "tall" ? 18 : 20;
    const mid = (u) => u.mode === "solo" ? at(u.ids[0]) : (at(u.at[0]) + at(u.at[u.at.length - 1])) / 2;
    const onRow = (u) => u.gap * ((u.lane ?? 0) + 1) / ((u.lanes ?? 1) + 1);
    const spots = r.toggles.map((t) => {
      const p = pos.get(t.of), n2 = t.members.length, over = t.kind === "parents" || t.kind === "recentre" || t.kind === "siblings";
      let x = p.x, y = Y(p.gen), route;
      const mine = r.unions.filter((u) => u.ids[0] === t.of && u.gen === p.gen && u.ids.length === 2);
      if (t.kind === "siblings") {
        const u = r.above.get(t.of);
        x = mid(u);
        y = Y(u.gen) + m.h / 2 + onRow(u);
      } else if (over) {
        y -= m.h / 2 + TH / 2 + 3;
        route = { t: "spine", a: t.id, b: t.of };
      } else {
        const pair2 = t.kind === "partners" && r.unions.find((u) => u.gen === p.gen && u.ids.length > 1 && u.ids.includes(t.of));
        if (t.kind === "partners") x += (pair2 ? Math.sign(p.x - mid(pair2)) || t.s : t.s) * m.w * 0.28;
        else if (mine.length === 1 && mine[0].mode === "side") {
          x = (at(mine[0].ids[0]) + at(mine[0].ids[1])) / 2;
          route = { t: "stem", u: mine[0], b: t.id };
        }
        y += m.h / 2 + (t.open && mine[0]?.kids.length ? onRow(mine[0]) : TH / 2 + 3);
        if (t.open) route = null;
      }
      const edge = Y(p.gen) + (over ? -m.h / 2 - m.row : m.h / 2), lo = edge + TH / 2 + 2, hi = edge + m.row - TH / 2 - 2;
      return { t, n: n2, x, y: lo > hi ? edge + m.row / 2 : Math.max(lo, Math.min(hi, y)), lo, hi, route, w: Math.max(TH + 8, 16 + 7 * String(n2).length + 7) };
    });
    for (let k = 0, moved = true; moved && k < 8; k++) {
      moved = false;
      for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
        const p = spots[i], q = spots[j], dx = (p.w + q.w) / 2 + 2 - Math.abs(p.x - q.x), dy = TH + 1 - Math.abs(p.y - q.y);
        if (dx <= 0.01 || dy <= 0.01) continue;
        const [up, low] = p.y < q.y || p.y === q.y && p.hi <= q.hi && p.t.kind !== "parents" ? [p, q] : [q, p];
        const down = Math.min(dy, Math.max(0, low.hi - low.y)), rise = Math.min(dy - down, Math.max(0, up.y - up.lo));
        if (dx > 14 && down + rise >= dy - 0.01) {
          low.y += down;
          up.y -= rise;
        } else {
          const [l, r2] = p.x <= q.x ? [p, q] : [q, p];
          l.x -= dx / 2;
          r2.x += dx / 2;
        }
        moved = true;
      }
    }
    for (const { t, n: n2, x, y, w, route } of spots) {
      out.stubs.push({
        id: t.id,
        type: "stub",
        toggle: t.kind,
        of: t.of,
        open: t.open,
        count: n2,
        members: t.members,
        label: t.open ? "\u2212" : `+${n2}`,
        w,
        h: TH
      });
      out.set(t.id, { x: X(x), y });
      if (route) out.links.push({ id: `link:${t.id}`, from: t.of, to: t.id, route, stem: true });
    }
    const owner = new Map(r.toggles.flatMap((t) => t.members.map((id) => [id, t.id])));
    for (const n2 of graph.nodes) if (!pos.has(n2.id)) out.collapsed.set(n2.id, owner.get(n2.id) ?? null);
    out.variant = name;
    out.focus = center;
    return out;
  }

  // src/layouts/place.js
  function placeAround(anchor, center, ids, opts = {}) {
    const radius = opts.radius ?? 90;
    const spacing = opts.spacing ?? 48;
    const spread = opts.spread ?? Math.PI * 0.9;
    const dx = anchor.x - center.x, dy = anchor.y - center.y;
    const base = Math.hypot(dx, dy) < 1 ? -Math.PI / 2 : Math.atan2(dy, dx);
    const out = /* @__PURE__ */ new Map();
    let i = 0, ring = 0;
    while (i < ids.length) {
      const r = radius + ring * spacing;
      const cap = Math.max(1, Math.floor(spread * r / spacing) + 1);
      const n2 = Math.min(cap, ids.length - i);
      for (let k = 0; k < n2; k++, i++) {
        const t = n2 === 1 ? 0 : k / (n2 - 1) - 0.5;
        const a = base + t * spread * Math.min(1, n2 / cap);
        out.set(ids[i], { x: anchor.x + r * Math.cos(a), y: anchor.y + r * Math.sin(a) });
      }
      ring++;
    }
    return out;
  }

  // src/layouts/index.js
  var layouts = { rings, sectors, layered, similarity, family, ownership };
  var OWN2 = Object.entries(layouts);
  function builtIn(layout) {
    const fn = typeof layout === "function" ? layout : layouts[layout];
    return OWN2.find(([, f2]) => f2 === fn)?.[0] ?? null;
  }
  function registerLayout(name, fn) {
    if (typeof fn !== "function") throw new TypeError("layout must be a function");
    layouts[name] = fn;
  }

  // src/layouts/declutter.js
  function declutter(targets, shapes, o) {
    const cx = o.cx ?? o.W / 2, cy = o.cy ?? o.H / 2, gap = o.gap ?? 8, margin = o.margin ?? 8;
    const rounds = o.rounds ?? 40, maxGrow = o.maxGrow ?? 2.4;
    const items = [];
    for (const [id, s] of shapes) {
      const p = targets.get(id);
      if (p) items.push({ id, x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr, dy: s.dy ?? 0, fixed: !!s.fixed });
    }
    const n2 = items.length;
    items.sort((a, b) => b.fixed - a.fixed || b.hw * b.hh - a.hw * a.hh);
    const crowd = n2 > 150, reach3 = crowd ? 0 : 36, tallest = items.reduce((m, a) => Math.max(m, a.hh), 0);
    const sweep = items.slice();
    let near = null, drift = 0;
    const pairs = () => {
      items.forEach((a, i) => {
        a.i = i;
        a.x0 = a.x;
        a.y0 = a.y;
      });
      sweep.sort((a, b) => a.y - b.y || a.i - b.i);
      const found = [];
      for (let p = 0; p < n2; p++) {
        const a = sweep[p], far = a.y + a.hh + tallest + gap + reach3;
        for (let q = p + 1; q < n2 && sweep[q].y < far; q++) {
          const b = sweep[q];
          if (Math.abs(b.x - a.x) >= a.hw + b.hw + gap + reach3 || b.y - a.y >= a.hh + b.hh + gap + reach3 || a.fixed && b.fixed) continue;
          found.push(a.i < b.i ? a.i * n2 + b.i : b.i * n2 + a.i);
        }
      }
      near = crowd ? found : Float64Array.from(found).sort();
      drift = 0;
    };
    const need = items.reduce((s, a) => s + (2 * a.hw + gap) * (2 * a.hh + gap) * (a.rr >= a.hh ? 0.8 : 1), 0) / (0.6 * o.W * o.H);
    let grow = Math.max(1, Math.min(maxGrow, Math.sqrt(need)));
    if (grow > 1) {
      for (const a of items) if (!a.fixed) {
        a.x = cx + (a.x - cx) * grow;
        a.y = cy + (a.y - cy) * grow;
      }
    }
    for (let pass = 1; ; pass++) {
      const bx = o.W / 2 * grow - margin, by = o.H / 2 * grow - margin;
      let moved = true;
      for (let k = 0; k < rounds && moved; k++) {
        moved = false;
        if (!near || drift * 2 > reach3) pairs();
        for (const pair2 of near) {
          const i = Math.floor(pair2 / n2), a = items[i], b = items[pair2 - i * n2];
          let dx = b.x - a.x, dy = b.y - a.y;
          const px = a.hw + b.hw + gap - Math.abs(dx);
          if (px <= 0) continue;
          const py = a.hh + b.hh + gap - Math.abs(dy);
          if (py <= 0) continue;
          const d = gap - gapBetween(a, b);
          if (d <= 0.05) continue;
          if (Math.abs(dx) + Math.abs(dy) < 0.01) {
            dx = i % 2 ? 1 : -1;
            dy = i % 3 ? 0.4 : -0.4;
          }
          let mx = 0, my = 0;
          if (a.hw === a.hh && b.hw === b.hh) {
            const len = Math.hypot(dx, dy);
            mx = dx / len * d;
            my = dy / len * d;
          } else if (py <= px) my = Math.min(py, d * 1.4) * Math.sign(dy || 1);
          else mx = Math.min(px, d * 1.4) * Math.sign(dx || 1);
          const wa = a.fixed ? 0 : b.fixed ? 1 : 0.5;
          a.x -= mx * wa;
          a.y -= my * wa;
          b.x += mx * (1 - wa);
          b.y += my * (1 - wa);
          moved = true;
        }
        for (const a of items) {
          if (a.fixed) continue;
          a.x = Math.max(cx - bx + a.hw, Math.min(cx + bx - a.hw, a.x));
          a.y = Math.max(cy - by + a.hh, Math.min(cy + by - a.hh, a.y));
          drift = Math.max(drift, Math.abs(a.x - a.x0), Math.abs(a.y - a.y0));
        }
      }
      if (!moved || grow >= maxGrow || pass === o.passes) break;
      grow *= 1.08;
      for (const a of items) {
        if (a.fixed) continue;
        a.x = cx + (a.x - cx) * 1.05;
        a.y = cy + (a.y - cy) * 1.05;
      }
      near = null;
    }
    for (const a of items) if (!a.fixed) targets.set(a.id, { x: a.x, y: a.y - a.dy });
    return grow;
  }
  function seat(targets, shapes, o) {
    const cx = o.cx ?? o.W / 2, cy = o.cy ?? o.H / 2, gap = o.gap ?? 3, items = [], fixed = [];
    let hw = 0, hh = 0, area = 0, round = true;
    for (const [id, s] of shapes) {
      const p = targets.get(id);
      if (!p) continue;
      const it = { id, x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr, dy: s.dy ?? 0 };
      if (s.fixed) {
        fixed.push(it);
        continue;
      }
      items.push(it);
      hw = Math.max(hw, s.hw);
      hh = Math.max(hh, s.hh);
      area += (2 * s.hw + gap) * (2 * s.hh + gap);
      if (s.hw !== s.hh || s.rr < s.hw) round = false;
    }
    if (!items.length) return;
    const dx = 2 * hw + gap, dy = (2 * hh + gap) * (round ? Math.sqrt(3) / 2 : 1), alike2 = items.length * dx * dy < 1.6 * area;
    const need = (alike2 ? items.length * dx * dy / 0.9 : area / 0.85) + fixed.reduce((s, f2) => s + 4 * (f2.hw + hw) * (f2.hh + hh), 0);
    const grow = Math.max(1, Math.sqrt(need / (Math.PI / 4 * o.W * o.H)));
    for (const a of items) {
      a.x = cx + (a.x - cx) * grow;
      a.y = cy + (a.y - cy) * grow;
      a.far = Math.round(Math.hypot((a.x - cx) * (o.H / o.W), a.y - cy) / dy);
      a.turn = Math.atan2(a.y - cy, a.x - cx);
    }
    items.sort((a, b) => a.turn - b.turn);
    items.forEach((a, i) => {
      a.turn = i * 0.6180339887 % 1;
    });
    items.sort((a, b) => a.far - b.far || a.turn - b.turn);
    (alike2 ? honeycomb : outwards)(items, fixed, { cx, cy, gap, dx, dy, hw, hh, rr: round ? hw : 0 });
    for (const a of items) targets.set(a.id, { x: a.x, y: a.y - a.dy });
  }
  function honeycomb(items, fixed, { cx, cy, gap, dx, dy, hw, hh, rr }) {
    const taken = /* @__PURE__ */ new Set();
    for (const a of items) {
      const r0 = Math.round((a.y - cy) / dy);
      let best = Infinity, key = 0, x = 0, y = 0;
      for (let k = 0; k * dy - dy / 2 < best; k++) for (const row of k ? [r0 - k, r0 + k] : [r0]) {
        const sy = cy + row * dy, up = (sy - a.y) ** 2, x0 = cx + (row & 1 ? dx / 2 : 0), c0 = Math.round((a.x - x0) / dx);
        for (const way of [1, -1]) for (let c = way > 0 ? c0 : c0 - 1; ; c += way) {
          const sx = x0 + c * dx, d = Math.sqrt(up + (sx - a.x) ** 2);
          if (d >= best) break;
          const no = row * 65536 + c;
          if (taken.has(no) || fixed.some((f2) => gapBetween(f2, { x: sx, y: sy, hw, hh, rr }) < gap)) continue;
          best = d;
          key = no;
          x = sx;
          y = sy;
          break;
        }
      }
      taken.add(key);
      a.x = x;
      a.y = y;
    }
  }
  function outwards(items, fixed, { cx, cy, gap }) {
    const SIDE = 64, grid = /* @__PURE__ */ new Map();
    const squares = (b, f2) => {
      const x1 = Math.floor((b.x + b.hw + gap) / SIDE), y1 = Math.floor((b.y + b.hh + gap) / SIDE);
      for (let i = Math.floor((b.x - b.hw - gap) / SIDE); i <= x1; i++) for (let j = Math.floor((b.y - b.hh - gap) / SIDE); j <= y1; j++) {
        const found = f2(i * 65536 + j);
        if (found) return found;
      }
      return null;
    };
    const put = (b) => {
      b.disc = b.hw === b.hh && b.rr >= b.hw;
      squares(b, (k) => {
        const l = grid.get(k);
        if (l) l.push(b);
        else grid.set(k, [b]);
      });
    };
    const inTheWay = (b) => squares(b, (k) => grid.get(k)?.find((q) => gapBetween(q, b) < gap));
    const past = (a, q, ux, uy) => {
      const mx = q.x - cx, my = q.y - cy;
      if (q.disc && a.hw === a.hh && a.rr >= a.hw) {
        const along = mx * ux + my * uy, r = a.hw + q.hw + gap;
        return along + Math.sqrt(Math.max(0, r * r - (mx * mx + my * my - along * along)));
      }
      const x = Math.abs(ux) < 1e-6 ? Infinity : (mx + Math.sign(ux) * (a.hw + q.hw + gap)) / ux, y = Math.abs(uy) < 1e-6 ? Infinity : (my + Math.sign(uy) * (a.hh + q.hh + gap)) / uy;
      return Math.min(x, y);
    };
    fixed.forEach(put);
    items.forEach((a, i) => {
      const far = Math.hypot(a.x - cx, a.y - cy), at = far < 1 ? i * 2.4 : Math.atan2(a.y - cy, a.x - cx), side = Math.min(0.5, (a.hw + a.hh) / 2 / Math.max(far, 40));
      let best = Infinity, x = a.x, y = a.y;
      for (const turn of [0, 1, -1, 2, -2]) {
        const ux = Math.cos(at + turn * side), uy = Math.sin(at + turn * side), extra = Math.abs(turn) * side * far * 0.5;
        for (let r = far; r + extra < best; ) {
          a.x = cx + ux * r;
          a.y = cy + uy * r;
          const q = inTheWay(a);
          if (q) {
            r = Math.max(r + 0.5, past(a, q, ux, uy) + 0.01);
            continue;
          }
          best = r + extra;
          x = a.x;
          y = a.y;
        }
      }
      a.x = x;
      a.y = y;
      put(a);
    });
  }
  function findRoom(targets, shapes, ids, { near, gap = 8 } = {}) {
    const at = (id) => {
      const p = targets.get(id), s = shapes.get(id);
      return { x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr };
    };
    const fresh = new Set(ids), taken = [];
    for (const id of shapes.keys()) if (!fresh.has(id) && targets.has(id)) taken.push(at(id));
    for (const id of fresh) {
      if (!shapes.has(id) || !targets.has(id)) continue;
      const s = at(id), to = near ?? s;
      const free = (x, y) => {
        for (const o of taken) if (Math.abs(o.x - x) < o.hw + s.hw + gap && Math.abs(o.y - y) < o.hh + s.hh + gap && gapBetween(o, { ...s, x, y }) < gap) return false;
        return true;
      };
      let best = free(s.x, s.y) ? s : null;
      for (let r = 12; !best && r < 2400; r += 12) {
        const n2 = Math.max(8, Math.round(r / 4));
        let d = Infinity;
        for (let i = 0; i < n2; i++) {
          const a = 2 * Math.PI * i / n2, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, far = Math.hypot(x - to.x, y - to.y);
          if (far < d - 0.01 && free(x, y)) {
            best = { x, y };
            d = far;
          }
        }
      }
      if (best) {
        s.x = best.x;
        s.y = best.y;
      }
      targets.set(id, { x: s.x, y: s.y - (shapes.get(id).dy ?? 0) });
      taken.push(s);
    }
  }
  function spreadRows(targets, shapes, layers, o) {
    const along = o.axis ?? "x", across = along === "x" ? "y" : "x";
    const half = (s, d) => d === "x" ? s.hw : s.hh, gap = o.gap ?? 14;
    const rows = /* @__PURE__ */ new Map();
    for (const [id, l] of layers) if (shapes.has(id) && targets.has(id)) {
      if (!rows.has(l)) rows.set(l, []);
      rows.get(l).push(id);
    }
    const list = [...rows.entries()].sort((a, b) => a[0] - b[0]).map((r) => r[1]);
    for (const row of list) {
      row.sort((a, b) => targets.get(a)[along] - targets.get(b)[along]);
      const at = row.map((id) => targets.get(id)[along]), to = at.slice();
      for (let i = 1; i < row.length; i++) to[i] = Math.max(to[i], to[i - 1] + half(shapes.get(row[i - 1]), along) + half(shapes.get(row[i]), along) + gap);
      const shift = at.reduce((s, v, i) => s + v - to[i], 0) / row.length;
      row.forEach((id, i) => {
        targets.set(id, { ...targets.get(id), [along]: to[i] + shift });
      });
    }
    let push2 = 0;
    for (let i = 1; i < list.length; i++) {
      const thick = (row) => Math.max(...row.map((id) => half(shapes.get(id), across)));
      const y0 = targets.get(list[i - 1][0])[across], y1 = targets.get(list[i][0])[across] + push2;
      const need = thick(list[i - 1]) + thick(list[i]) + (o.rowGap ?? 34);
      if (y1 - y0 < need) push2 += need - (y1 - y0);
      if (push2) for (const id of list[i]) targets.set(id, { ...targets.get(id), [across]: targets.get(id)[across] + push2 });
    }
  }
  function placeCaptions(sectors2, targets, shapes, o) {
    const placed = [...o.placed ?? []], had = placed.length, { window: w, buttons } = o;
    const hidden = (at) => !!w && (gapBetween(at, buttons) < 2 || Math.abs(at.x - w.x) > w.hw - at.hw || Math.abs(at.y - w.y) > w.hh - at.hh);
    const solid = [...shapes].map(([id, s]) => {
      const p = targets.get(id);
      return { id, x: p.x, y: p.y + (s.dy ?? 0), hw: s.hw, hh: s.hh, rr: s.rr };
    });
    const all = [...solid, ...placed];
    let x0 = Math.min(...all.map((s) => s.x - s.hw)), x1 = Math.max(...all.map((s) => s.x + s.hw));
    let y0 = Math.min(...all.map((s) => s.y - s.hh)), y1 = Math.max(...all.map((s) => s.y + s.hh));
    const size = (w2, h) => Math.min((o.W ?? 1) / w2, (o.H ?? 1) / h), ends = /* @__PURE__ */ new Map();
    for (const e of o.edges ?? []) for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) {
      const p = targets.get(b);
      if (p) {
        if (!ends.has(a)) ends.set(a, []);
        ends.get(a).push(p);
      }
    }
    const far = (p) => Math.hypot((p.x - o.cx) / o.sx, (p.y - o.cy) / o.sy);
    const list = sectors2.map((sec) => ({ sec, c: o.text(sec.family), own: solid.filter((s) => o.familyOf(s.id) === sec.family) })).filter((x) => x.c && x.own.length).sort((a, b) => a.own.length - b.own.length);
    for (const { sec, c, own } of list) {
      const lines = c.lines ?? [c.t], hw = c.w / 2, hh = 1.5 + 6.5 * lines.length, max = Math.max(...own.map(far));
      let best = null;
      for (const s of own) {
        const d = Math.hypot(s.x - o.cx, s.y - o.cy) || 1, ux = (s.x - o.cx) / d, uy = (s.y - o.cy) / d;
        const spots = [];
        for (const v of [-1, 1]) for (const f2 of [0, 0.5, -0.5, 1, -1]) spots.push({ x: s.x + f2 * hw, y: s.y + v * (s.hh + hh + 3), out: v * uy, shift: Math.abs(f2) });
        for (const v of [-1, 1]) spots.push({ x: s.x + v * (s.hw + hw + 7), y: s.y, out: v * ux, shift: 0 });
        for (const p of spots) {
          const at = { x: p.x, y: p.y, hw, hh, rr: 0 };
          if (hidden(at) || solid.some((q) => q !== s && gapBetween(at, q) < 4) || placed.some((q) => gapBetween(at, q) < 7)) continue;
          const wider = Math.max(0, x0 - (p.x - hw)) + Math.max(0, p.x + hw - x1), higher = Math.max(0, y0 - (p.y - hh)) + Math.max(0, p.y + hh - y1);
          const loss = 1 - size(x1 - x0 + wider, y1 - y0 + higher) / size(x1 - x0, y1 - y0);
          const on = (ends.get(s.id) ?? []).some((q) => crosses(at, s.x, s.y, q.x, q.y));
          const cost = (1 - p.out) * 34 + (max - far(s)) * 0.22 + p.shift * 12 + (wider + higher) * 0.2 + loss * 240 + (on ? 36 : 0);
          if (!best || cost < best.cost) best = { cost, at };
        }
      }
      if (!best) continue;
      const { x, y } = best.at;
      x0 = Math.min(x0, x - hw);
      x1 = Math.max(x1, x + hw);
      y0 = Math.min(y0, y - hh);
      y1 = Math.max(y1, y + hh);
      placed.push({ family: sec.family, t: c.t, lines, ...best.at });
    }
    return placed.slice(had);
  }

  // src/hash.js
  function hashString(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function() {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function jitter(id, amp) {
    const r = seededRandom(hashString(id));
    return { dx: (r() - 0.5) * amp, dy: (r() - 0.5) * amp };
  }

  // src/a11y.js
  var EN3 = resolveStrings("en");
  var HIDDEN = [
    "position:absolute",
    "width:1px",
    "height:1px",
    "margin:-1px",
    "padding:0",
    "overflow:hidden",
    "clip:rect(0 0 0 0)",
    "clip-path:inset(50%)",
    "white-space:nowrap",
    "border:0"
  ].join(";");
  function defaultDescribeNode(node, ctx = {}) {
    const s = ctx.strings ?? EN3;
    if (node.type === "stub" && node.toggle === "also") return [s.also(1, ctx.ofLabel ?? node.label), node.share].filter(Boolean).join(", ");
    if (node.type === "stub" && node.toggle) return node.open ? s.hide(ctx.ofLabel ?? "") : s[node.toggle](node.count, ctx.ofLabel ?? "");
    const links = ctx.edge && ctx.anchor ? (ctx.edges ?? [ctx.edge]).map((e) => String((ctx.describeEdge ?? defaultDescribeEdge)(e, ctx) ?? "")).filter(Boolean) : null;
    const parts = [node.type === "stub" && !(node.count == null && node.label) ? s.more(node.count ?? "", ctx.familyLabel ?? (node.family && node.family !== "holds" ? node.family : "")).trim() : nameOf(node)];
    const about = [links?.some((t) => t.includes(`${nameOf(node)} (${node.reading})`)) ? "" : node.reading, lifeSpan(node).replace(/^\* /, `${s.born} `).replace(/^† /, `${s.died} `), node.sub, node.note].filter(Boolean);
    if (node.type !== "stub") parts.push(...about.filter((x, i) => about.indexOf(x) === i));
    if (ctx.isCenter) parts.push(s.centre);
    parts.push(...links ?? languagesOf(node, s));
    if (ctx.index != null && ctx.total != null) parts.push(s.of(ctx.index, ctx.total));
    return parts.join(", ");
  }
  function defaultDescribeEdge(edge, ctx = {}) {
    const s = ctx.strings ?? EN3;
    const other = ctx.anchor ? nameOf(ctx.anchor) : null;
    const kin = kinOf(edge), read2 = kin ? null : (ctx.tieOf ?? tieOf)(edge);
    const tie = read2 === "holds" && edge.label && edge.share == null && !/\d/.test(edge.label) ? null : read2;
    const extra = [];
    if (edge.provenance && !(edge.provenance === "recorded" && (kin || tie))) extra.push(edge.provenance);
    if (edge.certainty === "uncertain") extra.push(s.uncertain ?? "uncertain");
    if (edge.status && edge.status !== "open") extra.push(edge.status);
    const tail = extra.length ? ` (${extra.join(", ")})` : "";
    if (other != null && ctx.node) {
      const first = edge.from === ctx.node.id, own = String(edge.label ?? "").trim();
      const say = (t) => own && !t.toLowerCase().includes(own.toLowerCase()) ? `${t} (${[own, ...extra].join(", ")})` : t + tail;
      if (kin) return say((kin === "partner" ? s.partnerOf : kin === "parent" === first ? s.parentOf : s.childOf)(other));
      if (tie === "holds") return (first ? s.holds : s.heldBy)(shareText([edge]).text, other) + tail;
      if (tie === "charge") return (first ? s.chargeOn(edge.label, other) : `${edge.label ?? s.chargeOn("", "").trim()}, ${other}`) + tail;
      if (tie === "heir") return say((first ? s.heirOf : s.hasHeir)(other));
    }
    const label = String(edge.label ?? "").trim() || null, rel = label ?? edge.family ?? edge.type, words = label ?? String(rel).replace(/[-_]/g, " ");
    if (rel == null) return (s.related ?? EN3.related)(other) + tail;
    const mine = ctx.node && nameOf(ctx.node);
    if (label && other && mine && label.includes(mine) && (mine !== other && mine.includes(other) ? label.split(mine).join(" ") : label).includes(other)) return label + tail;
    if (other && edge.directed !== false && rel !== edge.family && edge.to === ctx.node?.id && edge.from !== edge.to) return `${other} ${words} ${nameOf(ctx.node)}${tail}`;
    return (other ? `${words} ${other}` : words) + tail;
  }
  var A11yMirror = class {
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
      this.s = opts.strings ?? EN3;
      this.root = document.createElement("div");
      this.root.className = "mg-a11y";
      this.root.setAttribute("role", "application");
      const what = this.s.graph ?? EN3.graph;
      this.root.setAttribute("aria-roledescription", opts.roleDescription ?? what.toLowerCase());
      this.root.setAttribute("aria-label", opts.label ?? what);
      this.root.style.cssText = HIDDEN;
      this.list = document.createElement("ul");
      this.list.setAttribute("role", "list");
      this.root.appendChild(this.list);
      this.live = document.createElement("div");
      this.live.setAttribute("role", "status");
      this.live.setAttribute("aria-live", "polite");
      this.live.setAttribute("aria-atomic", "true");
      this.live.style.cssText = HIDDEN;
      container.appendChild(this.root);
      container.appendChild(this.live);
      this.items = /* @__PURE__ */ new Map();
      this.focusId = null;
      this.anchorId = null;
      this.anchorStack = [];
      this._liveTimer = null;
      this._onKey = (e) => this._key(e);
      this._onFocusIn = (e) => this._focusIn(e);
      this._onClick = (e) => this._press(e.target);
      this._onKeyUp = (e) => {
        if (e.key === " ") e.preventDefault();
      };
      this._onFocusOut = (e) => {
        if (this.root.contains(e.relatedTarget)) return;
        this.host.setFocusedEdge(null);
        this.host.setFocusedChip(null, null);
        this.host.setFocus(null);
      };
      this.root.addEventListener("keydown", this._onKey);
      this.root.addEventListener("keyup", this._onKeyUp);
      this.root.addEventListener("click", this._onClick);
      this.root.addEventListener("focusin", this._onFocusIn);
      this.root.addEventListener("focusout", this._onFocusOut);
    }
    /** The element with the focus, also when the graph is inside a web component. */
    get _active() {
      return this.root.getRootNode?.().activeElement ?? (typeof document !== "undefined" ? document.activeElement : null);
    }
    get hasFocus() {
      return !!this._active && this.root.contains(this._active);
    }
    _describeNode(node, ctx) {
      const fn = this.opts.describeNode ?? defaultDescribeNode;
      return fn(node, {
        ...ctx,
        node,
        tieOf: this.host.tieOf,
        strings: this.s,
        ofLabel: node.type === "stub" && node.of != null ? this.host.labelOf?.(node.of) : void 0,
        familyLabel: node.type === "stub" ? this.host.familyLabel?.(node.family) : void 0,
        describeEdge: this.opts.describeEdge ?? defaultDescribeEdge
      });
    }
    _describeEdge(edge, ctx) {
      return (this.opts.describeEdge ?? defaultDescribeEdge)(edge, { ...ctx, tieOf: this.host.tieOf, strings: this.s });
    }
    /** Bring the mirror up to date with the scene; writes only what changed. `recentring`: recentred() follows. */
    sync(recentring = false) {
      const { nodes, centerId } = this.host.getScene();
      const hadFocus = this.hasFocus;
      const keep = /* @__PURE__ */ new Set(), byId = new Map(nodes.map((n2) => [n2.id, n2]));
      for (const n2 of nodes) {
        keep.add(n2.id);
        let it = this.items.get(n2.id);
        if (!it) {
          const li = document.createElement("li");
          li.dataset.id = n2.id;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mg-node";
          btn.dataset.id = n2.id;
          btn.tabIndex = -1;
          li.appendChild(btn);
          it = { li, btn };
          this.items.set(n2.id, it);
          this.list.appendChild(li);
        }
        const isCenter = n2.id === centerId, reason = this.host.reasonOf?.(n2.id), text2 = this._describeNode(n2, { ...reason, isCenter });
        if (it.text !== text2) this._write(it.btn, it.text = text2, [n2, ...reason?.anchor ? [reason.anchor] : [...languagesOf(n2, this.s).map((label) => ({ label })), byId.get(centerId)], byId.get(n2.of)]);
        if (it.isCenter !== isCenter) {
          it.isCenter = isCenter;
          if (isCenter) it.btn.setAttribute("aria-current", "true");
          else it.btn.removeAttribute("aria-current");
        }
      }
      for (const [id, it] of this.items) {
        if (!keep.has(id)) {
          it.li.remove();
          this.items.delete(id);
        }
      }
      if (!this.focusId || !this.items.has(this.focusId)) {
        this.focusId = centerId && this.items.has(centerId) ? centerId : nodes[0]?.id ?? null;
        this.anchorId = this.focusId;
        this.anchorStack = [];
      }
      if (this.anchorId && !this.items.has(this.anchorId)) {
        this.anchorId = centerId;
        this.anchorStack = [];
      }
      const active = this._active;
      const onDetail = hadFocus && active && active.classList?.contains("mg-detail") ? active.dataset : null;
      if (!recentring) {
        this._roving();
        this._details();
      }
      if (hadFocus && !this.hasFocus && this.focusId) {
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
      const c = nodes.find((n2) => n2.id === centerId);
      if (c) {
        const total = this.host.neighbours(centerId).filter((x) => x.edge).length;
        this.announce([this._describeNode(c, { isCenter: true }), this.s.linked(total)].filter(Boolean).join(", "), [c]);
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
      if (b) {
        b.focus({ preventScroll: true });
        return true;
      }
      return false;
    }
    /**
     * What a node is, and how it relates to `from` (default: the anchor). In a tree or an ownership view
     * a card that is not linked to that one says why it is there: whose child it is, what it holds.
     */
    _contextText(id, from = null) {
      const { nodes, centerId } = this.host.getScene();
      const node = nodes.find((n2) => n2.id === id);
      if (!node) return "";
      if (from != null) {
        const links = (this.host.edgesOf?.(id) ?? []).filter((x) => x.id === from), link = links[0];
        if (link) return this._describeNode(node, { edge: link.edge, edges: links.map((x) => x.edge), anchor: nodes.find((n2) => n2.id === from), isCenter: id === centerId });
      } else if (this.anchorId && this.anchorId !== id) {
        const nbs = this.host.neighbours(this.anchorId);
        const i = nbs.findIndex((x) => x.id === id);
        const anchor = nodes.find((n2) => n2.id === this.anchorId);
        if (i >= 0) return this._describeNode(node, { ...nbs[i].edge && { edge: nbs[i].edge, edges: nbs[i].edges, anchor }, index: i + 1, total: nbs.length, isCenter: id === centerId });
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
      for (const el of this.root.querySelectorAll(".mg-detail")) el.remove();
      if (!this.focusId) return;
      const it = this.items.get(this.focusId);
      const byId = new Map(this.host.getScene().nodes.map((n2) => [n2.id, n2])), node = byId.get(this.focusId);
      if (!it || !node) return;
      const drawer = this.opts.drawerId;
      for (const { id: otherId, edge } of (this.host.edgesOf ?? this.host.neighbours)(this.focusId)) {
        const other = byId.get(otherId);
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mg-detail mg-edge";
        b.dataset.edgeId = edge.id;
        this._write(b, `${this.s.link}: ${node.label} \u2013 ${other?.label ?? otherId}: `, [node, other], this._describeEdge(edge, { anchor: other, node }) ?? "", [other, node]);
        if (drawer) {
          b.setAttribute("aria-haspopup", "dialog");
          b.setAttribute("aria-controls", drawer);
        }
        it.li.appendChild(b);
      }
      for (const chip of this.host.chipsOf(node)) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mg-detail mg-chip";
        b.dataset.chipId = chip.id;
        const st = chip.status && chip.status !== "open" ? ` (${chip.status})` : "";
        this._write(b, chip.overflow ? this.s.spellings(chip.count) : `${this.s.spelling}: ${chip.label}${st}`, [{ lang: node.lang, ...chip }]);
        if (drawer) {
          b.setAttribute("aria-haspopup", "dialog");
          b.setAttribute("aria-controls", drawer);
        }
        it.li.appendChild(b);
      }
    }
    _focusIn(e) {
      const t = e.target;
      if (t.classList.contains("mg-node")) {
        const id = t.dataset.id;
        if (id !== this.focusId) {
          this.focusId = id;
          this._roving();
          this._details();
          t.focus({ preventScroll: true });
        }
        this.host.setFocus(id);
        this.host.setFocusedEdge(null);
        this.host.setFocusedChip(null, null);
      } else if (t.classList.contains("mg-edge")) {
        this.host.setFocusedEdge(t.dataset.edgeId);
        this.host.setFocusedChip(null, null);
      } else if (t.classList.contains("mg-chip")) {
        this.host.setFocusedEdge(null);
        this.host.setFocusedChip(this.focusId, t.dataset.chipId);
      }
    }
    /** Enter, Space, or a click made by a screen reader, on one of the buttons. */
    _press(b) {
      if (b.classList.contains("mg-edge")) this.host.activateEdge(b.dataset.edgeId);
      else if (b.classList.contains("mg-chip")) this.host.activateChip(this.focusId, b.dataset.chipId);
      else if (b.classList.contains("mg-node")) this.host.recentre(b.dataset.id);
    }
    _key(e) {
      const t = e.target;
      const isNode = t.classList?.contains("mg-node");
      const isEdge = t.classList?.contains("mg-edge");
      const isChip = t.classList?.contains("mg-chip");
      if (!isNode && !isEdge && !isChip) return;
      const k = e.key;
      if (!e.ctrlKey && !e.metaKey && !e.altKey && this.host.zoom) {
        const dir = k === "+" || k === "=" ? 1 : k === "-" || k === "_" ? -1 : 0;
        if (dir) {
          e.preventDefault();
          this.host.zoom(dir);
          return;
        }
        if (k === "0") {
          e.preventDefault();
          this.host.fit();
          return;
        }
      }
      if (isEdge || isChip) {
        if (k === "Enter" || k === " ") {
          e.preventDefault();
          this._press(t);
        } else if (k === "Escape") {
          e.preventDefault();
          this.focusNode(this.focusId, { announce: false });
        }
        return;
      }
      const id = t.dataset.id;
      const { centerId } = this.host.getScene();
      if (k.startsWith("Arrow") && this.host.neighbourToward) {
        const next = this.host.neighbourToward(id, k);
        if (next !== void 0) {
          e.preventDefault();
          if (next != null) {
            this.anchorId = id;
            this.anchorStack = [];
            this.focusNode(next, { from: id });
          }
          return;
        }
      }
      const step = (dir) => {
        if (!this.anchorId) this.anchorId = centerId;
        let nbs = this.host.neighbours(this.anchorId);
        if (!nbs.length) return;
        let i = nbs.findIndex((x) => x.id === id);
        i = i < 0 ? dir > 0 ? 0 : nbs.length - 1 : (i + dir + nbs.length) % nbs.length;
        this.focusNode(nbs[i].id);
      };
      switch (k) {
        case "ArrowRight":
          e.preventDefault();
          step(1);
          break;
        case "ArrowLeft":
          e.preventDefault();
          step(-1);
          break;
        case "ArrowDown": {
          e.preventDefault();
          if (id === this.anchorId) {
            step(1);
            break;
          }
          const nbs = this.host.neighbours(id).filter((x) => x.id !== this.anchorId);
          if (!nbs.length) {
            this.announce(`${this._contextText(id)}; ${this.s.noFurther}`, this._pair(id));
            break;
          }
          this.anchorStack.push(this.anchorId);
          this.anchorId = id;
          this.focusNode(nbs[0].id);
          break;
        }
        case "ArrowUp": {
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
        case "Home":
          e.preventDefault();
          this.anchorStack = [];
          this.anchorId = centerId;
          this.focusNode(centerId);
          break;
        case "Enter":
        case " ":
          e.preventDefault();
          this._press(t);
          break;
        case "Escape":
          e.preventDefault();
          this.host.back();
          break;
        default:
          break;
      }
    }
    /** Take back what was announced. */
    silence() {
      clearTimeout(this._liveTimer);
      this.live.textContent = "";
    }
    /** Say a text; the names in it that belong to `nodes` are said in their own language. */
    announce(text2, nodes = []) {
      if (!text2) return;
      clearTimeout(this._liveTimer);
      this.live.textContent = "";
      this._liveTimer = setTimeout(() => this._write(this.live, text2, nodes), 30);
    }
    /** A text in an element, each name in it marked with its language; `then` goes on with a sentence that may name them the other way round. */
    _write(el, text2, nodes, then = "", others = nodes) {
      const parts = [...namesIn(text2, nodes), ...namesIn(then, others)];
      el.textContent = "";
      if (!parts.some((p) => p.lang)) {
        el.textContent = `${text2 ?? ""}${then}`;
        return;
      }
      const all = document.createElement("span");
      for (const p of parts) {
        const span = document.createElement("span");
        if (p.lang) span.lang = p.lang;
        span.textContent = p.t ?? p;
        all.appendChild(span);
      }
      el.appendChild(all);
    }
    /** Whom a text about the node with this id may name: it, the one the reader comes from, the one that is the reason for it, and whose branch it opens. */
    _pair(id, from = null) {
      const { nodes } = this.host.getScene(), of = (x) => nodes.find((n2) => n2.id === x), node = of(id);
      return [.../* @__PURE__ */ new Set([node, of(from ?? this.anchorId), this.host.reasonOf?.(id)?.anchor, node?.of == null ? null : of(node.of)])];
    }
    destroy() {
      clearTimeout(this._liveTimer);
      this.root.removeEventListener("keydown", this._onKey);
      this.root.removeEventListener("keyup", this._onKeyUp);
      this.root.removeEventListener("click", this._onClick);
      this.root.removeEventListener("focusin", this._onFocusIn);
      this.root.removeEventListener("focusout", this._onFocusOut);
      this.root.remove();
      this.live.remove();
    }
  };
  function cssEscape(s) {
    if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(s);
    return String(s).replace(/["\\]/g, "\\$&");
  }

  // src/arrows.js
  var ARROWS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  function arrowMoves(items, links, { flow = "y", start } = {}) {
    const n2 = items.length, at = new Map(items.map((it, i) => [it.id, i])), linked = items.map(() => /* @__PURE__ */ new Set());
    for (const [a, b] of links) {
      const i = at.get(a), j = at.get(b);
      if (i != null && j != null) {
        linked[i].add(j);
        linked[j].add(i);
      }
    }
    const of = items.map((it) => at.get(it.of) ?? -1);
    const moves = items.map((a, i) => ARROWS.map((_, k) => {
      const flat = k < 2, sign2 = k % 2 ? 1 : -1, along = flow === "x" === flat;
      let best = -1, bestCost = Infinity;
      for (let j = 0; j < n2; j++) {
        if (j === i) continue;
        const b = items[j], main = (flat ? b.x - a.x : b.y - a.y) * sign2;
        if (main < 6) continue;
        const side = Math.abs(flat ? b.y - a.y : b.x - a.x), own = of[j] === i || of[i] === j;
        let cost;
        if (along && (own || linked[i].has(j))) cost = Math.round(main / 16) * 1e5 + side;
        else if (own || side < (flat ? a.hh + b.hh : a.hw + b.hw) * 0.8) cost = along ? Math.round(main / 16) * 1e5 + 5e4 + side : main + (own ? 0 : side);
        else if (side < main * 2) cost = 1e9 + main + side * 2;
        else continue;
        if (cost < bestCost) {
          best = j;
          bestCost = cost;
        }
      }
      return best;
    }));
    const seen = new Uint8Array(n2);
    const walk2 = (i) => {
      const todo = [i];
      seen[i] = 1;
      for (const c of todo) for (const t of moves[c]) if (t >= 0 && !seen[t]) {
        seen[t] = 1;
        todo.push(t);
      }
    };
    if (n2) walk2(at.get(start) ?? 0);
    for (; ; ) {
      let far = Infinity, from = -1, lost = -1;
      for (let u = 0; u < n2; u++) if (!seen[u]) {
        for (let i = 0; i < n2; i++) if (seen[i]) {
          const d = Math.hypot(items[u].x - items[i].x, items[u].y - items[i].y);
          if (d < far) {
            far = d;
            from = i;
            lost = u;
          }
        }
      }
      if (lost < 0) break;
      const dx = items[lost].x - items[from].x, dy = items[lost].y - items[from].y;
      const k = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 0 : dy > 0 ? 3 : 2;
      if (moves[from][k] >= 0) moves[lost][k] = moves[from][k];
      moves[from][k] = lost;
      walk2(lost);
    }
    return new Map(items.map((it, i) => [it.id, moves[i].map((t) => t < 0 ? null : items[t].id)]));
  }

  // src/adapters/family-chart.js
  function fromFamilyChart(people, describe) {
    const ids = new Set((people ?? []).map((p) => String(p.id)));
    const edges = /* @__PURE__ */ new Map();
    const link = (type, from, to) => {
      if (from == null || to == null) return;
      from = String(from);
      to = String(to);
      if (from === to || !ids.has(from) || !ids.has(to)) return;
      if (type === "spouse" && from > to) [from, to] = [to, from];
      edges.set(`${type}|${from}|${to}`, { id: `${type}|${from}|${to}`, from, to, type });
    };
    const nodes = (people ?? []).map((p) => {
      const d = p.data ?? {}, r = p.rels ?? {};
      for (const x of [...r.parents ?? [], r.father, r.mother]) link("parent", x, p.id);
      for (const x of r.children ?? []) link("parent", p.id, x);
      for (const x of r.spouses ?? []) link("spouse", p.id, x);
      const name = d.name ?? [d["first name"] ?? d.firstName, d["last name"] ?? d.lastName].filter(Boolean).join(" ");
      return {
        id: String(p.id),
        type: "person",
        label: name || String(p.id),
        gender: d.gender ?? d.sex ?? null,
        ...d.years ? { years: d.years } : {},
        ...d.birth ?? d.birthday ? { birth: d.birth ?? d.birthday } : {},
        ...d.death ? { death: d.death } : {},
        data: d,
        ...describe?.(p) ?? {}
      };
    });
    return { nodes, edges: [...edges.values()] };
  }

  // src/hittest.js
  var MIN_HIT = 20;
  var TOUCH_EXTRA = 8;
  function hitTest(px, py, nodes) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n2 = nodes[i];
      const dx = px - n2.x, dy = py - n2.y;
      if (dx * dx + dy * dy < n2.hitRadius * n2.hitRadius) return n2.id;
    }
    return null;
  }
  function hitRadius(node, isCenter, isTouch) {
    let r;
    const type = node && typeof node === "object" ? node.type : typeof node === "string" ? node : "text";
    if (isCenter) r = 38;
    else if (type === "attestation") r = 8;
    else if (type === "concept") r = 18;
    else if (type === "referent") r = 20;
    else if (type === "element") r = 12;
    else if (type === "stub") r = 18;
    else r = 22;
    const popularity = node && typeof node === "object" && node.popularity != null ? node.popularity : 0.5;
    const scaledR = r * (0.7 + 0.6 * popularity);
    return Math.max(scaledR, MIN_HIT) + (isTouch ? TOUCH_EXTRA : 0);
  }

  // src/index.js
  var VERSION = "0.4.0";
  var EDGE_TOL_MOUSE = 6;
  var EDGE_TOL_TOUCH = 14;
  var DRAG_MOUSE = 4;
  var DRAG_TOUCH = 9;
  var ZOOM_MAX = 4;
  var RADIAL = /* @__PURE__ */ new Set(["rings", "sectors", "similarity"]);
  var BAR = 120;
  var media = (q) => {
    try {
      return typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q) : null;
    } catch {
      return null;
    }
  };
  var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  var isMac = () => typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.userAgentData?.platform ?? navigator.platform ?? "");
  var MondoGraph = class {
    /**
     * See index.d.ts for the full option list.
     * @param {object} opts
     */
    constructor(opts) {
      this._opts = { ...opts };
      this._container = typeof opts.container === "string" ? document.querySelector(opts.container) : opts.container;
      if (!this._container) throw new Error("mondograph: container not found");
      if (getComputedStyle(this._container).position === "static") this._container.style.position = "relative";
      this._strings = resolveStrings(opts.locale, opts.strings);
      this._scheme = opts.colorScheme ?? "light";
      this._themeInput = opts.theme;
      this._themeOver = {};
      this._baseTheme = this._resolveBase();
      this._theme = this._baseTheme;
      this._renderer = new Renderer(this._container, this._theme, opts.perf);
      this._all = { nodes: [], edges: [], groups: [] };
      this._nodeById = /* @__PURE__ */ new Map();
      this._edgeById = /* @__PURE__ */ new Map();
      this._scene = { nodes: [], edges: [], groups: [] };
      this._sceneNodeById = /* @__PURE__ */ new Map();
      this._layoutName = opts.layout ?? "rings";
      this._layoutOpts = { ...opts.layoutOptions ?? {} };
      this._tieOf = this._layoutOpts.tieOf;
      this._layoutResult = /* @__PURE__ */ new Map();
      this._layoutVersion = 0;
      this._targets = /* @__PURE__ */ new Map();
      this._sectorExtra = {};
      this._opened = /* @__PURE__ */ new Map();
      this._withheld = /* @__PURE__ */ new Set();
      this._withheldLinks = /* @__PURE__ */ new Set();
      this._centerId = null;
      this._history = [];
      this._filter = null;
      this._faded = /* @__PURE__ */ new Set();
      this._fadedEdges = /* @__PURE__ */ new Set();
      this._highlight = null;
      this._selectedId = null;
      this._selectedEdgeId = null;
      this._isTouch = !!media("(pointer: coarse)")?.matches;
      this._setCenterSeq = 0;
      this._viewAuto = true;
      this._box = null;
      const r = this._renderer;
      r.showSuppressed = !!opts.showSuppressed;
      r.chipsFor = opts.chipsFor ?? "all";
      r.chipMax = opts.maxChips ?? 4;
      r.showRings = this._showsRings();
      r.onFrame = opts.onFrame ?? null;
      r.nodeAlpha = (id) => this._nodeAlphaOf(id);
      r.edgeAlpha = (e) => this._edgeAlphaOf(e);
      r.captionAlpha = (f2) => this._fadedFamilies?.has(f2) ? this._theme.fadeAlpha ?? 0.12 : 1;
      r.percent = percentFormat(opts.locale);
      r.strings = this._strings;
      this._watched = [];
      this._rmMode = opts.reducedMotion ?? "auto";
      this._rmQuery = media("(prefers-reduced-motion: reduce)");
      this._applyReducedMotion();
      if (this._rmMode === "auto") this._watch(this._rmQuery, "change", () => this._applyReducedMotion());
      this._watch(media("(prefers-color-scheme: dark)"), "change", () => {
        if (this._scheme === "auto") this.setColorScheme("auto");
      });
      this._full = new FullScreen(this._container, () => this._onFullScreen());
      this._tooltip = new Tooltip(this._container, this._strings);
      if (opts.renderTooltip) this._tooltip.setRenderFn(opts.renderTooltip);
      this._hint = new Hint(this._container);
      if (opts.controls !== false) {
        this._controls = new Controls(this._container, {
          zoom: (dir) => this._zoomStep(dir),
          fit: () => this._fitButton(),
          fullscreen: () => this.toggleFullscreen(),
          back: () => this.back()
        }, { strings: this._strings, ...typeof opts.controls === "object" ? opts.controls : {} });
        this._controls.arrange(r.W, r.H);
      }
      this.refreshTheme();
      r.onResize = (W, H, was) => this._onResize(W, H, was);
      if (typeof window !== "undefined") this._watch(window, "resize", () => {
        this._windowAt = Date.now();
      });
      if (opts.a11y !== false) {
        this._mirror = new A11yMirror(this._container, this._a11yHost(), {
          label: opts.ariaLabel,
          roleDescription: opts.ariaRoleDescription,
          strings: this._strings,
          describeNode: opts.describeNode,
          describeEdge: opts.describeEdge,
          drawerId: opts.drawerId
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
        if (existing) {
          existing.targetX = W / 2;
          existing.targetY = H / 2;
          existing.targetOpacity = 1;
        }
        clearTimeout(this._spinnerTimer);
        this._spinnerTimer = setTimeout(() => {
          r.loading = true;
        }, 150);
        let data;
        try {
          data = await this._opts.getNeighbors(id);
        } finally {
          if (seq === this._setCenterSeq) {
            clearTimeout(this._spinnerTimer);
            r.loading = false;
          }
        }
        if (seq !== this._setCenterSeq) return;
        this._replaceData(data);
      }
      this._sectorExtra = {};
      if (this._selectedId !== id) this._setSelected(null);
      this._relayout({ announce: true, view: "home" });
      this._afterCenter(o.reason ?? "api");
    }
    /** Replace the whole graph (for callers that fetch themselves) and centre on `centerId`. */
    setData(data, centerId, o = {}) {
      const known = this._nodeById;
      this._replaceData(data);
      this._keepOpened(known);
      const id = centerId != null ? String(centerId) : this._centerId ?? this._all.nodes[0]?.id ?? null;
      const prev = this._centerId;
      if (o.push !== false && prev != null && id != null && prev !== id) this._history.push(prev);
      this._centerId = id;
      this._sectorExtra = {};
      if (this._selectedId && !this._nodeById.has(this._selectedId)) this._setSelected(null);
      this.refreshTheme({ quiet: true });
      this._relayout({ announce: prev !== id, view: prev !== id ? "home" : "follow" });
      if (prev !== this._centerId) this._afterCenter(o.reason ?? "data");
    }
    /**
     * Merge more nodes/edges/groups next to `anchorId` without re-centring.
     * New nodes are placed in a fan beside the anchor; nothing else moves.
     */
    addNeighbors(anchorId, data = {}) {
      anchorId = String(anchorId);
      const before = new Set(this._scene.nodes.map((n2) => n2.id));
      const incoming = normalizeNodes(data.nodes);
      for (const n2 of incoming) {
        const cur = this._nodeById.get(n2.id);
        if (cur) {
          Object.assign(cur, n2);
          this._renderer.forgetLook(n2.id);
        } else {
          this._all.nodes.push(n2);
          this._nodeById.set(n2.id, n2);
        }
      }
      for (const e of normalizeEdges(data.edges)) {
        const cur = this._edgeById.get(e.id);
        if (cur) Object.assign(cur, e);
        else {
          this._all.edges.push(e);
          this._edgeById.set(e.id, e);
        }
      }
      this._mergeGroups(data.groups);
      const graph = this._graph(), shown = new Set(graph.nodes.map((n2) => n2.id)), name = this._nodeById.get(anchorId)?.label ?? anchorId;
      const say = (n2) => {
        if (n2) this._mirror?.announce(this._strings.showing(n2) + (this._sceneNodeById.has(anchorId) ? `: ${name}` : ""), [this._nodeById.get(anchorId)]);
      };
      if (this._layoutResult.cards || this._withheld.has(this._centerId)) {
        this._layAgain("follow");
        say(this._scene.nodes.filter((x) => !before.has(x.id) && this._nodeById.has(x.id)).length);
        return;
      }
      const collapsed = this._layoutResult.collapsed;
      const fresh = [];
      for (const n2 of incoming) {
        if (collapsed?.has(n2.id)) {
          const stubId = collapsed.get(n2.id);
          collapsed.delete(n2.id);
          const stub = this._layoutResult.stubs?.find((s) => s.id === stubId);
          if (stub) {
            stub.members = stub.members.filter((m) => m !== n2.id);
            stub.count = stub.members.length;
            stub.label = `+${stub.count}`;
            if (!stub.count) this._layoutResult.stubs = this._layoutResult.stubs.filter((s) => s !== stub);
          }
        }
        if (!before.has(n2.id) && shown.has(n2.id)) fresh.push(n2.id);
      }
      for (const id of shown) if (!before.has(id) && !collapsed?.has(id) && !fresh.includes(id)) fresh.push(id);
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
      this._frameView("follow");
      this._mirror?.sync();
      say(fresh.length);
    }
    /** Switch layout (a registered name or a layout function) and animate to it. */
    setLayout(name, opts = {}) {
      this._layoutName = name;
      this._layoutOpts = { ...opts };
      this._tieOf = opts?.tieOf ?? this._tieOf;
      this._sectorExtra = {};
      this._renderer.showRings = this._showsRings();
      this._layAgain("home");
    }
    /** Unfold a "+N" stub: `by` more nodes of a sector, or a tree's or an owner's folded branch. */
    expandStub(stubId, by = 20) {
      const stub = this._layoutResult.stubs?.find((s) => s.id === stubId);
      if (!stub) return false;
      if (stub.toggle) return this.toggleBranch(stubId);
      this._sectorExtra[stub.family] = (this._sectorExtra[stub.family] ?? 0) + by;
      this._relayout({ announce: false, origin: this._targets.get(stubId), view: "follow" });
      this._mirror?.announce(this._strings.showing(Math.min(by, stub.count)));
      return true;
    }
    /**
     * Fold or unfold a branch by its toggle (`stub.toggle` in getScene()). The
     * person or owner it belongs to stays where they are on screen.
     */
    toggleBranch(stubId) {
      const stub = this._layoutResult.stubs?.find((s) => s.id === stubId && s.toggle);
      if (!stub) return false;
      if (stub.toggle === "recentre") {
        this.setCenter(stub.of, { reason: "toggle" });
        return true;
      }
      if (stub.toggle === "also") {
        this._activateNode(stubId, "toggle");
        return true;
      }
      const open = !stub.open, cards = () => this._scene.nodes.filter((n2) => n2.type !== "stub" || n2.toggle === "also").map((n2) => n2.id);
      if (!this._opened.has(this._centerId)) this._opened.set(this._centerId, /* @__PURE__ */ new Map());
      this._opened.get(this._centerId).set(stubId, open);
      const before = new Set(this._scene.nodes.map((n2) => n2.id)), had = new Set(cards());
      const hadFocus = this._mirror?.hasFocus;
      this._relayout({ announce: false, origin: this._targets.get(stubId), view: { hold: stub.of, was: this._targets.get(stub.of), before } });
      const more = cards().filter((id) => !had.has(id)).length, fewer = [...had].filter((id) => !this._sceneNodeById.has(id)).length;
      if (hadFocus) this._mirror.focusNode(this._sceneNodeById.has(stubId) ? stubId : stub.of, { announce: false });
      this._mirror?.announce(more ? this._strings.showing(more) : fewer ? this._strings.hiding(fewer) : "");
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
      this._renderer.highlightSet = this._highlight ? new Set([...this._highlight].filter((id) => this._sceneNodeById.has(id))) : null;
      this._renderer.invalidate();
    }
    /** Mark a node as selected and show its way to the centre (null clears). Does not fire onSelect. */
    selectNode(id) {
      this._setSelected(id == null || this._withheld.has(String(id)) ? null : String(id));
    }
    get selectedNode() {
      return this._selectedId ? this._nodeById.get(this._selectedId) ?? null : null;
    }
    /** Select an edge by id (null clears). Does not fire onEdgeSelect. */
    selectEdge(id) {
      this._selectedEdgeId = id == null || this._withheldLinks.has(String(id)) ? null : String(id);
      this._renderer.selectedEdgeId = this._selectedEdgeId;
      this._touchEdgeFocus();
    }
    get selectedEdge() {
      return this._selectedEdgeId ? this._edgeById.get(this._selectedEdgeId) ?? null : null;
    }
    /** Pop the history stack and re-centre there. Returns false when empty. */
    back() {
      const prev = this._history.pop();
      if (prev == null) return false;
      this.setCenter(prev, { push: false, reason: "back" });
      return true;
    }
    get canGoBack() {
      return this._history.length > 0;
    }
    get history() {
      return this._history.slice();
    }
    get centerId() {
      return this._centerId;
    }
    /** Show or hide suppressed/excluded edges and chips. */
    setShowSuppressed(on) {
      this._renderer.showSuppressed = !!on;
      this._renderer.invalidateStyles();
      this._ways = this._arrows = null;
      const was = this._withheld.size;
      this._graph();
      if (this._layoutResult.cards || this._withheld.size !== was) this._layAgain("follow");
      else {
        this._placeLabels();
        this._trace();
        this._mirror?.sync();
      }
    }
    /** The visible scene (stubs included, collapsed nodes excluded). */
    getScene() {
      return { nodes: this._scene.nodes.slice(), edges: this._scene.edges.slice(), groups: this._scene.groups.slice(), centerId: this._centerId };
    }
    /** Current target position of a node (layout coordinates; see toScreen). */
    positionOf(id) {
      const t = this._targets.get(String(id));
      return t ? { x: t.x, y: t.y } : null;
    }
    // ── Public: view, theme, export ──────────────────────────────────────────
    /** Change theme: a preset name, or overrides on top of the current theme. */
    setTheme(t) {
      if (t && typeof t === "object" && t.base == null) this._themeOver = mergeTheme(this._themeOver, t);
      else {
        this._themeInput = t;
        this._themeOver = {};
      }
      this._baseTheme = this._resolveBase();
      this.refreshTheme();
    }
    /** 'light' | 'dark' | 'auto' (follows the system). For the themes that have both modes. */
    setColorScheme(mode) {
      this._scheme = mode;
      this._baseTheme = this._resolveBase();
      this.refreshTheme();
    }
    get colorScheme() {
      return this._isDark() ? "dark" : "light";
    }
    /** Re-read the `--mg-*` CSS custom properties (call after a dark-mode toggle). */
    refreshTheme({ quiet = false } = {}) {
      let theme = this._baseTheme;
      if (this._opts.cssTokens !== false && typeof getComputedStyle !== "undefined") {
        const cs = getComputedStyle(this._container);
        const families = new Set(Object.keys(theme.edgeFamilies ?? {}));
        const langs = new Set(Object.keys(theme.langColors ?? {}));
        const types = new Set(Object.keys(theme.typeColors ?? {}));
        for (const e of this._all.edges) if (e.family != null) families.add(String(e.family));
        for (const n2 of this._all.nodes) {
          if (firstLang(n2)) langs.add(String(firstLang(n2)));
          if (n2.type != null && theme.typeColors) types.add(String(n2.type));
        }
        const tokens = readThemeTokens((name) => cs.getPropertyValue(name), { families, langs, types });
        theme = mergeTheme(theme, tokens);
      }
      const fonts = `${this._theme.font}|${this._theme.titleFont}` !== `${theme.font}|${theme.titleFont}`;
      this._theme = theme;
      this._renderer.theme = theme;
      if (fonts) this._renderer._measureCache.clear();
      this._renderer.invalidateStyles();
      const vars = uiVars(theme);
      this._tooltip?.setTheme(vars);
      this._hint?.setTheme(vars);
      this._controls?.setTheme(vars);
      if (quiet || this._centerId == null) return;
      if (fonts) this._relayout({ announce: false, view: "follow" });
      else this._placeLabels();
    }
    get theme() {
      return this._theme;
    }
    /**
     * Show the graph as at the start: all of it when that is readable, else the
     * part around the centre. `whole: true` always shows everything.
     */
    fitView({ whole = false, animate = true } = {}) {
      this._home({ whole, animate, force: true });
    }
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
      sx = sx ?? r.W / 2;
      sy = sy ?? r.H / 2;
      const wx = (sx - v.panX) / v.scale, wy = (sy - v.panY) / v.scale;
      this._moveView({ scale: s, panX: sx - wx * s, panY: sy - wy * s }, animate ? 180 : 0);
    }
    get view() {
      return this._renderer.view;
    }
    /** Layout coordinates → pixels in the container. */
    toScreen(x, y) {
      const v = this._renderer.view;
      return { x: x * v.scale + v.panX, y: y * v.scale + v.panY };
    }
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
      const last = this._aside, was = last && (last.auto || same(last.to, r.viewTarget) && last.version === this._layoutVersion) ? last : null;
      this._aside = null;
      if (id != null) {
        const from = was?.from ?? r.viewTarget, auto = was?.auto ?? this._viewAuto, ids2 = [id].flat().map(String).filter((x) => this._sceneNodeById.has(x));
        this._reveal(ids2, inset);
        if (was || !same(from, r.viewTarget) && (inset || auto && this._fits())) this._aside = { ...was, ids: ids2, kept: inset ? was?.kept : ids2, from, auto, to: r.viewTarget, version: this._layoutVersion };
        return;
      }
      if (!was) return;
      const here = (list = []) => list.filter((x) => this._sceneNodeById.has(x)), ids = here(was.ids), kept = here(was.kept), clear = (list, v) => list.every((x) => this._isClear(x, r.W, r.H, v));
      if (was.auto && this._fits()) {
        this._home({ ...this._want, ...was.opened && { opened: true } });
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
      for (let w = way.get(start); w; w = way.get(w.prev)) {
        nodes.push(w.prev);
        edges.push(w.edge);
      }
      return { nodes: nodes.map((x) => this._nodeById.get(x) ?? this._sceneNodeById.get(x)), edges: edges.map((x) => this._edgeById.get(x)) };
    }
    /** Enter or leave full screen. */
    toggleFullscreen() {
      this._full.toggle();
    }
    get isFullscreen() {
      return this._full.on;
    }
    /** Vector snapshot (hulls, edges, nodes, labels, chips) as an SVG string. */
    toSVG(o = {}) {
      return sceneToSVG(this._renderer.snapshotScene(o));
    }
    /** Raster snapshot of the current view as a PNG Blob (`scale` × logical size). */
    toPNG(scale = 2) {
      const c = this._renderer.renderToCanvas(scale);
      return new Promise((resolve, reject) => {
        if (c.toBlob) c.toBlob((b) => b ? resolve(b) : reject(new Error("toBlob failed")), "image/png");
        else resolve(c.toDataURL("image/png"));
      });
    }
    /** Move keyboard focus into the graph (the focused node's mirror button). */
    focus(id) {
      if (!this._mirror) return false;
      return this._mirror.focusNode(id != null ? String(id) : this._mirror.focusId ?? this._centerId, { announce: true });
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
    get renderer() {
      return this._renderer;
    }
    destroy() {
      this._setCenterSeq++;
      this._layoutVersion++;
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
    _isDark() {
      return this._scheme === "dark" || this._scheme === "auto" && !!media("(prefers-color-scheme: dark)")?.matches;
    }
    _resolveBase() {
      return mergeTheme(resolveTheme(this._themeInput, this._isDark() ? "dark" : "light"), this._themeOver);
    }
    _applyReducedMotion() {
      const m = this._rmMode;
      this._renderer.reducedMotion = m === true || m === "auto" && !!this._rmQuery?.matches;
      this._renderer.invalidateStyles();
    }
    /**
     * A web font that arrives late changes the widths: measure and lay out again. Fonts
     * often come in one file per script (Latin, "č" and "š", Cyrillic), each when it is
     * first needed, so the texts in use are what is checked, not some sample.
     */
    _watchFonts() {
      const fonts = typeof document !== "undefined" ? document.fonts : null;
      if (!fonts?.addEventListener) return;
      const waiting = fonts.status === "loading";
      const check = (e) => {
        if (this._dead) return;
        const r = this._renderer, own = `${this._theme.font},${this._theme.titleFont ?? ""}`.toLowerCase();
        if (e?.fontfaces?.length && ![...e.fontfaces].some((f2) => own.includes(String(f2.family).replace(/["']/g, "").toLowerCase()))) return;
        const same = r.widthsHold();
        if (same && !e && !waiting) return;
        if (!same) r._measureCache.clear();
        r.invalidateStyles();
        if (!same && this._centerId != null) this._relayout({ announce: false, view: "follow" });
      };
      this._watch(fonts, "loadingdone", check);
      this._watch(fonts, "loading", () => fonts.ready?.then(() => check()));
      fonts.ready?.then(() => check());
    }
    // ── Private: data & layout ───────────────────────────────────────────────
    _replaceData(data = {}) {
      this._all.nodes = normalizeNodes(data.nodes);
      this._all.edges = normalizeEdges(data.edges);
      this._all.groups = [];
      this._nodeById = new Map(this._all.nodes.map((n2) => [n2.id, n2]));
      this._edgeById = new Map(this._all.edges.map((e) => [e.id, e]));
      this._mergeGroups(data.groups);
      if (this._selectedEdgeId && !this._edgeById.has(this._selectedEdgeId)) this.selectEdge(null);
    }
    _mergeGroups(groups) {
      for (const g of groups ?? []) {
        if (!g || g.id == null) continue;
        const id = String(g.id);
        const cur = this._all.groups.find((x) => x.id === id);
        const members = (g.members ?? []).map(String);
        if (cur) {
          Object.assign(cur, g, { id, members: [.../* @__PURE__ */ new Set([...cur.members, ...members])] });
        } else this._all.groups.push({ ...g, id, members });
      }
    }
    _layoutFn() {
      const name = this._layoutName;
      if (typeof name === "function") return name;
      const fn = layouts[name];
      if (!fn) throw new Error(`mondograph: unknown layout "${name}"`);
      return fn;
    }
    /** Which of the library's own layouts is in use; null for the page's own, whatever its name. */
    get _kind() {
      return builtIn(this._layoutName);
    }
    /** The library's own layouts may be rearranged and fitted; a caller's positions are left alone. */
    _builtIn() {
      return this._kind != null && !this._layoutOpts.layoutAdapter;
    }
    _showsRings() {
      return this._layoutName === "rings" || this._kind === "rings";
    }
    _fits() {
      const f2 = this._opts.fit ?? "auto";
      return f2 === true || f2 === "auto" && this._builtIn();
    }
    /**
     * What may be shown. In every layout, possible heirs (links of type `heir`,
     * and whoever is known only through one) stay out until `layoutOptions.showHeirs`.
     */
    _graph() {
      const { nodes, edges, groups } = this._all;
      if (this._layoutOpts.showHeirs) {
        this._withheld = /* @__PURE__ */ new Set();
        this._withheldLinks = /* @__PURE__ */ new Set();
        return { nodes, edges, groups };
      }
      const { graph, withheld, omit } = withoutHeirs({ nodes, edges, groups }, { tieOf: this._tieOf, showSuppressed: this._renderer.showSuppressed });
      this._withheld = withheld;
      this._withheldLinks = omit;
      return graph;
    }
    /** Somebody who may not be shown cannot be in the middle: back to where the reader was before, else to the first who may. */
    _settleCentre(graph) {
      if (!this._withheld.size) return;
      this._history = this._history.filter((id2) => !this._withheld.has(id2));
      if (!this._withheld.has(this._centerId)) return;
      const ids = new Set(graph.nodes.map((n2) => n2.id));
      let id = null;
      while (id == null && this._history.length) {
        const last = this._history.pop();
        if (ids.has(last)) id = last;
      }
      this._centerId = id ?? firstCentre(graph, this._layoutOpts);
    }
    /** Let go of what the reader was pointing at when it is no longer there; `unsay`: also of what was read out. */
    _letGo(graph, unsay) {
      const r = this._renderer, among = (list, id) => list.some((e) => e.id === id);
      if (r.hoveredId != null && !this._sceneNodeById.has(r.hoveredId) || r.hoveredEdgeId != null && !among(this._scene.edges, r.hoveredEdgeId)) this._hover(null);
      if (this._withheld.has(this._selectedId)) this._setSelected(null);
      if (this._edgeById.has(this._selectedEdgeId) && !among(graph.edges, this._selectedEdgeId)) this.selectEdge(null);
      if (unsay) {
        this._mirror?.silence();
        this._tooltip.clear();
      }
    }
    /** What the reader opened stays open for the same people only: other data may use their ids for somebody else. */
    _keepOpened(known) {
      for (const [centre, state] of this._opened) {
        for (const id of state.keys()) {
          const of = id.slice(id.indexOf(":") + 1), now = this._nodeById.get(of);
          if (!now || known.get(of)?.label !== now.label) state.delete(id);
        }
        if (!state.size) this._opened.delete(centre);
      }
    }
    /** Lay out again after a change of options; says so when that moved the centre. */
    _layAgain(view) {
      const was = this._centerId;
      this._relayout({ announce: false, view });
      if (this._centerId !== was) this._afterCenter("api");
    }
    /**
     * Lay out the current data, give every node its room, and move there.
     * `view`: 'home' = show it as at the start; 'follow' = keep the reader's
     * view if they moved it; {hold, was, before} = keep one node still;
     * {look, old, dx, dy} = another window (see _reframe).
     */
    _relayout({ announce, origin = null, view = "follow" }) {
      const r = this._renderer, { W, H } = r.containerSize;
      const kind = this._kind, radial = RADIAL.has(kind) && this._fits();
      const graph = this._graph(), unsay = [...this._withheld].some((id) => this._sceneNodeById.has(id)) || this._scene.edges.some((e) => this._withheldLinks.has(e.id));
      this._settleCentre(graph);
      this._laidH = H;
      const { layoutAdapter: adapter, ...own } = this._layoutOpts;
      const base = { opened: this._opened.get(this._centerId), showSuppressed: r.showSuppressed, ...own, tieOf: this._tieOf, W, H, centerId: this._centerId, sectorExtra: this._sectorExtra };
      const version = ++this._layoutVersion;
      const run = (w, h) => {
        const stretch = own.stretch ?? (w >= h ? { x: Math.min(2, w / h), y: 1 } : { x: 1, y: Math.min(2, h / w) });
        const res = this._layoutFn()(graph, { ...base, W: w, H: h, ...radial ? { stretch } : {} });
        return { res: res instanceof Map ? res : new Map(Object.entries(res ?? {})), w, h, stretch: radial ? stretch : { x: 1, y: 1 } };
      };
      let L = run(W, H);
      if (radial) {
        const k = clamp(Math.sqrt(W * H / Math.max(8, L.res.size)) / 150, 1, 1.4);
        if (k > 1.02) {
          L = run(W / k, H / k);
          for (const [id, p] of L.res) L.res.set(id, { x: p.x + (W - L.w) / 2, y: p.y + (H - L.h) / 2 });
        }
      }
      const result = L.res;
      this._layoutResult = result;
      this._targets = new Map(result);
      r.centerId = this._centerId;
      r.backEdges = result.backEdges ?? /* @__PURE__ */ new Set();
      r.routes = result.routes ?? null;
      r.links = result.links ?? [];
      r.cards = result.cards ?? null;
      r.quiet = result.quiet ?? null;
      r.repeats = null;
      for (const x of result.stubs ?? []) if (x.toggle === "also") {
        r.repeats ?? (r.repeats = /* @__PURE__ */ new Map());
        r.repeats.set(x.of, [...r.repeats.get(x.of) ?? [], x.id]);
      }
      r.families = result.family instanceof Map ? result.family : null;
      r.guide = kind === "rings" ? { rx: Math.min(L.w, L.h) * L.stretch.x, ry: Math.min(L.w, L.h) * L.stretch.y } : null;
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
      if (typeof adapter === "function") {
        Promise.resolve(adapter(graph, base)).then((pos) => {
          if (version !== this._layoutVersion || !pos) return;
          const m = pos instanceof Map ? pos : new Map(Object.entries(pos));
          for (const [id, p] of m) this._targets.set(String(id), { x: p.x, y: p.y });
          this._applyTargets(null);
          this._placeLabels();
          this._frameView(view);
        }).catch((err) => {
          if (this._opts.onError) this._opts.onError(err);
        });
      }
    }
    /** The room each node needs: its outline, a name below it, flags, and chips that are always shown. */
    _shapes() {
      const r = this._renderer, key = `${r.looksVersion}|${this._layoutVersion}|${this._scene.nodes.length}`;
      if (this._shapeCache?.key === key) return this._shapeCache.shapes;
      const out = /* @__PURE__ */ new Map();
      this._shapeCache = { key, shapes: out };
      for (const n2 of this._scene.nodes) {
        const look = r.lookOf(n2);
        let { hw, hh, rr } = look, top = -hh, bottom = hh;
        if (look.foot) {
          hw = Math.max(hw, look.foot.w / 2);
          bottom += look.foot.h;
        }
        if (n2.chips?.length && (r.chipsFor === "all" || r.chipsFor === "focus" && n2.id === this._centerId)) {
          for (const b of r.chipOffsets(n2)) {
            hw = Math.max(hw, -b.x, b.x + b.w);
            bottom = Math.max(bottom, b.y + b.h);
          }
        }
        if ((look.kind === "disc" || n2.id === this._centerId) && hasBadges(n2)) {
          for (const b of badgeSpots(n2, look)) {
            hw = Math.max(hw, Math.abs(b.x) + b.r + 1);
            top = Math.min(top, b.y - b.r - 1);
            bottom = Math.max(bottom, b.y + b.r + 1);
          }
        }
        if (bottom > hh || top < -hh) {
          hh = (bottom - top) / 2;
          rr = Math.min(rr, 6);
        }
        out.set(n2.id, { hw, hh, rr, dy: (top + bottom) / 2, fixed: n2.id === this._centerId });
      }
      return out;
    }
    /** Names must not overlap: move them apart (unless `apart` is false), then set the sector captions around them. */
    _makeRoom({ res, w, h, stretch }, apart) {
      const { W, H } = this._renderer, n2 = this._scene.nodes.length, shapes = this._shapes();
      if (!apart) {
      } else if (res.layers) {
        spreadRows(this._targets, shapes, res.layers, { axis: this._layoutOpts.direction === "LR" ? "y" : "x", gap: 14, rowGap: 34 });
      } else {
        const crowd = n2 > 150, o2 = { W: w, H: h, cx: W / 2, cy: H / 2, gap: crowd ? 3 : 8 };
        if (crowd) seat(this._targets, shapes, o2);
        else declutter(this._targets, shapes, { ...o2, maxGrow: 2.2 });
      }
      const labels = this._layoutOpts.sectorLabels;
      if (!labels || !res.sectors) return;
      const r = this._renderer, textOf = typeof labels === "function" ? labels : (f2) => labels[f2];
      const wide = (t) => r.measure(t, `700 ${CAPTION_PX}px ${this._theme.font}`);
      const o = {
        W,
        H,
        cx: W / 2,
        cy: H / 2,
        sx: stretch.x,
        sy: stretch.y,
        familyOf: (id) => res.family.get(id),
        edges: this._scene.edges,
        text: (f2) => {
          const t = textOf(f2);
          if (!t) return null;
          const lines = W < 560 ? inTwo(String(t), wide) : [String(t)];
          return { t: String(t), lines, w: Math.max(...lines.map(wide)) };
        }
      };
      r.captions = placeCaptions(res.sectors, this._targets, shapes, o);
      this._headings = { ...o, first: r.captions };
    }
    _buildScene(graph) {
      const res = this._layoutResult;
      const collapsed = res.collapsed ?? /* @__PURE__ */ new Map();
      const nodes = graph.nodes.filter((n2) => !collapsed.has(n2.id));
      for (const s of res.stubs ?? []) nodes.push({ ...s, label: s.label ?? `+${s.count}` });
      const ids = new Set(nodes.map((n2) => n2.id));
      const edges = graph.edges.filter((e) => ids.has(e.from) && ids.has(e.to));
      const groups = graph.groups;
      this._scene = { nodes, edges, groups };
      this._sceneNodeById = new Map(nodes.map((n2) => [n2.id, n2]));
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
      for (const n2 of this._scene.nodes) {
        let t = this._targets.get(n2.id);
        if (!t) {
          const j = jitter(n2.id, Math.min(W, H) * 0.8);
          t = { x: cx + j.dx, y: cy + j.dy };
          this._targets.set(n2.id, t);
        }
        let s = r.springNodes.get(n2.id);
        if (!s) {
          const calm = !!this._layoutResult.cards;
          const o = origin ?? (calm ? t : { x: cx, y: cy }), j = calm ? { dx: 0, dy: 0 } : jitter(n2.id, 40);
          s = createSpringNode(o.x + j.dx, o.y + j.dy, 0);
          r.springNodes.set(n2.id, s);
        }
        s.targetX = t.x;
        s.targetY = t.y;
        s.targetOpacity = 1;
        if (reduced) {
          s.x = t.x;
          s.y = t.y;
          s.opacity = 1;
          s.vx = s.vy = 0;
        }
      }
      r.stir();
    }
    _placeLabels() {
      const r = this._renderer;
      const obstacles = [];
      for (const n2 of this._scene.nodes) {
        if (!n2.chips || !n2.chips.length || r.chipsFor !== "all") continue;
        const t = this._targets.get(n2.id);
        if (!t) continue;
        for (const b of r.chipOffsets(n2)) obstacles.push({ x0: t.x + b.x, y0: t.y + b.y, x1: t.x + b.x + b.w, y1: t.y + b.y + b.h, owner: "#chip" });
      }
      const fonts = /* @__PURE__ */ new Map();
      r.labelPlacement = placeLabels(r.labelItems(this._targets), {
        measure: (text2, size) => {
          if (!fonts.has(size)) fonts.set(size, `700 ${size}px ${this._theme.font}`);
          return r.measure(text2, fonts.get(size));
        },
        obstacles,
        insideOnly: this._opts.labels === "inside" || r.widen,
        minSize: 9
      });
      r.invalidate();
    }
    // ── Private: view ────────────────────────────────────────────────────────
    /** World bounds of the given nodes, by default of everything shown: `all`, `bare` of the hulls, or only the nodes with their `names`. */
    _bounds(ids, what = "all") {
      const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      const add = (x0, y0, x1, y1) => {
        b.x0 = Math.min(b.x0, x0);
        b.y0 = Math.min(b.y0, y0);
        b.x1 = Math.max(b.x1, x1);
        b.y1 = Math.max(b.y1, y1);
      };
      const only = ids ? new Set(ids) : null;
      for (const [id, s] of this._shapes()) {
        const t = this._targets.get(id);
        if (t && (!only || only.has(id))) add(t.x - s.hw - 2, t.y + s.dy - s.hh - 2, t.x + s.hw + 2, t.y + s.dy + s.hh + 4);
      }
      if (b.x0 > b.x1) return null;
      if (!only) {
        const r = this._renderer;
        if (what !== "names") for (const c of r.captions) add(c.x - c.hw, c.y - c.hh - 1, c.x + c.hw, c.y + c.hh + 1);
        for (const p of r.labelPlacement.values()) if (p.box && !p.inside) add(p.box.x0, p.box.y0, p.box.x1, p.box.y1);
        if (what === "all" && this._scene.groups.length) add(b.x0 - 12, b.y0 - 26, b.x1 + 12, b.y1 + 12);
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
      return heads.some((h) => under(h.x, h.y, h.hw, h.hh));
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
        W,
        H,
        pad,
        anchor: this._targets.get(this._centerId) ?? { x: W / 2, y: H / 2 },
        min: whole ? 0.02 : cards ? W < 360 ? 0.84 : small ? 0.9 : 0.8 : small ? 0.86 : 0.7,
        max: cards ? wall ? 1.4 : 1.2 : wall ? 1.7 : 1.4,
        part: whole || small ? void 0 : cards ? 0.92 : 0.85
        // what does not fit anyway need not be tiny
      };
      const c = this._controls?.box(W, H), free = (v2) => !c || !this._covers(v2, c, null, heads), larger = (x, y) => y.scale - x.scale;
      const v = fitTo(box, o);
      if (v.whole && free(v)) return v;
      const less = small ? opened ? 0.75 : cards || tight ? 0.83 : 0.88 : 0.92, part = o.part ?? o.min;
      const beside = c ? [{ [c.left ? "l" : "r"]: c.w }, { [c.top ? "t" : "b"]: c.h }].map((side2) => ({ ...pad, ...side2 })) : [];
      const roomy = beside.filter((q) => H - q.t - q.b >= H / 2 && W - q.l - q.r >= W / 2);
      const all = [pad, ...roomy].map((q) => fitTo(box, { ...o, min: o.min * less, pad: q })).filter((x) => x.whole).sort(larger);
      const side = all.find(free);
      for (let max = cards ? 0 : all[0]?.scale; max > (side?.scale ?? o.min * less); max *= 0.98) {
        const at = nudge(fitTo(box, { ...o, min: 0, max }), box, o, free);
        if (at) return at;
      }
      if (all.length) return side ?? { ...v.whole ? v : all[0], covered: true };
      if (free(v)) return v;
      const room = (q, i) => i ? (H - q.t - q.b) / (box.y1 - box.y0) : (W - q.l - q.r) / (box.x1 - box.x0);
      const views = beside.map((q, i) => ({ ...o, pad: q, part: Math.min(part, room(q, i)) })).filter((x) => x.part >= part * 0.9).map((x) => fitTo(box, x)).sort(larger);
      const most = roomy.filter((q) => H - q.t - q.b >= H * 0.6);
      return [...views, ...most.map((q) => fitTo(box, { ...o, pad: q }))].find(free) ?? v;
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
      const all = (v2) => v2.whole && !v2.covered, fit = (what, heads, tight) => this._fitFor(this._bounds(null, what), whole, opened, heads, tight);
      const first = (whats, heads, tight) => {
        for (const what of whats) {
          const v2 = fit(what, heads, tight);
          if (all(v2)) return v2;
        }
      };
      const less = this._scene.groups.length ? ["bare"] : [];
      if (head) r.captions = head.first;
      this._box = this._bounds();
      let v = fit();
      if (!all(v)) {
        const b = this._bounds(null, "names"), { scale: s, panX, panY } = v;
        const clear = b.x0 * s + panX >= 0 && b.y0 * s + panY >= 0 && b.x1 * s + panX <= W && b.y1 * s + panY <= H && !this._covers(v, c);
        const rest = [...less, ...head ? ["names"] : []];
        v = clear ? { ...v, clear } : first(rest) ?? first(rest.length ? rest : ["all"], void 0, true) ?? v;
      }
      if (!head) return v;
      const seen = ({ scale, panX, panY }) => {
        const world = (x0, y0, x1, y1) => ({ x: ((x0 + x1) / 2 - panX) / scale, y: ((y0 + y1) / 2 - panY) / scale, hw: (x1 - x0) / 2 / scale, hh: (y1 - y0) / 2 / scale, rr: 0 });
        const buttons2 = world(c.x0, c.y0, c.x1, c.y1), window3 = world(0, 0, W, H), under2 = (h) => gapBetween({ ...h, rr: 0 }, buttons2) < 0;
        return { buttons: buttons2, window: window3, under: under2, hidden: r.captions.filter((h) => under2(h) || Math.abs(h.x - window3.x) > window3.hw - h.hw || Math.abs(h.y - window3.y) > window3.hh - h.hh) };
      };
      const { buttons, window: window2, under, hidden } = seen(v);
      if (!hidden.length) return v;
      const moved = new Map(placeCaptions(
        this._layoutResult.sectors.filter((s) => hidden.some((h) => h.family === s.family)),
        this._targets,
        this._shapes(),
        { ...head, placed: r.captions.filter((h) => !hidden.includes(h)), window: window2, buttons }
      ).map((h) => [h.family, h]));
      if (hidden.some((h) => !moved.has(h.family))) {
        const smaller = first(["all", ...less], head.first);
        if (smaller) return smaller;
      }
      r.captions = r.captions.map((h) => hidden.includes(h) ? moved.get(h.family) ?? (under(h) ? null : h) : h).filter(Boolean);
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
        if (this._fitted) this._renderer.animateView({ scale: 1, panX: 0, panY: 0 }, animate && this._shown ? 340 : 0);
        if (this._fitted) {
          this._viewAuto = true;
          this._moved = false;
        } else this._aside = aside;
        this._fitted = false;
        this._syncControls();
        return;
      }
      if (!this._box) {
        this._viewAuto = true;
        return;
      }
      const v = this._startView(whole, opened);
      this._tellSight(v);
      this._fitted = this._fits();
      this._viewAuto = true;
      this._moved = false;
      this._want = { whole, opened };
      this._allShown = v.whole && !v.covered || whole;
      this._renderer.animateView({ scale: v.scale, panX: v.panX, panY: v.panY }, animate && this._shown ? 340 : 0);
      this._shown = true;
      this._syncControls();
    }
    /** After a layout: where should the view go? See _relayout. */
    _frameView(mode) {
      const r = this._renderer;
      this._gap = null;
      r.sight = null;
      if (mode === "home") {
        this._home();
        return;
      }
      if (mode.old) {
        this._reframe(mode);
        return;
      }
      if (typeof mode === "object") {
        const box = this._box = this._bounds(), at = this._sceneNodeById.has(mode.hold) ? this._targets.get(mode.hold) : null;
        if (!box || !at) return;
        const { W, H } = r.containerSize, { scale: s, panX, panY } = r.view, to = { scale: s, panX: panX - (at.x - mode.was.x) * s, panY: panY - (at.y - mode.was.y) * s };
        const c = this._controls?.box(W, H), fresh = new Set(this._scene.nodes.filter((n2) => !mode.before.has(n2.id)).map((n2) => n2.id)), clear = (v2) => !c || !this._covers(v2, c, fresh);
        const seen = box.x0 * s + to.panX >= 0 && box.x1 * s + to.panX <= W && box.y0 * s + to.panY >= 0 && box.y1 * s + to.panY <= H && clear(to);
        const v = (this._viewAuto || this._aside?.auto) && this._allShown && this._fits() ? this._fitFor(box, false, true) : null, fits = !!v?.whole && clear(v);
        if (!seen && this._viewAuto && fits) {
          this._home({ opened: true });
          return;
        }
        if (this._aside) this._aside = fits ? { ...this._aside, opened: true } : null;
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
      const own = look && box && (this._moved || !this._fitFor(box, false).whole), hold = own && look.nodes.find((n2) => this._sceneNodeById.has(n2.id));
      if (!hold) {
        this._home({ ...this._viewAuto && this._want, animate: false });
        if (this._fits() && this._sceneNodeById.has(this._selectedId)) this._reveal([this._selectedId], {}, 0);
        return;
      }
      const { id, x, y } = hold, at = this._targets.get(id), from = old.get(id), k = this._shapes().get(id), s = look.scale;
      if (from) this._shiftWorld(at.x - from.x - dx, at.y - from.y - dy);
      const place = (px, py) => {
        r._viewAnim = null;
        r.setView({ scale: s, panX: W / 2 + px - at.x * s, panY: H / 2 + py - (at.y + k.dy) * s });
      };
      const stay = (p, half, was, now) => {
        const seen = Math.min(now, Math.min(p + half, was / 2) - Math.max(p - half, -was / 2));
        return seen <= 0 ? p : clamp(p, seen - half - now / 2, now / 2 + half - seen);
      };
      place(x, y);
      if (!look.clear) place(stay(x, k.hw * s, look.W, W), stay(y, k.hh * s, look.H, H));
      else if (!this._isClear(id, W, H)) this._reveal([id], {}, 0);
      look.view = r.viewTarget;
      look.version = this._layoutVersion;
    }
    /** Move the whole drawing by (dx, dy) and the view against it: nothing changes on screen. */
    _shiftWorld(dx, dy) {
      const r = this._renderer, v = r.view;
      for (const s of r.springNodes.values()) {
        s.x += dx;
        s.y += dy;
      }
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
        const sx = c.left ? c.x1 - l : c.x0 - l - w, sy = c.top ? c.y1 - t : c.y0 - t - h, far = (d, lo, hi, min, max) => lo + d < min || hi + d > max ? Infinity : Math.abs(d);
        const ax = far(sx, l, l + w, x0, x1), ay = far(sy, t, t + h, y0, y1);
        if (ax <= ay && ax < Infinity) dx += sx;
        else if (ay < Infinity) dy += sy;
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
      if (ms) r.animateView(v, ms);
      else {
        r._viewAnim = null;
        r.setView(v);
      }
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
        const lack = (at, half, size, keep) => at + half < keep ? keep - at - half : at - half > size - keep ? size - keep - at + half : 0;
        const dx = lack(x, w, W, Math.min(40, 2 * w)), dy = lack(y, h, H, Math.min(28, 2 * h)), d = Math.hypot(dx, dy);
        if (!d) return v;
        if (d < least) {
          least = d;
          by = { scale: v.scale, panX: v.panX + dx, panY: v.panY + dy };
        }
      }
      this._gap ?? (this._gap = this._widestGap(W, H));
      return this._gap * v.scale > 1 ? v : by;
    }
    /** The widest gap one has to cross to get everywhere, node by node; 1 = just bridged by the window at 1×, with a piece of a node in sight. */
    _widestGap(W, H) {
      const left = [...this._shapes()].map(([id, s]) => {
        const p = this._targets.get(id);
        return { x: p.x, y: p.y + s.dy, hw: s.hw, hh: s.hh, d: Infinity };
      });
      const w = Math.max(1, W - 80), h = Math.max(1, H - 56);
      let widest = 0;
      for (let at = left.pop(); left.length; ) {
        let next = 0;
        left.forEach((o, i) => {
          o.d = Math.min(o.d, Math.max((Math.abs(o.x - at.x) - o.hw - at.hw) / w, (Math.abs(o.y - at.y) - o.hh - at.hh) / h));
          if (o.d < left[next].d) next = i;
        });
        at = left[next];
        left[next] = left[left.length - 1];
        left.pop();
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
      return x - k.hw * s >= 0 && x + k.hw * s <= W && y - k.hh * s >= 0 && y + k.hh * s <= H && !(c && this._covers(v, c, /* @__PURE__ */ new Set([id])));
    }
    _zoomMin() {
      if (!this._fits() || !this._box) return 0.2;
      const { W, H } = this._renderer.containerSize, b = this._box;
      return clamp(0.75 * Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0)), 0.015, 0.5);
    }
    /** One step in or out, around the middle or around a node, which then stays in view. */
    _zoomStep(dir, id) {
      const v = this._renderer.viewTarget, at = id != null ? this._targets.get(id) : null;
      this.zoomTo(v.scale * (dir > 0 ? 1.4 : 1 / 1.4), at ? v.panX + at.x * v.scale : void 0, at ? v.panY + at.y * v.scale : void 0, { animate: true });
      if (at && this._fits()) this._reveal([id]);
    }
    /** The fit button: everything; pressed again there, the starting view, large enough to read. */
    _fitButton() {
      this._home({ force: true, whole: !this._viewAuto || !this._allShown });
    }
    _syncControls() {
      const s = this._renderer.viewTarget.scale;
      this._controls?.sync({ canBack: this.canGoBack, full: this._full.on, atMin: s <= this._zoomMin() * 1.001, atMax: s >= ZOOM_MAX * 0.999 });
    }
    _onResize(W, H, was) {
      const now = Date.now(), going = now - (this._resizedAt ?? 0) < 400;
      const bar = W === was.W && this._isTouch && !going && now - (this._windowAt ?? 0) < 250 && Math.abs(H - this._laidH) <= BAR;
      const r = this._renderer, v = r.viewTarget, own = this._centerId != null && this._fits() && !this._viewAuto;
      const l = this._look, same = l?.version === this._layoutVersion && l.sel === this._selectedId && ["scale", "panX", "panY"].every((k) => l.view[k] === v[k]);
      if (!own) this._look = null;
      else if (!same) this._look = this._lookingAt(was);
      if (r._viewAnim) {
        r._viewAnim = null;
        r.setView(v);
      }
      this._controls?.arrange(W, H, bar);
      this._updateTouch();
      if (this._centerId == null) return;
      const dx = (W - was.W) / 2, dy = (H - was.H) / 2;
      this._shiftWorld(dx, dy);
      r.setView({ ...r.view, panX: r.view.panX + dx, panY: r.view.panY + dy });
      if (bar) {
        const head = this._headings, along = (v2) => ({ scale: v2.scale, panX: v2.panX + dx - dx * v2.scale, panY: v2.panY + dy - dy * v2.scale });
        for (const [id, t] of this._targets) this._targets.set(id, { x: t.x, y: t.y + dy });
        for (const s of r.springNodes.values()) s.targetY += dy;
        for (const c of /* @__PURE__ */ new Set([...r.captions, ...head?.first ?? []])) c.y += dy;
        if (head) {
          head.cy += dy;
          head.H = H;
        }
        for (const q of [r.sight?.window, r.sight?.buttons]) if (q) {
          q.y0 += dy;
          q.y1 += dy;
        }
        if (this._aside) Object.assign(this._aside, { from: along(this._aside.from), to: along(this._aside.to) });
        for (const { box } of r.labelPlacement.values()) if (box) {
          box.y0 += dy;
          box.y1 += dy;
        }
        if (this._box) {
          this._box.y0 += dy;
          this._box.y1 += dy;
        }
        r.invalidate();
        return;
      }
      this._resizedAt = now;
      this._relayout({ announce: false, view: { look: this._look, old: this._targets, dx, dy } });
    }
    _onFullScreen() {
      this._updateTouch();
      this._viewAuto = true;
      this._syncControls();
      this._renderer._resize();
      this._syncControls();
      this._opts.onFullscreenChange?.(this._full.on);
    }
    // ── Private: filter, emphasis, selection ─────────────────────────────────
    _matches(item, kind) {
      const f2 = this._filter;
      if (!f2) return true;
      if (typeof f2 === "function") return !!f2(item, kind);
      const g = f2[kind];
      return g ? !!g(item) : true;
    }
    _applyFilter() {
      const faded = /* @__PURE__ */ new Set();
      const fadedEdges = /* @__PURE__ */ new Set();
      if (this._filter) {
        for (const n2 of this._scene.nodes) {
          if (n2.id === this._centerId) continue;
          if (!this._matches(n2, "node")) faded.add(n2.id);
        }
        for (const e of this._scene.edges) {
          if (faded.has(e.from) || faded.has(e.to) || !this._matches(e, "edge")) fadedEdges.add(e.id);
        }
      }
      this._faded = faded;
      this._fadedEdges = fadedEdges;
      this._fadedFamilies = null;
      const fam = this._layoutResult.family;
      if (this._renderer.captions.length && this._filter && fam instanceof Map) {
        const alive = new Set(this._scene.nodes.filter((n2) => !faded.has(n2.id) && this._scene.edges.some((e) => !fadedEdges.has(e.id) && (e.from === n2.id || e.to === n2.id))).map((n2) => fam.get(n2.id)));
        this._fadedFamilies = new Set([...new Set(fam.values())].filter((f2) => !alive.has(f2)));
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
        const r = this._renderer;
        const live = [this._centerId, r.hoveredId, r.focusedId];
        const sel = this._selectedEdgeId ? this._edgeById.get(this._selectedEdgeId) : null;
        if (sel) live.push(sel.from, sel.to);
        if (e.id === this._selectedEdgeId || live.includes(e.from) || live.includes(e.to)) return 1;
        return typeof ef !== "number" ? 0.12 : this._behindCards().has(e.id) ? Math.min(ef, 0.12) : ef;
      }
      return 1;
    }
    /** Straight lines between two others that run behind a third node: at more than a hint of a line, they would seem to begin or end there. */
    _behindCards() {
      if (this._behind) return this._behind;
      const r = this._renderer, cards = [], lines = [];
      for (const n2 of this._scene.nodes) {
        const at = this._targets.get(n2.id);
        if (at) {
          const { hw, hh, rr } = r.lookOf(n2);
          cards.push({ id: n2.id, hw, hh, rr, x: at.x, y: at.y });
        }
      }
      for (const e of this._scene.edges) {
        const a = this._targets.get(e.from), b = this._targets.get(e.to);
        if (a && b && !r.routes?.has(e.id)) lines.push({ id: e.id, from: e.from, to: e.to, ax: a.x, ay: a.y, bx: b.x, by: b.y });
      }
      return this._behind = linesThrough(lines, cards);
    }
    /** What the links of a card say, in full: every share or charge. */
    _said(card) {
      if (!card?.links?.length) return [];
      if (card.tie !== "holds") return card.links.map((e) => e.label).filter(Boolean);
      const { text: text2, size, all } = shareText(card.links, this._renderer.percent), pct = size == null ? "" : this._renderer.percent?.(size) ?? "";
      return [text2, pct === text2 ? "" : pct, ...all ? [] : card.links.filter((e) => e.type !== card.links[0].type).map((e) => e.label)].filter(Boolean);
    }
    /** Under edgeFocus, and with links that show on demand, the base layer depends on the node in hand. */
    _touchEdgeFocus() {
      if (this._opts.edgeFocus) this._renderer.invalidate();
      else this._renderer.invalidateOverlay();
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
      const quiet = this._layoutResult.quiet, way = /* @__PURE__ */ new Map([[this._centerId, null]]);
      const edges = this._scene.edges.filter((e) => e.from !== e.to && this._edgeVisible(e));
      for (const list of [edges.filter((e) => !quiet?.has(e.id)), edges.filter((e) => quiet?.has(e.id))]) {
        const adj = /* @__PURE__ */ new Map(), add = (a, b, e) => {
          if (!adj.has(a)) adj.set(a, []);
          adj.get(a).push([b, e.id]);
        };
        for (const e of list) {
          add(e.from, e.to, e);
          add(e.to, e.from, e);
        }
        const queue = [...way.keys()];
        for (let i = 0; i < queue.length; i++) {
          for (const [b, edge] of adj.get(queue[i]) ?? []) if (!way.has(b)) {
            way.set(b, { prev: queue[i], edge });
            queue.push(b);
          }
        }
      }
      return this._ways = way;
    }
    /** In trees and ownership views: the links by which a card hangs on the next one towards the centre. */
    _reasonOf(id) {
      const way = this._layoutResult.nav === "spatial" ? this._waysHome().get(id) : null;
      if (!way) return null;
      const all = this._layoutResult.cards.get(id)?.links;
      const edges = all?.length && all.every((e) => e.from === way.prev || e.to === way.prev) ? all : [this._edgeById.get(way.edge)];
      return { edge: edges[0], edges, anchor: this._sceneNodeById.get(way.prev) };
    }
    /** A card that is listed a second time belongs to the owner it is listed with; anybody else to themselves. */
    _listedWith(id) {
      return (this._nodeById.has(id) ? null : this._sceneNodeById.get(id)?.by) ?? id;
    }
    /** Highlight how the node in hand (hovered, focused or selected) is connected to the centre. */
    _trace() {
      const r = this._renderer, was = r.trail;
      r.trail = null;
      if (this._opts.trace ?? this._layoutResult.nav === "spatial") {
        const id = [r.hoveredId, r.focusedId, this._selectedId].find((x) => x && this._sceneNodeById.has(x) && (this._nodeById.has(x) || this._sceneNodeById.get(x).by));
        const start = this._listedWith(id);
        const way = id && id !== this._centerId ? this._waysHome() : null;
        if (way?.has(start)) {
          const nodes = /* @__PURE__ */ new Set([id, start]), edges = new Set(start === id ? [] : [this._layoutResult.cards.get(id).edge]);
          for (let w = way.get(start); w; w = way.get(w.prev)) {
            edges.add(w.edge);
            nodes.add(w.prev);
          }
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
      const seen = /* @__PURE__ */ new Map();
      for (const e of this._scene.edges) {
        let other = null;
        if (e.from === id) other = e.to;
        else if (e.to === id) other = e.from;
        if (other == null || other === id || this._faded.has(other) || !this._edgeVisible(e)) continue;
        if (seen.has(other)) seen.get(other).edges.push(e);
        else seen.set(other, { id: other, edge: e, edges: [e] });
      }
      if (id === this._centerId) {
        const tied = new Set(this._scene.edges.filter((e) => this._edgeVisible(e)).flatMap((e) => [e.from, e.to]));
        for (const n2 of this._scene.nodes) if (n2.id !== id && n2.of == null && !tied.has(n2.id) && !this._faded.has(n2.id)) seen.set(n2.id, { id: n2.id, edge: null, edges: [] });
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
      if (nav !== "spatial") return void 0;
      if (!this._arrows) {
        const items = this._scene.nodes.filter((n2) => !this._faded.has(n2.id)).map((n2) => {
          const { x, y } = this._targets.get(n2.id), { hw, hh } = this._renderer.lookOf(n2);
          return { id: n2.id, x, y, hw, hh, of: n2.type === "stub" && !this._nodeById.has(n2.id) ? n2.by ?? n2.of : void 0 };
        });
        this._arrows = arrowMoves(items, this._scene.edges.filter((e) => this._edgeVisible(e)).map((e) => [e.from, e.to]), { flow, start: this._centerId });
      }
      return this._arrows.get(id)?.[ARROWS.indexOf(key)] ?? null;
    }
    _chipsOf(node) {
      const show = this._renderer.showSuppressed;
      return (node.chips ?? []).filter((c) => c && (show || c.status !== "suppressed" && c.status !== "excluded"));
    }
    _a11yHost() {
      const r = this._renderer;
      return {
        getScene: () => ({ nodes: this._scene.nodes.filter((n2) => !this._faded.has(n2.id)), centerId: this._centerId }),
        labelOf: (id) => this._nodeById.get(id)?.label ?? id,
        familyLabel: (f2) => {
          const l = this._layoutOpts.sectorLabels;
          return typeof l === "function" ? l(f2) : l?.[f2];
        },
        neighbours: (id) => this._neighbours(id),
        neighbourToward: (id, key) => this._toward(id, key),
        reasonOf: (id) => this._reasonOf(id),
        tieOf: (e) => (this._tieOf ?? tieOf)(e),
        edgesOf: (id) => this._scene.edges.filter((e) => (e.from === id || e.to === id) && e.from !== e.to && this._edgeVisible(e) && !this._faded.has(e.from === id ? e.to : e.from)).map((e) => ({ id: e.from === id ? e.to : e.from, edge: e })),
        chipsOf: (node) => this._chipsOf(node),
        recentre: (id) => this._activateNode(id, "keyboard"),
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
          const chip = node?.chips?.find((c) => c.id === chipId);
          if (node && chip) this._opts.onChipSelect?.(node, chip);
        },
        setFocus: (id) => {
          const was = r.focusedId;
          r.focusedId = id != null && this._mirror?.hasFocus ? id : null;
          if (was === r.focusedId) {
            r.invalidateOverlay();
            return;
          }
          this._touchEdgeFocus();
          this._trace();
          if (r.focusedId != null && this._fits()) this._reveal([r.focusedId]);
        },
        setFocusedEdge: (id) => {
          r.focusedEdgeId = id;
          r.invalidateOverlay();
        },
        setFocusedChip: (nodeId, chipId) => {
          r.focusedChip = chipId ? { nodeId, chipId } : null;
          r.invalidateOverlay();
        }
      };
    }
    _afterCenter(reason) {
      if (this._centerId == null) return;
      const centerNode = this._nodeById.get(this._centerId);
      if (centerNode && this._opts.onSelect) this._opts.onSelect(centerNode);
      if (this._opts.onCenterChange) this._opts.onCenterChange(this._centerId, { reason, canGoBack: this.canGoBack });
    }
    _activateNode(id, reason) {
      const n2 = this._sceneNodeById.get(id);
      if (!n2) return;
      if (n2.type === "stub" && n2.toggle && !this._nodeById.has(id)) {
        if (n2.toggle !== "also") this.toggleBranch(id);
        else if (this._sceneNodeById.has(n2.of)) this._activateNode(n2.of, reason);
        else this.setCenter(n2.of, { reason });
        return;
      }
      if (n2.type === "stub") {
        if (this._opts.onStubSelect) this._opts.onStubSelect(n2);
        else this.expandStub(id);
        return;
      }
      const again = reason === "keyboard" && id === this._selectedId && id !== this._centerId;
      if (this._opts.nodeClick === "select" && !again) {
        this._setSelected(id);
        this._opts.onSelect?.(n2);
        return;
      }
      if (id === this._centerId) {
        this._opts.onSelect?.(n2);
        return;
      }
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
      if (chip && !this._faded.has(chip.nodeId)) return { kind: "chip", nodeId: chip.nodeId, chip: chip.chip };
      const at = { x, y, hw: 0, hh: 0, rr: 0 };
      let near = null, nearD = Infinity;
      for (let i = this._scene.nodes.length - 1; i >= 0; i--) {
        const n2 = this._scene.nodes[i], o = r.nodeState.get(n2.id);
        if (!o || o.opacity < 0.2) continue;
        const pad = Math.max((touch ? 8 : 2) * k, (touch ? 22 : 11) * k - Math.min(o.hw, o.hh));
        if (Math.abs(x - o.x) > o.hw + pad || Math.abs(y - o.y) > o.hh + pad || this._faded.has(n2.id)) continue;
        const d = gapBetween(at, o);
        if (d <= (n2.type === "stub" ? (touch ? 9 : 3) * k : 0)) return { kind: "node", id: n2.id };
        if (d <= pad && d < nearD) {
          near = n2.id;
          nearD = d;
        }
      }
      if (near) return { kind: "node", id: near };
      const tol = (touch ? EDGE_TOL_TOUCH : EDGE_TOL_MOUSE) * k;
      const eid = hitTestEdges(x, y, r.edgeGeom, tol, (edgeId) => {
        const e = this._edgeById.get(edgeId);
        return !!e && this._edgeVisible(e) && (!r.quiet?.has(edgeId) || r.inHand(e));
      });
      return eid ? { kind: "edge", id: eid } : null;
    }
    /** Whether the page keeps plain wheel and one-finger scrolling (it does when it can scroll). */
    _cooperative() {
      const g = this._opts.gestures ?? "auto";
      if (g === "greedy" || this._full.on) return false;
      if (g === "cooperative") return true;
      const now = Date.now();
      if (!this._scrolls || now - this._scrolls.at > 400) this._scrolls = { at: now, yes: pageScrolls(this._container) };
      return this._scrolls.yes;
    }
    _updateTouch() {
      this._renderer.canvas.style.touchAction = this._cooperative() ? "pan-y" : "none";
    }
    /** Whether there is more to see along an axis than fits on screen. */
    _overflows(axis) {
      const b = this._box, { W, H } = this._renderer.containerSize, s = this._renderer._scale;
      return !!b && (axis === "x" ? (b.x1 - b.x0) * s > W + 4 : (b.y1 - b.y0) * s > H + 4);
    }
    _bindEvents() {
      const r = this._renderer, canvas = r.canvas;
      const pts = /* @__PURE__ */ new Map();
      let press = null, pinch = null, dragged = false, clicks = [], last = null, hints = 0;
      this._bound = [];
      const on = (type, fn, o) => {
        canvas.addEventListener(type, fn, o);
        this._bound.push([type, fn, o]);
      };
      const interact = (ms) => {
        r.interacting = true;
        clearTimeout(this._idleTimer);
        if (ms != null) this._idleTimer = setTimeout(() => {
          r.interacting = false;
          r.invalidateOverlay();
        }, ms);
      };
      const hint = (text2) => {
        if (hints++ < 3) this._hint.show(text2);
      };
      const startPinch = () => {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, view: r.view };
        press = null;
        dragged = true;
      };
      on("pointerdown", (e) => {
        this._isTouch = e.pointerType === "touch";
        if (e.button > 0) return;
        this._updateTouch();
        const p = this._canvasXY(e);
        pts.set(e.pointerId, p);
        try {
          canvas.setPointerCapture?.(e.pointerId);
        } catch {
        }
        r._viewAnim = null;
        interact();
        if (pts.size === 2) {
          startPinch();
          return;
        }
        if (pts.size === 1) {
          press = { x: p.x, y: p.y, lx: p.x, ly: p.y };
          dragged = false;
        }
      });
      on("pointermove", (e) => {
        const p = this._canvasXY(e);
        this._isTouch = e.pointerType === "touch";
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
            if (this._isTouch && dy > dx && this._cooperative()) return;
            dragged = true;
            this._hover(null);
            canvas.style.cursor = "grabbing";
          }
          this.panBy(p.x - press.lx, p.y - press.ly);
          press.lx = p.x;
          press.ly = p.y;
          return;
        }
        if (!this._isTouch) this._hover(this.pick(p.x, p.y), p.x, p.y);
      });
      const end = (e) => {
        if (!pts.delete(e.pointerId)) return;
        if (e.type === "pointercancel" && press && !dragged && this._isTouch && this._cooperative() && this._overflows("y")) hint(this._strings.touchHint);
        if (pinch && pts.size === 1) {
          const [p] = [...pts.values()];
          pinch = null;
          press = { x: p.x, y: p.y, lx: p.x, ly: p.y };
        } else if (pinch && pts.size) startPinch();
        if (pts.size) return;
        pinch = press = null;
        interact(250);
        canvas.style.cursor = "grab";
      };
      on("pointerup", end);
      on("pointercancel", end);
      on("pointerleave", () => this._hover(null));
      const two = (e) => {
        if (e.touches?.length > 1 && e.cancelable) e.preventDefault();
      };
      on("touchstart", two, { passive: false });
      on("touchmove", two, { passive: false });
      on("click", (e) => {
        if (dragged) {
          dragged = false;
          return;
        }
        const { x, y } = this._canvasXY(e);
        const hit = e.detail === 2 && last?.kind === "node" && this._nodeById.has(last.id) && this._sceneNodeById.has(last.id) ? last : this.pick(x, y);
        last = hit;
        clicks = [clicks[1], hit ? hit.id ?? hit.kind : null];
        if (!hit) {
          if (this._selectedEdgeId) {
            this.selectEdge(null);
            this._opts.onEdgeSelect?.(null);
          }
          if (this._selectedId) {
            this._setSelected(null);
            if (this._opts.nodeClick === "select") this._opts.onSelect?.(null);
          }
          return;
        }
        if (hit.kind === "chip") {
          const node = this._sceneNodeById.get(hit.nodeId);
          this._opts.onChipSelect?.(node, hit.chip);
        } else if (hit.kind === "node") {
          this._mirror?.focusNode(hit.id, { announce: false, move: false });
          this._tooltip.hide();
          this._activateNode(hit.id, "click");
        } else if (hit.kind === "edge") {
          const edge = this._edgeById.get(hit.id);
          this.selectEdge(hit.id);
          this._opts.onEdgeSelect?.(edge);
        }
      });
      on("dblclick", (e) => {
        const { x, y } = this._canvasXY(e);
        if (clicks[0] === null && clicks[1] === null) this.zoomTo(r.viewTarget.scale * (e.shiftKey ? 1 / 1.8 : 1.8), x, y, { animate: true });
        else if (this._opts.nodeClick === "select" && clicks[0] === clicks[1] && this._nodeById.has(clicks[1]) && clicks[1] !== this._centerId) this.setCenter(clicks[1], { reason: "dblclick" });
      });
      on("wheel", (e) => {
        const key = e.ctrlKey || e.metaKey, unit = e.deltaMode === 1 ? 100 / 3 : e.deltaMode === 2 ? 400 : 1;
        const dx = (e.deltaX || 0) * unit, dy = (e.deltaY || 0) * unit;
        if (!key && (Math.abs(dx) > Math.abs(dy) * 1.2 || e.shiftKey) && this._overflows("x")) {
          e.preventDefault();
          interact(200);
          this.panBy(-(dx || dy), 0);
          return;
        }
        if (!key && this._cooperative()) {
          hint(isMac() ? this._strings.wheelHintMac : this._strings.wheelHint);
          return;
        }
        e.preventDefault();
        interact(200);
        const { x, y } = this._canvasXY(e), notch = !!e.deltaMode || Math.abs(dy) >= 50;
        this.zoomTo((notch ? r.viewTarget : r.view).scale * Math.exp(-clamp(dy, -240, 240) * (key && !notch ? 0.01 : 17e-4)), x, y, { animate: notch });
      }, { passive: false });
      let spread = null;
      on("gesturestart", (e) => {
        e.preventDefault();
        spread = pts.size ? null : r.view.scale;
      }, { passive: false });
      on("gesturechange", (e) => {
        e.preventDefault();
        if (spread == null || pts.size) return;
        const { x, y } = this._canvasXY(e);
        interact(200);
        this.zoomTo(spread * e.scale, x, y);
      }, { passive: false });
      on("gestureend", (e) => {
        e.preventDefault();
        spread = null;
      }, { passive: false });
      this._updateTouch();
      canvas.style.cursor = "grab";
      if (typeof document !== "undefined") this._watch(document, "scroll", () => {
        if (canvas.style.touchAction !== "pan-y") this._updateTouch();
      }, { capture: true, passive: true });
    }
    _hover(hit, x, y) {
      const r = this._renderer;
      const nodeId = hit?.kind === "node" ? hit.id : null, edgeId = hit?.kind === "edge" ? hit.id : null;
      const chip = hit?.kind === "chip" ? { nodeId: hit.nodeId, chipId: hit.chip.id } : null;
      const other = r.hoveredId !== nodeId;
      if (other || r.hoveredEdgeId !== edgeId || r.hoveredChip?.nodeId !== chip?.nodeId || r.hoveredChip?.chipId !== chip?.chipId) {
        r.hoveredId = nodeId;
        r.hoveredEdgeId = edgeId;
        r.hoveredChip = chip;
        if (other) {
          this._touchEdgeFocus();
          this._trace();
        } else r.invalidateOverlay();
        r.canvas.style.cursor = hit ? "pointer" : "grab";
      }
      if (!hit) {
        this._tooltip.hide();
        return;
      }
      if (hit.kind === "node") {
        const node = this._sceneNodeById.get(hit.id);
        if (!node) return;
        if (node.type === "stub" && !this._opts.renderTooltip && !this._nodeById.has(node.id)) {
          const s = this._strings, name = this._nodeById.get(node.of)?.label ?? "", card2 = this._layoutResult.cards?.get(node.id);
          const what = escapeHtml(!node.toggle ? s.more(node.count, "") : node.open ? s.hide(name) : s[node.toggle](node.count, name));
          this._tooltip.showHTML(card2?.face ? `${defaultTooltip(card2.face, this._said(card2), this._strings)}<div class="mg-dim">${what}</div>` : what, x, y);
          return;
        }
        const look = r.lookOf(node), card = this._layoutResult.cards?.get(node.id);
        if (this._opts.renderTooltip || look.kind !== "card" || look.cut || r._scale < r.perf.cardMinScale) this._tooltip.show(this._opts.renderTooltip ? node : card?.face ?? node, x, y, this._said(card));
        else this._tooltip.hide();
      } else if (hit.kind === "chip") {
        const c = hit.chip;
        const html = this._opts.renderChipTooltip ? this._opts.renderChipTooltip(this._sceneNodeById.get(hit.nodeId), c) : c.overflow ? escapeHtml(this._strings.more(c.count, "")) : `<strong>${escapeHtml(c.label)}</strong>${c.status && c.status !== "open" ? ` \xB7 ${escapeHtml(c.status)}` : ""}`;
        this._tooltip.showHTML(html, x, y);
      } else if (hit.kind === "edge") {
        const e = this._edgeById.get(hit.id);
        if (this._opts.renderEdgeTooltip) this._tooltip.showHTML(this._opts.renderEdgeTooltip(e), x, y);
        else this._tooltip.hide();
      }
    }
    _unbindEvents() {
      this._dead = true;
      for (const [type, fn, o] of this._bound) this._renderer.canvas.removeEventListener(type, fn, o);
    }
  };
  function percentFormat(locale) {
    try {
      const f2 = new Intl.NumberFormat(locale ?? "en", { style: "percent", maximumFractionDigits: 1 });
      return (v) => f2.format(v);
    } catch {
      return void 0;
    }
  }
  var ThinkGraph = MondoGraph;
  var src_default = MondoGraph;
  return __toCommonJS(src_exports);
})();
if (typeof module === 'object' && module.exports) { module.exports = MondoGraphLib; }
else if (typeof define === 'function' && define.amd) { define([], function () { return MondoGraphLib; }); }
if (typeof globalThis !== 'undefined') { globalThis.MondoGraphLib = MondoGraphLib; globalThis.ThinkGraphLib = MondoGraphLib; }
//# sourceMappingURL=mondograph.umd.cjs.map
