/* Interview library. The existing hash format keeps shared guest links useful. */
import { $, $$, loadEpisodes } from './site.js';
import { tileHTML, sportsIn, sportSlug, esc } from './episodes.js';

const PAGE_SIZE = 12;
const state = { all: [], sport: 'All', q: '', sort: 'newest', shown: PAGE_SIZE };
const searchBox = $('#guest-search');
const sortBox = $('#guest-sort');
const clear = $('#clear-filters');
const grid = $('#tiles');
const chips = $('#chips');
const more = $('#more');

const fold = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
const searchText = new WeakMap();

function readHash() {
  const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  const parts = location.hash.slice(1).split('&').filter(Boolean).map(decode);
  const sports = sportsIn(state.all);
  const sport = parts.find((part) => !part.includes('='))?.toLowerCase();
  return {
    sport: sports.find((name) => sportSlug(name) === sport)
      || (sport === 'football' && sports.find((name) => ['Soccer', 'American Football'].includes(name))) || 'All',
    q: parts.find((part) => part.startsWith('q='))?.slice(2) || '',
    sort: parts.includes('sort=oldest') ? 'oldest' : 'newest',
  };
}

function writeHash() {
  const bits = [];
  if (state.sport !== 'All') bits.push(sportSlug(state.sport));
  if (state.q.trim()) bits.push(`q=${encodeURIComponent(state.q.trim())}`);
  if (state.sort === 'oldest') bits.push('sort=oldest');
  history.replaceState(null, '', location.pathname + location.search + (bits.length ? '#' + bits.join('&') : ''));
}

function render() {
  const words = fold(state.q).split(/\s+/).filter(Boolean);
  const list = state.all.filter((ep) => (state.sport === 'All' || ep.sport === state.sport)
    && words.every((word) => searchText.get(ep).includes(word)));
  if (state.sort === 'oldest') list.sort((a, b) => (a.date ?? Infinity) - (b.date ?? Infinity));

  grid.innerHTML = list.length ? list.slice(0, state.shown).map((ep) => tileHTML(ep)).join('')
    : '<p class="empty">No interviews match your search. Try another name or clear your filters.</p>';
  $('#results').textContent = `${list.length} ${list.length === 1 ? 'interview' : 'interviews'}`;
  clear.hidden = state.sport === 'All' && !words.length && state.sort === 'newest';
  more.hidden = state.shown >= list.length;
}

function apply(next, sync = true) {
  Object.assign(state, next, { shown: PAGE_SIZE });
  if (searchBox.value !== state.q) searchBox.value = state.q;
  sortBox.value = state.sort;
  $$('.chip', chips).forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.sport === state.sport)));
  render();
  if (sync) writeHash();
}

chips.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-sport]');
  if (chip) apply({ sport: chip.dataset.sport });
});
searchBox.addEventListener('input', () => apply({ q: searchBox.value }));
sortBox.addEventListener('change', () => apply({ sort: sortBox.value }));
clear.addEventListener('click', () => {
  apply({ sport: 'All', q: '', sort: 'newest' });
  searchBox.focus();
});
more.addEventListener('click', () => {
  const first = state.shown;
  state.shown += PAGE_SIZE;
  render();
  grid.children[first]?.focus();
});
window.addEventListener('hashchange', () => {
  if (!location.hash || !document.getElementById(location.hash.slice(1))) apply(readHash(), false);
});

loadEpisodes().then(({ episodes, sample }) => {
  if (sample) {
    $('#feed-status').textContent = 'The live interview library is temporarily unavailable.';
    return;
  }
  state.all = episodes;
  for (const ep of episodes) searchText.set(ep, fold(`${ep.guest} ${ep.title} ${ep.text}`));
  const sports = sportsIn(episodes);
  chips.innerHTML = sports.length ? ['All', ...sports].map((sport) =>
    `<button class="chip" type="button" data-sport="${esc(sport)}" aria-pressed="false">${sport === 'All' ? 'All sports' : esc(sport)}</button>`).join('') : '';
  apply(readHash(), false);
});
