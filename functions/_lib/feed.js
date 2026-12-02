// Shared by the Pages Functions: fetch the RSS feed (cached at Cloudflare's
// edge for 15 minutes) and turn it into the interviews-only episode list.
// Not a route: this file exports no onRequest handler.
import { FEED_URL, EPISODE_SETTINGS } from '../../assets/site.js';
import { parseFeed, interviewsOnly } from '../../assets/episodes.js';

export const TTL = 900; // 15 minutes, in seconds

export async function fetchFeedXML(env) {
  const url = (env && env.FEED_URL) || FEED_URL;
  const res = await fetch(url, {
    headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
    cf: { cacheTtl: TTL, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return res.text();
}

// Newest first, numbered, each with a slug like "50-uzma-iftikhar".
export async function getEpisodes(env) {
  return interviewsOnly(parseFeed(await fetchFeedXML(env)), EPISODE_SETTINGS);
}
