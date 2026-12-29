// Shared by the Journeys pages: the masthead, interview cards and data loading.
// The Voices landing page uses the same masthead and collection list.
import { getEpisodes } from './feed.js';
import { messagePage, renderPage } from './page.js';
import { countryName, guestRoles } from '../../assets/discovery.js';
import { esc, episodeUrl, tileHTML } from '../../assets/episodes.js';
import { countryOptions, storyTags } from '../../assets/story-discovery.js';
import { SHOW_NAME, SITE_URL } from '../../assets/site.js';

export const STORY_STYLES = '/assets/story-discovery.css?v=8';
export const STORY_SCRIPT = '/assets/story-discovery-ui.js?v=7';
export const viewPath = (slug) => (slug ? `/journeys/${slug}` : '/journeys');

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const coverOf = (ep) => ep.details.photo || ep.details.cover || ep.image;

// Load the archive, or answer with a friendly page when the feed is unavailable.
export async function withEpisodes(env, path, render) {
  let episodes;
  try { episodes = await getEpisodes(env); } catch {
    return messagePage({ status: 503, path, title: `Journeys · ${SHOW_NAME}`, heading: 'The stories will be back shortly',
      text: 'We couldn’t reach the interview archive just now. Please try again in a moment.' });
  }
  return render(episodes);
}

// Reads query values, keeping only the ones a control on the page can produce.
export const choice = (params, key, options) => (options.includes(params.get(key)) ? params.get(key) : '');
export const textParam = (params, key, max = 120) => (params.get(key) ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export const option = (value, label, current) => `<option value="${esc(value)}"${current === value ? ' selected' : ''}>${esc(label)}</option>`;
export const selectField = (key, label, values, current, name = (value) => value, any = 'All') =>
  `<label class="field">${esc(label)}<select name="${key}">${option('', any, current)}${values.map((value) => option(value, name(value), current)).join('')}</select></label>`;

export const facets = (episodes) => ({
  roles: [...new Set(episodes.flatMap(guestRoles))].sort(),
  sports: [...new Set(episodes.flatMap((ep) => ep.sports ?? []))].sort(),
  countries: countryOptions(episodes),
  guests: [...new Set(episodes.map(({ guest, title }) => (guest === title ? '' : guest)).filter(Boolean))].sort(),
});

export const saveButton = (ep) =>
  `<button class="save-story" type="button" data-save-episode="${esc(ep.interviewSlug)}" aria-pressed="false" hidden><span class="sr-only">${esc(ep.guest)}: </span><span data-save-label>Save to Watchlist</span></button>`;

// The existing interview card with its story. The description is the show's own wording, so it is never
// set as a quote from the guest. Themes and professions stay in data attributes for recommendations.
// `extra` sits above the Save button, which stays at the bottom of the card.
export function storyCard(ep, { theme = '', extra = '' } = {}) {
  const tags = storyTags(ep);
  const text = tags.find(({ slug }) => slug === theme)?.excerpt || tags.find(({ excerpt }) => excerpt)?.excerpt;
  return `<article class="story-card" data-episode="${esc(ep.interviewSlug)}" data-themes="${tags.map(({ slug }) => slug).join(' ')}" data-roles="${esc(guestRoles(ep).join('|'))}">
      ${tileHTML(ep, { fullTitle: true, description: text ? sentenceCase(text) : '' })}
      ${extra}${saveButton(ep)}
    </article>`;
}
export const sentenceCase = (text) => text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());

export const passageLink = (ep, { seconds } = {}) => `${episodeUrl(ep)}${seconds === undefined ? '' : `#t=${seconds}`}`;

const suggestNote = '<p>Know someone whose story belongs here? <a class="text-link" href="/suggest-a-guest">Suggest a Guest</a></p>';
export const industryNote = '<p class="journeys-switch">Looking for someone in particular? <a class="text-link" href="/interviews">Browse Voices</a></p>';

// Collections set like a contents page: a cover, title, description and interview count each.
export const collectionContents = (groups, pathOf) => `<ol class="story-contents">${groups.map(({ slug, title, description, interviews, cover }) => `
        <li><a href="${pathOf(slug)}">
          <img class="art" src="${esc(coverOf(cover))}" alt="${esc(cover.alt)}" width="240" height="240" loading="lazy" decoding="async">
          <span class="story-contents__body">
            <strong>${esc(title)}</strong>
            <span>${esc(description)}</span>
            <small>${plural(interviews.length, 'interview')}</small>
          </span>
        </a></li>`).join('')}</ol>`;

export const closingLinks = (...notes) => `<aside class="journeys-foot" aria-label="More ways to take part">
        ${notes.join('\n        ')}
      </aside>`;

// The dark masthead and the page below it. `foot` is a closingLinks() block.
export const mastheadPage = ({ view, eyebrow, heading, lead, content, foot = '' }) => `
  <main id="main" class="journeys" data-journeys data-view="${esc(view)}">
    <header class="journeys-masthead">
      <div class="journeys-masthead__inner">
        <p class="eyebrow">${esc(eyebrow)}</p>
        <h1 class="page-title">${esc(heading)}</h1>
        <p class="page-lead">${esc(lead)}</p>
      </div>
    </header>
    <div class="page journeys-page">
      <p class="sr-only" role="status" data-journeys-status></p>
      ${content}
      ${foot}
    </div>
  </main>`;

// One layout for every Journeys and For You page. `view` is the slug of a For You page.
export function renderJourneys({ episodes, view = '', path = viewPath(view), title, heading = title, eyebrow = view ? 'For You' : 'Journeys', lead, content,
  description = lead, params, jsonLd = null, noindex = false, image, footer = true, cache }) {
  const filtered = Boolean(params?.size);
  const body = mastheadPage({
    view: view || 'explore', eyebrow, heading, lead, content,
    foot: footer ? closingLinks(suggestNote, industryNote) : '',
  });
  return renderPage({
    title: `${title} · ${SHOW_NAME}`, description, path, body, jsonLd, episodes,
    page: view ? (view === 'for-you' ? view : 'for-you-page') : path === '/journeys' ? 'journeys' : 'journeys-theme',
    styles: [STORY_STYLES], scripts: [STORY_SCRIPT],
    // Searches and filters are personal to one visitor and would only add thin pages to search engines.
    cache: cache ?? (filtered ? 'private, no-store' : undefined), noindex: noindex || filtered,
    ...(image ? { image: coverOf(image), imageAlt: image.details.photoAlt || image.alt, squareImage: true } : {}),
  });
}

export const breadcrumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Journeys', '/journeys'], ...items].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path })),
});
export const itemList = (episodes) => ({
  '@type': 'ItemList', numberOfItems: episodes.length,
  itemListElement: episodes.map((ep, i) => ({ '@type': 'ListItem', position: i + 1, name: ep.title, url: SITE_URL + episodeUrl(ep) })),
});
export { countryName };
