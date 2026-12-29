// Story classification, search, every Journeys page, interview page sections and the sitemap.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { onRequestGet as explore } from '../functions/journeys/index.js';
import { onRequestGet as page } from '../functions/journeys/[slug].js';
import { onRequestGet as interview } from '../functions/interviews/[slug].js';
import { onRequestGet as sitemap } from '../functions/sitemap.xml.js';
import { onRequestGet as suggest } from '../functions/suggest-a-guest.js';
import { onRequestPost as analytics } from '../functions/analytics.js';
import { getEpisodes } from '../functions/_lib/feed.js';
import { chaptersOf, correctNames, searchStories, unmatchedWords } from '../functions/_lib/story-search.js';
import { forYouPages, headerHTML } from '../assets/site.js';
import { interviewDetails, upcomingInterviews } from '../assets/editorial.js';
import { guestProfiles } from '../assets/guest-profiles.js';
import { affiliations, storyProfiles, themeCovers } from '../assets/story-profiles.js';
import { careerPathways, declaredThemes, guestConnections, storyOfTheDay, storyTags, storyThemes, themeFor } from '../assets/story-discovery.js';
import { bindSaveButtons, clearSaved, readSaved, recordView, storageMode, writeSaved } from '../assets/saved-data.js';

const day = (n) => new Date(Date.now() - n * 864e5).toUTCString();
const entry = (guid, title, notes, ago = 1) => `<item><title><![CDATA[${title}]]></title><description><![CDATA[${notes}]]></description><guid>${guid}</guid><pubDate>${day(ago)}</pubDate><itunes:duration>1800</itunes:duration></item>`;
let list = [];
const publish = async (...items) => {
  globalThis.fetch = async () => new Response(`<rss><channel><title>Show</title>${items.join('')}</channel></rss>`);
  list = await getEpisodes({});
  return list;
};
const get = (guid) => list.find((ep) => ep.guid === guid);
const themes = (guid) => storyTags(get(guid)).map(({ slug }) => slug);
const visit = async (path) => {
  const request = new Request(`https://theananyashow.com${path}`);
  const slug = new URL(request.url).pathname.split('/')[2];
  const response = await (slug ? page({ request, env: {}, params: { slug } }) : explore({ request, env: {} }));
  return { status: response.status, headers: response.headers, html: await response.text() };
};

/* ---------- saved data is consistent ---------- */
const slugs = storyThemes.map(({ slug }) => slug);
assert.equal(new Set(slugs).size, 10);
for (const { slug } of forYouPages) assert.ok(!slugs.includes(slug), `${slug} is both a page and a theme`);
for (const [guid, profile] of Object.entries(storyProfiles)) {
  for (const [theme, excerpt] of Object.entries(profile.themes)) assert.ok(slugs.includes(theme) && excerpt.length > 10, `${guid} ${theme}`);
  for (const key of profile.affiliations ?? []) assert.ok(Object.hasOwn(affiliations, key), `${guid} ${key}`);
}
for (const [theme, guid] of Object.entries(themeCovers)) assert.ok(storyProfiles[guid].themes[theme], `The cover for ${theme} must belong to it`);
const countryTypes = ['Sporting representation', 'Youth sporting representation', 'Birthplace', 'Upbringing', 'Played in', 'Professional association', 'Organization', 'Guest background', 'Nationality'];
for (const [key, { countries = [] }] of Object.entries(interviewDetails)) for (const { code, type } of countries) {
  assert.match(code, /^[A-Z]{2}$/, key);
  assert.ok(countryTypes.includes(type), `${key}: “${type}” is not a known association`);
}

/* ---------- classification of new interviews ---------- */
await publish(
  entry('rules', 'A Long Road | Asha Verma', '<p>Asha was rejected twice before her second chance.</p><p>She talks about motherhood and life after sport.</p><p>Subscribe for more stories about chasing dreams.</p>'),
  entry('generic', 'A Cricket Journey | Maya Stone', '<p>Maya shares her journey and career in cricket.</p>', 2),
  entry('declared', 'A Chat | Omar Reyes', '<p>Omar talks about setbacks.</p><p>Story themes: Leadership &amp; Resilience, Emerging Talent, Nonsense</p>', 3),
);
assert.deepEqual(themes('rules'), ['overcoming-setbacks', 'life-beyond-sport']);
assert.equal(storyTags(get('rules'))[0].excerpt, 'Asha was rejected twice before her second chance.');
assert.deepEqual(themes('generic'), [], 'A journey or career alone is not a story theme');
assert.deepEqual(themes('declared').sort(), ['emerging-talent', 'leadership-and-resilience']);
assert.deepEqual(declaredThemes('<p>We discuss story themes: Chasing a Dream</p>'), []);

/* ---------- editorial classification, by GUID ---------- */
const sindhu = '3579abff-be66-4215-b329-0b13f5869453';
const uzma = '064b6a90-39c2-417f-8573-a28e02dca386';
const physio = '428a1cbc-75e5-4d0c-a7d9-3815d549a77e';
const kept = storyProfiles[sindhu].themes['life-beyond-sport'];
const archive = [
  entry(sindhu, 'Beyond the Captaincy: Sindhu Sriharsha on Sacrifice', `<p>We explore the realities of ${kept}.</p><p>In this episode, we discuss:</p><p>🏏 Overcoming disappointment and finding second chances<br>👶 Balancing motherhood and sport</p>`),
  entry(uzma, 'From Street Cricket | Uzma Iftikhar', '<p>Uzma talks about handling pressure in Scotland.</p><p>Watch: https://youtu.be/RFZ9VznT3HQ</p><p>0:00 Welcome<br>1:30 Growing up in Karachi<br>12:05 The first cap</p>', 2),
  entry(physio, 'Behind the Game | Jaimin Pandya', '<p>🏏 Life behind the scenes of international cricket</p>', 3),
  entry('plain', 'Batting Talk | Nora Quill', '<p>A relaxed chat about batting grips and gloves.</p>', 4),
];
await publish(...archive);
assert.equal(themes(sindhu).length, Object.keys(storyProfiles[sindhu].themes).length);
assert.equal(storyTags(get(sindhu)).find(({ slug }) => slug === 'life-beyond-sport').excerpt, kept);
assert.equal(storyTags(get(sindhu)).find(({ slug }) => slug === 'breaking-barriers').excerpt, '', 'An excerpt that is not in the notes is never shown');
assert.deepEqual(get(sindhu).details.roles, guestProfiles[sindhu].roles, 'Themes leave professions alone');
assert.ok(guestConnections(get(sindhu), list).some(({ name, interviews }) => name === 'Aspire Cricket' && interviews[0].guid === uzma));
assert.deepEqual(guestConnections(get('plain'), list), []);

/* ---------- search ---------- */
const top = (query) => searchStories(list, query)[0]?.ep.guid;
assert.equal(top('How do athletes overcome rejection?'), sindhu);
assert.equal(top('How do athletes handle pressure?'), uzma);
assert.equal(top('What happens behind the scenes of international sport?'), physio);
assert.equal(top('sindhu'), sindhu);
for (const query of ['', 'the', '???', 'quantum physics', 'who won the 1998 super bowl']) assert.deepEqual(searchStories(list, query), [], query);
assert.deepEqual(chaptersOf(get(uzma)).map(({ seconds }) => seconds), [0, 90, 725]);
assert.deepEqual(chaptersOf(get('plain')), []);
assert.equal(searchStories(list, 'first cap')[0].passages[0].seconds, 725);
// Professions and countries are searchable, and a match on them is shown as interview details.
assert.ok(searchStories(list, 'physiotherapists')[0].passages.some(({ kind }) => kind === 'profile'));
assert.equal(top('Pakistan'), uzma);
// A one-letter slip in a guest's name is corrected. Words the archive uses, and unknown names, are left alone.
assert.equal(correctNames(list, 'What did Sindu say?'), 'What did Sindhu say?');
for (const query of ['pressure', 'Virat', 'quantum physics', 'captaincy']) assert.equal(correctNames(list, query), query);
const missed = (query) => unmatchedWords(searchStories(list, query), query);
assert.deepEqual(missed('How old is Sindhu Sriharsha?'), ['old']);
assert.deepEqual(missed('How do athletes handle pressure?'), []);

/* ---------- pages ---------- */
// The items of one dropdown, as [path, label, attributes].
const menuItems = (html, id) => [...html.match(new RegExp(`id="${id}-submenu"[^>]*>(.*?)</ul>`, 's'))[1].matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)</g)].map(([, path, attributes, label]) => [path, label, attributes.trim()]);
for (const { path, label, tab } of [{ path: '/journeys', label: 'All Journeys', tab: 'journeys' }, { path: '/journeys/breaking-barriers', label: 'Breaking Barriers', tab: 'journeys' },
  ...forYouPages.map(({ slug, label }) => ({ path: `/journeys/${slug}`, label, tab: 'for-you' }))]) {
  const { status, html } = await visit(path);
  assert.equal(status, 200, label);
  assert.equal(html.match(/<h1/g).length, 1);
  assert.ok(!html.includes('journeys-tabs'), 'The horizontal subnavigation is gone');
  // One link is the current page, and only the tab it belongs to is underlined.
  const header = html.match(/<header class="header".*?<\/header>/s)[0];
  assert.deepEqual([...header.matchAll(/href="([^"]+)" aria-current="page"/g)].map((match) => match[1]), [path]);
  const own = tab === 'journeys' ? '/journeys' : '/journeys/for-you';
  assert.ok(header.includes(`href="${own}" ${path === own ? 'aria-current="page"' : 'data-active'}>${tab === 'journeys' ? 'Journeys' : 'For You'}</a>`), label);
  assert.equal(header.match(/ (?:data-active|aria-current="page")/g).length, 2);
  assert.equal(menuItems(html, tab).find(([, , attributes]) => attributes)[1], label);
  for (const path of [...html.matchAll(/href="(\/[^"#?]*)/g)].map((match) => match[1])) assert.doesNotMatch(path, /undefined|null/, label);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${label} repeats an id`);
}
let result = await visit('/journeys');
assert.ok(result.html.includes('Every Journey Tells a Story.') && !result.html.includes('noindex'));
// One interview in several collections still has a single address.
const cardsIn = (html) => [...html.matchAll(/<article class="story-card" data-episode="([^"]+)"/g)].map((match) => match[1]);
for (const theme of Object.keys(storyProfiles[sindhu].themes)) {
  const collection = await visit(`/journeys/${theme}`);
  assert.ok(cardsIn(collection.html).includes('sindhu-sriharsha') && collection.html.includes('href="/interviews/sindhu-sriharsha"'), theme);
}
// Every filter works alone, and together they narrow.
const filtered = async (query) => cardsIn((await visit(`/journeys?${query}`)).html);
assert.deepEqual(await filtered('theme=life-beyond-sport'), ['sindhu-sriharsha']);
assert.deepEqual(await filtered('role=Founder'), ['uzma-iftikhar']);
assert.deepEqual(await filtered('country=PK'), ['uzma-iftikhar']);
assert.deepEqual(await filtered('guest=quill'), ['nora-quill']);
assert.deepEqual(await filtered('topic=batting+grips'), ['nora-quill']);
assert.equal((await filtered('sport=Cricket')).length, list.filter((ep) => ep.sports.includes('Cricket')).length);
assert.deepEqual(await filtered('theme=breaking-barriers&country=US&role=Athlete&guest=uzma'), ['uzma-iftikhar']);
result = await visit('/journeys?theme=life-beyond-sport&country=PK');
assert.ok(result.html.includes('No published interview matches all of these yet') && result.html.includes('noindex'));
assert.equal(result.headers.get('Cache-Control'), 'private, no-store');
assert.deepEqual(await filtered('theme=made-up&role=Wizard'), []);
// Visitors' text is always escaped.
const attack = encodeURIComponent('"><script>alert(1)</script>');
for (const path of [`/journeys?topic=${attack}`, `/journeys?guest=${attack}`, `/journeys/ask?q=${attack}`, `/journeys/ask?theme=${attack}`]) {
  assert.ok(!(await visit(path)).html.includes('<script>alert'), path);
}
result = await visit('/journeys/ask?q=pressure');
assert.ok(result.html.includes('<mark>pressure</mark>') && result.html.includes('not direct quotes'));
result = await visit('/journeys/ask?q=first+cap');
assert.ok(result.html.includes('href="/interviews/uzma-iftikhar#t=725"'));
result = await visit('/journeys/ask?q=pressure');
assert.ok(result.html.includes('Interviews that speak to this') && !result.html.includes('data-ask='), 'Without AI settings the page is a search');
assert.ok((await visit('/journeys/ask?q=quantum+physics')).html.includes('can’t answer that yet'));
result = await visit('/journeys/ask');
assert.equal(result.html.match(/<form /g).length, 1, 'One search');
const suggested = [...result.html.matchAll(/href="(\/journeys\/ask\?[^"]+)"/g)].map((match) => match[1]);
assert.ok(suggested.length >= 3 && suggested.length <= 4, 'At most four example questions');
// Before a search there is nothing but the masthead, one text box and the examples.
const opening = result.html.match(/<main.*<\/main>/s)[0];
assert.ok(!/<select|<h2|<h3|<img|href="\/interviews|ask-result|journeys-foot/.test(opening) && opening.includes('type="submit">Ask</button>'));
for (const path of suggested) assert.ok((await visit(path)).html.includes('class="ask-result"'), `${path} has an answer`);
// Clear restores the welcome questions, which wait on the page behind any results.
assert.ok(result.html.includes('data-ask-clear') && result.html.includes('data-ask-welcome>') && !result.html.includes('data-ask-results'));
assert.match((await visit('/journeys/ask?q=pressure')).html, /data-ask-results>.*data-ask-welcome hidden>/s);
// A shared link to a theme lists its collection, and narrows a search.
result = await visit('/journeys/ask?theme=life-beyond-sport');
assert.ok(result.html.includes('href="/interviews/sindhu-sriharsha"') && !result.html.includes('<select') && !result.html.includes('uzma-iftikhar'));
assert.ok(result.html.includes('data-save-episode="sindhu-sriharsha"') && result.html.includes('>Explore Interview<'));
assert.ok((await visit('/journeys/ask?theme=life-beyond-sport&q=uzma')).html.includes('nothing on “uzma”'));
// A theme asked for by name brings its own interviews first.
for (const query of ['Life Beyond Sport', 'stories about life beyond sport', 'Leadership and Resilience', 'Breaking barriers']) {
  const { slug } = storyThemes.find(({ title }) => query.toLowerCase().includes(title.toLowerCase().replace('&', 'and')));
  const members = list.filter((ep) => storyTags(ep).some((tag) => tag.slug === slug));
  const found = searchStories(list, query, { limit: 99 }).slice(0, members.length).map(({ ep }) => ep.guid);
  assert.deepEqual(found.sort(), members.map(({ guid }) => guid).sort(), query);
}
// The retired Story Vault leads here, with its search.
result = await visit('/journeys/story-vault?q=pressure&theme=life-beyond-sport');
assert.deepEqual([result.status, result.headers.get('Location')], [301, 'https://theananyashow.com/journeys/ask?q=pressure&theme=life-beyond-sport']);
assert.equal((await visit('/journeys/story-vault')).headers.get('Location'), 'https://theananyashow.com/journeys/ask');
result = await visit('/journeys/ask?q=how+old+is+sindu');
assert.ok(result.html.includes('The closest interviews') && result.html.includes('don’t mention “old”') && result.html.includes('Showing results for “how old is Sindhu”') && result.html.includes('href="/interviews/sindhu-sriharsha"'));
result = await visit('/journeys/ask?q=tell+me+about+an+interview');
assert.ok(result.html.includes('Add a topic') && !result.html.includes('can’t answer that yet'));
assert.ok((await visit('/journeys/watchlist')).html.includes('Your watchlist is saved on this browser. Private browsing or clearing browser data may remove saved interviews.'));
// Cards hold the description and no visible themes. The themes stay in the background for recommendations.
result = await visit('/journeys/life-beyond-sport');
const card = result.html.match(/<article class="story-card".*?<\/article>/s)[0];
assert.ok(card.includes(`data-themes="${themes(sindhu).join(' ')}"`) && /data-roles="[^"]+"/.test(card));
assert.ok(card.match(/<a class="tile".*?<\/a>/s)[0].toLowerCase().includes(`<span class="tile__description">${kept.toLowerCase()}`));
assert.ok(card.includes('Explore Interview') && card.includes('data-save-episode="sindhu-sriharsha"'));
assert.ok(!card.includes('From the show notes') && !card.includes('href="/journeys/'));
assert.ok(result.html.includes('Filter this collection'));
// The retired Sporting World page leads to Journeys.
result = await visit('/journeys/sporting-world?country=PK');
assert.deepEqual([result.status, result.headers.get('Location')], [301, 'https://theananyashow.com/journeys']);
for (const { slug } of careerPathways) assert.equal((await visit(`/journeys/career-pathways?path=${slug}`)).status, 200);
assert.ok((await visit('/journeys/career-pathways?path=journalists')).html.includes('No guest from this field has been published yet'));
assert.ok((await visit('/journeys/career-pathways?path=founders')).html.includes('Co-founded Aspire Cricket'));
result = await visit('/journeys/surprise');
assert.equal(result.status, 302);
assert.ok(list.some((ep) => `/interviews/${ep.interviewSlug}` === result.headers.get('Location')));
for (const path of ['/journeys/nope', '/journeys/__proto__', '/journeys/constructor']) assert.equal((await visit(path)).status, 404, path);
// The same story all day, and every themed interview has its turn.
const from = Date.UTC(2027, 0, 1);
const pool = list.filter((ep) => storyTags(ep).length);
assert.equal(storyOfTheDay(list, from), storyOfTheDay(list, from + 864e5 - 1));
assert.equal(new Set(pool.map((_, i) => storyOfTheDay(list, from + i * 864e5))).size, pool.length);
assert.equal(storyOfTheDay([]), null);

/* ---------- interview pages ---------- */
const read = async (slug) => (await interview({ params: { slug }, env: {} })).text();
let html = await read('uzma-iftikhar');
assert.ok(html.includes('<link rel="canonical" href="https://theananyashow.com/interviews/uzma-iftikhar">'));
for (const text of ['Career &amp; Defining Moments', 'Interview Chapters', 'data-seek="725"', 'href="/journeys/breaking-barriers"', 'href="/interviews/athletes"', 'Aspire Cricket', 'data-save-episode="uzma-iftikhar"']) assert.ok(html.includes(text), text);
html = await read('nora-quill');
assert.ok(!html.includes('Keep Exploring') && !html.includes('Defining Moments') && !html.includes('Interview Chapters'));

/* ---------- navigation, homepage, sitemap and suggestions ---------- */
const header = headerHTML('home', '/');
const topLevel = [...header.replace(/<ul class="header__submenu".*?<\/ul>/gs, '').matchAll(/<a[^>]*>([^<]+)<\/a>/g)].map((match) => match[1]);
assert.deepEqual(topLevel, ['Home', 'Voices', 'Journeys', 'Meet Ananya', 'The Show', 'Work With Ananya', 'Be a Guest', 'For You', 'Watch the Show', 'Watch the Show']);
assert.deepEqual(menuItems(header, 'journeys').map(([, label]) => label), ['All Journeys', ...storyThemes.map(({ title }) => title.replace('&', '&amp;'))]);
assert.deepEqual(menuItems(header, 'for-you').map(([, label]) => label), ['Recommended for You', 'Ask the Show', 'Career Pathways', 'My Watchlist']);
assert.equal(header.match(/aria-expanded="false" aria-controls="(?:interviews|journeys|for-you)-submenu"/g).length, 3);
assert.ok(header.includes('id="journeys-submenu" data-check-themes'), 'A static page checks its themes in the browser');
// A page that knows the archive lists only themes with a published interview.
const published = storyThemes.map(({ slug }) => slug).filter((slug) => list.some((ep) => storyTags(ep).some((tag) => tag.slug === slug)));
assert.ok(published.length && published.length < 10);
for (const response of [await explore({ env: {} }), await interview({ params: { slug: 'nora-quill' }, env: {} }), await interview({ params: { slug: 'athletes' }, env: {} })]) {
  const text = await response.text();
  assert.deepEqual(menuItems(text, 'journeys').map(([path]) => path), ['/journeys', ...published.map((slug) => `/journeys/${slug}`)]);
  assert.ok(!text.includes('data-check-'));
}
const home = await readFile(new URL('../index.html', import.meta.url), 'utf8');
assert.match(home, /data-collection-grid><\/div>\s*<p class="collection-journeys"><a class="text-link" href="\/journeys">Prefer to explore by story\? Discover Journeys\.<\/a>/);
assert.equal(home.match(/\/journeys/g).length, 1);
const xml = await (await sitemap({ env: {} })).text();
const urls = [...xml.matchAll(/<loc>([^<]+)/g)].map((match) => match[1]);
assert.equal(new Set(urls).size, urls.length);
for (const path of ['/journeys', '/journeys/ask', '/journeys/breaking-barriers', '/suggest-a-guest', '/interviews/uzma-iftikhar', '/interviews/athletes']) assert.ok(urls.includes(`https://theananyashow.com${path}`), path);
assert.ok(!xml.includes('story-vault') && !xml.includes('watchlist') && !xml.includes('surprise') && !xml.includes('sporting-world'));
assert.ok(!(await (await suggest()).text()).includes('data-inquiry="Question"'), 'Questions open only for an announced guest');
upcomingInterviews.push({ title: 'Asha Verma', date: new Date(Date.now() + 864e5).toISOString(), confirmed: true, approved: true }, { title: 'Private Guest', date: new Date(Date.now() + 864e5).toISOString(), confirmed: true, approved: false });
html = await (await suggest()).text();
assert.ok(html.includes('data-inquiry="Question"') && html.includes('<option>Asha Verma</option>') && !html.includes('Private Guest'));
upcomingInterviews.length = 0;
const points = [];
const track = (event, value) => analytics({ env: { SHOW_ANALYTICS: { writeDataPoint: (point) => points.push(point) } }, request: new Request(`https://theananyashow.com/analytics?${new URLSearchParams({ event, value })}`, { method: 'POST', headers: { Origin: 'https://theananyashow.com', 'Sec-Fetch-Site': 'same-origin' } }) }).status;
assert.deepEqual([track('view', '/journeys'), track('view', '/journeys/for-you'), track('inquiry_sent', 'Suggestion'), track('view', '/journeys/x?q=private')], [204, 204, 204, 400]);

/* ---------- data saved on the device ---------- */
const store = new Map();
globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) };
for (let i = 0; i < 20; i++) recordView(`guest-${i}`);
recordView('guest-15');
assert.equal(readSaved('recent').length, 12);
assert.deepEqual(readSaved('recent').slice(0, 2), ['guest-15', 'guest-19']);
writeSaved('watchlist', ['a']);
store.set('ananya-interests-v1', '{"broken":true}');
assert.deepEqual(readSaved('interests'), []);
store.set('ananya-interests-v1', 'not json');
assert.deepEqual(readSaved('interests'), []);
assert.ok(clearSaved() && !store.size);
globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
assert.deepEqual(readSaved('watchlist'), []);
assert.equal(writeSaved('watchlist', ['a']), '');
assert.equal(storageMode(), '');
// With only session storage, saving works until the tab closes.
const memory = (map) => ({ getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) });
const session = new Map();
globalThis.sessionStorage = memory(session);
assert.equal(storageMode(), 'session');
assert.equal(writeSaved('watchlist', ['a']), 'session');
assert.deepEqual(readSaved('watchlist'), ['a']);
assert.ok(clearSaved() && !session.size);
// Full storage: the list already there still counts, and the newest change wins until it can be stored.
const full = new Map([['ananya-watchlist-v1', '["old"]']]);
globalThis.localStorage = { ...memory(full), setItem() { throw new Error('quota'); } };
assert.deepEqual(readSaved('watchlist'), ['old']);
writeSaved('watchlist', ['new', 'old']);
assert.deepEqual(readSaved('watchlist'), ['new', 'old']);
globalThis.localStorage = memory(full);
assert.equal(writeSaved('watchlist', readSaved('watchlist')), 'browser');
assert.ok(!session.size && full.get('ananya-watchlist-v1') === '["new","old"]');
// Merely touching a blocked storage area may throw.
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('denied'); } });
assert.equal(storageMode(), 'session');
// Two groups of buttons on one page stay in step.
const events = new EventTarget();
globalThis.addEventListener = events.addEventListener.bind(events);
globalThis.dispatchEvent = events.dispatchEvent.bind(events);
const group = () => {
  const label = {};
  const button = { dataset: { saveEpisode: 'x' }, setAttribute() {}, querySelector: () => label, closest: () => button };
  const root = { querySelectorAll: () => [button], addEventListener: (_, handler) => { root.click = () => handler({ target: button }); } };
  const said = [];
  bindSaveButtons(root, { announce: (...args) => said.push(args) });
  return { root, label, said };
};
const [one, two] = [group(), group()];
one.root.click();
assert.deepEqual([one.label.textContent, two.label.textContent], ['Saved to Watchlist', 'Saved to Watchlist']);
assert.ok(one.said[0][0].includes('until you close this tab') && one.said[0][1] === false);
two.root.click();
assert.equal(one.label.textContent, 'Save to Watchlist');

/* ---------- when the feed is down ---------- */
globalThis.fetch = async () => { throw new Error('offline'); };
for (const path of ['/journeys', '/journeys/for-you', '/journeys/breaking-barriers', '/journeys/surprise']) assert.equal((await visit(path)).status, 503, path);
assert.ok(themeFor('breaking-barriers'));
console.log('Journeys passed: classification, search, filters, every page, interview sections, sitemap, suggestions and saved data.');
