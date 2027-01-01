import { audienceFigures, mediaKitUrl, presenterBio } from '../assets/editorial.js';
import { esc } from '../assets/episodes.js';
import { EMAIL, SHOW_NAME } from '../assets/site.js';
import { getEpisodes } from './_lib/feed.js';
import { renderPage } from './_lib/page.js';

export async function onRequestGet({ env }) {
  let episodes = [];
  let cache;
  try { episodes = await getEpisodes(env); } catch { cache = 'no-store'; }
  const reports = audienceFigures.filter(({ platform, source, figures }) => platform && source && figures?.length);
  const body = `<main class="page editorial-flow printable" id="main">
    <section class="editorial-banner">
      <p class="eyebrow">Media Kit</p><h1 class="page-title">${esc(SHOW_NAME)}</h1>
      <p class="page-lead">Independent, long-form sports interviews about the people and decisions behind the scoreboard.</p>
      <div class="cta-row print-controls"><button class="btn btn--outline-light" data-print hidden type="button">Print or save as PDF</button>
        ${mediaKitUrl ? `<a class="btn btn--outline-light" href="${esc(mediaKitUrl)}" download>Download Media Kit (PDF)</a>` : ''}</div>
    </section>
    ${episodes.length ? `<ul class="stat-list" aria-label="Published interview statistics">
      <li><strong>${episodes.length}</strong><span>Published interviews</span></li></ul>` : ''}
    ${reports.length ? `<section class="editorial-section audience" id="audience" aria-labelledby="audience-title">
      <div class="audience__intro"><h2 class="h2" id="audience-title">Audience and Reach</h2>
        <p class="page-lead">Historical results from each platform's own reporting, shown separately because they measure different things over different periods.</p></div>
      ${reports.map(({ platform, source, figures }) => `<article class="audience-report">
        <header><h3>${esc(platform)}</h3><p class="audience__note">Source: ${esc(source)}</p></header>
        <ul class="audience-figures" role="list">${figures.map(({ lead, value, label }) =>
          `<li>${lead ? `<span>${esc(lead)}</span> ` : ''}<strong>${esc(value)}</strong> <span>${esc(label)}</span></li>`).join('')}</ul>
      </article>`).join('')}
      <div class="audience__sub">
        <p class="audience__note">Historical platform-reported performance. Figures do not guarantee future campaign results.</p>
        <div class="audience__invite"><h3>Partner With the Show</h3>
          <p>Contact Ananya to discuss partnership opportunities and request the latest audience figures.</p>
          <p class="print-controls"><a class="btn btn--accent" href="/work-with-me#inquiry">Contact Ananya</a></p></div>
      </div></section>` : ''}
    <section class="editorial-section presenter-panel">
      <img src="/assets/ananya-600.webp" alt="Ananya Subramanian" width="600" height="600" decoding="async">
      <div class="editorial-copy"><h2 class="h2">Ananya Subramanian</h2>${presenterBio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    </section>
    <section class="editorial-section editorial-split"><h2 class="h2">Editorial Values</h2>
      <p>Give people in sport space to tell their own stories. Follow the early influences, setbacks and decisions that shaped each guest.</p></section>
    <section class="editorial-section editorial-split"><h2 class="h2">Partnerships and Bookings</h2>
      <div class="editorial-copy"><p>Episode sponsorships, presenting partnerships, sponsored series, athlete interviews, team and league collaborations, event hosting, panels and studio partnerships.</p>
      <p><a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a></p><p><a class="text-link" href="/work-with-me#inquiry">Send a partnership inquiry</a></p></div>
    </section>
  </main>`;
  return renderPage({ title: `Media Kit · ${SHOW_NAME}`, description: 'Show overview, presenter biography, published interview figures and partnership opportunities.', path: '/media-kit', page: 'work', body, cache, styles: ['/assets/audience.css'], scripts: ['/assets/print.js'] });
}

export const onRequestHead = onRequestGet;
