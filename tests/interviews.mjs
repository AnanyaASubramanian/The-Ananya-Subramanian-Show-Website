// All Interviews search and profession pages, checked against a local feed
// with one episode for every profile in assets/guest-profiles.js.
import assert from 'node:assert/strict';
import { onRequestGet as archive } from '../functions/interviews/all.js';
import { onRequestGet as landing } from '../functions/interviews/index.js';
import { onRequestGet as journeys } from '../functions/journeys/index.js';
import { onRequest as middleware } from '../functions/_middleware.js';
import { onRequestGet as interview } from '../functions/interviews/[slug].js';
import { getEpisodes } from '../functions/_lib/feed.js';
import { editorialCollections, relatedInterviews } from '../assets/discovery.js';
import { categoryCovers, guestProfessions, guestProfiles } from '../assets/guest-profiles.js';
import { roleTerms } from '../assets/guest-classification.js';
import { declaredRoles, tileHTML } from '../assets/episodes.js';
import { searchText } from '../assets/interview-search.js';

const item = (guid, i, title, notes) => `<item><title>${title}</title><description>${notes}</description><guid>${guid}</guid>
  <pubDate>${new Date(Date.UTC(2026, 0, 1 + i)).toUTCString()}</pubDate><itunes:duration>1800</itunes:duration></item>`;
const guids = Object.keys(guestProfiles);
const rahul = '49053908-9b0d-4ab9-9949-132437000bb8';
const feed = `<rss><channel><title>Show</title>${guids.map((guid, i) => item(guid, i, guid === rahul ? 'A Conversation with Rahul' : `A Story ${i} | Guest Number${i}`, `Notes marker${i}x.`)).join('')}
  ${item('uncategorized', 100, 'José’s Women’s Cricket Story | José Núñez', 'An Under-19 &quot;special&quot; &amp;amp; more.')}</channel></rss>`;
globalThis.fetch = async () => new Response(feed);

const episodes = await getEpisodes({});
const collections = editorialCollections(episodes);
assert.equal(episodes.length, guids.length + 1);
assert.deepEqual(Object.keys(roleTerms).sort(), [...guestProfessions].sort());
assert.deepEqual([...new Set(collections.flatMap(({ roles }) => roles))].sort(), [...guestProfessions].sort());

const html = await (await archive({ env: {} })).text();
const cards = html.split('<div class="result" ').slice(1).map((card) => ({
  text: card.match(/^data-search-text="([^"]*)"/)[1],
  path: card.match(/<a class="tile" href="([^"]+)"/)[1],
  tags: [...card.split('</ul>')[0].matchAll(/<li><a href="([^"]+)"/g)].map(([, href]) => href),
}));
const find = (query) => cards.filter(({ text }) => searchText(query).split(' ').every((word) => text.includes(word)));

// Every interview once, newest first, with exactly its own categories.
assert.deepEqual(cards.map(({ path }) => path), episodes.map((ep) => `/interviews/${ep.interviewSlug}`));
episodes.forEach((ep, i) => {
  assert.deepEqual(cards[i].tags, collections.filter(({ interviews }) => interviews.includes(ep)).map(({ slug }) => `/interviews/${slug}`));
  for (const query of [ep.guest, ep.title, ep.text, ep.details.role, ...(ep.details.roles ?? []), ...(ep.details.aliases ?? [])].filter(Boolean)) {
    assert.ok(find(query).includes(cards[i]), `${ep.guest} is not found by “${query}”`);
  }
});
assert.ok(cards.some(({ tags }) => tags.length > 2));
assert.deepEqual(cards[0].tags, []);
for (const query of ['JOSE nun', 'womens', "Women's", 'under 19', 'Under-19']) assert.ok(find(query).includes(cards[0]), query);
assert.equal(find('zzzz').length, 0);

// Every card has its own Save button, on the archive and on each category page.
const saveable = (text) => [...text.matchAll(/<article class="story-card" data-episode="([^"]+)"[\s\S]*?data-save-episode="([^"]+)"[\s\S]*?<\/article>/g)].map(([, card, button]) => {
  assert.equal(card, button);
  return card;
});
assert.deepEqual(saveable(html), episodes.map(({ interviewSlug }) => interviewSlug));

// Each category is searchable by name, and its page works and has no search bar.
for (const { slug, title, interviews } of collections) {
  for (const ep of interviews) assert.ok(find(title).some(({ path }) => path === `/interviews/${ep.interviewSlug}`));
  const response = await interview({ params: { slug }, env: {} });
  const page = await response.text();
  assert.equal(response.status, 200);
  assert.equal(page.split('<a class="tile"').length - 1, interviews.length);
  assert.deepEqual(saveable(page), interviews.map(({ interviewSlug }) => interviewSlug));
  assert.ok(page.includes('data-journeys-status') && page.includes('/assets/story-discovery-ui.js'));
  assert.doesNotMatch(page, /interview-search|data-search-text/);
  const more = page.split('id="more-voices-title">More Voices<')[1];
  assert.deepEqual([...more.matchAll(/<li><a href="([^"]+)">[\s\S]*?<small>(\d+) interview/g)].map(([, path, count]) => [path, Number(count)]),
    collections.filter((other) => other.slug !== slug).map((other) => [`/interviews/${other.slug}`, other.interviews.length]));
  assert.ok(more.includes('Know someone we should interview? <a class="text-link" href="/suggest-a-guest">Suggest a Guest</a>.') && more.includes('href="/journeys">Discover Journeys</a>.'));
}

// The landing page: one collection for each category, with its cover and count, and a link to every interview.
const landingHtml = await (await landing({ env: {} })).text();
const rows = [...landingHtml.split('<ol class="story-contents">')[1].split('</ol>')[0].matchAll(/<li><a href="([^"]+)">\s*<img[^>]* src="([^"]+)"[\s\S]*?<strong>([^<]+)<\/strong>\s*<span>([^<]+)<\/span>\s*<small>(\d+) interviews?</g)].map((row) => row.slice(1));
assert.deepEqual(rows.map(([path, , , , count]) => [path, Number(count)]), collections.map(({ slug, interviews }) => [`/interviews/${slug}`, interviews.length]));
assert.equal(rows.length, 8);
assert.match(landingHtml, /<h1 class="page-title">The People Who Make Sport\.<\/h1>/);
assert.ok(landingHtml.includes(`href="/interviews/all">View All ${episodes.length} Interviews<`));
assert.doesNotMatch(landingHtml, /data-interview-search|data-search-text/);
assert.match(html, /data-interview-search/);
assert.match(html, /<link rel="canonical" href="https:\/\/theananyashow\.com\/interviews\/all">/);
// The Voices menu: the landing page, then the categories in order. The archive is linked from the landing page only.
for (const page of [html, landingHtml]) {
  const menu = page.match(/id="interviews-submenu"[^>]*>([\s\S]*?)<\/ul>/)[1];
  assert.deepEqual([...menu.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)</g)].map(([, path, label]) => [path, label]),
    [['/interviews', 'All Voices'], ...collections.map(({ slug, title }) => [`/interviews/${slug}`, title.replace('&', '&amp;')])]);
}
assert.deepEqual(Object.keys(categoryCovers).sort(), collections.map(({ slug }) => slug).sort());
// A cover without a profile is a returning guest's newer interview, which this feed doesn't contain.
for (const { slug, interviews } of collections) {
  const guid = categoryCovers[slug];
  if (guestProfiles[guid]) assert.ok(interviews.some((ep) => ep.guid === guid), `${slug} cover is not in that category`);
}

// The filters give the same interviews on both landing pages, alone and combined.
const visit = async (page, path) => (await page({ env: {}, request: new Request(`https://theananyashow.com${path}`) }));
const guestsIn = (text) => [...text.matchAll(/<article class="story-card" data-episode="([^"]+)"/g)].map(([, slug]) => slug);
for (const query of ['role=Athlete', 'theme=breaking-barriers', 'sport=Cricket', 'guest=jose', 'topic=marker3x', 'role=Athlete&theme=breaking-barriers&sport=&country=&guest=&topic=', 'topic=zzzz']) {
  const [ours, theirs] = await Promise.all([visit(landing, `/interviews?${query}`), visit(journeys, `/journeys?${query}`)]);
  const text = await ours.text();
  assert.deepEqual(guestsIn(text), guestsIn(await theirs.text()), query);
  assert.equal(guestsIn(text).length === 0, query === 'topic=zzzz', query);
  assert.equal(ours.headers.get('Cache-Control'), 'private, no-store');
  assert.match(text, /content="noindex"/);
}
const finder = landingHtml.split('id="results"')[1];
assert.deepEqual([...finder.matchAll(/ name="(\w+)"/g)].map(([, name]) => name), ['role', 'sport', 'country', 'theme', 'guest', 'topic']);
for (const text of ['>Find a specific interview.<', '>Find Interviews<', '>Surprise Me<', 'href="/journeys">Discover Journeys<', 'href="/suggest-a-guest">Suggest a Guest<']) assert.ok(finder.includes(text), text);
assert.ok(!landingHtml.includes('Looking for someone in particular?'));
// Submitting the form, or removing one of its filters, must not be mistaken for an old directory link.
const two = await (await visit(landing, '/interviews?role=Athlete&sport=&country=&theme=&guest=&topic=marker')).text();
const removals = [...two.matchAll(/href="([^"]+)" aria-label="Remove filter/g)].map(([, href]) => href.replaceAll('&amp;', '&'));
assert.equal(removals.length, 2);
for (const path of ['/interviews?role=Athlete&sport=&country=&theme=&guest=&topic=', ...removals]) {
  const passed = await middleware({ request: new Request(`https://theananyashow.com${path}`), env: {}, next: () => new Response('ok') });
  assert.equal(passed.status, 200, path);
}

// Old directory links still lead to a category, or to All Interviews when none matches.
for (const [from, to] of [['/guests', '/interviews'], ['/interviews?collection=athletes', '/interviews/athletes#'], ['/interviews?role=Coach', '/interviews/coaches#'], ['/interviews?q=karachi', '/interviews/all#']]) {
  const moved = await middleware({ request: new Request(`https://theananyashow.com${from}`), env: {}, next: () => new Response('') });
  assert.deepEqual([moved.status, moved.headers.get('Location')], [301, `https://theananyashow.com${to}`]);
}

// Publishing: the same site code, with a feed that changes underneath it.
const day = (n) => new Date(Date.now() + n * 864e5).toUTCString();
const entry = (guid, title, notes, { date = day(0), minutes = 30 } = {}) => `<item><title>${title}</title><description><![CDATA[${notes}]]></description>
  <guid>${guid}</guid><pubDate>${date}</pubDate><itunes:duration>${minutes * 60}</itunes:duration></item>`;
const published = async (...items) => {
  globalThis.fetch = async () => new Response(feed.replace('<item>', `${items.join('')}<item>`));
  const list = await getEpisodes({});
  const categories = (ep) => editorialCollections(list).filter(({ interviews }) => interviews.includes(ep)).map(({ slug }) => slug);
  return { list, get: (guid) => list.find((ep) => ep.guid === guid), categories };
};
const before = episodes.length;

// A guest nobody has classified yet is published, newest first, without a profession.
let site = await published(entry('new-1', 'A Long Road | Asha Verma', '<p>Asha talks to coaches, founders and athletes.</p>'));
assert.equal(site.list.length, before + 1);
assert.equal(site.list[0].guid, 'new-1');
assert.deepEqual(site.categories(site.list[0]), []);
assert.match(await (await archive({ env: {} })).text(), /href="\/interviews\/asha-verma"/);

// The same RSS item twice is one interview, and nobody else's address changes.
site = await published(entry('new-1', 'A Long Road | Asha Verma', 'Notes'), entry('new-1', 'A Long Road | Asha Verma', 'Notes'));
assert.equal(site.list.length, before + 1);
assert.deepEqual(site.list.slice(1).map(({ interviewSlug }) => interviewSlug), episodes.map(({ interviewSlug }) => interviewSlug));

// Roles written in the show notes fill several categories. Unknown roles are ignored.
site = await published(entry('new-2', 'A Long Road | Asha Verma', '<p>Hello.</p><p><strong>Guest roles:</strong> athletes, Coach &amp; Founder, Astronaut</p><p>Referee</p>'));
assert.deepEqual(site.get('new-2').details.roles, ['Athlete', 'Coach', 'Founder']);
assert.deepEqual(site.categories(site.get('new-2')), ['athletes', 'coaches', 'founders']);
assert.deepEqual(declaredRoles('Intro\nGuest role: Strength and Conditioning Specialist\nMore'), ['Strength & Conditioning Specialist']);
assert.deepEqual(declaredRoles('<p>We discuss guest roles: athlete life</p>'), []);

// A returning guest keeps verified roles by full name only. The central entry always wins.
site = await published(entry('new-4', 'Back Again | Asha Verma', 'Notes'), entry('new-3', 'A Long Road | Asha Verma', 'Guest roles: Umpire', { date: day(-1) }),
  entry('new-5', 'Another Chat | Asha', 'Notes'));
assert.deepEqual(site.categories(site.get('new-4')), ['sports-industry-professionals']);
assert.deepEqual(site.get('new-5').details.roles, undefined);
guestProfiles['new-3'] = { roles: ['Journalist'] };
guestProfiles['new-4'] = { roles: [] };
site = await published(entry('new-4', 'Back Again | Asha Verma', 'Guest roles: Coach'), entry('new-3', 'A Long Road | Asha Verma', 'Guest roles: Umpire', { date: day(-1) }));
assert.deepEqual(site.categories(site.get('new-3')), ['journalists-analysts']);
assert.deepEqual(site.categories(site.get('new-4')), []);
delete guestProfiles['new-3'];
delete guestProfiles['new-4'];

// Aliases, handles and spelling variations lead to the guest's one record.
site = await published(
  entry('alias-1', 'Big Season Preview | ft. Wicket.Wispers', 'Notes'),
  entry('alias-2', 'World Cup Preview with Dishaa', 'Notes'),
  entry('alias-3', 'Ashes Review with Rahul', 'Follow: <a href="https://www.instagram.com/cricketwithrahul/">Rahul</a>'),
  entry('alias-4', 'Batting Talk with Rahul', 'A different guest who discusses cricket analysis.'),
  entry('alias-5', 'Fast Bowling | Maya Stone', 'Maya reacts to a video by @cricketwithrahul.'),
  entry('alias-6', 'The Old Episode | Rahul', 'Notes'),
);
for (const guid of ['alias-1', 'alias-2', 'alias-3']) assert.deepEqual(site.categories(site.get(guid)), ['creators'], guid);
for (const guid of ['alias-4', 'alias-5', 'alias-6']) assert.deepEqual(site.categories(site.get(guid)), [], guid);
assert.equal(site.get('alias-5').guest, 'Maya Stone');
assert.equal(new Set(site.list.map(({ interviewSlug }) => interviewSlug)).size, before + 6);
for (const [guid, { sameAs, roles }] of Object.entries(guestProfiles)) {
  if (sameAs) assert.ok(guestProfiles[sameAs]?.roles && !roles, `${guid} must point to a full guest record`);
}

// A fresh feed import classifies explicit role credits across all eight categories.
const guest = 'Maya Stone';
const examples = [
  ['USA Cricket | Maya Stone', 'Maya Stone is a cricketer.', ['athletes']],
  ['A New Approach | Maya Stone', 'Maya Stone works as a batting coach and mentor.', ['coaches']],
  ['Behind the Mic | Maya Stone', 'Maya Stone is a sports anchor and commentator.', ['presenters']],
  ['Making Media | Maya Stone', 'Maya Stone, a digital content creator and podcast host, joins us.', ['creators']],
  ['Match Day | Maya Stone', 'Maya Stone is a sports journalist and performance analyst.', ['journalists-analysts']],
  ['Building a Club | Maya Stone', 'Maya Stone, co-founder of a club and an entrepreneur, joins us.', ['founders']],
  ['Building a Team | Maya Stone', 'Maya Stone serves as a sporting director and team owner.', ['leadership']],
  ['Injury Recovery | Maya Stone', 'Maya Stone is a licensed physical therapist.', ['sports-industry-professionals']],
  ['Life as an International Cricket Physio | Maya Stone', 'Notes.', ['sports-industry-professionals']],
  ['Life as a Physiotherapist with Maya Stone', 'Notes.', ['sports-industry-professionals']],
  ['A Career in Physiotherapy | Maya Stone', 'Notes.', ['sports-industry-professionals']],
  ['Working in Rehab | Maya Stone', 'Maya Stone works in sports physiotherapy.', ['sports-industry-professionals']],
  ['A Career in Sport | Maya Stone', 'I sit down with Maya Stone, a sports physio and coach.', ['coaches', 'sports-industry-professionals']],
  ['Injury Recovery | Maya Stone', 'A discussion of physiotherapy, sports psychologists and physical therapists.', []],
  ['Injury Recovery | Maya Stone', 'Maya Stone thanks her coach and physical therapist.', []],
  ['Injury Recovery | Maya Stone', 'Maya Stone is a physiotherapist’s patient.', []],
];
for (const [title, notes, expected] of examples) {
  site = await published(entry('automatic', title, notes));
  assert.equal(site.get('automatic').guest, guest);
  assert.deepEqual(site.categories(site.get('automatic')), expected, notes);
  assert.equal(Boolean(site.get('automatic').classificationReview), !expected.length, notes);
}
for (const term of ['physiotherapist', 'sports physiotherapist', 'physical therapist', 'sports physio', 'physiotherapy']) {
  assert.deepEqual(declaredRoles(`Guest role: ${term}`), ['Sports Physiotherapist']);
}
site = await published(entry('secondary', 'Recovery | Asha Verma', 'Asha Verma is a physical therapist.')
  .replace('<description>', '<content:encoded>Listen now.</content:encoded><description>'));
assert.deepEqual(site.categories(site.get('secondary')), ['sports-industry-professionals']);

site = await published(
  entry('inferred', 'A New Approach | Maya Stone', 'Maya Stone is a coach.', { date: day(-1) }),
  entry('again', 'A New Day | Maya Stone', 'Notes'),
  entry('scheduled', 'A Future Chat | Maya Stone', 'Guest roles: Coach', { date: day(2) }),
);
assert.deepEqual(site.categories(site.get('again')), []);
assert.ok(site.get('again').classificationReview);

site = await published(
  entry('conflict-a', 'A New Approach | Maya Stone', 'Guest roles: Coach', { date: day(-2) }),
  entry('conflict-b', 'A New Day | Maya Stone', 'Guest roles: Physical Therapist', { date: day(-1) }),
  entry('unresolved', 'Another Chat | Maya Stone', 'Notes'),
);
assert.deepEqual(site.categories(site.get('unresolved')), []);
assert.equal(site.get('unresolved').classificationReview, 'Conflicting returning-guest records');

const industry = 'sports-industry-professionals';
const jaimin = '428a1cbc-75e5-4d0c-a7d9-3815d549a77e';
const title = 'Behind the Game: Life as an International Cricket Physio | Jaimin Pandya';
const notes = '<p>I sit down with Jaimin Pandya, a sports physiotherapist who has worked at the international level with USA Cricket.</p>';
site = await published(entry(jaimin, title, notes));
assert.deepEqual(site.categories(site.get(jaimin)), [industry]);
site = await published(entry('physio-without-profile', title, notes));
assert.deepEqual(site.categories(site.get('physio-without-profile')), [industry]);
const jaiminPath = `/interviews/${site.get('physio-without-profile').interviewSlug}`;
const searchPage = await (await archive({ env: {} })).text();
const jaiminCard = searchPage.split('<div class="result" ').find((card) => card.includes(`href="${jaiminPath}"`));
assert.match(jaiminCard, /data-search-text="[^"]*sports physiotherapist/);
assert.match(jaiminCard, /href="\/interviews\/sports-industry-professionals">Sports Industry Professionals/);
const industryPage = await interview({ params: { slug: industry }, env: {} });
assert.equal(industryPage.status, 200);
assert.ok((await industryPage.text()).includes(`href="${jaiminPath}"`));

// Every card says Explore Interview and opens its own page, with or without a video.
site = await published(entry('video', 'On Video | Asha Verma', 'https://www.youtube.com/watch?v=RFZ9VznT3HQ'), entry('audio', 'On Audio | Maya Stone', 'https://www.youtube.com/@TheAnanyaSubramanianShow'));
for (const ep of site.list) {
  const card = tileHTML(ep);
  assert.ok(card.includes(`href="/interviews/${ep.interviewSlug}"`) && card.includes('>Explore Interview<') && !card.includes('Watch Interview'));
}

// Interview pages show YouTube only with that episode's own video, and it appears once the link is added.
const mainOf = async (slug) => (await (await interview({ params: { slug }, env: {} })).text()).match(/<article class="ep"[\s\S]*?<\/article>/)[0]
  .replace(/<div class="prose">[\s\S]*?<\/div>/, '');
const spotify = 'https://podcasters.spotify.com/pod/show/example/episodes/one';
assert.match(await mainOf('asha-verma'), /watch\?v=RFZ9VznT3HQ"[^>]*>Watch on YouTube/);
assert.doesNotMatch(await mainOf('maya-stone'), /youtu/i);
// Apple Podcasts appears once Apple lists the episode, and an Apple failure only hides the button.
assert.doesNotMatch(await mainOf('maya-stone'), /Apple Podcasts|Spotify/);
const feedOnly = globalThis.fetch;
const apple = (reply) => { globalThis.fetch = async (url) => (String(url).startsWith('https://itunes.apple.com/') ? reply() : feedOnly(url)); };
apple(() => Response.json({ results: [{ trackId: 1 }, { episodeGuid: 'audio', trackId: 1000123 }] }));
assert.match(await mainOf('maya-stone'), /id1820471552\?i=1000123"[^>]*>Apple Podcasts</);
assert.doesNotMatch(await mainOf('asha-verma'), /Apple Podcasts/);
apple(() => new Response('', { status: 503 }));
assert.doesNotMatch(await mainOf('maya-stone'), /Apple Podcasts/);
await published(entry(jaimin, title, notes));
const rssOnly = globalThis.fetch;
globalThis.fetch = async (url) => {
  assert.ok(!String(url).startsWith('https://itunes.apple.com/'), 'A verified Apple episode ID should not need a live lookup');
  return rssOnly(url);
};
assert.match(await mainOf('jaimin-pandya'), /id1820471552\?i=1000806083662"[^>]*>Apple Podcasts/);
const maya = (notes) => entry('audio', 'On Audio | Maya Stone', notes).replace('<guid>', `<link>${spotify}</link><guid>`);
await published(maya('Notes'));
assert.ok((await mainOf('maya-stone')).includes(`href="${spotify}"`));
assert.doesNotMatch(await mainOf('maya-stone'), /youtu|open\.spotify\.com\/search|podcast platform/i);
await published(maya('Now on video: https://youtu.be/RFZ9VznT3HQ'));
assert.equal((await mainOf('maya-stone')).match(/href="https:\/\/youtu\.be\/RFZ9VznT3HQ"/g).length, 3);

// Related interviews: most shared categories, then newest, one per guest, never unrelated.
const related = (guid) => relatedInterviews(site.get(guid), site.list).map((ep) => ep.guid);
const person = (guid, name, roles, ago) => entry(guid, `Headline ${guid} | ${name}`, `Guest roles: ${roles}`, { date: day(-ago) });
site = await published(person('r-me', 'Asha Verma', 'Athlete, Coach, Founder', 9), person('r-again', 'Asha Verma', 'Athlete, Coach, Founder', 0),
  person('r-all', 'Maya Stone', 'Athlete, Coach, Founder', 8), person('r-all2', 'Maya Stone', 'Athlete, Coach, Founder', 7),
  person('r-two', 'Omar Reyes', 'Coach, Founder', 2), person('r-two-new', 'Lena Park', 'Athlete, Coach', 1), person('r-one', 'Zoe Hart', 'Athlete', 0));
assert.deepEqual(related('r-me'), ['r-all2', 'r-two-new', 'r-two']);
for (const ep of site.list) {
  const picks = relatedInterviews(ep, site.list);
  assert.ok(picks.length <= 3 && !picks.includes(ep) && new Set(picks).size === picks.length);
  for (const pick of picks) assert.ok(site.categories(pick).some((slug) => site.categories(ep).includes(slug)));
}
const few = [site.get('r-me'), site.get('r-again'), site.get('r-one')];
assert.deepEqual(relatedInterviews(few[0], few).map(({ guid }) => guid), ['r-one', 'r-again']);
site = await published(entry('r-none', 'No Category Yet | Nora Quill', 'Notes'));
const nora = await (await interview({ params: { slug: 'nora-quill' }, env: {} })).text();
assert.doesNotMatch(nora, /Related Interviews|id="more-title"/);

// Full interviews with an analyst appear. Recaps and future releases stay out.
site = await published(entry('analyst', 'Life as an NFL Analyst | Asha Verma', 'Notes'), entry('recap', 'Match Analysis: Final', 'Notes', { minutes: 12 }),
  entry('short', 'Quick Update', 'Notes', { minutes: 4 }), entry('short-interview', 'Quick Chat | Asha Verma', 'Guest roles: Athlete', { minutes: 8 }),
  entry('future', 'Coming Soon | Asha Verma', 'Notes', { date: day(2) }));
assert.deepEqual(site.list.slice(0, 2).map(({ guid }) => guid).sort(), ['analyst', 'short-interview']);
assert.equal(site.list.length, before + 2);

console.log(`Interview checks passed: ${episodes.length} interviews, ${collections.length} categories.`);
