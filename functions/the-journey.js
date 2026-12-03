import { journey } from '../assets/editorial.js';
import { episodeUrl, esc, formatDate } from '../assets/episodes.js';
import { SHOW_NAME } from '../assets/site.js';
import { getEpisodes } from './_lib/feed.js';
import { renderPage } from './_lib/page.js';

export async function onRequestGet({ env }) {
  let episodes = [];
  let cache;
  try { episodes = await getEpisodes(env); } catch { cache = 'no-store'; }
  const first = episodes.findLast((episode) => episode.date);
  const body = `<main class="page editorial-flow" id="main">
    <section class="editorial-banner"><h1 class="page-title">The Journey</h1>
      <p class="page-lead">How a love of sport grew into an independent interview show.</p>
    </section>
    <section class="editorial-section editorial-split" aria-labelledby="milestones">
      <h2 class="h2" id="milestones">Milestones</h2>
      <ol class="milestone-list">${journey.map(({ label, title, text }) => `<li><details>
        <summary><span>${esc(label)}</span> ${esc(title)}</summary><p>${esc(text)}</p>
      </details></li>`).join('')}
      ${first ? `<li><details><summary><span>${esc(formatDate(first.date))}</span> Earliest dated interview</summary>
        <p><a class="text-link" href="${esc(episodeUrl(first))}">${esc(first.title)}</a></p>
      </details></li>` : ''}</ol>
    </section>
    <p><a class="text-link" href="/about">Meet Ananya</a></p>
  </main>`;
  return renderPage({ title: `The Journey · ${SHOW_NAME}`, description: 'From Yorker to The Ananya Subramanian Show and the planned multi-sport expansion.', path: '/the-journey', page: 'the-show', body, cache });
}

export const onRequestHead = onRequestGet;
