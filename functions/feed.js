// Cloudflare Pages Function: serves the podcast RSS feed at /feed.
// Set FEED_URL in Cloudflare Pages → Settings → Variables and Secrets;
// otherwise FEED_URL from assets/site.js is used.
import { fetchFeedXML, TTL } from './_lib/feed.js';

export async function onRequestGet({ env }) {
  try {
    return new Response(await fetchFeedXML(env), {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': `public, max-age=${TTL}`,
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (err) {
    return new Response('Feed unavailable', {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
