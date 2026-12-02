import { audienceFigures, mediaKitUrl, presenterBio } from '../assets/editorial.js';
import { featuredInterviews, interviewStats } from '../assets/discovery.js';
import { esc, tileHTML } from '../assets/episodes.js';
import { EMAIL, SHOW_NAME } from '../assets/site.js';
import { getEpisodes } from './_lib/feed.js';
import { renderPage } from './_lib/page.js';

export async function onRequestGet({ env }) {
  let episodes = [];
  let cache;
  try { episodes = await getEpisodes(env); } catch { cache = 'no-store'; }
  const stats = interviewStats(episodes);
  const featured = featuredInterviews(episodes);
  const figures = audienceFigures.filter(({ label, value, source, asOf }) => label && value != null && source && asOf);
  const body = `<main class="page editorial-flow printable" id="main">
    <section class="editorial-banner">
      <p class="eyebrow">Media Kit</p><h1 class="page-title">${esc(SHOW_NAME)}</h1>
      <p class="page-lead">Independent, long-form sports interviews about the people and decisions behind the scoreboard.</p>
      <div class="cta-row print-controls"><button class="btn btn--outline-light" data-print hidden type="button">Print or save as PDF</button>
        ${mediaKitUrl ? `<a class="btn btn--outline-light" href="${esc(mediaKitUrl)}" download>Download Media Kit (PDF)</a>` : ''}</div>
    </section>
    ${stats.length ? `<ul class="stat-list" aria-label="Published interview statistics">${stats.map(({ value, label }) =>
      `<li><strong>${value}</strong><span>${esc(label)}</span></li>`).join('')}</ul>` : ''}
    ${figures.length ? `<section class="editorial-section"><h2 class="h2">Audience and Reach</h2><ul class="guest-steps">${figures.map(({ label, value, source, asOf }) =>
      `<li><strong>${esc(label)}</strong> · ${esc(value)} (${esc(source)}, ${esc(asOf)})</li>`).join('')}</ul></section>` : ''}
    <section class="editorial-section presenter-panel">
      <img src="/assets/ananya-600.webp" alt="Ananya Subramanian" width="600" height="600" decoding="async">
      <div class="editorial-copy"><h2 class="h2">Ananya Subramanian</h2>${presenterBio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    </section>
    ${featured.length ? `<section class="editorial-section"><h2 class="h2">Featured Conversations</h2>
      <div class="tiles tiles--featured">${featured.map((ep) => tileHTML(ep, { featured: true })).join('')}</div></section>` : ''}
    <section class="editorial-section editorial-split"><h2 class="h2">Editorial Values</h2>
      <p>Give people in sport space to tell their own stories. Follow the early influences, setbacks and decisions that shaped each guest.</p></section>
    <section class="editorial-section editorial-split"><h2 class="h2">Partnerships and Bookings</h2>
      <div class="editorial-copy"><p>Episode sponsorships, presenting partnerships, sponsored series, athlete interviews, team and league collaborations, event hosting, panels and studio partnerships.</p>
      <p><a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a></p><p><a class="text-link" href="/work-with-me#inquiry">Send a partnership inquiry</a></p></div>
    </section>
  </main>`;
  return renderPage({ title: `Media Kit · ${SHOW_NAME}`, description: 'Show overview, presenter biography, published interview figures and partnership opportunities.', path: '/media-kit', page: 'work', body, cache, scripts: ['/assets/print.js'] });
}

export const onRequestHead = onRequestGet;
