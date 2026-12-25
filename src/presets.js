// One system, three themes. Shapes, spacing and behaviour come from the
// library; a theme only chooses colours and fonts, for light and for dark.
//
//   names      teal on paper, for name families
//   genealogy  navy, gold and a serif, for family trees
//   estate     cadastral teal, for parcels and owners
//
// The hues that tell things apart were checked for colour-vision deficiency
// and for contrast against their own background, in both modes. Cards also
// carry an icon or a monogram shape, so nothing is told by colour alone.

/** '#rrggbb' at an opacity, as rgba(). */
function tint(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
}

const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Neighbouring sectors get clearly different hues in this order: F2 F3 F4 F7 F5 F6 F8. F9 is context grey. */
const FAMILIES = {
  light: { F1: '#0a6265', F2: '#1f63d6', F3: '#b8500a', F4: '#7446d6', F5: '#a83fb5', F6: '#946800', F7: '#00805f', F8: '#d3286f', F9: '#8a857d' },
  dark:  { F1: '#4fc0b8', F2: '#4d90ee', F3: '#e0702a', F4: '#9a80ee', F5: '#c06fd0', F6: '#c08d12', F7: '#1fa88a', F8: '#e05590', F9: '#7d8783' },
};

function build(c, mode) {
  const line = (stroke, over = {}) => ({ stroke, dash: [], width: 1.4, arrow: false, animate: false, ...over });
  const fam = {};
  for (const [f, stroke] of Object.entries(FAMILIES[mode])) {
    fam[f] = line(stroke, { width: f === 'F9' ? 1.1 : 1.5, arrow: f === 'F5' || f === 'F8', dash: f === 'F1' ? [1, 3] : [] });
  }
  fam._default = line(c.link, { width: 1.2 });
  const disc = { fill: c.surface, stroke: 'langColor', shape: 'circle' };
  return {
    scheme: mode,
    background: c.bg,
    ringStroke: c.ink,
    centerGlow: c.accent,
    centerAura: tint(c.accent, mode === 'dark' ? 0.16 : 0.1),
    accent: c.accent,
    font: c.font,
    titleFont: c.titleFont ?? c.font,
    fontWeight: { label: 700, sub: 400 },

    nodeFill: c.surface, nodeLabel: c.ink, nodeSubLabel: c.muted,
    centerFill: c.hero, centerInk: c.heroInk, centerSub: c.heroMuted,
    ringBy: 'family',                                   // discs wear their sector's hue
    shadow: mode === 'dark' ? 'rgba(0,0,0,0.45)' : tint(c.ink, 0.13),
    badgeBacking: c.surface, badgeBorder: tint(c.ink, 0.16),
    uiMuted: c.muted, edgeParticle: c.accent,

    spring: { K: 0.07, damping: 0.8, idleNoise: 0 },    // settles in about half a second, then rests
    opacitySpring: { K: 0.14, damping: 0.82 },

    langColors: {},
    edgeFamilies: fam,
    edgeTypes: {
      parent: line(c.link), spouse: line(c.link), partner: line(c.link),
      owns: line(c.link), lien: line(c.danger), charge: line(c.danger), heir: line(c.muted, { dash: [4, 4], width: 1.2 }),
      _fallback: line(c.link, { width: 1.2 }),
    },
    link: { stroke: c.link, width: 1.5 },               // tree connectors
    path: c.path ?? c.accent,                           // the highlighted way to the centre
    danger: c.danger,

    // Cards. Fill, ink and border fall back to the node tokens, so
    // --mg-node-fill, --mg-ink and --mg-muted reach them too.
    card: {
      radius: 10, line: c.line,
      mainFill: c.main, mainInk: c.mainInk, mainMuted: c.mainMuted, mainRing: c.mainRing,
      heroFill: c.hero, heroInk: c.heroInk, heroMuted: c.heroMuted,
    },
    typeColors: c.types,
    genderColors: c.sex,

    labelBackground: c.bg,
    chipFill: c.surface2, chipInk: c.ink, chipStroke: c.line, chipActiveInk: mode === 'dark' ? c.bg : '#ffffff',
    hullColor: c.accent, hullAlpha: mode === 'dark' ? 0.12 : 0.08,
    fadeAlpha: 0.16,
    focusRing: c.focus ?? c.ink,

    nodeTypes: {
      given: disc, text: disc,
      surname: { ...disc, shape: 'capsule' },
      flag: { fill: 'image', stroke: c.accent, shape: 'circle' },
      image: { fill: c.surface, stroke: c.accent, shape: 'circle' },
      concept: { fill: c.surface, stroke: FAMILIES[mode].F6, shape: 'ellipse', dash: [3, 2] },
      referent: { fill: c.surface, stroke: FAMILIES[mode].F8, shape: 'diamond', dash: [3, 2] },
      element: { fill: c.surface, stroke: 'langColor', shape: 'pill', opacity: 0.8 },
      attestation: { fill: c.surface, stroke: c.danger, shape: 'pin' },
    },
    qualityOpacity: [1.0, 0.85, 0.65, 0.45],
  };
}

const pair = (light, dark) => ({ light: build(light, 'light'), dark: build(dark, 'dark') });

export const NAMES = pair({
  bg: '#fbfaf7', surface: '#ffffff', surface2: '#f5f3ee', ink: '#1c1917', muted: '#57534e', line: '#d6d3d1',
  accent: '#0a6265', link: '#8f8a83', danger: '#b3261e', font: `"Noto Sans", ${SANS}`,
  hero: '#0a6265', heroInk: '#ffffff', heroMuted: '#cfe5e4',
  main: '#e6f1f0', mainInk: '#1c1917', mainMuted: '#4c5a58', mainRing: '#0a6265',
  types: { person: '#1f63d6' }, sex: { M: '#1f63d6', F: '#d3286f', U: '#7446d6' },
}, {
  bg: '#111615', surface: '#1b2221', surface2: '#1b2221', ink: '#ecebe6', muted: '#a9aea9', line: '#3a4442',
  accent: '#4fc0b8', link: '#6d7774', danger: '#e5786e', font: `"Noto Sans", ${SANS}`,
  hero: '#17706d', heroInk: '#ffffff', heroMuted: '#d3ebe8',
  main: '#183b3a', mainInk: '#f2f1ec', mainMuted: '#b4cbc8', mainRing: '#4fc0b8',
  types: { person: '#4d90ee' }, sex: { M: '#4d90ee', F: '#e05590', U: '#9a80ee' },
});

const SERIF = 'Merriweather, Georgia, "Times New Roman", serif';
const WORK = `"Work Sans", ${SANS}`;

export const GENEALOGY = pair({
  bg: '#faf8f4', surface: '#ffffff', surface2: '#f3ede2', ink: '#1f1d1a', muted: '#645f57', line: '#ddd5c6',
  accent: '#032b5e', link: '#8b9ab3', path: '#032b5e', danger: '#9c1a28', font: WORK, titleFont: SERIF,
  hero: '#032b5e', heroInk: '#ffffff', heroMuted: '#c9d4e6',
  main: '#fff6d8', mainInk: '#1f1d1a', mainMuted: '#6a5f42', mainRing: '#dba318',
  types: { person: '#032b5e' }, sex: { M: '#3d6fae', F: '#c02232', U: '#857f74' },
}, {
  bg: '#071a33', surface: '#11284a', surface2: '#11284a', ink: '#eef2f8', muted: '#b3c1d6', line: '#2c4870',
  accent: '#ffd35a', link: '#7389ad', path: '#ffd35a', danger: '#ef8a86', font: WORK, titleFont: SERIF,
  hero: '#0b3570', heroInk: '#ffffff', heroMuted: '#c9d4e6',
  main: '#3c3619', mainInk: '#fff8e4', mainMuted: '#d8cda2', mainRing: '#ffd35a',
  types: { person: '#c9d4e6' }, sex: { M: '#6f9fdc', F: '#e0605f', U: '#a39d92' }, focus: '#ffffff',
});

const PLEX = `"IBM Plex Sans", ${SANS}`;
// Three hues tell parcels, people and organisations apart; companies and
// institutions share one and differ by icon. Charges wear the danger colour.
const TYPES = (parcel, person, org, charge) => ({
  parcel, land: parcel, building: parcel, unit: parcel, person, owner: person,
  company: org, organisation: org, bank: org, institution: org, municipality: org, state: org,
  charge, lien: charge, mortgage: charge, easement: charge,
});

export const ESTATE = pair({
  bg: '#fbfaf7', surface: '#ffffff', surface2: '#f4f2ec', ink: '#16181c', muted: '#5b6069', line: '#ddd8cd',
  accent: '#0f6f63', link: '#98a19d', danger: '#a32b25', font: PLEX,
  hero: '#0f6f63', heroInk: '#ffffff', heroMuted: '#cfe6e2',
  main: '#e3f1ee', mainInk: '#16181c', mainMuted: '#47534f', mainRing: '#0f6f63',
  types: TYPES('#009480', '#2c5fc4', '#b26b00', '#a32b25'), sex: { M: '#2c5fc4', F: '#a83fb5', U: '#6b7079' },
}, {
  bg: '#0e1013', surface: '#171a1f', surface2: '#171a1f', ink: '#e8e6e1', muted: '#a0a6ae', line: '#30353c',
  accent: '#4bbfae', link: '#626b75', danger: '#e0736a', font: PLEX,
  hero: '#0f5f55', heroInk: '#ffffff', heroMuted: '#c3e3dd',
  main: '#14332f', mainInk: '#f1efea', mainMuted: '#b0c6c1', mainRing: '#4bbfae',
  types: TYPES('#35b0a0', '#6a8ce8', '#cf8f1f', '#e0736a'), sex: { M: '#6a8ce8', F: '#c06fd0', U: '#868c94' },
});
