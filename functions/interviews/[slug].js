// Cloudflare Pages Function: /interviews/<slug>, e.g. /interviews/uzma-iftikhar.
// Built from the RSS feed on request and cached for 15 minutes, so every
// episode gets a real page with its own title, description and link preview.
import { getEpisodes } from '../_lib/feed.js';
import { appleEpisodeUrl } from '../_lib/apple-podcasts.js';
import { episodePlatforms } from '../_lib/platform-catalog.js';
import { youtubeEpisodeUrl } from '../_lib/youtube-episodes.js';
import { renderPage, messagePage } from '../_lib/page.js';
import {
  esc, join, roleOf, formatDate, sanitizeHtml, tileHTML, episodeUrl, playerData, videoEmbed, youtubeEmbedUrl,
} from '../../assets/episodes.js';
import { SITE_URL, SHOW_NAME, ICON, extLink } from '../../assets/site.js';

import { categoryPath, countryName, editorialCollections, hasSportsIndustryCategory, relatedInterviews } from '../../assets/discovery.js';
import { guestConnections, storyProfile, storyTags, themePath } from '../../assets/story-discovery.js';
import { chaptersOf } from '../_lib/story-search.js';
import { renderInterviewArchive } from '../_lib/interview-archive.js';

const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const isoDuration = (sec) => `PT${Math.floor(sec / 3600)}H${Math.floor((sec % 3600) / 60)}M${sec % 60}S`;

export async function onRequestGet({ params, env }) {
  const slug = String(params.slug || '').toLowerCase();
  const path = `/interviews/${slug}`;

  let episodes;
  try {
    episodes = await getEpisodes(env);
  } catch (err) {
    return messagePage({
      status: 503, path, title: `Episode · ${SHOW_NAME}`, heading: 'This interview will be back in a minute',
      text: "We couldn't reach the podcast feed just now. Please try again shortly, or browse the interview library.",
    });
  }

  const i = episodes.findIndex((e) => e.interviewSlug === slug);
  if (i === -1) {
    const categories = editorialCollections(episodes);
    const category = categories.find((item) => item.slug === slug);
    if (category) return renderInterviewArchive(category.interviews, { category, industryAvailable: hasSportsIndustryCategory(episodes) });
    return messagePage({
      status: 404, path, title: `Episode not found · ${SHOW_NAME}`, heading: "We couldn't find that episode",
      text: 'The link may have a typo, or the episode may have moved. Find every published interview in the library.',
    });
  }

  const ep = episodes[i];
  const newer = episodes[i - 1] || null;
  const older = episodes[i + 1] || null;
  const { role, bio, topics, quotes, clips, cover, photo, photoAlt, summary, videoUrl, organization, countries, seo, highlights, transcript, podcastUrl, recordingDate } = ep.details || {};
  const image = photo || ep.image;
  const displayImage = photo || cover || ep.image;
  const alt = photoAlt || ep.alt;
  const more = relatedInterviews(ep, episodes);

  const meta = join(...ep.sports, ep.num != null ? `Episode ${ep.num}` : '', formatDate(ep.date), ep.minutes ? `${ep.minutes} min` : '');
  // A direct episode link from RSS or editorial metadata takes precedence.
  const episodeLink = (host, pattern) => [podcastUrl, ep.link].find((url) => URL.canParse(url || '')
    && new URL(url).protocol === 'https:' && new URL(url).hostname.endsWith(host) && pattern.test(url));
  const spotify = episodeLink('.spotify.com', /\/episodes?\/[^/]/);
  const directApple = episodeLink('podcasts.apple.com', /[?&]i=\d/);
  const directVideo = [videoUrl, ep.youtube].find(youtubeEmbedUrl);
  const discovered = await episodePlatforms(env?.NEWSLETTER_DB, ep.sourceGuid,
    (saved) => directApple ? '' : saved || appleEpisodeUrl(ep),
    (saved) => directVideo ? '' : saved || youtubeEpisodeUrl(ep));
  const apple = directApple || discovered.apple;
  const fullVideo = directVideo || discovered.youtube;
  const embed = fullVideo && videoEmbed(fullVideo, `Full interview with ${ep.guest}`, { deferred: true, cover: cover || ep.image });
  const clipEmbeds = (clips || []).map((url, i) => videoEmbed(url, `${ep.guest} interview clip ${i + 1}`)).filter(Boolean);
  const ytLabel = `Watch this episode with ${ep.guest} on YouTube`;
  const description = clip(seo?.description || summary || ep.quote || ep.text || role || ep.title, 155);
  const notes = sanitizeHtml(ep.html);

  const transcriptRows = (transcript ?? []).filter(({ text }) => text?.trim()).map(({ text, seconds }) => {
    const timed = embed && Number.isSafeInteger(seconds) && seconds >= 0;
    const label = timed ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '';
    return `<li>${timed ? `<button type="button" class="btn btn--outline btn--sm" aria-label="Play from ${label}" data-seek="${seconds}" hidden>${label}</button>` : ''} ${esc(text)}</li>`;
  }).join('');
  const listen = [
    spotify && ['Spotify', spotify, `Listen to ${ep.guest} on Spotify`],
    apple && ['Apple Podcasts', apple, `Listen to ${ep.guest} on Apple Podcasts`],
    fullVideo && ['YouTube', fullVideo, ytLabel],
  ].filter(Boolean).map(([label, href, aria]) => `<li>${extLink(href, aria, label, 'btn btn--outline btn--sm')}</li>`).join('');

  const clock = (at) => (at >= 3600 ? `${Math.floor(at / 3600)}:${String(Math.floor((at % 3600) / 60)).padStart(2, '0')}` : Math.floor(at / 60)) + `:${String(at % 60).padStart(2, '0')}`;
  const chapters = chaptersOf(ep).map(({ title, seconds }) => `<li>${embed
    ? `<button type="button" class="btn btn--outline btn--sm" aria-label="Play from ${clock(seconds)}" data-seek="${seconds}" hidden>${clock(seconds)}</button>` : clock(seconds)} ${esc(title)}</li>`).join('');
  const career = storyProfile(ep).career ?? [];
  const stories = storyTags(ep);
  const professions = editorialCollections(episodes).filter(({ interviews }) => interviews.includes(ep));
  const connections = guestConnections(ep, episodes);
  const tagLinks = (label, links) => links.length ? `<div><h3>${label}</h3><ul class="pill-row">${links.map(([href, text]) =>
    `<li><a class="btn btn--outline btn--sm" href="${href}">${esc(text)}</a></li>`).join('')}</ul></div>` : '';

  const pagerLink = (e, dir) => e ? `
      <a class="pager__link pager__link--${dir}" href="${esc(episodeUrl(e))}">
        <span class="pager__dir">${dir === 'prev' ? 'Previous interview' : 'Next interview'}</span>
        <span class="pager__name">${esc(join(e.num != null ? `Ep. ${e.num}` : '', e.guest))}</span>
      </a>` : '<span></span>';

  const body = `
  <main id="main" class="page">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="/interviews">Interviews</a></li>
        <li><a href="${esc(path)}" aria-current="page">${esc(ep.guest)}</a></li>
      </ol>
    </nav>

    <article class="ep" aria-labelledby="ep-name">
      <div class="ep__head">
        <div class="ep__art">
          <img class="${photo ? '' : 'art'}" src="${esc(displayImage)}" alt="${esc(alt)}" width="600" height="600" decoding="async" fetchpriority="high">
        </div>
        <div class="ep__body">
          <p class="ep__meta">${esc(meta)}</p>
          <h1 class="ep__name" id="ep-name">${esc(roleOf(ep) || ep.title)}</h1>
          <p class="ep__title">${esc(ep.guest)}</p>
          ${role ? `<p class="ep__role">${esc(role)}</p>` : ''}
          ${organization ? `<p>${esc(organization)}</p>` : ''}
          ${recordingDate ? `<p>Recorded <time datetime="${esc(recordingDate)}">${esc(recordingDate)}</time></p>` : ''}
          ${summary ? `<p class="ep__summary">${esc(summary)}</p>` : ''}
          <div class="ep__actions">
            ${ep.audio ? `<button class="btn btn--accent btn--lg play-btn" type="button" id="ep-play">${ICON.play}${ICON.pause}<span class="label">Play episode</span></button>` : ''}
            ${fullVideo ? extLink(fullVideo, ytLabel, 'Watch on YouTube', 'btn btn--outline btn--lg') : ''}
            <button class="btn btn--outline btn--lg ep__share" type="button" id="ep-share">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              <span class="label">Share</span>
            </button>
            <button class="btn btn--outline btn--lg" type="button" data-save-episode="${esc(ep.interviewSlug)}" aria-pressed="false" hidden><span data-save-label>Save to Watchlist</span></button>
          </div>
          <p class="sr-only" id="ep-share-status" role="status" aria-live="polite"></p>
        </div>
      </div>

      ${embed ? `<section class="ep__grid ep__full" aria-labelledby="watch-title"><h2 class="ep__h2" id="watch-title">Watch the Full Interview</h2>${embed}</section>` : ''}
      <div class="ep__grid">
        <section class="ep__notes" aria-labelledby="notes-title">
          ${bio ? `<h2 class="ep__h2">About ${esc(ep.guest)}</h2><p class="prose ep__bio">${esc(bio)}</p>` : ''}
          ${countries?.length ? `<p class="prose ep__bio">${countries.map(({ code, type }) =>
            `${esc(type)}: ${esc(countryName(code))}`).join(' · ')}</p>` : ''}
          ${career.length ? `<section class="ep__career" aria-labelledby="career-title"><h2 class="ep__h2" id="career-title">Career &amp; Defining Moments</h2>
            <ul class="career-steps">${career.map((step) => `<li>${esc(step)}</li>`).join('')}</ul></section>` : ''}
          <h2 class="ep__h2" id="notes-title">About the Interview</h2>
          <div class="prose">${notes || `<p>${esc(ep.title)}</p>`}</div>
          ${chapters ? `<section class="ep__extra"><h3 class="ep__h2">Interview Chapters</h3><ol class="chapters">${chapters}</ol></section>` : ''}
          ${topics?.length ? `<section class="ep__extra"><h3 class="ep__h2">Interview Topics</h3><ul class="guest-steps">${topics.map((topic) => `<li>${esc(topic)}</li>`).join('')}</ul></section>` : ''}
          ${quotes?.length ? `<section class="ep__extra"><h3 class="ep__h2">From the Interview</h3>${quotes.map((quote) => `<blockquote class="ep__quote">${esc(quote)}</blockquote>`).join('')}</section>` : ''}
          ${highlights?.length ? `<section class="ep__extra"><h3 class="ep__h2">Interview Highlights</h3><ul class="guest-steps">${highlights.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></section>` : ''}
          ${transcriptRows ? `<details class="ep__extra transcript"><summary class="ep__h2">Interview Transcript</summary>
            <label class="field" data-transcript-controls hidden>Search transcript<input type="search" id="transcript-search"></label>
            <p id="transcript-status" role="status"></p><ol id="transcript-lines">${transcriptRows}</ol></details>` : ''}
          ${clipEmbeds.length ? `<section class="ep__extra"><h3 class="ep__h2">Interview Clips</h3>${clipEmbeds.join('')}</section>` : ''}
        </section>
        ${listen ? `<aside class="ep__listen" aria-labelledby="listen-on-title">
          <h2 class="ep__h2" id="listen-on-title">Listen on</h2>
          <ul class="pill-row">${listen}</ul>
        </aside>` : ''}
      </div>
    </article>

    ${stories.length || professions.length ? `<section class="more explore-more" aria-labelledby="explore-title">
      <h2 class="h2" id="explore-title">Keep Exploring</h2>
      <div class="explore-more__links">${tagLinks('By story', stories.map(({ slug: theme, title }) => [themePath(theme), title]))}
      ${tagLinks('By profession', professions.map(({ slug: category, title }) => [categoryPath(category), title]))}</div>
      ${connections.length ? `<div class="connections"><h3>Shared ground</h3><p>Other guests whose published interviews name the same team or organization.</p>
        <dl>${connections.map(({ name, interviews }) => `<div><dt>${esc(name.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()))}</dt><dd>${interviews.map((item) =>
          `<a href="${esc(episodeUrl(item))}">${esc(item.guest)}</a>`).join(', ')}</dd></div>`).join('')}</dl></div>` : ''}
    </section>` : ''}

    ${more.length ? `<section class="more" aria-labelledby="more-title">
      <div class="section-head">
        <h2 class="h2" id="more-title">Related Interviews</h2>
        <a class="text-link" href="/interviews">View All Interviews</a>
      </div>
      <div class="tiles tiles--three">${more.map((item) => tileHTML(item)).join('')}</div>
    </section>` : ''}

    <nav class="pager" aria-label="More episodes">${pagerLink(older, 'prev')}${pagerLink(newer, 'next')}</nav>
  </main>
  <script type="application/json" id="episode-data">${JSON.stringify(playerData(ep)).replace(/</g, '\\u003c')}</script>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'PodcastEpisode',
    name: ep.title,
    url: SITE_URL + path,
    description,
    image: new URL(image, SITE_URL).href,
    ...(ep.num != null ? { episodeNumber: ep.num } : {}),
    ...(ep.date ? { datePublished: ep.date.toISOString().slice(0, 10) } : {}),
    ...(ep.seconds ? { timeRequired: isoDuration(ep.seconds) } : {}),
    ...(ep.audio ? { associatedMedia: { '@type': 'MediaObject', contentUrl: ep.audio } } : {}),
    partOfSeries: { '@type': 'PodcastSeries', name: SHOW_NAME, url: `${SITE_URL}/` },
  };

  return renderPage({
    title: seo?.title || `${ep.guest} Interview · ${SHOW_NAME}`,
    description,
    path,
    page: 'episode',
    industryAvailable: hasSportsIndustryCategory(episodes),
    body,
    image: seo?.image || image,
    imageAlt: alt,
    squareImage: true,
    ogType: 'article',
    jsonLd,
    styles: ['/assets/story-discovery.css?v=2'],
    scripts: ['/assets/episode.js?v=2'],
  });
}

export const onRequestHead = onRequestGet;
