import { getEpisodes } from '../_lib/feed.js';
import { messagePage } from '../_lib/page.js';
import legacySlugs from '../_lib/legacy-slugs.js';
import { episodeUrl } from '../../assets/episodes.js';
import { SHOW_NAME } from '../../assets/site.js';

export async function onRequestGet({ params, env, request }) {
  const slug = String(params.slug || '').toLowerCase();
  const path = `/episodes/${slug}`;
  let episodes;
  try {
    episodes = await getEpisodes(env);
  } catch {
    return messagePage({
      status: 503, path, title: `Interview · ${SHOW_NAME}`,
      heading: 'This interview will be back shortly',
      text: 'The interview feed is temporarily unavailable. Please try again in a minute.',
    });
  }
  const guid = Object.hasOwn(legacySlugs, slug) ? legacySlugs[slug] : '';
  const number = slug.split('-')[0];
  const match = guid ? episodes.find((ep) => ep.guid === guid) : episodes.find((ep) => ep.slug === slug)
    || (/^\d+$/.test(number) && episodes.find((ep) => String(ep.num) === number));
  if (match) {
    const url = new URL(episodeUrl(match), request.url);
    url.search = new URL(request.url).search;
    return Response.redirect(url.toString(), 301);
  }
  return messagePage({
    status: 404, path, title: `Interview not found · ${SHOW_NAME}`,
    heading: 'Interview not found', text: 'Browse the library to find an interview.',
  });
}

export const onRequestHead = onRequestGet;
