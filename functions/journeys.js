import { getEpisodes } from './_lib/feed.js';
import { renderPage, messagePage } from './_lib/page.js';
import { hasSportsIndustryCategory, guestRoles, countryName } from '../assets/discovery.js';
import { storyThemes, storyTags, storyMatches, countryOptions } from '../assets/story-discovery.js';
import { esc, tileHTML } from '../assets/episodes.js';
import { SHOW_NAME } from '../assets/site.js';

const description = 'Discover published interviews through the human experiences behind sport: setbacks, ambitions, leadership and life beyond the game.';
export async function onRequestGet({ request, env }) {
  let episodes;
  try { episodes = await getEpisodes(env); } catch {
    return messagePage({ status: 503, path: '/journeys', title: 'Journeys temporarily unavailable', heading: 'The stories will be back shortly', text: 'Please try again in a moment.' });
  }
  const params = new URL(request?.url ?? 'https://theananyashow.com/journeys').searchParams;
  const roles = [...new Set(episodes.flatMap(guestRoles))].sort();
  const sports = [...new Set(episodes.flatMap(ep => ep.sports ?? []))].sort();
  const countries = countryOptions(episodes);
  const valid = (key, options) => options.includes(params.get(key)) ? params.get(key) : '';
  const view = valid('view', ['vault', 'world', 'watchlist']) || 'stories';
  const filter = { theme: valid('theme', storyThemes.map(t => t.slug)), role: valid('role', roles), sport: valid('sport', sports), country: valid('country', countries), q: (params.get('q') ?? '').trim().slice(0, 120) };
  const filtered = episodes.filter(ep => storyMatches(ep, filter));
  const option = (value, label, current) => `<option value="${esc(value)}"${current === value ? ' selected' : ''}>${esc(label)}</option>`;
  const select = (key, label, values, name = x => x) => `<label class="field">${label}<select name="${key}">${option('', 'All', filter[key])}${values.map(v => option(v, name(v), filter[key])).join('')}</select></label>`;
  const link = (target, label) => `<a class="btn ${view === target ? 'btn--accent' : 'btn--outline'}" href="/journeys${target === 'stories' ? '' : '?view=' + target}"${view === target ? ' aria-current="page"' : ''}>${label}</a>`;
  const title = view === 'vault' ? 'The Story Vault' : view === 'world' ? 'The Sporting World' : view === 'watchlist' ? 'My Watchlist' : 'Every Journey Tells a Story.';
  const body = `<main id="main" class="page journeys-page" data-journeys data-view="${view}">
    <section class="editorial-banner"><p class="eyebrow">Journeys</p><h1 class="page-title">${title}</h1><p class="page-lead">${view === 'vault' ? 'Search published interview titles, show notes and documented topics.' : view === 'world' ? 'Discover interviews through verified country associations and sporting representation.' : view === 'watchlist' ? 'Interviews saved on this device.' : 'Explore the experiences, ambitions and defining moments behind sporting careers.'}</p></section>
    <nav class="cta-row" aria-label="Journey discovery">${link('stories','Explore Stories')}${link('vault','Story Vault')}${link('world','Sporting World')}${link('watchlist','My Watchlist')}</nav>
    ${view === 'stories' ? `<section aria-labelledby="themes-title"><h2 class="h2" id="themes-title">What story would you like to discover?</h2><div class="journey-themes">${storyThemes.map(t => {const count=episodes.filter(ep=>storyTags(ep).some(x=>x.slug===t.slug)).length;return count ? `<a class="journey-theme" href="/journeys?theme=${t.slug}"${filter.theme===t.slug?' aria-current="true"':''}><strong>${esc(t.title)}</strong><span>${esc(t.description)}</span><small>${count} ${count===1?'interview':'interviews'}</small></a>` : ''}).join('')}</div></section>` : ''}
    ${view !== 'watchlist' ? `<form class="journey-filter" method="get" action="/journeys"><input type="hidden" name="view" value="${view}"><label class="field journey-query">Search stories or guests<input type="search" maxlength="120" name="q" value="${esc(filter.q)}" placeholder="Try leadership or a guest’s name"></label>
      ${select('theme','Story theme',storyThemes.map(t=>t.slug),s=>storyThemes.find(t=>t.slug===s).title)}
      ${select('role','Guest profession',roles)}${select('sport','Sport',sports)}${select('country','Country association',countries,countryName)}
      <div class="cta-row"><button class="btn btn--accent" type="submit">Find Interviews</button><a class="text-link" href="/journeys${view==='stories'?'':'?view='+view}">Clear filters</a></div></form>` : ''}
    ${view === 'world' ? '<p>Country associations may refer to sporting representation, upbringing, birthplace or professional experience, as documented in the guest profile.</p>' : ''}
    ${view !== 'watchlist' ? `<section class="journey-preference" data-preferences hidden><div><h2 class="h2">Make it yours</h2><p>Save this discovery preference for your next visit, or explore a different story.</p></div><div class="cta-row"><button type="button" class="btn btn--outline" data-save-preference>Save preferences</button><a class="btn btn--outline" data-for-you hidden href="/journeys">For You</a><button class="btn btn--outline" type="button" data-clear-preference hidden>Clear saved preferences</button><button class="btn btn--accent" type="button" data-surprise>Surprise Me</button></div><p data-preference-status role="status"></p></section>` : ''}
    <section aria-labelledby="journey-results-title"><div class="section-head"><h2 class="h2" id="journey-results-title">${view === 'watchlist' ? 'Saved interviews' : 'Explore Interviews'}</h2><p data-result-count>${view === 'watchlist' ? '' : filtered.length + ' ' + (filtered.length === 1 ? 'interview' : 'interviews')}</p></div>
      <p data-watchlist-empty hidden>Your watchlist is empty. Save interviews as you explore stories.</p>
      <div class="tiles tiles--four" data-journey-results>${(view === 'watchlist' ? episodes : filtered).map(ep=>`<article class="journey-result" data-episode="${esc(ep.interviewSlug)}"${view==='watchlist'?' hidden':''}>${tileHTML(ep,{fullTitle:true})}<div class="journey-result__tags">${storyTags(ep).map(t=>`<a href="/journeys?theme=${t.slug}">${esc(t.title)}</a>`).join('')}</div><button class="btn btn--outline btn--sm" type="button" data-save-episode hidden aria-pressed="false">Save interview</button></article>`).join('')}</div>
      ${view !== 'watchlist' && !filtered.length ? '<p>No matching interviews yet. Try a different theme or clear a filter.</p>' : ''}
      ${view === 'watchlist' ? '<noscript><p>Enable JavaScript to use your locally saved watchlist.</p></noscript>' : ''}
    </section>
    <p><a class="text-link" href="/interviews">Prefer to browse by guest profession? Explore Interviews</a></p>
  </main>`;
  return renderPage({ title: title + ' · ' + SHOW_NAME, description, path: '/journeys', page: 'journeys', body, industryAvailable: hasSportsIndustryCategory(episodes), styles: ['/assets/story-discovery.css'], scripts: ['/assets/story-discovery-ui.js'], cache: params.size ? 'private, no-store' : undefined, noindex: Boolean(params.size) });
}
export const onRequestHead = onRequestGet;
