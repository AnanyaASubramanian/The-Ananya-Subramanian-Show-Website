// Cloudflare Pages Function: serves the podcast RSS feed at /feed.
// Set FEED_URL in Cloudflare Pages → Settings → Variables and Secrets.
// The fallback below is used if it isn't set.

const DEFAULT_FEED_URL = 'https://anchor.fm/s/1060d0c44/podcast/rss';
const TTL = 900; // cache for 15 minutes

export async function onRequestGet({ env }) {
  const feedUrl = (env && env.FEED_URL) || DEFAULT_FEED_URL;

  try {
    const upstream = await fetch(feedUrl, {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      cf: { cacheTtl: TTL, cacheEverything: true }, // Cloudflare edge cache
    });
    if (!upstream.ok) throw new Error(`Upstream ${upstream.status}`);

    return new Response(await upstream.text(), {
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
