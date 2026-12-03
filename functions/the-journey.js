import { journey } from '../assets/editorial.js';
import { esc } from '../assets/episodes.js';
import { SHOW_NAME } from '../assets/site.js';
import { renderPage } from './_lib/page.js';

// Browsers keep /assets files for four hours, so raise the ?v= number when journey.css or journey.js changes.
export function onRequestGet() {
  const body = `<main class="page editorial-flow" id="main">
    <section class="editorial-banner"><h1 class="page-title">The Journey</h1>
      <p class="page-lead">How a love of sport grew into an independent interview show.</p>
    </section>
    <section class="editorial-section" aria-labelledby="milestones">
      <div class="journey__head">
        <h2 class="h2" id="milestones">The Journey So Far</h2>
        <p class="journey__subtitle">From a love of sports to a platform for meaningful conversations.</p>
      </div>
      <ol class="journey__list" role="list">${journey.map(({ label, title, text, future }, i) => `
        <li class="journey__item${future ? ' journey__item--future' : ''}">
          <h3 class="journey__heading"><button class="journey__toggle" type="button" aria-expanded="false" aria-controls="milestone-${i + 1}">
            <span class="journey__label">${esc(label)}</span>
            <span class="journey__title">${esc(title)}</span>
            <span class="journey__icon" aria-hidden="true"></span>
          </button></h3>
          <div class="journey__panel" id="milestone-${i + 1}"><p class="journey__text">${esc(text)}</p></div>
        </li>`).join('')}
      </ol>
    </section>
    <p><a class="text-link" href="/the-show"><span aria-hidden="true">←</span> Back to The Show</a></p>
  </main>`;
  return renderPage({ title: `The Journey · ${SHOW_NAME}`, description: 'From Yorker to The Ananya Subramanian Show and the planned multi-sport expansion.', path: '/the-journey', page: 'the-show', body, styles: ['/assets/journey.css?v=2'], scripts: ['/assets/journey.js?v=1'] });
}

export const onRequestHead = onRequestGet;
