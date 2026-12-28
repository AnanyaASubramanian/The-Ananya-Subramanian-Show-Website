// Story-based discovery. Professions answer WHO a guest is (discovery.js). Themes answer WHAT the
// interview is about. The two systems share the RSS feed and never change each other.
import { fold, guestRoles, countryName } from './discovery.js';
import { decodeEntities, htmlToText } from './episodes.js';
import { storyProfiles, affiliations } from './story-profiles.js';

// `pattern` reads new interviews that have no entry in story-profiles.js. It is matched one sentence
// at a time and stays strict on purpose: "journey" or "career" alone says nothing about the story.
export const storyThemes = [
  { slug: 'overcoming-setbacks', title: 'Overcoming Setbacks', description: 'Rejection, injury, lost form and the second chances that followed.',
    pattern: /\b(setbacks?|reject(?:ed|ion)|second chances?|adversity|disappointments?|undrafted|overc[ao]m(?:e|ing) (?:an? )?(?:injur|obstacle|challenge|adversity)\w*|batting slump)\b/ },
  { slug: 'chasing-a-dream', title: 'Chasing a Dream', description: 'Where the ambition began, and how far it travelled.',
    pattern: /\b(dreams?|dreamed|dreaming|childhood ambitions?|lifelong ambition)\b/ },
  { slug: 'breaking-barriers', title: 'Breaking Barriers', description: 'Opening doors, being seen and making room for others.',
    pattern: /\b(break(?:ing)? barriers?|trailblaz\w+|pioneer\w*|first woman|first female|importance of representation|underrepresented|women in (?:sports?|cricket|football|coaching|broadcasting))\b/ },
  { slug: 'leadership-and-resilience', title: 'Leadership & Resilience', description: 'Captaincy, responsibility and holding steady under pressure.',
    pattern: /\b(captaincy|captaining|captained|leadership|resilien(?:t|ce)|perseverance|leading (?:her|his|their|a) (?:country|team|side|club))\b/ },
  { slug: 'behind-the-game', title: 'Behind the Game', description: 'The coaches, specialists and storytellers fans rarely see at work.',
    pattern: /\b(behind[- ]the[- ]scenes|away from the spotlight|physiotherap\w+|performance analys\w+|coaching philosophy|officiating|umpiring|refereeing|team operations|talent scouting)\b/ },
  { slug: 'life-beyond-sport', title: 'Life Beyond Sport', description: 'Family, identity and the life that continues away from competition.',
    pattern: /\b(life (?:after|beyond|outside|away from) (?:professional )?(?:sports?|cricket|football|the game|competition)|motherhood|fatherhood|parenthood|balancing (?:work|family|motherhood|a career|studies)|(?:his|her|their) identity|retirement)\b/ },
  { slug: 'discipline-and-preparation', title: 'Discipline & Preparation', description: 'The habits, training and patience behind performance.',
    pattern: /\b(discipline|work ethic|preparation|strength and conditioning|training (?:routine|regime|structures|habits)|dedication|daily routine)\b/ },
  { slug: 'emerging-talent', title: 'Emerging Talent', description: 'Young athletes on the rise, and the people developing them.',
    pattern: /\b(rising (?:star|talent|player)s?|emerging (?:star|talent|player)s?|under[- ]?(?:15|16|17|18|19|20|21|23)|u[- ]?(?:15|16|17|18|19|20|21|23)|next generation|talent identification|young prospects?)\b/ },
  { slug: 'success-and-sacrifice', title: 'Success & Sacrifice', description: 'What it took to win, and what was given up along the way.',
    pattern: /\b(sacrific\w+|championship[- ]winning|title[- ]winning|gold medal\w*|won the (?:title|championship|final|trophy|world cup))\b/ },
  { slug: 'career-transitions', title: 'Career Transitions', description: 'New countries, new roles and careers rebuilt from the ground up.',
    pattern: /\b(transition(?:ed|ing)? (?:from|into|to)|career (?:change|switch|transition)|reinvent\w+|reinvention|second career|new chapter|rebuil(?:t|d|ding) (?:his|her|their) (?:life|career)|walk(?:ed|ing) away from)\b/ },
];
const themeBySlug = new Map(storyThemes.map((theme) => [theme.slug, theme]));
export const themeFor = (slug) => themeBySlug.get(slug);
export const themePath = (slug) => `/journeys/${slug}`;

/* ---------- the published notes, as separate passages ---------- */
const plain = (text) => String(text).replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
const promo = /\b(subscribe|don't forget to like|like, comment|let us know in the comments|check out \w+ here|follow (?:her|him|them|us|yorker|@?\w+ (?:at|on))|instagram(?: handle)?:|website:|credit:|guest roles?:|story themes?:)|^(?:follow|check out)\b/i;
const lead = /^[^\p{L}\p{N}"“'‘@]+/u;

// A sentence may end in "?" or "." and be followed by a capital. "U.S. at" and "vs. India" stay whole.
function sentences(block) {
  const out = [];
  for (const piece of block.split(/(?<=[.!?…]["”’')]*)\s+(?=["“'‘]?[\p{Lu}\p{N}])/u)) {
    if (out.length && /(?:\b[A-Z]|\b(?:Mr|Mrs|Ms|Dr|St|vs|No))\.$/.test(out.at(-1))) out[out.length - 1] += ` ${piece}`;
    else out.push(piece);
  }
  return out;
}

// { text, kind } rows. A bullet or emoji line lists something discussed. Other lines are the show notes.
const passageCache = new WeakMap();
export function notePassages(ep) {
  if (passageCache.has(ep)) return passageCache.get(ep);
  const rows = [];
  const html = String(ep.html ?? '').replace(/<li[^>]*>/gi, '\n• ').replace(/<br\s*\/?>|<\/(?:p|li|div|h\d|ul|ol)>/gi, '\n');
  for (const raw of html.split('\n')) {
    const line = htmlToText(raw);
    const text = line.replace(lead, '').replace(/^\u200b+/, '').trim();
    if (!text || /^#/.test(line) || promo.test(plain(text))) continue;
    const bullet = lead.test(line) && /[•\p{Extended_Pictographic}\p{Regional_Indicator}\u200b]/u.test(line.match(lead)?.[0] ?? '');
    if (bullet) rows.push({ kind: 'topic', text });
    else for (const sentence of sentences(text)) if (sentence.length > 24 && !promo.test(plain(sentence))) rows.push({ kind: 'notes', text: sentence.replace(/#\w+/g, '').trim() });
  }
  const seen = new Set();
  const unique = rows.filter(({ text }) => text && !seen.has(fold(text)) && seen.add(fold(text)));
  passageCache.set(ep, unique);
  return unique;
}

/* ---------- classification ---------- */
// A line in the show notes such as "Story themes: Chasing a Dream, Career Transitions".
export function declaredThemes(html) {
  const line = decodeEntities(html).match(/(?:^|[>\n])\s*story themes?\s*:([\s\S]*?)(?:<\/(?:p|li|div|h\d)>|<br|\n|$)/i);
  if (!line) return [];
  const key = (text) => fold(text).replace(/&/g, 'and').replace(/[^a-z]+/g, ' ').trim();
  const names = line[1].replace(/<[^>]*>/g, '').split(/[,;]/).map(key);
  return storyThemes.filter(({ title }) => names.includes(key(title))).map(({ slug }) => slug);
}

export const storyProfile = (ep) => (Object.hasOwn(storyProfiles, ep.guid) ? storyProfiles[ep.guid] : {});

const themeCache = new WeakMap();
// [{ slug, title, …, excerpt, source }]. Every excerpt is text from the published title or notes.
export function storyTags(ep) {
  if (themeCache.has(ep)) return themeCache.get(ep);
  const curated = storyProfile(ep).themes;
  const rows = () => [{ text: ep.title }, ...notePassages(ep)];
  const match = ({ pattern }) => rows().find(({ text }) => pattern.test(plain(text).toLowerCase()))?.text ?? '';
  let tags;
  if (curated) {
    const published = plain(`${ep.title} ${ep.text}`);
    tags = storyThemes.filter(({ slug }) => Object.hasOwn(curated, slug)).map((theme) => ({
      ...theme, source: 'editorial',
      // Notes can be edited after publishing. An excerpt that is no longer there is not shown.
      excerpt: published.includes(plain(curated[theme.slug])) ? curated[theme.slug] : '',
    }));
  } else {
    const declared = declaredThemes(ep.html);
    tags = declared.length ? declared.map((slug) => ({ ...themeFor(slug), source: 'declared', excerpt: match(themeFor(slug)) }))
      : storyThemes.map((theme) => ({ ...theme, source: 'automatic', excerpt: match(theme) })).filter(({ excerpt }) => excerpt);
  }
  themeCache.set(ep, tags);
  return tags;
}

/* ---------- filtering ---------- */
export function countryOptions(episodes) {
  return [...new Set(episodes.flatMap((ep) => (ep.details?.countries ?? []).map(({ code }) => code).filter((code) => /^[A-Z]{2}$/.test(code))))]
    .sort((a, b) => countryName(a).localeCompare(countryName(b)));
}

const words = (text) => fold(text).replace(/['’‘.]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const guestText = (ep) => words([ep.guest, ep.titleGuest, ...(ep.details?.aliases ?? [])].join(' ')).join(' ');
function topicText(ep) {
  const d = ep.details ?? {};
  return words([ep.title, ep.text, d.role, d.summary, d.bio, ...(d.topics ?? []), ...(d.highlights ?? []),
    ...storyTags(ep).map(({ title }) => title), ...(ep.sports ?? []), ...guestRoles(ep)].filter(Boolean).join(' ')).join(' ');
}
export function storyMatches(ep, { theme = '', role = '', sport = '', country = '', guest = '', topic = '' } = {}) {
  return (!theme || storyTags(ep).some(({ slug }) => slug === theme))
    && (!role || guestRoles(ep).includes(role))
    && (!sport || Boolean(ep.sports?.includes(sport)))
    && (!country || Boolean(ep.details?.countries?.some(({ code }) => code === country)))
    && (!guest || words(guest).every((word) => guestText(ep).includes(word)))
    && (!topic || words(topic).every((word) => topicText(ep).includes(word)));
}

/* ---------- where a guest has represented, lived or worked ---------- */
export const countryGroups = [
  { key: 'representation', title: 'Sporting representation', types: ['Sporting representation', 'Youth sporting representation'] },
  { key: 'birthplace', title: 'Birthplace', types: ['Birthplace'] },
  { key: 'upbringing', title: 'Upbringing', types: ['Upbringing'] },
  { key: 'professional', title: 'Professional association', types: ['Played in', 'Professional association', 'Organization'] },
  { key: 'background', title: 'Guest background', types: ['Guest background', 'Nationality'] },
];
export const countryGroup = (type) => countryGroups.find(({ types }) => types.includes(type)) ?? countryGroups.at(-1);

/* ---------- documented connections between guests ---------- */
export function guestConnections(ep, episodes) {
  return (storyProfile(ep).affiliations ?? []).filter((key) => Object.hasOwn(affiliations, key)).map((key) => ({
    name: affiliations[key],
    interviews: episodes.filter((other) => other.guestId !== ep.guestId && storyProfile(other).affiliations?.includes(key)),
  })).filter(({ interviews }) => interviews.length);
}

/* ---------- career pathways ---------- */
export const careerPathways = [
  { slug: 'athletes', title: 'Professional Athletes', roles: ['Athlete'], text: 'Domestic systems, national call-ups, drafts and the long waits in between.' },
  { slug: 'coaches', title: 'Coaches', roles: ['Coach', 'Mentor'], text: 'From playing careers and performance roles into developing other people.' },
  { slug: 'physiotherapists', title: 'Physiotherapists', roles: ['Sports Physiotherapist'], text: 'Injury, rehabilitation and medical decisions made under match pressure.' },
  { slug: 'broadcasters', title: 'Broadcasters', roles: ['Presenter', 'Broadcaster', 'Commentator'], text: 'Finding a voice, building confidence on camera and earning a first opportunity.' },
  { slug: 'journalists', title: 'Journalists', roles: ['Journalist'], text: 'Reporting and writing on sport.' },
  { slug: 'analysts', title: 'Analysts', roles: ['Analyst'], text: 'Reading the game through data, video and explanation.' },
  { slug: 'executives', title: 'Sports Executives', roles: ['Sports Administrator', 'Sports Executive', 'Team Owner'], text: 'Running teams, academies and competitions.' },
  { slug: 'founders', title: 'Founders & Entrepreneurs', roles: ['Founder', 'Entrepreneur'], text: 'Building organizations and platforms that did not exist before.' },
];
export const pathwayInterviews = (pathway, episodes) => episodes.filter((ep) => guestRoles(ep).some((role) => pathway.roles.includes(role)));

/* ---------- story of the day ---------- */
// The same interview for everyone on a given UTC date, drawn from interviews with a story theme.
export function storyOfTheDay(episodes, now = Date.now()) {
  const pool = episodes.filter((ep) => storyTags(ep).length);
  if (!pool.length) return null;
  const day = Math.floor(now / 864e5);
  // A step that shares no factor with the pool size visits every interview before repeating.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let step = Math.max(1, Math.floor(pool.length * 0.618));
  while (gcd(step, pool.length) !== 1) step += 1;
  return pool[(day * step) % pool.length];
}
