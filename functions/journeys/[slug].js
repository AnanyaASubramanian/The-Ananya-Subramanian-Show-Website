// The For You pages, /journeys/<page>, and /journeys/<story-theme>.
import { askEnabled, MAX_QUESTION } from '../_lib/ask.js';
import { breadcrumbs, choice, coverOf, itemList, passageLink, plural, renderJourneys, saveButton, sentenceCase, storyCard, textParam, withEpisodes } from '../_lib/journeys.js';
import { messagePage } from '../_lib/page.js';
import { correctNames, hasSubject, matcher, passageKinds, passagesOf, searchStories, themePassage, unmatchedWords } from '../_lib/story-search.js';
import { themeContents, themeGroups } from './index.js';
import { guestRoles, interviewCategories } from '../../assets/discovery.js';
import { esc, episodeUrl, formatDate, join } from '../../assets/episodes.js';
import { forYouPages, ICON, SHOW_NAME } from '../../assets/site.js';
import { careerPathways, pathwayInterviews, storyOfTheDay, storyProfile, storyTags, storyThemes, themeFor, themePath } from '../../assets/story-discovery.js';

// Examples on Ask the Show. The first four that the archive can answer are shown.
const MAX_EXAMPLES = 4;
const askQuestions = [
  'How do athletes overcome rejection?',
  'What does it take to become a professional athlete?',
  'How do athletes handle pressure?',
  'Which guests are coaches?',
  'How do I become a sports presenter?',
  'Who has played for the USA national team?',
  'What happens behind the scenes of international sport?',
  'Who has balanced sport and family life?',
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
        <div class="cta-row"><a class="btn btn--accent" href="${esc(episodeUrl(ep))}">Explore Interview</a>${saveButton(ep)}</div>
      </div>
    </article>`;
}

/* ---------- Ask the Show ---------- */
const askPath = (query) => `/journeys/ask?${new URLSearchParams(query)}`;
const resultHTML = ({ ep, passages }, matches) => `<li class="ask-result">
      <a class="ask-result__image" href="${esc(episodeUrl(ep))}" tabindex="-1" aria-hidden="true"><img class="art" src="${esc(coverOf(ep))}" alt="" width="160" height="160" loading="lazy" decoding="async"></a>
      <div>
        <h3><a href="${esc(episodeUrl(ep))}">${esc(ep.guest)}</a></h3>
        <p class="ask-result__title">${esc(ep.title)}</p>
        <ul class="passages">${passages.map(({ kind, text, seconds }) => `<li><span class="passages__kind">${esc(passageKinds[kind])}</span>
          <span>${mark(text, matches)}${seconds === undefined ? '' : ` <a href="${esc(passageLink(ep, { seconds }))}">Play from ${time(seconds)}</a>`}</span></li>`).join('')}</ul>
        <div class="cta-row ask-result__actions">${saveButton(ep)}<a class="text-link" href="${esc(episodeUrl(ep))}">Explore Interview<span class="sr-only">: ${esc(ep.guest)}</span></a></div>
      </div>
    </li>`;
const resultList = (results, query) => {
  const matches = matcher(query);
  return `<ol class="ask-list">${results.map((result) => resultHTML(result, matches)).join('')}</ol>`;
};
const hasGuestWords = (episodes) => episodes.some(({ details }) => details.transcript?.length || details.quotes?.length);
const sourceNote = (episodes) => (hasGuestWords(episodes)
  ? 'Transcript and quote results are the guest’s own words. Show notes, topics and milestones are the show’s description of the interview.'
  : 'Results come from published titles, show notes, discussion topics and documented milestones. They describe the interview and are not direct quotes from the guest.');

// A theme on its own lists its whole collection, each interview with the published passage that places it there.
const themeResults = ({ slug, interviews }) => interviews.map((ep) => ({ ep, passages: [themePassage(ep, slug) ?? passagesOf(ep)[0]].filter(Boolean) }));

// Example questions, shown before a search and again after Clear.
function askExamples(episodes, hidden) {
  const examples = askQuestions.filter((q) => searchStories(episodes, q, { limit: 1 }).length).slice(0, MAX_EXAMPLES);
  return `<ul class="question-list" aria-label="Example questions" data-ask-welcome${hidden ? ' hidden' : ''}>${examples.map((q) => `<li><a href="${esc(askPath({ q }))}">${esc(q)}</a></li>`).join('')}</ul>`;
}

const MAX_RESULTS = 12;
function askTheShow(episodes, params, env) {
  // A shared link can still name a story theme, which lists its collection or narrows the search.
  const groups = themeGroups(episodes);
  const typed = textParam(params, 'q', MAX_QUESTION);
  const q = correctNames(episodes, typed);
  const group = groups.find(({ slug }) => slug === choice(params, 'theme', groups.map(({ slug }) => slug)));
  const theme = group?.slug ?? '';
  const found = q ? searchStories(episodes, q, { theme, limit: MAX_RESULTS + 1 }) : group ? themeResults(group) : [];
  const results = q ? found.slice(0, MAX_RESULTS) : found;
  const missing = q && results.length ? unmatchedWords(results, q) : [];
  const asked = q && hasSubject(q);
  const heading = !q ? group?.title : !asked ? 'What would you like to know?' : !results.length ? 'The archive can’t answer that yet'
    : missing.length ? 'The closest interviews' : 'Interviews that speak to this';
  const notes = [
    q !== typed && `Showing results for “${esc(q)}”.`,
    missing.length && `These interviews don’t mention ${missing.map((word) => `“${esc(word)}”`).join(' or ')}, so they may not answer your question.`,
    q && group && `Within ${esc(group.title)}. <a class="text-link" href="${esc(askPath({ q }))}">Search every story</a>`,
    !q && group && `${plural(results.length, 'interview')}. ${esc(group.description)} <a class="text-link" href="${themePath(theme)}">Open the full collection</a>`,
    found.length > results.length && `Showing the ${MAX_RESULTS} closest matches.`,
    results.length && sourceNote(episodes),
  ].filter(Boolean).map((note) => `<p class="journeys-note">${note}</p>`).join('');
  const nothing = asked ? `<div class="journeys-empty"><p>The published archive has nothing on “${esc(q)}” yet.</p>
        <p>Try a single word such as captaincy, injury or coaching, or <a class="text-link" href="/suggest-a-guest">suggest a guest</a> who could speak about it.</p></div>`
    : '<p class="journeys-empty">Add a topic, a guest’s name, a sport or a profession to your question.</p>';

  return renderJourneys({
    episodes, view: 'ask', title: 'Ask the Show', params, cache: 'private, no-store', footer: false,
    lead: 'Search every published interview by question, guest, profession, sport or topic.',
    description: 'Search every published interview by question, guest, profession, sport, theme or keyword, and find the insights and moments inside them.',
    content: `<form class="ask-search" method="get" action="/journeys/ask" role="search">
        <label class="sr-only" for="story-query">Ask a question, or enter a name or keyword</label>
        <div><span class="ask-search__box"><input type="search" id="story-query" name="q" maxlength="${MAX_QUESTION}" value="${esc(q)}" enterkeyhint="search" placeholder="A question, name or keyword"><button class="ask-search__clear" type="button" aria-label="Clear search" data-ask-clear hidden>${ICON.close}</button></span><button class="btn btn--accent" type="submit">Ask</button></div>
      </form>
      ${q || group ? `<div class="ask-stack" data-ask-results>${asked && results.length && askEnabled(env) ? `<section class="ask-answer" data-ask="${esc(q)}" data-theme="${theme}" aria-labelledby="answer-title" hidden>
        <h2 class="h2 journeys-h2" id="answer-title">Answer from the archive</h2>
        <p class="journeys-note">Written by AI from the interviews below. Your question is sent to Anthropic’s Claude service, so please leave out personal details.</p>
        <button class="btn btn--outline" type="button" data-ask-button>Write an Answer</button>
        <div data-ask-output aria-live="polite"></div></section>` : ''}
      <section aria-labelledby="ask-title"><h2 class="h2 journeys-h2" id="ask-title">${esc(heading)}</h2>
        ${notes}${results.length ? resultList(results, q) : nothing}</section></div>` : ''}
      ${askExamples(episodes, results.length > 0)}`,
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
          ${others.length ? `<h3 class="journeys-h3">Also in this field</h3><ul class="career-guests">${others.map((ep) => `<li><a href="${esc(episodeUrl(ep))}"><strong>${esc(ep.guest)}</strong><span>${esc(ep.title)}</span></a></li>`).join('')}</ul>` : ''}`
          : `<p class="journeys-empty">No guest from this field has been published yet. <a class="text-link" href="/suggest-a-guest">Suggest someone</a> you would like to hear from.</p>`}
      </section>` : ''}`,
  });
}

/* ---------- My Watchlist ---------- */
const watchlist = (episodes) => renderJourneys({
  episodes, view: 'watchlist', title: 'My Watchlist', noindex: true,
  lead: 'Interviews you saved for later.',
  content: `${needsScript}
      <section data-watchlist aria-labelledby="saved-title" hidden><h2 class="h2 journeys-h2" id="saved-title" tabindex="-1">Saved interviews</h2>
        <p class="journeys-empty" data-watchlist-empty hidden>Nothing saved yet. Choose “Save to Watchlist” on any interview, or <a class="text-link" href="/journeys">explore the stories</a>.</p>
        <div class="tiles tiles--four" data-cards></div>
        <p class="journeys-note watchlist-note">Your watchlist is saved on this browser. Private browsing or clearing browser data may remove saved interviews.</p>
        <p class="journeys-note" data-session-note hidden>This browser isn’t keeping saved data right now, so anything you save may last only until you close this tab.</p></section>
      <section class="journeys-section saved-data" data-reset hidden aria-labelledby="reset-title"><h2 class="journeys-h3" id="reset-title">Your saved data</h2>
        <p>Your watchlist, story choices and recently viewed interviews are stored in this browser and never sent to us.</p>
        <button class="btn btn--outline" type="button" data-reset-button>Delete All Saved Data</button></section>
      ${cardTemplate(episodes)}`,
});

export function onRequestGet({ params: route, request, env }) {
  const slug = String(route.slug || '').toLowerCase();
  const url = new URL(request?.url ?? `https://theananyashow.com/journeys/${slug}`);
  // The Sporting World was retired in December 2026.
  if (slug === 'sporting-world') return Response.redirect(new URL('/journeys', url).href, 301);
  // The Story Vault became part of Ask the Show in December 2026. A shared search keeps its words.
  if (slug === 'story-vault') return Response.redirect(new URL(`/journeys/ask${url.search}`, url).href, 301);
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
    return { 'for-you': forYou, ask: askTheShow, 'career-pathways': careers, watchlist }[slug](episodes, url.searchParams, env);
  });
}
export const onRequestHead = onRequestGet;
