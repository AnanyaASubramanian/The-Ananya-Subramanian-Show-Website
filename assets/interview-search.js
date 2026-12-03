// Search on the All Interviews page. The server writes each card's searchable
// text with searchText(), and the browser filters the cards already on the page.
import { fold } from './discovery.js';

// Lowercase, no accents or punctuation, so "womens", "Women's" and "Under-19" all match.
export const searchText = (text) => fold(text).replace(/['’‘.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function mountSearch(search) {
  const input = search.querySelector('input');
  const clear = search.querySelector('[data-search-clear]');
  const status = search.querySelector('[data-search-status]');
  const empty = document.querySelector('[data-search-empty]');
  const cards = [...document.querySelectorAll('[data-search-text]')];

  const update = () => {
    const query = input.value.trim();
    const words = searchText(query).split(' ').filter(Boolean);
    let count = 0;
    for (const card of cards) {
      const match = words.every((word) => card.dataset.searchText.includes(word)) && (!query || words.length > 0);
      card.hidden = !match;
      card.querySelector('.result__tags')?.toggleAttribute('hidden', !query);
      count += match;
    }
    clear.hidden = !input.value;
    empty.hidden = !query || count > 0;
    status.textContent = !query ? '' : count === 0 ? `No interviews match “${query}”`
      : `${count} ${count === 1 ? 'interview matches' : 'interviews match'} “${query}”`;
  };

  input.addEventListener('input', update);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      input.value = '';
      update();
    }
    // Results are already showing: on phones, Enter just puts the keyboard away.
    if (event.key === 'Enter' && matchMedia('(pointer: coarse)').matches) input.blur();
  });
  clear.addEventListener('click', () => {
    input.value = '';
    update();
    input.focus();
  });
  // The browser puts the search back when a visitor returns with the Back button.
  window.addEventListener('pageshow', update);
  search.hidden = false;
  update();
}

if (typeof document !== 'undefined') {
  const search = document.querySelector('[data-interview-search]');
  if (search) mountSearch(search);
}
