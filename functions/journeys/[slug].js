// The For You pages, /journeys/<page>, and /journeys/<story-theme>.
import { askEnabled } from '../_lib/ask.js';
import { breadcrumbs, choice, countryName, facets, itemList, passageLink, plural, renderJourneys, saveButton, selectField, sentenceCase, storyCard, textParam, themeLinks, withEpisodes } from '../_lib/journeys.js';
import { messagePage } from '../_lib/page.js';
import { matcher, passageKinds, searchStories } from '../_lib/story-search.js';
import { countryPoints, countryShapes, mapViewBox, otherLand } from '../_lib/world-map.js';
import { themeContents, themeGroups } from './index.js';
import { guestRoles, interviewCategories } from '../../assets/discovery.js';
import { esc, episodeUrl, formatDate, join } from '../../assets/episodes.js';
import { forYouPages, SHOW_NAME } from '../../assets/site.js';
import { careerPathways, countryGroup, countryGroups, pathwayInterviews, storyOfTheDay, storyProfile, storyTags, storyThemes, themeFor, themePath } from '../../assets/story-discovery.js';

const questions = [
  'How do athletes overcome rejection?',
  'What does it take to become a professional athlete?',
  'How do athletes handle pressure?',
  'What happens behind the scenes of international sport?',
];
const time = (at) => {
  const [h, m, s] = [Math.floor(at / 3600), Math.floor((at % 3600) / 60), at % 60];
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s).padStart(2, '0')}`;
};
const mark = (text, matches) => text.split(/([\p{L}\p{N}'’-]+)/u).map((part, i) => (i % 2 && matches(part) ? `<mark>${esc(part)}</mark>` : esc(part))).join('');

/* ---------- one story theme ---------- */
function themePage(slug, episodes) {
  const groups = themeGroups(episodes);
  const theme = groups.find((group) => group.slug === slug);
  if (!theme) return messagePage({ status: 404, path: themePath(slug), title: `Story not found · ${SHOW_NAME}`, heading: 'No interviews here yet',
    text: 'This collection opens when the first interview in it is published.' });
  return renderJourneys({
    episodes, view: '', path: themePath(slug), title: theme.title, eyebrow: 'Journeys · Story collection', lead: theme.description,
    description: `${theme.description} ${plural(theme.interviews.length, 'interview')} from ${SHOW_NAME}.`, image: theme.cover,
    content: `<section aria-labelledby="collection-title">
        <div class="section-head"><h2 class="h2 journeys-h2" id="collection-title">${plural(theme.interviews.length, 'interview')}</h2>
          <a class="text-link" href="/journeys?theme=${slug}#results">Filter this collection</a></div>
        <div class="tiles tiles--four story-results">${theme.interviews.map((ep) => storyCard(ep, { theme: slug })).join('')}</div>
      </section>
      <section class="journeys-section" aria-labelledby="more-stories-title"><h2 class="h2 journeys-h2" id="more-stories-title">More stories</h2>
        ${themeContents(groups.filter((group) => group !== theme))}</section>`,
    jsonLd: { '@context': 'https://schema.org', '@graph': [breadcrumbs([theme.title, themePath(slug)]), { '@type': 'CollectionPage', name: theme.title, description: theme.description, mainEntity: itemList(theme.interviews) }] },
  });
}

/* ---------- For You ---------- */
// The cards sit in a <template>, so the browser loads no images until it picks some.
const cardTemplate = (episodes) => `<template data-story-cards>${episodes.map((ep) => storyCard(ep)).join('')}</template>`;
const needsScript = '<noscript><p class="journeys-empty">This page keeps your choices on your own device, which needs JavaScript. You can still <a href="/journeys">explore every story collection</a>.</p></noscript>';

function forYou(episodes) {
  const today = storyOfTheDay(episodes);
  const themes = themeGroups(episodes);
  const roles = interviewCategories.filter((category) => episodes.some((ep) => guestRoles(ep).some((role) => category.roles.includes(role))));
  const chip = (type, value, label) => `<label class="interest"><input type="checkbox" name="${type}" value="${esc(value)}"><span>${esc(label)}</span></label>`;
  return renderJourneys({
    episodes, view: 'for-you', title: 'For You', heading: 'What story would you like to discover today?',
    lead: 'Choose as many as you like. Your choices stay on this device, with no account needed.',
    description: 'Choose the stories that interest you and get personal interview recommendations, a story of the day and a surprise.',
    content: `${needsScript}
      <form class="interests" data-interests hidden>
        <fieldset><legend>Stories</legend><div>${themes.map(({ slug, title }) => chip('theme', slug, title)).join('')}</div></fieldset>
        <fieldset><legend>People</legend><div>${roles.map(({ title, roles: list }) => chip('role', list.join('|'), title)).join('')}</div></fieldset>
        <div class="cta-row"><button class="btn btn--accent" type="submit">Show My Stories</button><button class="text-link text-link--button" type="button" data-clear-interests hidden>Clear my choices</button></div>
      </form>
      <section class="journeys-section" data-recommendations aria-labelledby="picks-title" tabindex="-1" hidden>
        <h2 class="h2 journeys-h2" id="picks-title">Recommended for you</h2><div class="tiles tiles--four" data-cards></div></section>
      ${today ? `<section class="journeys-section story-today" aria-labelledby="today-title">
        <div class="section-head"><h2 class="h2 journeys-h2" id="today-title">Story of the Day</h2><a class="btn btn--outline" href="/journeys/surprise" rel="nofollow">Surprise Me</a></div>
        ${feature(today)}</section>` : ''}
      <section class="journeys-section" data-recent aria-labelledby="recent-title" hidden>
        <div class="section-head"><h2 class="h2 journeys-h2" id="recent-title">Recently viewed</h2><button class="text-link text-link--button" type="button" data-clear-recent>Clear history</button></div>
        <div class="tiles tiles--four" data-cards></div></section>
      ${cardTemplate(episodes)}`,
  });
}

function feature(ep) {
  const { cover, photo, photoAlt, summary } = ep.details;
  const [tag] = storyTags(ep);
  return `<article class="story-feature">
      <a class="story-feature__image" href="${esc(episodeUrl(ep))}" tabindex="-1" aria-hidden="true"><img class="${photo ? '' : 'art'}" src="${esc(photo || cover || ep.image)}" alt="${esc(photoAlt || ep.alt)}" width="600" height="600" loading="lazy" decoding="async"></a>
      <div class="story-feature__body">
        <p class="tile__meta">${esc(join(ep.guest, formatDate(ep.date), ep.minutes ? `${ep.minutes} min` : ''))}</p>
        <h3><a href="${esc(episodeUrl(ep))}">${esc(ep.title)}</a></h3>
        <p>${esc(summary || sentenceCase(tag?.excerpt ?? '') || ep.quote)}</p>
        ${themeLinks(ep)}
        <div class="cta-row"><a class="btn btn--accent" href="${esc(episodeUrl(ep))}">Explore Interview</a>${saveButton(ep)}</div>
      </div>
    </article>`;
}

/* ---------- The Story Vault and Ask the Show ---------- */
const resultHTML = ({ ep, passages }, matches) => `<li class="vault-result">
      <a class="vault-result__image" href="${esc(episodeUrl(ep))}" tabindex="-1" aria-hidden="true"><img class="art" src="${esc(ep.details.photo || ep.details.cover || ep.image)}" alt="" width="160" height="160" loading="lazy" decoding="async"></a>
      <div>
        <h3><a href="${esc(episodeUrl(ep))}">${esc(ep.guest)}</a></h3>
        <p class="vault-result__title">${esc(ep.title)}</p>
        <ul class="passages">${passages.map(({ kind, text, seconds }) => `<li><span class="passages__kind">${esc(passageKinds[kind])}</span>
          <span>${mark(text, matches)}${seconds === undefined ? '' : ` <a href="${esc(passageLink(ep, { seconds }))}">Play from ${time(seconds)}</a>`}</span></li>`).join('')}</ul>
        ${saveButton(ep)}
      </div>
    </li>`;
const resultList = (results, query) => {
  const matches = matcher(query);
  return `<ol class="vault-results">${results.map((result) => resultHTML(result, matches)).join('')}</ol>`;
};
const searchForm = (action, { label, value, button, extra = '', max = 200 }) => `<form class="vault-search" method="get" action="${action}" role="search">
        <label for="story-query">${esc(label)}</label>
        <div><input type="search" id="story-query" name="q" maxlength="${max}" value="${esc(value)}" enterkeyhint="search" required><button class="btn btn--accent" type="submit">${esc(button)}</button></div>${extra}
      </form>`;
const questionLinks = (path) => `<ul class="question-list">${questions.map((q) => `<li><a href="${path}?${new URLSearchParams({ q })}">${esc(q)}</a></li>`).join('')}</ul>`;
const nothingFound = (query) => `<div class="journeys-empty"><p>The published archive has nothing on “${esc(query)}” yet.</p>
        <p>Try a single word such as captaincy, injury or coaching, or <a class="text-link" href="/suggest-a-guest">suggest a guest</a> who could speak about it.</p></div>`;
const hasGuestWords = (episodes) => episodes.some(({ details }) => details.transcript?.length || details.quotes?.length);
const sourceNote = (episodes) => (hasGuestWords(episodes)
  ? 'Transcript and quote results are the guest’s own words. Show notes, topics and milestones are the show’s description of the interview.'
  : 'Results come from published titles, show notes, discussion topics and documented milestones. They describe the interview and are not direct quotes from the guest.');

function storyVault(episodes, params) {
  const q = textParam(params, 'q', 200);
  const theme = choice(params, 'theme', storyThemes.map(({ slug }) => slug));
  const results = q ? searchStories(episodes, q, { theme }) : [];
  const insights = themeGroups(episodes).map((group) => ({ ...group, rows: group.interviews.flatMap((ep) => {
    const excerpt = storyTags(ep).find(({ slug }) => slug === group.slug).excerpt;
    return excerpt ? [{ ep, excerpt }] : [];
  }).slice(0, 3) })).filter(({ rows }) => rows.length);
  return renderJourneys({
    episodes, view: 'story-vault', title: 'The Story Vault', params,
    lead: 'Search the insights, topics and documented moments inside every published interview.',
    content: `${searchForm('/journeys/story-vault', { label: 'Search by theme, experience or question', value: q, button: 'Search the Vault',
      extra: `<div class="vault-search__scope">${selectField('theme', 'Within', storyThemes.map(({ slug }) => slug), theme, (slug) => themeFor(slug).title, 'Every story')}</div>` })}
      ${q ? `<section aria-labelledby="vault-title"><h2 class="h2 journeys-h2" id="vault-title">${results.length ? `${plural(results.length, 'interview')} on “${esc(q)}”` : 'No matches yet'}</h2>
        ${results.length ? `<p class="journeys-note">${sourceNote(episodes)}</p>${resultList(results, q)}` : nothingFound(q)}</section>`
        : `<section aria-labelledby="questions-title"><h2 class="h2 journeys-h2" id="questions-title">Start with a question</h2>${questionLinks('/journeys/story-vault')}</section>
      <section class="journeys-section" aria-labelledby="insights-title"><h2 class="h2 journeys-h2" id="insights-title">Inside the archive</h2>
        <p class="journeys-note">${sourceNote(episodes)}</p>
        <div class="insights">${insights.map(({ slug, title, rows, interviews }) => `<section aria-labelledby="insight-${slug}"><h3 id="insight-${slug}">${esc(title)}</h3>
          <ul>${rows.map(({ ep, excerpt }) => `<li><a href="${esc(episodeUrl(ep))}">${esc(ep.guest)}</a><span>${esc(sentenceCase(excerpt))}</span></li>`).join('')}</ul>
          ${interviews.length > rows.length ? `<a class="text-link" href="${themePath(slug)}">All ${interviews.length} interviews</a>` : ''}</section>`).join('')}</div></section>`}`,
  });
}

function askTheShow(episodes, params, env) {
  const q = textParam(params, 'q', 200);
  const results = q ? searchStories(episodes, q, { limit: 6 }) : [];
  const ai = askEnabled(env);
  return renderJourneys({
    episodes, view: 'ask', title: 'Ask the Show', params, cache: 'private, no-store',
    lead: ai ? 'Ask a question. Answers come only from the published interviews, with every source shown.'
      : 'Ask a question and find the published interviews that speak to it.',
    content: `${searchForm('/journeys/ask', { label: 'Your question', value: q, button: 'Ask the Show' })}
      ${q ? `${ai && results.length ? `<section class="ask-answer" data-ask="${esc(q)}" aria-labelledby="answer-title" hidden>
        <h2 class="h2 journeys-h2" id="answer-title">Answer from the archive</h2>
        <p class="journeys-note">Written by AI from the passages below. Your question is sent to Anthropic’s Claude service, so please leave out personal details.</p>
        <button class="btn btn--outline" type="button" data-ask-button>Write an Answer</button>
        <div data-ask-output aria-live="polite"></div></section>` : ''}
      <section aria-labelledby="ask-title"><h2 class="h2 journeys-h2" id="ask-title">${results.length ? 'Interviews that speak to this' : 'The archive can’t answer that yet'}</h2>
        ${results.length ? `<p class="journeys-note">${sourceNote(episodes)}</p>${resultList(results, q)}` : nothingFound(q)}</section>`
      : `<section aria-labelledby="questions-title"><h2 class="h2 journeys-h2" id="questions-title">Questions to start with</h2>${questionLinks('/journeys/ask')}</section>`}`,
  });
}

/* ---------- The Sporting World ---------- */
function sportingWorld(episodes, params) {
  const { countries, sports, roles } = facets(episodes);
  const country = choice(params, 'country', countries);
  const linked = (code) => episodes.filter((ep) => ep.details.countries?.some((item) => item.code === code));
  const href = (code) => `/journeys/sporting-world?country=${code}#country`;
  const drawn = new Set(countries);
  // The list of countries below the map gives keyboards and screen readers the same links.
  const map = `<svg class="world-map" viewBox="${mapViewBox}" aria-hidden="true" focusable="false">
        <path class="world-map__land" d="${otherLand}${Object.entries(countryShapes).filter(([code]) => !drawn.has(code)).map(([, d]) => d).join('')}"/>
        ${countries.filter((code) => countryPoints[code]).map((code) => `<a href="${href(code)}" tabindex="-1"${code === country ? ' class="is-selected"' : ''}><title>${esc(countryName(code))}: ${plural(linked(code).length, 'interview')}</title>
          ${countryShapes[code] ? `<path d="${countryShapes[code]}"/>` : ''}<circle class="world-map__hit" cx="${countryPoints[code][0]}" cy="${countryPoints[code][1]}" r="16"/><circle cx="${countryPoints[code][0]}" cy="${countryPoints[code][1]}" r="5"/></a>`).join('')}
      </svg>`;
  const groups = country ? countryGroups.map((group) => ({ ...group, interviews: linked(country).map((ep) => ({ ep,
    types: [...new Set(ep.details.countries.filter(({ code, type }) => code === country && countryGroup(type) === group).map(({ type }) => type))] })).filter(({ types }) => types.length) }))
    .filter(({ interviews }) => interviews.length) : [];
  const tally = (title, rows) => `<section><h3>${title}</h3><ul class="world-tally">${rows.map(([label, url, n]) => `<li><a href="${esc(url)}">${esc(label)}</a><span>${n}</span></li>`).join('')}</ul></section>`;
  return renderJourneys({
    episodes, view: 'sporting-world', title: 'The Sporting World', params,
    lead: `${plural(countries.length, 'country', 'countries')}, connected by the people who have shared their stories on the show.`,
    description: 'Explore the countries, sports and professions represented by guests on The Ananya Subramanian Show.',
    content: `<section aria-labelledby="map-title">
        <h2 class="sr-only" id="map-title">Choose a country</h2>
        <div class="world">${map}<ul class="world-countries">${countries.map((code) =>
          `<li><a href="${href(code)}"${code === country ? ' aria-current="true"' : ''}>${esc(countryName(code))} <span>${linked(code).length}</span></a></li>`).join('')}</ul></div>
        <p class="journeys-note">Only associations stated in the published notes are shown, so some guests do not appear.</p>
      </section>
      ${country ? `<section class="journeys-section" id="country" aria-labelledby="country-title">
        <div class="section-head"><h2 class="h2 journeys-h2" id="country-title">${esc(countryName(country))}</h2><a class="text-link" href="/journeys/sporting-world">Clear selection</a></div>
        ${groups.map(({ title, interviews }) => `<section class="world-group"><h3>${esc(title)}</h3><ul class="world-guests">${interviews.map(({ ep, types }) =>
          `<li><a href="${esc(episodeUrl(ep))}"><strong>${esc(ep.guest)}</strong><span>${esc(join(types.filter((type) => type !== title).join(', '), ep.details.role))}</span></a></li>`).join('')}</ul></section>`).join('')}
      </section>` : ''}
      <section class="journeys-section world-tallies" aria-label="Sports and professions">
        ${tally('Sports', sports.map((sport) => [sport, `/journeys?${new URLSearchParams({ sport })}#results`, episodes.filter((ep) => ep.sports.includes(sport)).length]))}
        ${tally('Professional backgrounds', roles.map((role) => [role, `/journeys?${new URLSearchParams({ role })}#results`, episodes.filter((ep) => guestRoles(ep).includes(role)).length]).sort((a, b) => b[2] - a[2]))}
      </section>`,
  });
}

/* ---------- Career Pathways ---------- */
function careers(episodes, params) {
  const selected = choice(params, 'path', careerPathways.map(({ slug }) => slug));
  const pathway = careerPathways.find(({ slug }) => slug === selected);
  const list = `<ul class="pathways">${careerPathways.map((item) => {
    const n = pathwayInterviews(item, episodes).length;
    return `<li><a href="/journeys/career-pathways?path=${item.slug}#pathway"${item === pathway ? ' aria-current="true"' : ''}><strong>${esc(item.title)}</strong><span>${n ? plural(n, 'interview') : 'No interview yet'}</span></a></li>`;
  }).join('')}</ul>`;
  const interviews = pathway ? pathwayInterviews(pathway, episodes) : [];
  // Guests whose notes document each step of a career come first.
  const documented = interviews.filter((ep) => storyProfile(ep).career?.length);
  const others = interviews.filter((ep) => !documented.includes(ep));
  return renderJourneys({
    episodes, view: 'career-pathways', title: 'Career Pathways', params,
    lead: 'Real careers in sport, told through the guests who built them.',
    content: `<section aria-labelledby="pathways-title"><h2 class="h2 journeys-h2" id="pathways-title">Which career interests you?</h2>${list}</section>
      ${pathway ? `<section class="journeys-section" id="pathway" aria-labelledby="pathway-title">
        <h2 class="h2 journeys-h2" id="pathway-title">${esc(pathway.title)}</h2><p class="journeys-note">${esc(pathway.text)}</p>
        ${interviews.length ? `<div class="careers">${documented.map((ep) => `<article class="career">
          <h3><a href="${esc(episodeUrl(ep))}">${esc(ep.guest)}</a></h3>${ep.details.role ? `<p>${esc(ep.details.role)}</p>` : ''}
          <ul class="career-steps">${storyProfile(ep).career.map((step) => `<li>${esc(step)}</li>`).join('')}</ul>
          ${saveButton(ep)}</article>`).join('')}</div>
          <p class="journeys-note">Milestones are taken from the published notes for each interview.</p>
          ${others.length ? `<h3 class="journeys-h3">Also in this field</h3><ul class="world-guests">${others.map((ep) => `<li><a href="${esc(episodeUrl(ep))}"><strong>${esc(ep.guest)}</strong><span>${esc(ep.title)}</span></a></li>`).join('')}</ul>` : ''}`
          : `<p class="journeys-empty">No guest from this field has been published yet. <a class="text-link" href="/suggest-a-guest">Suggest someone</a> you would like to hear from.</p>`}
      </section>` : ''}`,
  });
}

/* ---------- My Watchlist ---------- */
const watchlist = (episodes) => renderJourneys({
  episodes, view: 'watchlist', title: 'My Watchlist', noindex: true,
  lead: 'Interviews you saved for later. The list lives on this device only.',
  content: `${needsScript}
      <section data-watchlist aria-labelledby="saved-title" hidden><h2 class="h2 journeys-h2" id="saved-title" tabindex="-1">Saved interviews</h2>
        <p class="journeys-empty" data-watchlist-empty hidden>Nothing saved yet. Choose “Save to Watchlist” on any interview, or <a class="text-link" href="/journeys">explore the stories</a>.</p>
        <div class="tiles tiles--four" data-cards></div></section>
      <section class="journeys-section saved-data" data-reset hidden aria-labelledby="reset-title"><h2 class="journeys-h3" id="reset-title">Your saved data</h2>
        <p>Your watchlist, story choices and recently viewed interviews are stored in this browser and never sent to us.</p>
        <button class="btn btn--outline" type="button" data-reset-button>Delete All Saved Data</button></section>
      ${cardTemplate(episodes)}`,
});

export function onRequestGet({ params: route, request, env }) {
  const slug = String(route.slug || '').toLowerCase();
  const url = new URL(request?.url ?? `https://theananyashow.com/journeys/${slug}`);
  if (slug !== 'surprise' && !themeFor(slug) && !forYouPages.some((page) => page.slug === slug)) {
    return messagePage({ status: 404, path: `/journeys/${slug}`, title: `Page not found · ${SHOW_NAME}`, heading: 'We couldn’t find that story',
      text: 'The link may have a typo. Every story collection is on the Journeys page.' });
  }
  return withEpisodes(env, `/journeys/${slug}`, (episodes) => {
    if (slug === 'surprise') {
      const pick = episodes[Math.floor(Math.random() * episodes.length)];
      return new Response(null, { status: 302, headers: { Location: pick ? episodeUrl(pick) : '/journeys', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
    if (themeFor(slug)) return themePage(slug, episodes);
    return { 'for-you': forYou, 'story-vault': storyVault, ask: askTheShow, 'sporting-world': sportingWorld, 'career-pathways': careers, watchlist }[slug](episodes, url.searchParams, env);
  });
}
export const onRequestHead = onRequestGet;
