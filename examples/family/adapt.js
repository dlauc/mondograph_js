// Turn examples/ui_sample_network.json (edges as src, predicate, dst) into
// mondograph data: predicates map to the families F1–F9, F1 (the same name in
// other letters) becomes chips on the node instead of edges, every link gets a
// sentence, and language families become hulls.

export const FAMILY_OF = {
  'transliteration-of': 'F1', 'spelling-variant-of': 'F1',
  'interlingual-equivalent-of': 'F2', 'phonetic-loan-of': 'F2', 'language-form-of': 'F2', 'religious-name-of': 'F2',
  'cognate-of': 'F3',
  'translation-of': 'F4', 'meaning': 'F4',
  'hypocorism-of': 'F5', 'nickname-of': 'F5', 'contracted-from': 'F5', 'augmentative-of': 'F5',
  'masculine-of': 'F6', 'feminine-of': 'F6', 'opposite-gender-of': 'F6',
  'same-reading-as': 'F7',
  'derived-from': 'F8', 'borrowed-from': 'F8', 'compound-of': 'F8', 'contains-element': 'F8', 'patronymic-of': 'F8',
  // not a relation between names
  'borne-by': null,
};

export const FAMILY_LABEL = {
  F1: 'Other spelling or script', F2: 'In other languages', F3: 'Same origin', F4: 'Same meaning',
  F5: 'Short and pet forms', F6: 'Gender counterpart', F7: 'Same reading', F8: 'Lineage', F9: 'Sounds alike',
};

// Languages: the names of today's come from the browser, those of the old ones from here, with a tag of their own for `lang`.
const OLD = { 'sla-pro': ['Proto-Slavic', 'sla-x-proto'], 'gem-pro': ['Proto-Germanic', 'gem-x-proto'], goh: ['Old High German', 'goh'] };
const known = new Intl.DisplayNames('en', { type: 'language' }), listed = new Intl.ListFormat('en-GB');
const language = (code) => OLD[code]?.[0] ?? known.of(code);
const tagOf = (code) => OLD[code]?.[1] ?? Intl.getCanonicalLocales(code)[0];

const an = (word) => `${/^[AEIO]/.test(word) ? 'an' : 'a'} ${word}`;
const tongue = (n) => listed.format(n.langs);
const bare = (n) => ({ ...n, reading: undefined });                      // in its own letters only
const writing = (n) => n.raw.attrs?.writing;                            // of a Japanese name: kanji, hiragana, katakana or romaji
const old = (n) => [`${n.langs[0]}${n.raw.attrs?.kind === 'triliteral-root' ? ' root' : ''} `, n, ...(n.meaning ? [`, “${n.meaning}”`] : [])];

/**
 * What a link says: a name stands as its node, the rest is text. Each sentence names a language,
 * for "Радован is a form of Radovan" says little, and "Radovan is a form of Radovan" nothing.
 * The third argument is the `attrs` of the link: `kind` of form, `one_of_several` in that language,
 * what the two names `shares`, `others` when a short form belongs to other names as well, and
 * `among` which names a word has a meaning.
 */
const SENTENCE = {
  'transliteration-of': (a, b) => [a, ` is ${tongue(b)} `, bare(b), a.script === 'Latn' ? ' in Latin letters' : ' in other letters'],
  'spelling-variant-of': (a, b) => [a, ` is another ${tongue(a)} spelling of `, b],
  'interlingual-equivalent-of': (a, b, { kind = 'form', one_of_several: several }) => [a, ` is ${kind === 'form' && !a.region && !several ? `the ${tongue(a)}` : an(tongue(a))} ${kind} of `, b],
  'religious-name-of': (a, b) => [a, ` is ${an(tongue(a))} religious name of `, b],
  'cognate-of': (a, b, { shares }) => [a, ` is ${an(tongue(a))} name ${shares === 'first character' ? 'that begins with the character of' : 'from the same root as'} `, b],
  'translation-of': (a, b, { shares }) => [a, ` is ${an(tongue(a))} name that ${shares ? `shares only the meaning “${shares}” with` : 'means much the same as'} `, b],
  'meaning': (a, b, { among }) => [`${among ? `In ${among}, ` : ''}${tongue(a)} `, a, ' carries the idea of ', b],
  'hypocorism-of': (a, b, { kind = 'short or pet', others }) => [a, ` is ${an(tongue(a))} ${kind} form of `, b, others ? ' and of other names' : ''],
  'nickname-of': (a, b) => [a, ` is ${an(tongue(a))} nickname for `, b],
  'contracted-from': (a, b, { others }) => [a, ` is ${an(tongue(a))} short form of `, b, others ? ' and of other names' : ''],
  'augmentative-of': (a, b) => [a, ` is ${an(tongue(a))} augmentative of `, b],
  'feminine-of': (a, b) => [a, ` is the ${tongue(a)} feminine form of `, b],
  'masculine-of': (a, b) => [a, ` is the ${tongue(a)} masculine form of `, b],
  'opposite-gender-of': (a, b) => [a, ` is the ${tongue(a)} counterpart for the other gender of `, b],
  'same-reading-as': (a, b) => (/kana$|gana$/.test(writing(a))
    ? [bare(a), ` is ${tongue(a)} ${a.reading} in ${writing(a)}, and `, bare(b), ' can be read the same way']
    : [`In ${tongue(a)}, `, bare(a), ' and ', bare(b), ` can both be read ${a.reading}`]),
  'derived-from': (a, b) => [a, ' comes from ', ...old(b)],
  'borrowed-from': (a, b) => [a, ' was borrowed from ', ...old(b)],
  'compound-of': (a, b) => [a, ' is built with ', ...old(b)],
  'contains-element': (a, b) => [...(writing(a) === 'kanji' ? [`The reading ${a.reading} of `, bare(a)] : [a]), ` is built on ${b.raw.attrs?.kind === 'triliteral-root' ? 'the ' : ''}`, ...old(b)],
  'patronymic-of': (a, b) => [a, ` is ${an(tongue(a))} surname made from `, b],
};
SENTENCE['phonetic-loan-of'] = SENTENCE['language-form-of'] = SENTENCE['interlingual-equivalent-of'];

/** A name as plain text, with its reading: "寛 (Hiroshi)". */
export const written = (n) => (n.reading ? `${n.label} (${n.reading})` : n.label);
const plain = (parts) => `${parts.map((p) => (typeof p === 'string' ? p : written(p))).join('')}.`;

// for the lineage view, with the ancestor above
const ANCESTOR_IS_OBJECT = new Set(['derived-from', 'borrowed-from', 'compound-of', 'contains-element', 'patronymic-of']);

const LANG_GROUP = {
  hrv: 'Slavic', srp: 'Slavic', bos: 'Slavic', bul: 'Slavic', mkd: 'Slavic', slk: 'Slavic', pol: 'Slavic', ces: 'Slavic', rus: 'Slavic', 'sla-pro': 'Slavic',
  deu: 'Germanic', eng: 'Germanic', goh: 'Germanic', 'gem-pro': 'Germanic',
  ita: 'Romance', fra: 'Romance', lat: 'Romance',
  ara: 'Semitic', tur: 'Turkic', jpn: 'Japonic', swa: 'Bantu',
};

function popularityOf(n) {
  const p = n.attrs?.popularity;
  if (!p) return 0.35;
  const b = Object.values(p).reduce((s, x) => s + (x.bearers ?? 0), 0);
  return Math.max(0.15, Math.min(1, Math.log10(b + 1) / 6.5));
}

export function adapt(raw) {
  const nodes = raw.nodes.map((n) => {
    const codes = n.attrs?.langs ?? (n.lang ? [n.lang] : []), region = n.attrs?.region;         // a region says more where peoples of many languages share a name
    const langs = region ? [region] : codes.map(language);
    return {
      id: n.id, label: n.form ?? n.attrs?.label_en ?? n.id, reading: n.latin, meaning: n.attrs?.meaning_en ?? n.attrs?.kanji_gloss_en,
      lang: codes.length ? codes.map(tagOf) : undefined, langLabel: region ?? OLD[codes[0]]?.[0], tag: codes.length ? tagOf(codes[0]) : undefined, langs, region,
      script: n.script, ipa: n.ipa, said: langs.map((l, i) => [l, i ? n.attrs.ipa_by_lang?.[codes[i]] : n.ipa]).filter(([, ipa]) => ipa),
      type: n.type === 'form' ? 'given' : n.type,
      gender: n.attrs?.gender ? n.attrs.gender.toUpperCase() : undefined,
      popularity: popularityOf(n), chips: [], raw: n,
    };
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = [];
  for (const e of raw.edges) {
    const fam = FAMILY_OF[e.predicate], a = byId.get(e.src), b = byId.get(e.dst);
    if (!fam || !a || !b) continue;
    const say = SENTENCE[e.predicate](a, b, e.attrs ?? {}), sentence = plain(say), id = `${e.src}|${e.predicate}|${e.dst}`;
    if (fam === 'F1') {
      // chip on the object; the subject spelling is a chip, not a node
      b.chips.push({ id, label: a.label, script: a.script, lang: a.lang, tag: a.tag, say, sentence });
      continue;
    }
    const lineage = ANCESTOR_IS_OBJECT.has(e.predicate);
    edges.push({
      id, predicate: e.predicate, family: fam,
      from: lineage ? e.dst : e.src, to: lineage ? e.src : e.dst,
      directed: fam === 'F5' || lineage,
      label: FAMILY_LABEL[fam], say, sentence,
    });
  }
  // who has no link, or stands on another name as a chip, leaves the graph
  const linked = new Set(edges.flatMap((e) => [e.from, e.to]));
  const keptNodes = nodes.filter((n) => linked.has(n.id));
  const groups = new Map();
  for (const n of keptNodes) {
    const g = LANG_GROUP[n.raw.lang];
    if (!g || n.region) continue;
    if (!groups.has(g)) groups.set(g, { id: g, label: g, members: [] });
    groups.get(g).members.push(n.id);
  }
  return { nodes: keptNodes, edges, groups: [...groups.values()].filter((g) => g.members.length > 1) };
}

/** The k-hop neighbourhood of `id` (what an endpoint would return). */
export function neighbourhood(data, id, hops = 2, filterEdge = () => true) {
  const keep = new Set([id]);
  let frontier = [id];
  const edges = data.edges.filter(filterEdge);
  for (let h = 0; h < hops; h++) {
    const next = [];
    for (const e of edges) {
      for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) {
        if (frontier.includes(a) && !keep.has(b)) { keep.add(b); next.push(b); }
      }
    }
    frontier = next;
  }
  return {
    nodes: data.nodes.filter(n => keep.has(n.id)).map(n => ({ ...n, chips: n.chips.filter(c => c.label !== n.reading) })),      // a reading stands on the card already
    edges: edges.filter(e => keep.has(e.from) && keep.has(e.to)),
    groups: data.groups.map(g => ({ ...g, members: g.members.filter(m => keep.has(m)) })).filter(g => g.members.length > 1),
  };
}

/** Everybody within reach of `id`, the nearest first, each with the link it was reached by: id → link (null for `id` itself). */
export function ways({ edges }, id) {
  const by = new Map([[id, null]]), queue = [id];
  for (const at of queue) {
    for (const e of edges) {
      const other = e.from === at ? e.to : e.to === at ? e.from : null;
      if (other != null && !by.has(other)) { by.set(other, e); queue.push(other); }
    }
  }
  return by;
}
