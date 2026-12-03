import { categoryPath } from '../../assets/discovery.js';
import { esc, tileHTML } from '../../assets/episodes.js';
import { SHOW_NAME, SITE_URL } from '../../assets/site.js';
import { renderPage } from './page.js';

const description = 'Explore every published conversation with athletes, coaches, presenters, creators and the people shaping sport.';

export function renderInterviewArchive(interviews, { category, industryAvailable } = {}) {
  const heading = category?.slug === 'athletes' ? 'Athlete Interviews' : category?.title || 'All Interviews';
  const path = category ? categoryPath(category.slug) : '/interviews';
  const artwork = category ? interviews[0] : null;
  const jsonLd = category ? {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Interviews', item: `${SITE_URL}/interviews` },
      { '@type': 'ListItem', position: 2, name: heading, item: SITE_URL + path },
    ],
  } : null;

  return renderPage({
    title: `${heading} · ${SHOW_NAME}`,
    description: category?.description || description,
    path,
    page: category ? 'interview-category' : 'guests',
    industryAvailable,
    image: artwork ? artwork.details.photo || artwork.details.cover || artwork.image : '',
    imageAlt: artwork?.details.photoAlt || artwork?.alt,
    squareImage: Boolean(artwork),
    jsonLd,
    body: `
  <main id="main" class="page interview-archive">
    <div class="interview-archive__heading">
      ${category ? '<a class="text-link interview-archive__back" href="/interviews">← Back to All Interviews</a>' : ''}
      <h1 class="page-title">${esc(heading)}</h1>
    </div>
    ${interviews.length ? `<div class="tiles tiles--four">${interviews.map((ep) => tileHTML(ep, { fullTitle: true })).join('')}</div>`
      : '<p>No published interviews are available yet.</p>'}
  </main>`,
  });
}
