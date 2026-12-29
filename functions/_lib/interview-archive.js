// The Voices landing page, All Interviews and the profession pages. Not a route.
import { categoryPath, editorialCollections, guestRoles } from '../../assets/discovery.js';
import { esc } from '../../assets/episodes.js';
import { categoryCovers } from '../../assets/guest-profiles.js';
import { searchText } from '../../assets/interview-search.js';
import { ICON, SHOW_NAME, SITE_URL } from '../../assets/site.js';
import { interviewFinder } from './interview-finder.js';
import { closingLinks, collectionContents, mastheadPage, STORY_SCRIPT, STORY_STYLES, storyCard } from './journeys.js';
import { getEpisodes } from './feed.js';
import { messagePage, renderPage } from './page.js';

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
  return `<div class="result" data-search-text="${esc(text)}">${storyCard(ep, { extra: categories.length ? `<ul class="result__tags" aria-label="Categories for ${esc(ep.guest)}" hidden>${categories.map(({ slug, title }) =>
        `<li><a href="${categoryPath(slug)}">${esc(title)}</a></li>`).join('')}</ul>
      ` : '' })}
    </div>`;
}

// Loads the archive for a page, or answers with a friendly one when the feed is unavailable.
export const interviewsRoute = (path, render) => async ({ env, request }) => {
  let episodes;
  try {
    episodes = await getEpisodes(env);
  } catch {
    return messagePage({ status: 503, path, title: 'Interviews temporarily unavailable',
      heading: 'The interview archive will be back shortly', text: 'Please try again in a moment.' });
  }
  return render(episodes, new URL(request?.url ?? SITE_URL + path).searchParams);
};

// The professions with published interviews, each with its cover, for the shared collection list.
const professionGroups = (episodes) => editorialCollections(episodes).map((category) => ({
  ...category,
  description: category.homepageDescription,
  cover: category.interviews.find(({ guid }) => guid === categoryCovers[category.slug]) ?? category.interviews[0],
}));

const footNotes = (question) => closingLinks(
  `<p>${question} <a class="text-link" href="/suggest-a-guest">Suggest a Guest</a>.</p>`,
  '<p>Prefer to explore by story? <a class="text-link" href="/journeys">Discover Journeys</a>.</p>',
);

// /interviews: one collection for each profession and the combined filters, in the Journeys layout.
export function renderInterviewCollections(episodes, params) {
  const groups = professionGroups(episodes);
  const { active, html: finder } = interviewFinder({
    episodes, params, path: '/interviews', order: ['role', 'sport', 'country', 'theme', 'guest', 'topic'],
    heading: 'Find a specific interview.', count: ['interview'], button: 'Find Interviews', keepEmpty: true,
  });
  const collections = `<section aria-labelledby="professions-title">
        <div class="section-head"><h2 class="h2 journeys-h2" id="professions-title">${active ? 'Or explore by profession' : 'Explore by profession'}</h2>
          <a class="text-link" href="/interviews/all">View All${episodes.length ? ` ${episodes.length}` : ''} Interviews</a></div>
        ${groups.length ? collectionContents(groups, categoryPath) : '<p class="journeys-empty">No published interviews are available yet.</p>'}
      </section>`;
  return renderPage({
    title: `${active ? 'Find an Interview' : 'Voices'} · ${SHOW_NAME}`,
    description: 'Explore interviews by profession: athletes, coaches, presenters, creators, journalists, founders and the people shaping sport.',
    path: '/interviews',
    page: 'guests',
    episodes,
    styles: [STORY_STYLES],
    scripts: [STORY_SCRIPT],
    // As on Journeys, filtered pages stay out of shared caches and search engines.
    cache: params.size ? 'private, no-store' : undefined,
    noindex: params.size > 0,
    body: mastheadPage({
      view: 'interviews',
      eyebrow: 'Voices',
      heading: 'The People Who Make Sport.',
      lead: 'Different perspectives. Extraordinary journeys. Discover the voices shaping the sporting world.',
      content: active ? finder + collections : collections + finder,
      foot: footNotes('Know someone whose story belongs here?'),
    }),
  });
}

export function renderInterviewArchive(interviews, { category, episodes } = {}) {
  const heading = category?.slug === 'athletes' ? 'Athlete Interviews' : category?.title || 'All Interviews';
  const path = category ? categoryPath(category.slug) : '/interviews/all';
  const artwork = category ? interviews[0] : null;
  const searchable = !category && interviews.length > 0;
  const collections = searchable ? editorialCollections(interviews) : [];
  const cards = interviews.map((ep) => (searchable ? searchableCard(ep, collections) : storyCard(ep))).join('');
  const others = category ? professionGroups(episodes).filter(({ slug }) => slug !== category.slug) : [];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Voices', item: `${SITE_URL}/interviews` },
      { '@type': 'ListItem', position: 2, name: heading, item: SITE_URL + path },
    ],
  };

  return renderPage({
    title: `${heading} · ${SHOW_NAME}`,
    description: category?.description || description,
    path,
    page: 'interview-category',
    episodes,
    image: artwork ? artwork.details.photo || artwork.details.cover || artwork.image : '',
    imageAlt: artwork?.details.photoAlt || artwork?.alt,
    squareImage: Boolean(artwork),
    jsonLd,
    styles: [STORY_STYLES, ...(searchable ? ['/assets/interview-search.css?v=2'] : [])],
    scripts: [STORY_SCRIPT, ...(searchable ? ['/assets/interview-search.js?v=1'] : [])],
    body: `
  <main id="main" class="page interview-archive" data-journeys>
    <p class="sr-only" role="status" data-journeys-status></p>
    <div class="interview-archive__heading">
      <a class="text-link interview-archive__back" href="/interviews">← Back to Voices</a>
      <h1 class="page-title">${esc(heading)}</h1>${searchable ? searchHTML : ''}
    </div>
    ${searchable ? '<p class="interview-search-empty" data-search-empty hidden>Check the spelling, or try part of a guest’s name, a word from an episode title, or a profession such as coach, presenter or founder.</p>' : ''}
    ${interviews.length ? `<div class="tiles tiles--four">${cards}</div>`
      : '<p>No published interviews are available yet.</p>'}
    ${others.length ? `<section class="journeys-section" aria-labelledby="more-voices-title"><h2 class="h2 journeys-h2" id="more-voices-title">More Voices</h2>
      ${collectionContents(others, categoryPath)}</section>` : ''}
    ${category ? footNotes('Know someone we should interview?') : ''}
  </main>`,
  });
}
