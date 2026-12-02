// Cloudflare Pages Function: /episodes/<slug>, e.g. /episodes/50-uzma-iftikhar.
// Built from the RSS feed on request and cached for 15 minutes, so every
// episode gets a real page with its own title, description and link preview.
import { getEpisodes } from '../_lib/feed.js';
import { renderPage, messagePage } from '../_lib/page.js';
import {
  esc, join, formatDate, sportSlug, roleOf, sanitizeHtml, tileHTML, episodeUrl, playerData,
} from '../../assets/episodes.js';
import { SITE_URL, SHOW_NAME, LINKS, ICON, extLink } from '../../assets/site.js';

const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const isoDuration = (sec) => `PT${Math.floor(sec / 3600)}H${Math.floor((sec % 3600) / 60)}M${sec % 60}S`;

export async function onRequestGet({ params, env, request }) {
  const slug = String(params.slug || '').toLowerCase();
  const path = `/episodes/${slug}`;

  let episodes;
  try {
    episodes = await getEpisodes(env);
  } catch (err) {
    return messagePage({
      status: 503, path, title: `Episode · ${SHOW_NAME}`, heading: 'This episode will be back in a minute',
      text: "We couldn't reach the podcast feed just now. Please try again shortly, or browse all guests.",
    });
  }

  const i = episodes.findIndex((e) => e.slug === slug);
  if (i === -1) {
    // Same episode number, different name in the address (e.g. a guest name was corrected): redirect.
    const num = slug.split('-')[0];
    const byNum = /^\d+$/.test(num) && episodes.find((e) => String(e.num) === num);
    if (byNum) return Response.redirect(new URL(episodeUrl(byNum), request.url).toString(), 301);
    return messagePage({
      status: 404, path, title: `Episode not found · ${SHOW_NAME}`, heading: "We couldn't find that episode",
      text: 'The link may have a typo, or the episode may have moved. Every interview is on the guests page.',
    });
  }

  const ep = episodes[i];
  const newer = episodes[i - 1] || null;
  const older = episodes[i + 1] || null;
  const role = roleOf(ep);
  let more = episodes.filter((e) => e !== ep && e.sport === ep.sport).slice(0, 4);
  const moreTitle = more.length ? `More from ${ep.sport}` : 'More conversations';
  if (!more.length) more = episodes.filter((e) => e !== ep).slice(0, 4);

  const meta = join(ep.sport, ep.num != null ? `Episode ${ep.num}` : '', formatDate(ep.date), ep.minutes ? `${ep.minutes} min` : '');
  const ytHref = ep.youtube || LINKS.youtube;
  const ytLabel = ep.youtube ? `Watch this episode with ${ep.guest} on YouTube` : `Watch ${SHOW_NAME} on YouTube`;
  const description = clip(ep.quote || ep.text || role || ep.title, 155);
  const notes = sanitizeHtml(ep.html);

  const listen = [
    ['Spotify', LINKS.spotify, `Listen to ${SHOW_NAME} on Spotify`],
    ['Apple Podcasts', LINKS.apple, `Listen to ${SHOW_NAME} on Apple Podcasts`],
    ['YouTube', ytHref, ytLabel],
  ].map(([label, href, aria]) => `<li>${extLink(href, aria, label, 'btn btn--outline btn--sm')}</li>`).join('');

  const pagerLink = (e, dir) => e ? `
      <a class="pager__link pager__link--${dir}" href="${esc(episodeUrl(e))}">
        <span class="pager__dir">${dir === 'prev' ? '<span aria-hidden="true">←</span> Previous episode' : 'Next episode <span aria-hidden="true">→</span>'}</span>
        <span class="pager__name">${esc(join(e.num != null ? `Ep. ${e.num}` : '', e.guest))}</span>
      </a>` : '<span></span>';

  const body = `
  <main id="main" class="page">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="/guests">Guests</a></li>
        <li><a href="${esc(path)}" aria-current="page">${esc(ep.guest)}</a></li>
      </ol>
    </nav>

    <article class="ep" aria-labelledby="ep-name">
      <div class="ep__head">
        <div class="ep__art">
          <img class="art" src="${esc(ep.image)}" alt="Episode artwork: ${esc(ep.title)}" width="600" height="600" decoding="async" fetchpriority="high">
        </div>
        <div class="ep__body">
          <p class="ep__meta">${esc(meta)}</p>
          <h1 class="ep__name" id="ep-name">${esc(ep.guest)}</h1>
          ${role ? `<p class="ep__role">${esc(role)}</p>` : ''}
          ${ep.quote ? `<p class="ep__quote">“${esc(ep.quote)}”</p>` : ''}
          <div class="ep__actions">
            ${ep.audio ? `<button class="btn btn--accent btn--lg play-btn" type="button" id="ep-play">${ICON.play}${ICON.pause}<span class="label">Play episode</span></button>` : ''}
            ${extLink(ytHref, ytLabel, 'Watch on YouTube', 'btn btn--outline btn--lg')}
            <button class="btn btn--outline btn--lg ep__share" type="button" id="ep-share">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              <span class="label">Share</span>
            </button>
          </div>
          <p class="sr-only" id="ep-share-status" role="status" aria-live="polite"></p>
        </div>
      </div>

      <div class="ep__grid">
        <section class="ep__notes" aria-labelledby="notes-title">
          <h2 class="ep__h2" id="notes-title">Show notes</h2>
          <div class="prose">${notes || `<p>${esc(ep.title)}</p>`}</div>
        </section>
        <aside class="ep__listen" aria-labelledby="listen-on-title">
          <h2 class="ep__h2" id="listen-on-title">Listen on</h2>
          <ul class="pill-row">${listen}</ul>
        </aside>
      </div>
    </article>

    <section class="more" aria-labelledby="more-title">
      <div class="section-head">
        <h2 class="h2" id="more-title">${esc(moreTitle)}</h2>
        <a class="text-link" href="/guests${moreTitle !== 'More conversations' ? `#${sportSlug(ep.sport)}` : ''}">All guests <span aria-hidden="true">→</span></a>
      </div>
      <div class="tiles tiles--four">${more.map(tileHTML).join('')}</div>
    </section>

    <nav class="pager" aria-label="More episodes">${pagerLink(older, 'prev')}${pagerLink(newer, 'next')}</nav>
  </main>
  <script type="application/json" id="episode-data">${JSON.stringify(playerData(ep)).replace(/</g, '\\u003c')}</script>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'PodcastEpisode',
    name: ep.title,
    url: SITE_URL + path,
    description,
    image: ep.image,
    ...(ep.num != null ? { episodeNumber: ep.num } : {}),
    ...(ep.date ? { datePublished: ep.date.toISOString().slice(0, 10) } : {}),
    ...(ep.seconds ? { timeRequired: isoDuration(ep.seconds) } : {}),
    ...(ep.audio ? { associatedMedia: { '@type': 'MediaObject', contentUrl: ep.audio } } : {}),
    partOfSeries: { '@type': 'PodcastSeries', name: SHOW_NAME, url: `${SITE_URL}/` },
  };

  return renderPage({
    title: `${ep.guest}${ep.num != null ? ` · Episode ${ep.num}` : ''} · ${SHOW_NAME}`,
    description,
    path,
    page: 'episode',
    body,
    image: ep.image,
    imageAlt: `Episode artwork: ${ep.title}`,
    squareImage: true,
    ogType: 'article',
    jsonLd,
    scripts: ['/assets/episode.js'],
  });
}

export const onRequestHead = onRequestGet;
