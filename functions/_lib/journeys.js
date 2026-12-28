// Shared by the Journeys pages: the masthead with its tabs, interview cards and data loading.
import { getEpisodes } from './feed.js';
import { messagePage, renderPage } from './page.js';
import { countryName, guestRoles, hasSportsIndustryCategory } from '../../assets/discovery.js';
import { esc, episodeUrl, tileHTML } from '../../assets/episodes.js';
import { countryOptions, storyTags, themePath } from '../../assets/story-discovery.js';
import { SHOW_NAME, SITE_URL } from '../../assets/site.js';

export const views = [
  { slug: '', label: 'Explore Stories' },
  { slug: 'for-you', label: 'For You' },
  { slug: 'story-vault', label: 'The Story Vault' },
  { slug: 'ask', label: 'Ask the Show' },
  { slug: 'sporting-world', label: 'The Sporting World' },
  { slug: 'career-pathways', label: 'Career Pathways' },
  { slug: 'watchlist', label: 'My Watchlist' },
];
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

export const themeLinks = (ep, { skip = '' } = {}) => {
  const tags = storyTags(ep).filter(({ slug }) => slug !== skip);
  return tags.length ? `<ul class="story-card__themes" aria-label="Stories in the interview with ${esc(ep.guest)}">${tags.map(({ slug, title }) =>
    `<li><a href="${themePath(slug)}">${esc(title)}</a></li>`).join('')}</ul>` : '';
};

// The existing interview card with its story context. The excerpt is the show's own wording, so it is
// labelled as show notes and never presented as something the guest said.
export function storyCard(ep, { theme = '', excerpt = '' } = {}) {
  const text = excerpt || (theme && storyTags(ep).find(({ slug }) => slug === theme)?.excerpt);
  return `<article class="story-card" data-episode="${esc(ep.interviewSlug)}" data-themes="${storyTags(ep).map(({ slug }) => slug).join(' ')}" data-roles="${esc(guestRoles(ep).join('|'))}">
      ${tileHTML(ep, { fullTitle: true })}
      ${text ? `<p class="story-card__why"><span>From the show notes</span>${esc(sentenceCase(text))}</p>` : ''}
      ${themeLinks(ep, { skip: theme })}
      ${saveButton(ep)}
    </article>`;
}
export const sentenceCase = (text) => text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());

export const passageLink = (ep, { seconds } = {}) => `${episodeUrl(ep)}${seconds === undefined ? '' : `#t=${seconds}`}`;

export const industryNote = '<p class="journeys-switch">Looking for someone in particular? <a class="text-link" href="/interviews">Browse interviews by profession</a></p>';

// One layout for every Journeys page. `view` is the slug of the current tab.
export function renderJourneys({ episodes, view = '', path = viewPath(view), title, heading = title, eyebrow = 'Journeys', lead, content,
  description = lead, params, jsonLd = null, noindex = false, image, footer = true, cache }) {
  const tabs = views.map(({ slug, label }) => `<li><a href="${viewPath(slug)}"${slug === view ? ` aria-current="${path === viewPath(slug) ? 'page' : 'true'}"` : ''}>${label}</a></li>`).join('');
  const filtered = Boolean(params?.size);
  const body = `
  <main id="main" class="journeys" data-journeys data-view="${esc(view || 'explore')}">
    <header class="journeys-masthead">
      <div class="journeys-masthead__inner">
        <p class="eyebrow">${esc(eyebrow)}</p>
        <h1 class="page-title">${esc(heading)}</h1>
        <p class="page-lead">${esc(lead)}</p>
      </div>
      <nav class="journeys-tabs" aria-label="Journeys"><ul>${tabs}</ul></nav>
    </header>
    <div class="page journeys-page">
      <p class="sr-only" role="status" data-journeys-status></p>
      ${content}
      ${footer ? `<aside class="journeys-foot" aria-label="More ways to take part">
        <p>Know someone whose story belongs here? <a class="text-link" href="/suggest-a-guest">Suggest a Guest</a></p>
        ${industryNote}
      </aside>` : ''}
    </div>
  </main>`;
  return renderPage({
    title: `${title} · ${SHOW_NAME}`, description, path, page: 'journeys', body, jsonLd,
    industryAvailable: hasSportsIndustryCategory(episodes),
    styles: ['/assets/story-discovery.css?v=2'], scripts: ['/assets/story-discovery-ui.js?v=2'],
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
