import { categoryPath, editorialCollections, guestRoles } from '../../assets/discovery.js';
import { esc, tileHTML } from '../../assets/episodes.js';
import { searchText } from '../../assets/interview-search.js';
import { ICON, SHOW_NAME, SITE_URL } from '../../assets/site.js';
import { renderPage } from './page.js';

const description = 'Explore every published conversation with athletes, coaches, presenters, creators and the people shaping sport.';

const searchHTML = `
      <div class="interview-search" role="search" data-interview-search hidden>
        <label class="sr-only" for="interview-search">Search interviews</label>
        <div class="interview-search__box">
          <svg class="interview-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>
          <input type="search" id="interview-search" placeholder="Search by guest, episode or profession..." enterkeyhint="search" autocapitalize="none" spellcheck="false">
          <button class="interview-search__clear" type="button" aria-label="Clear search" data-search-clear hidden>${ICON.close}</button>
        </div>
        <p class="interview-search__status" role="status" data-search-status></p>
      </div>`;

// A card with its searchable text and its category links, which appear during a search.
function searchableCard(ep, collections) {
  const categories = collections.filter(({ interviews }) => interviews.includes(ep));
  const { role, summary, aliases = [] } = ep.details;
  const text = searchText([ep.guest, ep.title, role, summary, ep.text, ...aliases, ...guestRoles(ep), ...categories.map(({ title }) => title)]
    .filter(Boolean).join(' '));
  return `<div class="result" data-search-text="${esc(text)}">${tileHTML(ep, { fullTitle: true })}
      ${categories.length ? `<ul class="result__tags" aria-label="Categories for ${esc(ep.guest)}" hidden>${categories.map(({ slug, title }) =>
        `<li><a href="${categoryPath(slug)}">${esc(title)}</a></li>`).join('')}</ul>` : ''}
    </div>`;
}

export function renderInterviewArchive(interviews, { category, industryAvailable } = {}) {
  const heading = category?.slug === 'athletes' ? 'Athlete Interviews' : category?.title || 'All Interviews';
  const path = category ? categoryPath(category.slug) : '/interviews';
  const artwork = category ? interviews[0] : null;
  const searchable = !category && interviews.length > 0;
  const collections = searchable ? editorialCollections(interviews) : [];
  const cards = interviews.map((ep) => (searchable ? searchableCard(ep, collections) : tileHTML(ep, { fullTitle: true }))).join('');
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
    styles: searchable ? ['/assets/interview-search.css?v=1'] : [],
    scripts: searchable ? ['/assets/interview-search.js?v=1'] : [],
    body: `
  <main id="main" class="page interview-archive">
    <div class="interview-archive__heading">
      ${category ? '<a class="text-link interview-archive__back" href="/interviews">← Back to All Interviews</a>' : ''}
      <h1 class="page-title">${esc(heading)}</h1>${searchable ? searchHTML : ''}
    </div>
    ${searchable ? '<p class="interview-search-empty" data-search-empty hidden>Check the spelling, or try part of a guest’s name, a word from an episode title, or a profession such as coach, presenter or founder.</p>' : ''}
    ${interviews.length ? `<div class="tiles tiles--four">${cards}</div>`
      : '<p>No published interviews are available yet.</p>'}
  </main>`,
  });
}
