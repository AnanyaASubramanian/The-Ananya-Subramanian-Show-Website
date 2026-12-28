// /suggest-a-guest: recommendations, topic ideas and questions for announced guests. Both forms use the
// existing inquiry endpoint. Submissions go to Ananya's inbox and nothing is published from here.
import { renderPage } from './_lib/page.js';
import { suggestionKinds } from './_lib/inquiry.js';
import { confirmedGuests } from '../assets/editorial.js';
import { esc } from '../assets/episodes.js';
import { EMAIL, SHOW_NAME } from '../assets/site.js';

const script = '/assets/inquiry.js?v=a661f148';
const person = `<label class="field">Full name<input type="text" name="Full name" maxlength="140" autocomplete="name" required></label>
        <label class="field">Email<input type="email" name="Email" maxlength="140" autocomplete="email" required></label>`;
const select = (name, options) => `<label class="field">${name}<select name="${name}" required><option value="">Select an option</option>${options.map((value) => `<option>${esc(value)}</option>`).join('')}</select></label>`;
const finish = (label) => `<div class="field--wide">
          <div class="sr-only" aria-hidden="true"><label>Leave this field empty<input type="text" name="trap" tabindex="-1" autocomplete="off"></label></div>
          <div class="inquiry-challenge"></div>
          <button class="btn btn--accent" type="submit">${label}</button>
          <p class="inquiry-status" role="status"></p>
          <p class="inquiry-status inquiry-status--error" role="alert"></p>
        </div>`;
const noScript = `<noscript><p>The form needs JavaScript. You can email <a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a> instead.</p></noscript>`;

export function onRequestGet() {
  const guests = confirmedGuests();
  return renderPage({
    title: `Suggest a Guest · ${SHOW_NAME}`, path: '/suggest-a-guest', page: 'suggest',
    description: 'Recommend an athlete or sporting professional, or suggest a topic, for The Ananya Subramanian Show.',
    scripts: [script],
    body: `
  <main id="main" class="page editorial-flow">
    <section class="editorial-banner" aria-labelledby="page-title">
      <p class="eyebrow">Suggest a Guest</p>
      <h1 class="page-title" id="page-title">Whose Story Should We Hear Next?</h1>
      <p class="page-lead">Recommend an athlete, a coach or someone working behind the scenes, or share a topic you would like the show to explore.</p>
    </section>
    <section class="editorial-section editorial-split inquiry" id="suggest" aria-labelledby="suggest-title">
      <div class="editorial-copy">
        <h2 class="h2" id="suggest-title">Share a Suggestion</h2>
        <p>Suggestions go to Ananya's inbox and are never shown on this website. Please share only public information about the person you recommend. The <a href="/privacy">Privacy Policy</a> explains how your details are handled.</p>
        <p>Pitching yourself or someone you represent? Use <a href="/be-a-guest#inquiry">Be a Guest</a>.</p>
      </div>
      <div>${noScript}
      <form class="inquiry-form" data-inquiry="Suggestion" method="post" hidden>
        ${person}
        ${select('I would like to suggest', suggestionKinds)}
        <label class="field">Athlete or sporting professional (optional)<input type="text" name="Athlete or sporting professional" maxlength="140"></label>
        <label class="field">Sport or profession (optional)<input type="text" name="Sport or profession" maxlength="140"></label>
        <label class="field">Public link (optional)<input type="url" name="Public link" maxlength="140" placeholder="https://"></label>
        <label class="field field--wide">What makes this a story worth telling?<textarea name="Suggestion" rows="6" maxlength="1200" required></textarea></label>
        ${finish('Send Suggestion')}
      </form></div>
    </section>
    <section class="editorial-section editorial-split inquiry" id="question" aria-labelledby="question-title">
      <div class="editorial-copy">
        <h2 class="h2" id="question-title">Ask an Upcoming Guest</h2>
        ${guests.length ? '<p>Send a question for a confirmed interview. Ananya reviews every question and may not be able to use them all.</p>'
          : '<p>Questions open here when an upcoming interview is announced. No guests are announced at the moment.</p>'}
      </div>
      ${guests.length ? `<div>${noScript}<form class="inquiry-form" data-inquiry="Question" method="post" hidden>
        ${person}
        ${select('Confirmed guest', guests.map(({ title }) => title))}
        <label class="field field--wide">Question<textarea name="Question" rows="4" maxlength="1200" required></textarea></label>
        ${finish('Send Question')}
      </form></div>` : '<p><a class="btn btn--outline" href="/journeys">Explore Published Stories</a></p>'}
    </section>
  </main>`,
  });
}
export const onRequestHead = onRequestGet;
