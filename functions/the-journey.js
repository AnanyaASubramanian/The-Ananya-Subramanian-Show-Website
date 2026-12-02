import { journey } from '../assets/editorial.js';
import { esc, formatDate, tileHTML } from '../assets/episodes.js';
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
      </details></li>`).join('')}</ol>
    </section>
    ${first ? `<section class="editorial-section editorial-split"><div><h2 class="h2">From the Archive</h2>
      <p>The earliest dated interview in the library was published on ${esc(formatDate(first.date))}.</p></div>
      <div class="tiles">${tileHTML(first)}</div></section>` : ''}
    <p><a class="text-link" href="/about">Meet Ananya</a></p>
  </main>`;
  return renderPage({ title: `The Journey · ${SHOW_NAME}`, description: 'From Yorker to The Ananya Subramanian Show and the planned multi-sport expansion.', path: '/the-journey', page: 'the-show', body, cache });
}

export const onRequestHead = onRequestGet;
