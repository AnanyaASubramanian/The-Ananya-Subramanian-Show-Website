import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet as interview } from '../functions/interviews/[slug].js';
import { getEpisodes } from '../functions/_lib/feed.js';
import { editorialCollections } from '../assets/discovery.js';

const database = new DatabaseSync(':memory:');
const env = { NEWSLETTER_DB: {
  prepare(sql) {
    return {
      bind: (...args) => ({
        first: async () => database.prepare(sql).get(...args),
        run: async () => database.prepare(sql).run(...args),
      }),
      run: async () => database.exec(sql),
    };
  },
} };

const title = 'Building Better Recovery Habits | Maya Stone';
const date = new Date(Date.now() - 3600_000);
const guid = 'fresh-platform-release';
const videoId = 'FreshVideo1';
const appleId = 1000123456;
const rss = `<rss><channel><item><guid>${guid}</guid><title>${title}</title>
  <pubDate>${date.toUTCString()}</pubDate><description>Maya Stone works as a physical therapist and coach.</description>
  <itunes:duration>1440</itunes:duration></item></channel></rss>`;
const channel = (videos, id = 'UCo7vRkfxIsYwMiU08ThIEkg') => `<script>var ytInitialData = ${JSON.stringify({
  metadata: { channelMetadataRenderer: { externalId: id } },
  contents: videos,
})};</script>`;
const card = (id, name, length) => ({ lockupViewModel: {
  contentId: id, contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
  metadata: { lockupMetadataViewModel: { title: { content: name } } },
  contentImage: { thumbnailViewModel: { overlays: [{ thumbnailBottomOverlayViewModel: {
    badges: [{ thumbnailBadgeViewModel: { text: length } }],
  } }] } },
} });
const appleShow = (releaseDate) => `<script id=schema:show type="application/ld+json">${JSON.stringify({
  workExample: [{ name: title, datePublished: releaseDate, url: `https://podcasts.apple.com/us/podcast/episode/id1820471552?i=${appleId}` }],
})}</script>`;

let appleLookup = () => Response.json({ results: [] });
let applePage = () => new Response(appleShow('2000-01-01'));
let youtubePage = () => new Response(channel([card('ShortVideo1', title, '0:39')]));
let youtubeSearch = () => new Response(channel([card(videoId, title, '25:00')], 'different-channel'));
globalThis.fetch = async (url) => {
  const { hostname, pathname } = new URL(url);
  if (hostname === 'itunes.apple.com') return appleLookup();
  if (hostname === 'podcasts.apple.com') return applePage();
  if (hostname === 'www.youtube.com') return pathname.endsWith('/videos') ? youtubePage() : youtubeSearch();
  return new Response(rss);
};
const page = async (bindings = env) => (await interview({ env: bindings, params: { slug: 'maya-stone' } })).text();
const appleButton = /id1820471552\?i=1000123456"[^>]*>Apple Podcasts/;
const youtubeButton = /watch\?v=FreshVideo1"[^>]*>YouTube/;

const episodes = await getEpisodes(env);
assert.deepEqual(episodes[0].details.roles, ['Sports Physiotherapist', 'Coach']);
assert.deepEqual(editorialCollections(episodes).map(({ slug }) => slug), ['coaches', 'sports-industry-professionals']);
let html = await page();
assert.doesNotMatch(html, /Listen to Maya Stone on Apple Podcasts|Watch this episode with Maya Stone on YouTube/);

// The platforms publish later. A catalog outage, missing GUID result or expired
// recent video listing can recover through the public show or channel page.
appleLookup = () => new Response('', { status: 503 });
applePage = () => new Response(appleShow(date.toISOString().slice(0, 10)));
youtubeSearch = () => new Response(channel([card(videoId, 'Maya Stone — Building Better Recovery Habits', '25:00')]));
html = await page();
assert.match(html, appleButton);
assert.match(html, youtubeButton);

// The matching IDs remain after both public catalogs are temporarily down.
const unavailable = () => new Response('', { status: 503 });
applePage = youtubePage = youtubeSearch = unavailable;
html = await page();
assert.match(html, appleButton);
assert.match(html, youtubeButton);

// The direct GUID lookup also works without storage or the public show page.
appleLookup = () => Response.json({ results: [{ episodeGuid: guid, trackId: appleId }] });
youtubePage = () => new Response(channel([card(videoId, title, '25:00'), card('ShortVideo1', title, '0:39')]));
html = await page({});
assert.match(html, appleButton);
assert.match(html, youtubeButton);
youtubePage = () => new Response(channel([card(videoId, title, '25:00'), card('OtherVideo1', title, '25:04')]));
youtubeSearch = () => new Response(channel([card(videoId, title, '25:00')]));
assert.doesNotMatch(await page({}), youtubeButton);

console.log('Verified automatic roles, delayed Apple and YouTube publication, episode matching, and durable links.');
