import { studio, studioIsPublic } from '../assets/editorial.js';
import { esc, videoEmbed } from '../assets/episodes.js';
import { SHOW_NAME } from '../assets/site.js';
import { renderPage } from './_lib/page.js';

export function onRequestGet() {
  const video = studioIsPublic && studio.videoUrl && videoEmbed(studio.videoUrl, 'Behind the scenes of the virtual studio');
  return renderPage({
    title: `The Studio · ${SHOW_NAME}`,
    description: 'Inside the virtual recording setup for The Ananya Subramanian Show.',
    path: '/the-studio',
    page: 'studio',
    noindex: !studioIsPublic,
    body: `
  <main class="page editorial-flow" id="main">
    <section class="editorial-banner" aria-labelledby="studio-title">
      <p class="eyebrow">The Studio</p>
      <h1 class="page-title" id="studio-title">Where the Conversations Come to Life.</h1>
      <p class="page-lead">The show records virtually, so guests can join the conversation from wherever they are.</p>
    </section>
    <section class="editorial-section editorial-split" aria-labelledby="setup-title">
      <h2 class="h2" id="setup-title">Virtual Recording</h2>
      <div class="editorial-copy">
        ${studioIsPublic ? `<img src="${esc(studio.photo)}" alt="${esc(studio.photoAlt)}" loading="lazy" decoding="async">` : ''}
        <p>${esc((studioIsPublic && studio.setup) || 'Interviews are recorded remotely over Zoom. Guests typically set aside about 40 minutes and join from a quiet space with headphones and a stable connection.')}</p>
        ${video || ''}
        <a class="btn btn--outline" href="/work-with-me#inquiry">Explore Studio Partnerships</a>
      </div>
    </section>
    ${studioIsPublic && studio.equipment?.length ? `<section class="editorial-section editorial-split"><h2 class="h2">Equipment</h2>
      <ul class="guest-steps">${studio.equipment.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></section>` : ''}
    ${studioIsPublic && studio.workflow?.length ? `<section class="editorial-section editorial-split"><h2 class="h2">Recording Workflow</h2>
      <ol class="guest-steps">${studio.workflow.map((item) => `<li>${esc(item)}</li>`).join('')}</ol></section>` : ''}
    ${studioIsPublic && studio.philosophy ? `<section class="editorial-section editorial-split"><h2 class="h2">Production Philosophy</h2>
      <p>${esc(studio.philosophy)}</p></section>` : ''}
  </main>`,
  });
}

export const onRequestHead = onRequestGet;
