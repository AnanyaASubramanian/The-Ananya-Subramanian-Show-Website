// Browser behaviour for the Journeys and Voices pages. Links, filters and searches work without it.
import { bindSaveButtons, clearSaved, readSaved, storageMode, writeSaved } from './saved-data.js';

const root = document.querySelector('[data-journeys]');
const status = root.querySelector('[data-journeys-status]');
const $ = (selector, parent = root) => parent.querySelector(selector);
function announce(message, ok = true) {
  status.textContent = message;
  // A problem needs to be seen as well as heard.
  status.classList.toggle('sr-only', ok);
  status.classList.toggle('journeys-alert', !ok);
}

const template = $('[data-story-cards]');
const cards = template ? [...template.content.children] : [];
const bySlug = new Map(cards.map((card) => [card.dataset.episode, card]));
const clones = (list) => list.map((card) => document.importNode(card, true));

/* ---------- For You ---------- */
const form = $('[data-interests]');
const recommendations = $('[data-recommendations]');
const recent = $('[data-recent]');
const interestKey = ({ name, value }) => `${name}:${value}`;

function recommend(interests) {
  const viewed = new Set(readSaved('recent'));
  const themes = new Set(interests.filter((item) => item.startsWith('theme:')).map((item) => item.slice(6)));
  const roles = new Set(interests.filter((item) => item.startsWith('role:')).flatMap((item) => item.slice(5).split('|')));
  return cards.map((card, order) => {
    const theme = card.dataset.themes.split(' ').filter((slug) => themes.has(slug)).length;
    const role = card.dataset.roles.split('|').some((item) => roles.has(item));
    // Stories lead. Something already opened moves down but is not hidden. Newest first breaks a tie.
    return { card, order, matched: theme || role, score: theme * 2 + (role ? 1.5 : 0) - (viewed.has(card.dataset.episode) ? 1.2 : 0) };
  }).filter(({ matched }) => matched).sort((a, b) => b.score - a.score || a.order - b.order).slice(0, 8).map(({ card }) => card);
}
function showInterests(interests, focus = false) {
  const picks = interests.length ? recommend(interests) : [];
  recommendations.hidden = !picks.length;
  $('[data-clear-interests]').hidden = !interests.length;
  $('[data-cards]', recommendations).replaceChildren(...clones(picks));
  paint();
  if (picks.length && focus) recommendations.focus();
}
function showRecent() {
  const list = readSaved('recent').map((slug) => bySlug.get(slug)).filter(Boolean).slice(0, 4);
  recent.hidden = !list.length;
  $('[data-cards]', recent).replaceChildren(...clones(list));
  paint();
}

/* ---------- My Watchlist ---------- */
const watchlist = $('[data-watchlist]');
function showWatchlist() {
  // An interview that is no longer published is skipped but stays saved.
  const list = readSaved('watchlist').map((slug) => bySlug.get(slug)).filter(Boolean);
  watchlist.hidden = false;
  $('[data-session-note]').hidden = storageMode() === 'browser';
  $('[data-watchlist-empty]').hidden = list.length > 0;
  $('[data-cards]', watchlist).replaceChildren(...clones(list));
  paint();
}
const paint = bindSaveButtons(root, { announce, changed: () => {
  if (!watchlist) return;
  showWatchlist();
  $('#saved-title').focus(); // The card with the button that was pressed has gone.
} });

if (form) {
  const boxes = [...form.querySelectorAll('input[type="checkbox"]')];
  const saved = readSaved('interests').filter((item) => boxes.some((box) => interestKey(box) === item));
  for (const box of boxes) box.checked = saved.includes(interestKey(box));
  form.hidden = false;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const interests = boxes.filter(({ checked }) => checked).map(interestKey);
    const stored = writeSaved('interests', interests);
    showInterests(interests, true);
    if (!interests.length) announce('Choose at least one story or profession first.', false);
    else if (stored === 'session') announce('Here are your stories. This browser isn’t keeping saved data, so your choices last until you close this tab.', false);
    else if (!stored) announce('Here are your stories. This browser is blocking saved data, so your choices won’t be remembered.', false);
    else announce('Your recommendations are ready.');
  });
  $('[data-clear-interests]').addEventListener('click', () => {
    for (const box of boxes) box.checked = false;
    writeSaved('interests', []);
    showInterests([]);
    announce('Your choices have been cleared.');
    boxes[0].focus();
  });
  $('[data-clear-recent]').addEventListener('click', () => {
    writeSaved('recent', []);
    showRecent();
    announce('Your viewing history has been cleared.');
    boxes[0].focus({ preventScroll: true });
  });
  showInterests(saved);
  showRecent();
  addEventListener('pageshow', (event) => { if (event.persisted) showRecent(); });
}

if (watchlist) {
  showWatchlist();
  addEventListener('storage', showWatchlist);
  addEventListener('pageshow', (event) => { if (event.persisted) showWatchlist(); });
  const reset = $('[data-reset]');
  reset.hidden = false;
  $('[data-reset-button]').addEventListener('click', () => {
    if (!confirm('Delete your watchlist, story choices and viewing history from this device?')) return;
    const done = clearSaved();
    showWatchlist();
    announce(done ? 'All saved data has been deleted from this device.' : 'This browser is blocking saved data, so nothing could be changed.', done);
  });
}

/* ---------- Ask the Show ---------- */
const ask = $('[data-ask]');
const pending = new AbortController();
if (ask) {
  const button = $('[data-ask-button]');
  const output = $('[data-ask-output]');
  const element = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  ask.hidden = false;
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Reading the interviews…';
    let result;
    const timer = setTimeout(() => pending.abort(), 60000);
    try {
      const response = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: ask.dataset.ask, theme: ask.dataset.theme }), signal: pending.signal });
      result = await response.json();
    } catch {
      result = { message: 'The answer didn’t arrive. The interviews below still speak to your question.' };
    }
    clearTimeout(timer);
    if (!ask.isConnected) return; // The search was cleared while the answer was on its way.
    button.hidden = true;
    if (!result.answered) return output.replaceChildren(element('p', { textContent: result.message }));
    const answer = element('p', { className: 'ask-answer__text' });
    for (const { text, sources } of result.segments) {
      answer.append(text, ...sources.map((n) => element('sup', {}, element('a', { href: `#source-${n}`, textContent: n, ariaLabel: `Source ${n}` }))));
    }
    const list = element('ol', { className: 'ask-answer__sources' }, ...result.sources.map((source, i) => element('li', { id: `source-${i + 1}` },
      element('a', { href: source.path + (source.seconds === undefined ? '' : `#t=${source.seconds}`), textContent: source.guest }),
      element('span', { className: 'ask-answer__kind', textContent: source.guestWords ? `${source.label}: the guest’s own words` : `${source.label}: the show’s description` }),
      element('span', { textContent: source.text }))));
    output.replaceChildren(answer, element('h3', { className: 'journeys-h3', textContent: 'Sources' }), list,
      element('p', { className: 'journeys-note', textContent: 'AI can misread a source. Follow the links to hear the full conversation.' }));
  });
}

// Clear puts the page back to how it first opened. Saved interviews and choices are left alone.
const clearAsk = $('[data-ask-clear]');
if (clearAsk) {
  const input = $('#story-query');
  let submitted = false;
  const update = () => { clearAsk.hidden = !input.value && !$('[data-ask-results]'); };
  input.form.addEventListener('input', update);
  input.form.addEventListener('submit', () => { submitted = true; });
  // The browser can put the text back when a visitor returns with the Back button.
  addEventListener('pageshow', () => { submitted = false; update(); });
  clearAsk.addEventListener('click', () => {
    if (submitted) window.stop(); // A search that is still loading.
    submitted = false;
    $('[data-ask-results]')?.remove();
    pending.abort();
    input.value = input.defaultValue = '';
    $('[data-ask-welcome]').hidden = false;
    history.replaceState(history.state, '', location.pathname);
    announce('Search cleared.');
    input.focus();
    update();
  });
  update();
}
