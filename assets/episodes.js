/* ==========================================================================
   Episode data: RSS parsing, the interviews-only filter, guest names, sports,
   slugs, show-notes cleaning and the guest tile markup.

   Shared by the browser (site.js, home.js, guests.js) and the Cloudflare
   Pages Functions (episode pages, sitemap), so it never touches the DOM.
   Your settings (the filter lists, links, …) live at the top of site.js.
   ========================================================================== */

import { interviewDetails, interviewVideos } from './editorial.js';
import { guestProfiles } from './guest-profiles.js';
import { declaredProfession, inferGuestRoles } from './guest-classification.js';

export const LOGO = '/assets/logo.png';

// Sport tagging: the sport whose keywords appear most often in the title (counted
// double) and the full show notes wins. Overrides and the default are in site.js.
export const SPORTS = [
  ['Cricket', /\b(cricket\w*|ipl|bbl|the hundred|mlc|milc|wpl|t20\w*|odi|test match)\b/i],
  ['American Football', /\b(american football|nfl|super bowl|ncaa football|college football)\b/i],
  ['Soccer', /\b(soccer|premier league|nwsl|mls|fifa|champions league)\b/i],
  ['Basketball', /\b(basketball|nba|wnba)\b/i],
  ['Tennis', /\btennis\b/i],
  ['Baseball', /\b(baseball|mlb)\b/i],
  ['Motorsport', /\b(motorsport|formula (?:one|1)|nascar|indycar|motogp)\b/i],
  ['Athletics', /\b(track|athletics|marathon|olympic\w*)\b/i],
];

/* ---------- small helpers ---------- */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s ?? '').replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
export const join = (...bits) => bits.filter(Boolean).join(' · ');
export const epLabel = (ep) => (ep.num != null ? `Ep. ${ep.num}` : '');
export const episodeUrl = (ep) => `/interviews/${ep.interviewSlug}`;
const DATE_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (d) => (d ? DATE_FMT.format(d instanceof Date ? d : new Date(d)) : '');

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };
export function decodeEntities(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(n); } catch (err) { return m; }
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

// HTML → one line of plain text (used for search, quotes and descriptions).
export function htmlToText(html, { keepUrls = false } = {}) {
  let t = String(html || '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  t = decodeEntities(t);
  if (!keepUrls) t = t.replace(/https?:\/\/\S+|www\.\S+/gi, '');
  return t.replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

const durationToSeconds = (d) => {
  if (!d) return 0;
  d = d.trim();
  if (/^\d+$/.test(d)) return +d;
  return d.split(':').map(Number).reduce((acc, n) => acc * 60 + (n || 0), 0);
};

/* ---------- guest name from the title ---------- */
const NAME_WORD = "[A-Z][\\p{L}.'’\\-]*";
const NAME = `${NAME_WORD}(?:\\s(?:van|de|da|von|der|del)\\s${NAME_WORD}|\\s${NAME_WORD}){0,2}`;
const STOP = new Set(['usa', 'us', 'ipl', 'mlc', 'cricket', 'world', 'team', 'the', 'american', 'college', 'journey', 'cup',
  'from', 'building', 'beyond', 'inside', 'leading', "women's", 'breaking', 'making', 'understanding', 'talking', 'reading',
  'how', 'why', 'what', 'when', 'where', 'who', 'women', 'men', 'across', 'more', 'six', 'sixes', 'over', 'india', "india's", 'test', 'league', 'academy', 'show', 'podcast', 'episode']);
const isName = (s) => {
  const words = s.trim().split(/\s+/);
  if (words.length < 2 || words.length > 4 || s.length > 32) return false;
  return words.every((w) => /^(van|de|da|von|der|del)$/.test(w) || (new RegExp(`^${NAME_WORD}$`, 'u').test(w) && !STOP.has(norm(w))));
};
const PREFIX = /^(?:(?:USA|US|India|Team)\s+)?(?:U-?19\s+)?(?:Star|Captain|Bowler|Batter|Coach|Owner|Founder)\s+/;
function guestFromTitle(title) {
  const t = title.replace(/\s+/g, ' ').trim();
  let m;
  if ((m = t.match(/\b(?:ft\.?|feat\.?|featuring)\s+([^|:–—]+)$/i))) return m[1].trim();
  if ((m = t.match(new RegExp(`\\bwith\\s+(${NAME})\\s*(?:\\([^)]*\\))?$`, 'u')))) return m[1];
  const parts = t.split(/\s*(?:\||:|—|–)\s*/);
  for (const p of parts) {
    const seg = p.replace(PREFIX, '');
    if ((m = seg.match(new RegExp(`^(${NAME})\\s+on\\b`, 'u'))) && !STOP.has(norm(m[1].split(' ')[0]))) return m[1];
  }
  if ((m = t.match(new RegExp(`(${NAME})[’']s\\s+(?:Journey|Untold|Full|Incredible|Cricket|Breakout|Story|Road|Path|Rise|\\d)`, 'u')))) {
    const words = m[1].split(' ');
    while (words.length && STOP.has(norm(words[0]))) words.shift();
    const full = words.join(' ');
    if (/^Coach\s\S/.test(full)) return full;
    const name = full.replace(PREFIX, '');
    if (isName(name)) return name;
  }
  // "Headline | Guest": look after the bar first, because a short headline can look like a name.
  for (const p of [...t.split(/\s*\|\s*/).slice(1), ...parts]) if (isName(p.replace(PREFIX, ''))) return p.replace(PREFIX, '');
  return '';
}

// Name shown on tiles and pages: the matcher above first, then the text
// after "with", or before " | " / " - ", then the whole title.
function displayGuest(title) {
  const found = guestFromTitle(title);
  if (found) return found;
  let m;
  if ((m = title.match(/\bwith\s+(.+)$/i)) && m[1].length <= 40) return m[1].trim();
  for (const sep of [' | ', ' - ']) {
    const i = title.indexOf(sep);
    if (i > 0 && i <= 40) return title.slice(0, i).trim();
  }
  return title;
}

// The episode's headline without the guest's name, e.g.
// "From Street Cricket in Karachi to the USA Jersey | Uzma Iftikhar" → "From Street Cricket in Karachi to the USA Jersey".
export function roleOf(ep) {
  if (!ep.guest || ep.guest === ep.title) return '';
  // Also drop a name that was replaced by an override ("… | ft. Wicket.Wispers").
  const names = [ep.guest, ep.titleGuest].filter((n) => n && n !== ep.title);
  let t = ep.title;
  for (const name of names) t = withoutName(t, name);
  return t && t !== ep.guest ? t : '';
}
function withoutName(title, name) {
  const nameRe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return title.split(/\s+\|\s+/).filter((seg) => norm(seg) !== norm(name)).join(' | ')
    .replace(new RegExp(`\\s*\\|?\\s*(?:ft\\.?|feat\\.?|featuring)\\s+${nameRe}\\s*$`, 'i'), '')
    .replace(new RegExp(`\\s*(?:\\||:|—|–|-)\\s*${nameRe}\\s*$`), '')
    .replace(new RegExp(`^${nameRe}\\s*(?:\\||:|—|–|-)\\s*`), '')
    .replace(new RegExp(`\\s+with\\s+${nameRe}\\s*$`, 'i'), '')
    .replace(/[\s|:—–-]+$/, '')
    .trim();
}

// A show or channel is never the guest: look for "Nikhil from Wicket Wispers" in the
// show notes, and otherwise use the episode's headline.
const squash = (s) => norm(s).replace(/[^\p{L}\p{N}]/gu, '');
function realGuest(ep, notNames) {
  if (!notNames.some((n) => squash(n) === squash(ep.guest))) return ep.guest;
  const channel = ep.guest.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join('[\\s.]*');
  const m = ep.text.match(new RegExp(`(${NAME})\\s+(?:from|of)\\s+${channel}`, 'u'));
  return m ? m[1] : (withoutName(ep.title, ep.guest) || ep.title);
}

// Everything the feed says about an episode besides its title: the full text of
// every field, never shortened. Text repeated in several fields counts once.
function sportTextOf(item) {
  const fields = ['content:encoded', 'description', 'itunes:summary', 'itunes:subtitle', 'itunes:keywords']
    .map((name) => tagText(item, name));
  for (const m of item.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi)) fields.push(unwrap(m[1]));
  for (const m of item.matchAll(/<itunes:category\b[^>]*?\stext\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) fields.push(decodeEntities(m[1] ?? m[2]));
  const texts = fields.map((f) => htmlToText(f)).filter(Boolean).sort((a, b) => b.length - a.length);
  return texts.reduce((kept, t) => (kept.some((k) => k.includes(t)) ? kept : [...kept, t]), []).join('\n');
}

// The sport mentioned most often; title mentions count double. '' if none is mentioned.
// On a tie, the sport listed first in SPORTS wins.
export function detectSport(title, body) {
  let best = '', top = 0;
  for (const [name, re] of SPORTS) {
    const all = new RegExp(re.source, 'gi');
    const score = 2 * (title.match(all) || []).length + (body.match(all) || []).length;
    if (score > top) { best = name; top = score; }
  }
  return best;
}

// The show notes' sentences (no hashtags or leading emoji), leaving out any that
// contain one of the excluded words. "U.S. at", "Dr. Rao" and "vs. India" aren't split.
function sentencesOf(desc, avoid = []) {
  const out = [];
  for (const piece of String(desc || '').replace(/#\w+/g, '').replace(/([.!?…]+["”’')]*)\s+/g, '$1\u0001').split('\u0001')) {
    const last = out[out.length - 1];
    if (last && (/(?:\b[A-Z]|\b(?:Mr|Mrs|Ms|Dr|St|vs|No))\.$/.test(last) || /^\p{Ll}/u.test(piece))) out[out.length - 1] = `${last} ${piece}`;
    else out.push(piece);
  }
  return out.map((s) => s.replace(/^[^\p{L}\p{N}“"']+/u, '').trim())
    .filter((s) => s && !avoid.some((re) => re.test(s)));
}
function shorten(first) {
  if (first.length <= 200) return first;
  return first.slice(0, 200).replace(/\s+\S*$/, '') + '…';
}

export function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60).replace(/-+$/, '');
}

/* ---------- RSS parsing (plain string matching, so it also runs on Cloudflare) ---------- */
const unwrap = (v) => {
  const c = v.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return c ? c[1] : decodeEntities(v);
};
function tagText(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return m ? unwrap(m[1]).trim() : '';
}
function tagAttr(xml, name, attr) {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*?\\s${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m ? decodeEntities(m[1] ?? m[2]).trim() : '';
}

export function parseFeed(xml) {
  xml = String(xml || '');
  if (!/<channel[\s>]/i.test(xml)) throw new Error('No channel in feed');
  const first = xml.search(/<item[\s>]/i);
  const head = first > -1 ? xml.slice(0, first) : xml;
  const chImg = tagAttr(head, 'itunes:image', 'href') || tagText(tagText(head, 'image') ? head : '', 'url') || LOGO;
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];

  return items.map((item, i) => {
    const title = htmlToText(tagText(item, 'title'), { keepUrls: true });
    const notes = ['content:encoded', 'description', 'itunes:summary'].map((name) => tagText(item, name)).filter(Boolean);
    const html = notes[0] || '';
    const desc = htmlToText(html);
    const yt = (html.match(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|live\/|shorts\/|embed\/)|youtu\.be\/)[\w\-?=&;.%]+/i) || [])[0];
    const seconds = durationToSeconds(tagText(item, 'itunes:duration'));
    const feedNum = parseInt(tagText(item, 'itunes:episode'), 10);
    const pub = new Date(tagText(item, 'pubDate'));
    const sourceGuid = tagText(item, 'guid');
    const episodeImage = tagAttr(item, 'itunes:image', 'href') || null;
    return {
      id: sourceGuid || tagText(item, 'link') || `ep${i}`,
      sourceGuid: sourceGuid || null,
      title,
      guest: displayGuest(title),
      html,
      text: desc,
      notes: [...new Set(notes)],
      audio: tagAttr(item, 'enclosure', 'url'),
      episodeImage,
      image: episodeImage || chImg || LOGO,
      feedNum: isNaN(feedNum) ? null : feedNum,
      seconds,
      minutes: seconds ? Math.round(seconds / 60) : null,
      date: isNaN(pub) ? null : pub,
      link: tagText(item, 'link'),
      youtube: yt ? decodeEntities(yt) : '',
      sportText: sportTextOf(item),
    };
  });
}

/* ---------- guest professions for new episodes ---------- */
// A line in the show notes such as "Guest roles: Athlete, Coach".
export function declaredRoles(html) {
  const line = decodeEntities(html).match(/(?:^|[>\n])\s*guest roles?\s*:([\s\S]*?)(?:<\/(?:p|li|div|h\d)>|<br|\n|$)/i);
  if (!line) return [];
  const names = line[1].replace(/<[^>]*>/g, '').split(/[,;]/)
    .flatMap((part) => (declaredProfession(part) ? part : part.split(/\s(?:and|&)\s/i)));
  return [...new Set(names.map(declaredProfession).filter(Boolean))];
}

function episodeDeclarations(ep) {
  return (ep.notes ?? [ep.html]).flatMap(declaredRoles);
}

// A guest's record in guest-profiles.js. `sameAs` points a later interview to it.
function profileFor(guid) {
  const own = Object.hasOwn(guestProfiles, guid) ? guestProfiles[guid] : {};
  return own.sameAs ? { ...guestProfiles[own.sameAs], ...own } : own;
}

const nameKey = (s) => squash(String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, ''));
// "Wicket Wispers" also finds Wicket.Wispers, @wicket_wispers and #WicketWispers.
function mentions(text, alias) {
  const words = alias.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join('[\\s._-]*');
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${words}(?:[^\\p{L}\\p{N}]|$)`, 'iu').test(text);
}

// Resolve verified roles before inference. Inferred roles never become evidence
// for a returning guest, and scheduled or unpublished entries cannot seed inheritance.
function classifyGuests(episodes, now) {
  for (const ep of episodes) {
    if (ep.details.roles) continue;
    const roles = [...new Set(episodeDeclarations(ep))];
    if (roles.length) ep.details = { ...ep.details, roles };
  }
  const known = episodes.filter((ep) => isPublished(ep, now) && (ep.details.roles || ep.details.collectionTags?.length))
    .map(({ guest, guestId, details, guid, title }) => ({
      guest, guestId, guid, details, key: nameKey(guest), fullName: guest !== title && /\s/.test(guest.trim()),
      aliases: details.aliases ?? [], editorial: Object.hasOwn(guestProfiles, guid),
    }));
  for (const ep of episodes) {
    if (!ep.details.roles) {
      const names = [nameKey(ep.guest), nameKey(ep.titleGuest)].filter(Boolean);
      const text = `${ep.title} ${decodeEntities(ep.html)}`;
      const matches = known.filter(({ guid, key, fullName, aliases }) => guid !== ep.guid && ((fullName && names.includes(key))
        || aliases.some((alias) => names.includes(nameKey(alias)) || (names.includes(key) && mentions(text, alias)))));
      // Prefer the editorial record when both it and a declaration match.
      const editorial = matches.filter((candidate) => candidate.editorial);
      const candidates = editorial.length ? editorial : matches;
      // Repeated declarations can differ across appearances. A disagreement
      // needs review instead of silently selecting whichever episode is newest.
      const signatures = new Set(candidates.map(({ details }) => JSON.stringify([
        [...(details.roles ?? [])].sort(), [...(details.collectionTags ?? [])].sort(),
      ])));
      if (signatures.size > 1 || (editorial.length && new Set(editorial.map(({ guestId }) => guestId)).size > 1)) {
        ep.classificationReview = 'Conflicting returning-guest records';
      } else if (candidates.length) {
        const match = candidates[0];
        const { roles, collectionTags, aliases } = match.details;
        ep.details = { collectionTags, aliases, ...ep.details, roles: roles ?? [] };
        ep.guest = ep.details.name || match.guest;
        ep.guestId = match.guestId;
      } else {
        const roles = inferGuestRoles({
          guest: ep.guest, title: ep.title, role: ep.details.role,
          descriptions: (ep.notes ?? [ep.html]).map((notes) => htmlToText(notes)),
        });
        if (roles.length) ep.details = { ...ep.details, roles };
        else ep.classificationReview = 'Guest profession needs confirmation';
      }
    }
    if (ep.details.roles?.length && !ep.details.role) ep.details = { ...ep.details, role: ep.details.roles.join(', ') };
  }
}

function isPublished(ep, now) {
  return (ep.details.publicationStatus ?? 'published') === 'published' && (!ep.date || ep.date.getTime() <= now);
}

/* ---------- interviews-only filter, numbering and slugs ---------- */
// `settings` = EPISODE_SETTINGS from site.js.
export function interviewsOnly(episodes, settings) {
  const { EXCLUDE_WORDS = [], EXCLUDE_WORDS_UNDER_MINUTES = Infinity, MIN_MINUTES = 0, HIDE_EPISODES = [], SHOW_EPISODES = [], RENUMBER = true,
    SPORT_OVERRIDES = {}, DEFAULT_SPORT = '',
    GUEST_NAME_OVERRIDES = {}, NOT_GUEST_NAMES = [], SHOW_NAME = 'The Ananya Subramanian Show' } = settings || {};
  const wordRes = EXCLUDE_WORDS.filter(Boolean).map((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu'));
  const hideTitles = new Set(HIDE_EPISODES.filter((h) => typeof h === 'string').map(norm));
  const hideNums = new Set(HIDE_EPISODES.filter((h) => typeof h === 'number' || /^\d+$/.test(h)).map(Number));
  const showTitles = new Set(SHOW_EPISODES.map(norm));

  const seen = new Set();
  const kept = episodes.filter((ep) => {
    // One record per RSS GUID, even if the feed repeats an item.
    if (seen.has(ep.id)) return false;
    seen.add(ep.id);
    if (showTitles.has(norm(ep.title))) return true;
    if (hideTitles.has(norm(ep.title))) return false;
    if (ep.feedNum != null && hideNums.has(ep.feedNum)) return false;
    if (episodeDeclarations(ep).length) return true;
    if ((ep.minutes ?? 0) < EXCLUDE_WORDS_UNDER_MINUTES && wordRes.some((re) => re.test(ep.title))) return false;
    if (MIN_MINUTES > 0 && ep.minutes != null && ep.minutes < MIN_MINUTES) return false;
    return true;
  });

  kept.sort((a, b) => (b.date || 0) - (a.date || 0));
  const used = new Set();
  kept.forEach((ep, i) => {
    ep.sentences = sentencesOf(ep.text, wordRes);
    ep.quote = shorten(ep.sentences[0] || '');
    ep.num = RENUMBER ? kept.length - i : ep.feedNum;
    ep.titleGuest = ep.guest;
    ep.guest = GUEST_NAME_OVERRIDES[ep.id] || realGuest(ep, [SHOW_NAME, ...NOT_GUEST_NAMES]);
    // Episode page address: number + guest name, e.g. "50-uzma-iftikhar".
    let slug = [ep.num, slugify(ep.guest || ep.title)].filter((b) => b !== null && b !== '').join('-') || `episode-${i + 1}`;
    if (used.has(slug)) slug = `${slug}-${i + 1}`;
    used.add(slug);
    ep.slug = slug;
    ep.guid = ep.id;
    ep.id = slug; // the same id on every page, so the player can resume across pages
  });
  const guestSlugs = new Set();
  // Give the original conversation the short URL when a guest returns.
  for (const ep of kept.slice().reverse()) {
    const base = slugify(ep.guest || ep.title) || 'conversation';
    ep.interviewSlug = guestSlugs.has(base) ? `${base}-${slugify(ep.guid) || ep.slug}` : base;
    guestSlugs.add(base);
    const video = Object.hasOwn(interviewVideos, ep.guid) ? interviewVideos[ep.guid] : '';
    if (video) ep.youtube = `https://www.youtube.com/watch?v=${video}`;
    const editorial = Object.hasOwn(interviewDetails, ep.guid) ? interviewDetails[ep.guid]
      : Object.hasOwn(interviewDetails, ep.interviewSlug) ? interviewDetails[ep.interviewSlug] : {};
    const profile = profileFor(ep.guid);
    ep.details = { ...editorial, ...profile };
    ep.guest = profile.name || ep.guest;
    ep.guestId = profile.sameAs || ep.guid; // the same for every interview with one guest
  }
  const now = Date.now();
  classifyGuests(kept, now);
  for (const ep of kept) ep.alt = `${ep.guest} on ${SHOW_NAME}`;
  return kept.filter((ep) => {
    const details = ep.details;
    ep.interviewId = ep.guid;
    const primarySport = details.sport || SPORT_OVERRIDES[ep.guid]
      || detectSport(ep.title, ep.sportText ?? '') || ep.sport || DEFAULT_SPORT;
    ep.sports = [...new Set((details.sports ?? [primarySport]).filter((sport) => typeof sport === 'string')
      .map((sport) => sport.trim()).filter(Boolean))];
    ep.publicationStatus = details.publicationStatus ?? 'published';
    return isPublished(ep, now);
  });
}

/* ---------- show notes: keep links and basic formatting, drop everything else ---------- */
const ALLOWED = new Set(['p', 'br', 'a', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'blockquote', 'h3', 'h4']);
const linkify = (text) => text.replace(/\b(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/gi,
  (u) => `<a href="${esc(decodeEntities(u))}" target="_blank" rel="noopener">${u}</a>`);

export function sanitizeHtml(html) {
  let src = String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>/gi, '');
  // Plain-text notes: paragraphs from blank lines, line breaks, clickable links.
  if (!/<[a-z][^>]*>/i.test(src)) {
    return src.trim().split(/\n\s*\n/).map((p) => `<p>${linkify(esc(decodeEntities(p)).replace(/\n/g, '<br>'))}</p>`).join('');
  }
  let inLink = 0;
  return src.split(/(<[^>]*>)/).map((part) => {
    if (!part) return '';
    if (part[0] !== '<') {
      const text = part.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return inLink ? text : linkify(text);
    }
    const m = part.match(/^<\s*(\/?)\s*([a-z0-9]+)([^>]*)>$/i);
    if (!m) return '';
    const [, close, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    if (!ALLOWED.has(name)) return '';
    if (close) { if (name === 'a' && inLink) inLink--; return name === 'br' ? '' : `</${name}>`; }
    if (name === 'br') return '<br>';
    if (name === 'a') {
      const h = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const href = h ? decodeEntities(h[1] ?? h[2] ?? h[3]).trim() : '';
      inLink++;
      return /^(https?:|mailto:)/i.test(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener">` : '<a>';
    }
    return `<${name}>`;
  }).join('');
}

/* ---------- interview cards (browser and server) ---------- */
export function tileHTML(ep, { fullTitle = false, description = '' } = {}) {
  const { role, cover, photo, photoAlt } = ep.details || {};
  const heading = fullTitle ? ep.title : roleOf(ep);
  return `
      <a class="tile" href="${esc(episodeUrl(ep))}">
        <span class="tile__media"><img class="${photo ? '' : 'art'}" src="${esc(photo || cover || ep.image)}" alt="${esc(photoAlt || ep.alt)}" loading="lazy" decoding="async" width="400" height="400"></span>
        <span class="tile__body">
          <span class="tile__meta">${esc(join(...ep.sports, formatDate(ep.date)))}</span>
          <span class="tile__name">${esc(ep.guest)}</span>
          ${role ? `<span class="tile__role">${esc(role)}</span>` : ''}
          ${heading ? `<span class="tile__title">${esc(heading)}</span>` : ''}
          ${description ? `<span class="tile__description">${esc(description)}</span>` : ''}
          <span class="tile__action">Explore Interview</span>
        </span>
      </a>`;
}

export function youtubeEmbedUrl(url) {
  let video;
  try { video = new URL(url); } catch { return ''; }
  if (video.protocol !== 'https:') return '';
  const host = video.hostname.replace(/^(www|m)\./, '');
  const id = host === 'youtu.be' ? video.pathname.split('/')[1]
    : host === 'youtube.com' ? video.searchParams.get('v') || video.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)\/?$/)?.[1] : '';
  if (!/^[\w-]{11}$/.test(id || '')) return '';
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

export function videoEmbed(url, title, { deferred = false, cover = '' } = {}) {
  const src = youtubeEmbedUrl(url);
  if (!src) return '';
  if (deferred) return `<div class="video-cover" data-video-src="${src}" data-video-title="${esc(title)}">
    ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" decoding="async">` : ''}
    <a class="btn btn--outline-light" href="${esc(url)}" data-watch>Play interview video</a>
  </div>`;
  return `<iframe class="video-frame" src="${src}" title="${esc(title)}" width="640" height="360" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
}

// What the browser's mini player needs to know about an episode.
export const playerData = (ep) => ({ id: ep.slug, slug: ep.slug, title: ep.title, guest: ep.guest, num: ep.num, audio: ep.audio, image: ep.image });
