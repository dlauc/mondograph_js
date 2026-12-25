// Interface text. Pick a language with `locale`, or override single entries
// with `strings`. Functions receive counts and names, so word order is free.

const en = {
  view: 'View', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit to view', back: 'Back',
  fullscreen: 'Full screen', exitFullscreen: 'Exit full screen',
  wheelHint: 'Hold Ctrl and scroll to zoom', wheelHintMac: 'Hold ⌘ and scroll to zoom',
  touchHint: 'Use two fingers to move the graph',
  centre: 'centre', of: (i, n) => `${i} of ${n}`, linked: (n) => `${n} linked`,
  more: (n, what) => `${n} more${what ? ` ${what}` : ''}`,
  showing: (n) => `Showing ${n} more`, hiding: (n) => `${n} hidden`,
  parents: (n, name) => `Show ${n === 1 ? '1 parent' : `${n} parents`} of ${name}`,
  family: (n, name) => `Show ${n} more in the family of ${name}`,
  siblings: (n, name) => `Show ${n === 1 ? '1 sibling' : `${n} siblings`} of ${name}`,
  partners: (n, name) => `Show ${n} more from other marriages of ${name}`,
  recentre: (n, name) => `Centre on ${name} to see ${n} more`,
  holdings: (n, name) => `Show ${n} more linked to ${name}`,
  also: (n, name) => `${name}, listed more than once`,
  hide: (name) => `Hide this branch of ${name}`,
  parentOf: (name) => `parent of ${name}`, childOf: (name) => `child of ${name}`, partnerOf: (name) => `partner of ${name}`,
  holds: (share, name) => (share ? `holds ${share} of ${name}` : `holds ${name}`),
  heldBy: (share, name) => (share ? `${share} held by ${name}` : `held by ${name}`),
  chargeOn: (what, name) => `${what || 'charge'} on ${name}`, heirOf: (name) => `possible heir of ${name}`, hasHeir: (name) => `possible heir: ${name}`,
  link: 'Link', spelling: 'Spelling', spellings: (n) => `${n} more spellings`, noFurther: 'no further links',
  born: 'born', died: 'died',
};

const hr = {
  view: 'Prikaz', zoomIn: 'Povećaj', zoomOut: 'Smanji', fit: 'Prikaži sve', back: 'Natrag',
  fullscreen: 'Cijeli zaslon', exitFullscreen: 'Zatvori cijeli zaslon',
  wheelHint: 'Za povećanje držite Ctrl i pomičite kotačić', wheelHintMac: 'Za povećanje držite ⌘ i pomičite kotačić',
  touchHint: 'Prikaz pomičite s dva prsta',
  centre: 'u središtu', of: (i, n) => `${i} od ${n}`, linked: (n) => `povezano: ${n}`,
  more: (n, what) => `još ${n}${what ? ` (${what})` : ''}`,
  showing: (n) => `Prikazano još: ${n}`, hiding: (n) => `Skriveno: ${n}`,
  parents: (n, name) => `Prikaži roditelje (${n}): ${name}`,
  family: (n, name) => `Prikaži obitelj (još ${n}): ${name}`,
  siblings: (n, name) => `Prikaži braću i sestre (${n}): ${name}`,
  partners: (n, name) => `Prikaži druge brakove (još ${n}): ${name}`,
  recentre: (n, name) => `Središte na osobu ${name} (još ${n})`,
  holdings: (n, name) => `Prikaži još ${n}: ${name}`,
  also: (n, name) => `${name}, navedeno više puta`,
  hide: (name) => `Sakrij granu: ${name}`,
  parentOf: (name) => `roditelj osobe ${name}`, childOf: (name) => `dijete osobe ${name}`, partnerOf: (name) => `partner osobe ${name}`,
  holds: (share, name) => (share ? `udio ${share}: ${name}` : `u vlasništvu: ${name}`),
  heldBy: (share, name) => (share ? `udio ${share} ima ${name}` : `vlasnik: ${name}`),
  chargeOn: (what, name) => `${what || 'teret'}: ${name}`, heirOf: (name) => `mogući nasljednik osobe ${name}`, hasHeir: (name) => `mogući nasljednik: ${name}`,
  link: 'Veza', spelling: 'Oblik', spellings: (n) => `još oblika: ${n}`, noFurther: 'nema daljnjih veza',
  born: 'rođenje', died: 'smrt',
};

export const LOCALES = { en, hr };

/** Interface strings for a locale ('hr', 'hr-HR', …; unknown ones fall back to English) plus overrides. */
export function resolveStrings(locale, overrides) {
  const key = String(locale ?? 'en').toLowerCase().split(/[-_]/)[0];
  return { ...en, ...(LOCALES[key] ?? {}), ...(overrides ?? {}) };
}
