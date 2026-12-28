// Search across everything published about the interviews: titles, show notes, discussion topics,
// highlights, approved quotes, chapters and transcripts. Used by The Story Vault and Ask the Show.
// It runs on the feed already in memory, so a search makes no extra request.
import { fold, guestRoles } from '../../assets/discovery.js';
import { notePassages, storyProfile, storyTags } from '../../assets/story-discovery.js';

export const passageKinds = {
  transcript: 'Transcript',
  quote: 'Guest quote',
  chapter: 'Interview chapter',
  highlight: 'Highlight',
  milestone: 'Career milestone',
  topic: 'Discussion topic',
  notes: 'Show notes',
};
// Only these record the guest's own words. Everything else is the show's description of the interview.
export const guestWords = new Set(['transcript', 'quote']);

const seconds = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : undefined);

// Chapters from story-profiles.js, or "12:30 Title" lines in the published notes.
export function chaptersOf(ep) {
  const saved = storyProfile(ep).chapters ?? ep.details?.chapters;
  if (saved) return saved.filter(({ title, seconds: at }) => title && seconds(at) !== undefined);
  const lines = String(ep.html ?? '').replace(/<br\s*\/?>|<\/(?:p|li|div)>/gi, '\n').replace(/<[^>]+>/g, '').split('\n');
  const chapters = lines.map((line) => line.trim().match(/^\(?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\)?\s*[-–—:]?\s+(\S.{1,120})$/)).filter(Boolean)
    .map(([, h = 0, m, s, title]) => ({ seconds: Number(h) * 3600 + Number(m) * 60 + Number(s), title: title.trim() }));
  // YouTube's own rule: at least three, in order, starting at zero.
  return chapters.length >= 3 && chapters[0].seconds === 0 && chapters.every(({ seconds: at }, i) => !i || at > chapters[i - 1].seconds) ? chapters : [];
}

export function passagesOf(ep) {
  const d = ep.details ?? {};
  const texts = (kind, list) => (list ?? []).filter((text) => typeof text === 'string' && text.trim()).map((text) => ({ kind, text: text.trim() }));
  return [
    ...(d.transcript ?? []).filter(({ text }) => text?.trim()).map(({ text, seconds: at }) => ({ kind: 'transcript', text: text.trim(), seconds: seconds(at) })),
    ...texts('quote', d.quotes),
    ...chaptersOf(ep).map(({ title, seconds: at }) => ({ kind: 'chapter', text: title, seconds: at })),
    ...texts('highlight', d.highlights),
    ...texts('milestone', storyProfile(ep).career),
    ...texts('topic', d.topics),
    ...notePassages(ep),
  ];
}

/* ---------- matching ---------- */
const stop = new Set(('a about after all also am an and any are as at be been being but by can could did do does doing for from get gets had has have he her '
  + 'hers him his how i if in into is it its just like make makes many me might more most much my no not of off on one or our out own people really she should '
  + 'so some someone take takes than that the their them then there these they this those to too up us very was we were what when where which who why will with would you your '
  + 'happen happens happened tell talk talks say says said know find show story stories interview interviews episode guest guests ananya').split(' '));
// Nearly every interview uses these words, so they only count beside a more specific one.
const weak = new Set(['athlet', 'sport', 'player', 'cricket', 'cricketer', 'game', 'play', 'handl', 'deal', 'becom', 'sportsperson', 'team', 'thing', 'world', 'way', 'need', 'help', 'career', 'journey']);

export const stem = (word) => {
  if (word.length < 5) return word.replace(/s$/, (s) => (word.length > 3 && !/[su]s$/.test(word) ? '' : s));
  return word.replace(/(?:ies|ied)$/, 'y').replace(/(?:ations?|ments?|ingly|ings?|edly|ed|es|e|s)$/, '');
};
const tokens = (text) => fold(text).replace(/['’‘.]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Different words for the same subject. A phrase matches as written.
const subjects = [
  ['rejection', 'rejected', 'setback', 'setbacks', 'disappointment', 'disappointments', 'undrafted', 'failure', 'adversity', 'overcome', 'overcoming', 'second chance', 'second chances', 'limited opportunities', 'never came', 'stepping away'],
  ['pressure', 'nerves', 'nervous', 'stress', 'expectations', 'mindset', 'under pressure', 'mental side'],
  ['behind the scenes', 'backstage', 'scenes', 'spotlight', 'away from the spotlight', 'support staff', 'physiotherapist', 'physio'],
  ['professional', 'pro', 'pathway', 'pathways', 'break through', 'breaking into', 'break into', 'next level', 'what it takes', 'what it really takes'],
  ['injury', 'injuries', 'injured', 'rehabilitation', 'rehab', 'recovery', 'strain', 'physiotherapist', 'physio', 'sports medicine'],
  ['captain', 'captaincy', 'captaining', 'leadership', 'leader', 'leading'],
  ['family', 'father', 'mother', 'motherhood', 'parents', 'sacrifice', 'sacrifices'],
  ['mental health', 'mental', 'mentally', 'confidence', 'self-belief', 'mindset'],
  ['women', 'woman', 'girls', 'female', 'womens'],
  ['coach', 'coaches', 'coaching', 'mentor', 'mentoring', 'mentorship', 'player development'],
  ['broadcasting', 'broadcaster', 'presenter', 'presenting', 'media', 'radio', 'on camera', 'anchor'],
  ['analytics', 'analyst', 'analysis', 'data'],
  ['moving', 'move', 'immigrate', 'immigration', 'new country', 'relocate', 'rebuild', 'rebuilt', 'rebuilding'],
  ['retire', 'retirement', 'after professional', 'life after', 'transition', 'reinvention', 'new chapter'],
  ['young', 'youth', 'junior', 'under-19', 'u19', 'u-19', 'next generation', 'emerging'],
  ['preparation', 'prepare', 'training', 'train', 'fitness', 'discipline', 'strength', 'conditioning'],
  ['founder', 'founded', 'founding', 'start', 'starting', 'entrepreneur', 'business', 'build', 'building', 'platform'],
  ['olympics', 'olympic', 'los angeles 2028', '2028'],
].map((list) => list.map((phrase) => tokens(phrase).map(stem).join(' ')));

export function readQuery(query) {
  const all = [...new Set(tokens(query).filter((word) => !stop.has(word)).map(stem))].slice(0, 16);
  const phrase = ` ${tokens(query).map(stem).join(' ')} `;
  const strong = all.filter((word) => !weak.has(word));
  const terms = new Map((strong.length ? strong : all).map((term) => [term, { weight: 1, from: term }]));
  if (strong.length) for (const word of all) if (weak.has(word)) terms.set(word, { weight: 0.15, from: word, weak: true });
  for (const list of subjects) {
    const hit = list.find((item) => phrase.includes(` ${item} `));
    if (!hit) continue;
    for (const item of list) if (!terms.has(item)) terms.set(item, { weight: 0.6, from: hit });
  }
  return terms;
}

// The separate subjects in a question. Synonyms belong to one subject, so either word covers it.
function conceptsOf(terms) {
  const own = [...terms].filter(([term, { from, weak: soft }]) => from === term && !soft).map(([term]) => term);
  const groups = new Map();
  for (const term of own) {
    const list = subjects.find((items) => items.includes(term));
    groups.set(list ?? term, list ?? [term]);
  }
  return [...groups.values()];
}

const boosts = { transcript: 1.15, quote: 1.3, chapter: 1.1, highlight: 1.1, milestone: 0.9, topic: 1.05, notes: 1 };
const stemmed = (text) => ` ${tokens(text).map(stem).join(' ')} `;

// The interviews that answer a question best, each with its most relevant passages.
export function searchStories(episodes, query, { limit = 12, passages: perInterview = 3, theme = '' } = {}) {
  const terms = readQuery(query);
  if (!terms.size) return [];
  const pool = (theme ? episodes.filter((ep) => storyTags(ep).some(({ slug }) => slug === theme)) : episodes)
    .map((ep) => ({ ep, rows: passagesOf(ep).map((passage) => ({ ...passage, key: stemmed(passage.text) })) }));
  const total = pool.length || 1;
  const idf = new Map([...terms.keys()].map((term) => {
    const found = pool.filter(({ ep, rows }) => stemmed(`${ep.guest} ${ep.title}`).includes(` ${term} `) || rows.some(({ key }) => key.includes(` ${term} `))).length;
    return [term, Math.log(1 + total / (1 + found))];
  }));
  const score = (key) => {
    // Several synonyms of one word count once, at the strongest.
    const best = new Map();
    for (const [term, { weight, from, weak: soft }] of terms) {
      if (!key.includes(` ${term} `)) continue;
      const value = weight * idf.get(term);
      const current = best.get(from);
      if (!current || current.value < value) best.set(from, { value, soft });
    }
    const values = [...best.values()];
    return values.some(({ soft }) => !soft) || (values.length && ![...terms.values()].some(({ weak: soft }) => !soft))
      ? values.reduce((sum, { value }) => sum + value, 0) : 0;
  };
  // A question with several subjects needs most of them, so one stray word is not an answer.
  const concepts = conceptsOf(terms);
  const needed = concepts.length > 2 ? Math.ceil(concepts.length * 0.6) : 1;
  return pool.filter(({ ep, rows }) => {
    // Naming a guest is specific enough on its own.
    const names = stemmed([ep.guest, ...(ep.details?.aliases ?? [])].join(' '));
    if (needed === 1 || (ep.guest !== ep.title && concepts.some(([item]) => names.includes(` ${item} `)))) return true;
    const everything = stemmed([ep.guest, ep.title].join(' ')) + rows.map(({ key }) => key).join('');
    return concepts.filter((items) => items.some((item) => everything.includes(` ${item} `))).length >= needed;
  }).map(({ ep, rows }) => {
    const ranked = rows.map((row) => ({ ...row, score: score(row.key) * boosts[row.kind] })).filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score);
    const heading = score(stemmed([ep.guest, ep.title, ...(ep.details?.aliases ?? []), ...guestRoles(ep)].join(' ')));
    const themes = score(stemmed(storyTags(ep).map(({ title }) => title).join(' ')));
    const value = (ranked[0]?.score ?? 0) + 0.4 * (ranked[1]?.score ?? 0) + 0.2 * (ranked[2]?.score ?? 0) + 0.8 * heading + 0.35 * themes;
    const chosen = ranked.slice(0, perInterview).map(({ key, score: _, ...row }) => row);
    // A match on the guest's name alone still shows what the interview covers.
    if (!chosen.length && value) chosen.push(...rows.slice(0, 1).map(({ key, ...row }) => row));
    return { ep, score: value, passages: chosen };
  }).filter(({ score: value }) => value > 0)
    .sort((a, b) => b.score - a.score || (b.ep.date || 0) - (a.ep.date || 0)).slice(0, limit);
}

// Words to mark in a result. Weak words are left alone.
export function matcher(query) {
  const terms = readQuery(query);
  const keep = new Set([...terms].filter(([, { weak: soft }]) => !soft).flatMap(([term]) => (term.includes(' ') ? [] : [term])));
  return (word) => keep.has(tokens(word).map(stem).join(' '));
}
