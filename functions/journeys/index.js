// /journeys: the story collections, and every interview through combined filters.
import { breadcrumbs, choice, countryName, coverOf, facets, plural, renderJourneys, selectField, storyCard, textParam, withEpisodes } from '../_lib/journeys.js';
import { esc } from '../../assets/episodes.js';
import { storyMatches, storyTags, storyThemes, themeFor, themePath } from '../../assets/story-discovery.js';
import { themeCovers } from '../../assets/story-profiles.js';

export function themeGroups(episodes) {
  return storyThemes.map((theme) => {
    const interviews = episodes.filter((ep) => storyTags(ep).some(({ slug }) => slug === theme.slug));
    return { ...theme, interviews, cover: interviews.find(({ guid }) => guid === themeCovers[theme.slug]) ?? interviews[0] };
  }).filter(({ interviews }) => interviews.length);
}

export const themeContents = (groups) => `<ol class="story-contents">${groups.map(({ slug, title, description, interviews, cover }) => `
        <li><a href="${themePath(slug)}">
          <img class="art" src="${esc(coverOf(cover))}" alt="${esc(cover.alt)}" width="240" height="240" loading="lazy" decoding="async">
          <span class="story-contents__body">
            <strong>${esc(title)}</strong>
            <span>${esc(description)}</span>
            <small>${plural(interviews.length, 'interview')}</small>
          </span>
        </a></li>`).join('')}</ol>`;

export function onRequestGet({ request, env }) {
  return withEpisodes(env, '/journeys', (episodes) => {
    const params = new URL(request?.url ?? 'https://theananyashow.com/journeys').searchParams;
    const { roles, sports, countries, guests } = facets(episodes);
    const filter = {
      theme: choice(params, 'theme', storyThemes.map(({ slug }) => slug)), role: choice(params, 'role', roles), sport: choice(params, 'sport', sports),
      country: choice(params, 'country', countries), guest: textParam(params, 'guest', 60), topic: textParam(params, 'topic'),
    };
    const active = Object.entries(filter).filter(([, value]) => value);
    const names = { theme: (slug) => themeFor(slug).title, country: countryName };
    const labels = { guest: 'Guest', topic: 'Topic' };
    const results = active.length ? episodes.filter((ep) => storyMatches(ep, filter)) : [];
    const without = (key) => {
      const rest = new URLSearchParams(active.filter(([name]) => name !== key));
      return `/journeys${rest.size ? `?${rest}#results` : ''}`;
    };

    const form = `<form class="story-filter" method="get" action="/journeys#results" aria-label="Filter interviews">
        ${selectField('theme', 'Story theme', storyThemes.map(({ slug }) => slug), filter.theme, names.theme)}
        ${selectField('role', 'Guest profession', roles, filter.role)}
        ${selectField('sport', 'Sport', sports, filter.sport)}
        ${selectField('country', 'Country', countries, filter.country, countryName)}
        <label class="field">Guest name<input type="search" name="guest" list="guest-names" maxlength="60" value="${esc(filter.guest)}" autocomplete="off"></label>
        <label class="field">Interview topic<input type="search" name="topic" maxlength="120" value="${esc(filter.topic)}" placeholder="Captaincy, recovery…"></label>
        <datalist id="guest-names">${guests.map((name) => `<option value="${esc(name)}"></option>`).join('')}</datalist>
        <div class="cta-row story-filter__actions"><button class="btn btn--accent" type="submit">Find Stories</button>${active.length ? '<a class="text-link" href="/journeys">Clear all filters</a>' : ''}</div>
      </form>`;

    const collections = `<section aria-labelledby="themes-title">
        <h2 class="h2 journeys-h2" id="themes-title">Choose a story, not a name.</h2>
        ${themeContents(themeGroups(episodes))}
      </section>`;
    const finder = `<section class="journeys-section" id="results" aria-labelledby="results-title">
        <div class="section-head"><h2 class="h2 journeys-h2" id="results-title">${active.length ? plural(results.length, 'story', 'stories') : 'Find a specific story'}</h2>
          ${active.length ? '' : '<a class="text-link" href="/journeys/surprise" rel="nofollow">Surprise Me</a>'}</div>
        ${active.length ? `<ul class="active-filters" aria-label="Active filters">${active.map(([key, value]) => {
          const label = `${labels[key] ? `${labels[key]}: ` : ''}${names[key]?.(value) ?? value}`;
          return `<li><a href="${esc(without(key))}" aria-label="Remove filter ${esc(label)}">${esc(label)} <span aria-hidden="true">×</span></a></li>`;
        }).join('')}</ul>` : '<p class="journeys-note">Combine any of these. Leave the rest open.</p>'}
        ${form}
        ${active.length ? (results.length ? `<div class="tiles tiles--four story-results">${results.map((ep) => storyCard(ep, { theme: filter.theme })).join('')}</div>`
          : `<p class="journeys-empty">No published interview matches all of these yet. Remove a filter above, or <a class="text-link" href="/journeys/story-vault">search The Story Vault</a>.</p>`) : ''}
      </section>`;

    return renderJourneys({
      episodes, view: '', title: active.length ? 'Find a Story' : 'Journeys', heading: 'Every Journey Tells a Story.',
      lead: 'Setbacks, ambitions, reinventions and quiet work. Discover the human experiences that shape the people of sport.',
      description: 'Explore published interviews by story: overcoming setbacks, chasing a dream, breaking barriers, career transitions and more.',
      content: active.length ? finder + collections.replace('Choose a story, not a name.', 'Or choose a collection') : collections + finder,
      params, jsonLd: { '@context': 'https://schema.org', ...breadcrumbs() },
    });
  });
}
export const onRequestHead = onRequestGet;
