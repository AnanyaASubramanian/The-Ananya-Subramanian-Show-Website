/* Guests page: every interview, with search and a sport filter kept in the URL
   hash so filtered views can be shared, e.g. /guests#cricket or /guests#cricket&q=karachi */
import { $, $$, loadEpisodes, observe } from './site.js';
import { tileHTML, sportsIn, sportSlug, esc } from './episodes.js';

const PAGE_SIZE = 12;
const state = { all: [], sport: 'All', q: '', shown: PAGE_SIZE };
const searchBox = $('#guest-search');

const haystack = new WeakMap();
const textOf = (ep) => {
  if (!haystack.has(ep)) haystack.set(ep, `${ep.guest} ${ep.title} ${ep.text}`.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase());
  return haystack.get(ep);
};
const fold = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function matches() {
  const words = fold(state.q).split(/\s+/).filter(Boolean);
  return state.all.filter((ep) => (state.sport === 'All' || ep.sport === state.sport)
    && words.every((w) => textOf(ep).includes(w)));
}

/* ---------- URL hash <-> state ---------- */
function readHash() {
  const decode = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const parts = location.hash.slice(1).split('&').filter(Boolean).map(decode);
  let sport = 'All', q = '';
  for (const p of parts) {
    if (p.startsWith('q=')) q = p.slice(2);
    else {
      const found = sportsIn(state.all).find((s) => sportSlug(s) === p.toLowerCase());
      if (found) sport = found;
    }
  }
  return { sport, q };
}
function writeHash() {
  const bits = [];
  if (state.sport !== 'All') bits.push(sportSlug(state.sport));
  if (state.q.trim()) bits.push(`q=${encodeURIComponent(state.q.trim())}`);
  const url = bits.length ? `#${bits.join('&')}` : location.pathname + location.search;
  history.replaceState(null, '', url);
}

/* ---------- rendering ---------- */
function renderChips() {
  const sports = sportsIn(state.all);
  const chips = $('#chips');
  chips.hidden = sports.length < 2; // a single sport needs no filter row
  chips.innerHTML = ['All', ...sports].map((s) =>
    `<button class="chip" type="button" data-sport="${esc(s)}" aria-pressed="${s === state.sport}">${esc(s)}</button>`).join('');
}

function renderTiles() {
  const list = matches();
  const grid = $('#tiles');
  const filtered = state.sport !== 'All' || state.q.trim();
  if (list.length) {
    grid.innerHTML = list.slice(0, state.shown).map(tileHTML).join('');
  } else {
    grid.innerHTML = `<div class="empty"><p>No guests match${state.q.trim() ? ` “${esc(state.q.trim())}”` : ''}${state.sport !== 'All' ? ` in ${esc(state.sport)}` : ''}.</p>
      <button class="btn btn--outline btn--sm" type="button" id="clear-filters">Show all guests</button></div>`;
  }
  $('#results').textContent = filtered
    ? `${list.length} ${list.length === 1 ? 'guest' : 'guests'}${state.sport !== 'All' ? ` in ${state.sport}` : ''}${state.q.trim() ? ` matching “${state.q.trim()}”` : ''}`
    : '';
  $('#more').hidden = state.shown >= list.length;
  observe(grid);
}

function apply({ sport, q }, { fromHash = false } = {}) {
  state.sport = sport;
  state.q = q;
  state.shown = PAGE_SIZE;
  if (searchBox.value !== q) searchBox.value = q;
  $$('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.sport === sport)));
  renderTiles();
  if (!fromHash) writeHash();
}

/* ---------- events ---------- */
$('#chips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sport]');
  if (b) apply({ sport: b.dataset.sport, q: state.q });
});
let typing;
searchBox.addEventListener('input', () => {
  clearTimeout(typing);
  typing = setTimeout(() => apply({ sport: state.sport, q: searchBox.value }), 150);
});
$('#tiles').addEventListener('click', (e) => {
  if (e.target.closest('#clear-filters')) { apply({ sport: 'All', q: '' }); searchBox.focus(); }
});
$('#more').addEventListener('click', () => {
  const first = state.shown;
  state.shown += PAGE_SIZE;
  renderTiles();
  const next = $$('#tiles .tile')[first];
  if (next) next.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => apply(readHash(), { fromHash: true }));

/* ---------- go ---------- */
loadEpisodes().then(({ episodes, sample }) => {
  state.all = episodes;
  $('#feed-status').textContent = sample ? 'Showing sample guests: the live feed could not be reached.' : '';
  const n = episodes.length;
  $('#guests-lead').textContent = `Every interview, newest first. ${n} conversation${n === 1 ? '' : 's'} so far.`;
  renderChips();
  apply(readHash(), { fromHash: true });
});
