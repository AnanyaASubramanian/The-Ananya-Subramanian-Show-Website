// The combined filters on /journeys and /interviews. Both pages share the fields, matching and results
// here, and differ only in wording, field order and address.
import { choice, countryName, facets, plural, selectField, storyCard, textParam } from './journeys.js';
import { esc } from '../../assets/episodes.js';
import { storyMatches, storyThemes, themeFor } from '../../assets/story-discovery.js';

const themeSlugs = storyThemes.map(({ slug }) => slug);
const themeTitle = (slug) => themeFor(slug).title;

// `order` lists the filters as they appear in the form. `keepEmpty` leaves unused filters in the links
// that remove one, as the form itself does (see the old directory links in _middleware.js).
export function interviewFinder({ episodes, params, path, order, heading, count, button, keepEmpty = false }) {
  const { roles, sports, countries, guests } = facets(episodes);
  const fields = {
    theme: { value: choice(params, 'theme', themeSlugs), name: themeTitle, html: (value) => selectField('theme', 'Story theme', themeSlugs, value, themeTitle) },
    role: { value: choice(params, 'role', roles), html: (value) => selectField('role', 'Guest profession', roles, value) },
    sport: { value: choice(params, 'sport', sports), html: (value) => selectField('sport', 'Sport', sports, value) },
    country: { value: choice(params, 'country', countries), name: countryName, html: (value) => selectField('country', 'Country', countries, value, countryName) },
    guest: { value: textParam(params, 'guest', 60), name: (value) => `Guest: ${value}`,
      html: (value) => `<label class="field">Guest name<input type="search" name="guest" list="guest-names" maxlength="60" value="${esc(value)}" autocomplete="off"></label>` },
    topic: { value: textParam(params, 'topic'), name: (value) => `Topic: ${value}`,
      html: (value) => `<label class="field">Interview topic<input type="search" name="topic" maxlength="120" value="${esc(value)}" placeholder="Captaincy, recovery…"></label>` },
  };
  const filter = Object.fromEntries(order.map((key) => [key, fields[key].value]));
  const active = order.filter((key) => filter[key]);
  const results = active.length ? episodes.filter((ep) => storyMatches(ep, filter)) : [];
  const without = (key) => {
    if (active.length === 1) return path;
    const rest = keepEmpty ? order.map((name) => [name, name === key ? '' : filter[name]])
      : active.filter((name) => name !== key).map((name) => [name, filter[name]]);
    return `${path}?${new URLSearchParams(rest)}#results`;
  };

  const html = `<section class="journeys-section" id="results" aria-labelledby="results-title">
        <div class="section-head"><h2 class="h2 journeys-h2" id="results-title">${active.length ? plural(results.length, ...count) : esc(heading)}</h2>
          ${active.length ? '' : '<a class="text-link" href="/journeys/surprise" rel="nofollow">Surprise Me</a>'}</div>
        ${active.length ? `<ul class="active-filters" aria-label="Active filters">${active.map((key) => {
          const label = fields[key].name?.(filter[key]) ?? filter[key];
          return `<li><a href="${esc(without(key))}" aria-label="Remove filter ${esc(label)}">${esc(label)} <span aria-hidden="true">×</span></a></li>`;
        }).join('')}</ul>` : '<p class="journeys-note">Combine any of these. Leave the rest open.</p>'}
        <form class="story-filter" method="get" action="${path}#results" aria-label="Filter interviews">
        ${order.map((key) => fields[key].html(filter[key])).join('\n        ')}
        <datalist id="guest-names">${guests.map((name) => `<option value="${esc(name)}"></option>`).join('')}</datalist>
        <div class="cta-row story-filter__actions"><button class="btn btn--accent" type="submit">${esc(button)}</button>${active.length ? `<a class="text-link" href="${path}">Clear all filters</a>` : ''}</div>
      </form>
        ${active.length ? (results.length ? `<div class="tiles tiles--four story-results">${results.map((ep) => storyCard(ep, { theme: filter.theme })).join('')}</div>`
          : '<p class="journeys-empty">No published interview matches all of these yet. Remove a filter above, or <a class="text-link" href="/journeys/ask">Ask the Show</a>.</p>') : ''}
      </section>`;
  return { active: active.length > 0, html };
}
