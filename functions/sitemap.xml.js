// Cloudflare Pages Function: /sitemap.xml — the static pages plus one entry
// per episode page, built from the RSS feed and cached for 15 minutes.
import { getEpisodes, TTL } from './_lib/feed.js';
import { studioIsPublic } from '../assets/editorial.js';
import { forYouPages, SITE_URL } from '../assets/site.js';
import { categoryPath, editorialCollections } from '../assets/discovery.js';
import { episodeUrl } from '../assets/episodes.js';
import { themePath } from '../assets/story-discovery.js';
import { viewPath } from './_lib/journeys.js';
import { themeGroups } from './journeys/index.js';

const STATIC = ['/', '/interviews', '/interviews/all', '/journeys', '/suggest-a-guest', '/the-show', '/the-journey', '/media-kit', '/privacy', '/about', '/be-a-guest', '/work-with-me', ...(studioIsPublic ? ['/the-studio'] : [])];
const x = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

export async function onRequestGet({ env }) {
  let episodes = [];
  try { episodes = await getEpisodes(env); } catch (err) { /* still list the static pages */ }
  const newest = episodes[0] && episodes[0].date ? episodes[0].date.toISOString().slice(0, 10) : '';
  const urls = [
    ...STATIC.map((p) => ({ loc: SITE_URL + p, lastmod: ['/', '/interviews', '/interviews/all', '/journeys'].includes(p) ? newest : '' })),
    // The watchlist is personal to each visitor and is not indexed.
    ...forYouPages.filter(({ slug }) => slug !== 'watchlist').map(({ slug }) => ({ loc: SITE_URL + viewPath(slug), lastmod: newest })),
    ...themeGroups(episodes).map(({ slug, interviews }) => ({ loc: SITE_URL + themePath(slug), lastmod: interviews[0].date?.toISOString().slice(0, 10) || '' })),
    ...editorialCollections(episodes).map(({ slug, interviews }) => ({
      loc: SITE_URL + categoryPath(slug),
      lastmod: interviews[0].date?.toISOString().slice(0, 10) || '',
    })),
    ...episodes.map((ep) => ({ loc: SITE_URL + episodeUrl(ep), lastmod: ep.date ? ep.date.toISOString().slice(0, 10) : '' })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${x(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': episodes.length ? `public, max-age=${TTL}` : 'no-store',
    },
  });
}

export const onRequestHead = onRequestGet;
