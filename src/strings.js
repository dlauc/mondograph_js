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
  born: 'born', died: 'died', graph: 'Graph', related: (name) => (name ? `related to ${name}` : 'related'), uncertain: 'uncertain',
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
  born: 'rođenje', died: 'smrt', graph: 'Graf', related: (name) => (name ? `povezano: ${name}` : 'povezano'), uncertain: 'nesigurno',
};

export const LOCALES = { en, hr };

/** Codes that a browser swaps for a kind of Serbian before it names them ("Serbian (Latin)"), so they have words here. */
const WORDS = {
  en: { sh: 'Serbo-Croatian', hbs: 'Serbo-Croatian', cnr: 'Montenegrin' },
  hr: { sh: 'srpskohrvatski', hbs: 'srpskohrvatski', cnr: 'crnogorski' },
};

/** Interface strings for a locale ('hr', 'hr-HR', …; unknown ones fall back to English) plus overrides. */
export function resolveStrings(locale, overrides) {
  const tag = String(locale ?? 'en').replace(/[.@].*/, '').replace(/_/g, '-');         // 'hr_HR.UTF-8' → 'hr-HR'
  const key = tag.toLowerCase().split('-')[0], own = overrides?.language, said = new Map();
  const lists = {};
  /** In the page's language, else in English: Chrome knows Bosnian, but has no words in it. */
  const browser = (code) => {
    for (const l of [tag, 'en']) {
      try {
        const word = (lists[l] ??= new Intl.DisplayNames([l, 'en'], { type: 'language', fallback: 'none' })).of(code);
        if (word) return word;
      } catch { /* an old browser, no such locale, or a tag of the page's own */ }
    }
    return '';
  };
  /** Name of a language: the page's word for it, else the browser's, else what the data says ("sla-pro", "Old High German"). */
  const language = (code) => {
    if (!said.has(code)) said.set(code, own?.(code) || (WORDS[key] ?? WORDS.en)[String(code).toLowerCase().split(/[-_]/)[0]] || (langTag(code) && browser(langTag(code))) || String(code));
    return said.get(code);
  };
  return { ...en, ...(LOCALES[key] ?? {}), ...(overrides ?? {}), language };
}

const TAGS = new Map();
/** The `lang` of an element for a language code: 'hrv' → 'hr', 'pt_BR' → 'pt-BR'. '' for what is no such code: 'sla-pro', 'English'. */
export function langTag(code) {
  if (!TAGS.has(code)) {
    let tag = '';
    try { if (/^[a-z]{2,3}([-_]|$)/i.test(code)) tag = Intl.getCanonicalLocales(String(code).replace(/_/g, '-'))[0]; } catch { /* 'sla-pro' */ }
    TAGS.set(code, tag);
  }
  return TAGS.get(code);
}

/** The first language of a name, the one it is to be read in. */
export const firstLang = (node) => [node?.lang].flat()[0];
/** The languages of a name in words, or what the page wants to be written there. */
export const languagesOf = (node, s) => (node.langLabel != null ? [String(node.langLabel)] : [node.lang].flat().filter(Boolean).map((code) => namer(s)(code) || String(code))).filter(Boolean);

const PLAIN = new Map();
/**
 * What names a language where a page hands over the texts itself. LOCALES as they are have words too, any other set says
 * the code. LOCALES have no `language` of their own: with one, `{ ...LOCALES.en }` for a third language would bring English words.
 */
function namer(s) {
  const key = s.language ? null : Object.keys(LOCALES).find((k) => LOCALES[k] === s);
  if (key && !PLAIN.has(key)) PLAIN.set(key, resolveStrings(key).language);
  return s.language ?? PLAIN.get(key) ?? String;
}

/**
 * A text cut where a name stands in it: strings, and {t, lang} for each name whose language is known.
 * So a screen reader says "Radovan" in Croatian and "short form of" in the language of the page, whoever
 * wrote the text. `nodes`: whom the text is about, the first one named first; a reading ("Hiroshi" for 寛)
 * counts as the same language in Latin letters. Two names of the same spelling take turns; a reading that
 * is spelled like somebody else's name is meant only right behind its own: "Радован (Radovan) … Radovan",
 * "Радован, Radovan, …", but not "Радован, Radovan is …". A name of unknown language holds its place.
 */
export function namesIn(text, nodes) {
  const names = nodes.flatMap((n) => {
    const lang = langTag(firstLang(n)), t = String(n?.label ?? '').trim();
    return [{ t, lang }, { t: String(n?.reading ?? '').trim(), lang: lang && `${lang.split('-')[0]}-Latn`, of: t }];
  }).filter((n) => n.t);
  const out = [], letter = /[\p{L}\p{M}\p{N}]/u;
  let rest = String(text ?? ''), last = null;
  const behind = (n, at) => rest.slice(0, at) === ' (' || (rest.slice(0, at) === ', ' && /^(,|$)/.test(rest.slice(at + n.t.length)));
  const rank = (n, at) => (!n.of ? 1 : n.of === last && behind(n, at) ? 2 : 0);
  while (names.length) {
    let at = -1, who = -1;
    names.forEach(({ t }, k) => {
      let i = rest.indexOf(t);
      while (i >= 0 && ((i && letter.test(rest[i - 1])) || letter.test(rest[i + t.length] ?? ' '))) i = rest.indexOf(t, i + 1);      // whole names only
      if (i < 0) return;
      const longer = who < 0 ? 0 : t.length - names[who].t.length;
      if (who < 0 || i < at || (i === at && (longer > 0 || (!longer && rank(names[k], i) > rank(names[who], i))))) { at = i; who = k; }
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
