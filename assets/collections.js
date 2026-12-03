import { esc } from './episodes.js';
import { categoryPath, editorialCollections } from './discovery.js';
import { ICON, loadEpisodes } from './site.js';

const section = document.querySelector('[data-collections]');
const icons = {
  athletes: 'M7 4h10v4a5 5 0 0 1-10 0V4Zm0 2H4v1a4 4 0 0 0 4 4m9-5h3v1a4 4 0 0 1-4 4m-4 2v5m-4 2h8',
  coaches: 'M12 6C9 4 6 4 3 5v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13',
  presenters: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0V6Zm-3 5a6 6 0 0 0 12 0m-6 6v4m-3 0h6',
  creators: 'M4 6h16v12H4zM10 9l5 3-5 3V9Z',
  'journalists-analysts': 'M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5',
  founders: 'M4 20h16M6 20V9h5v11m2 0V4h5v16m-3-12h1m-1 4h1m-1 4h1',
  leadership: 'M5 21V4m0 1c5-5 9 4 14 0v10c-5 4-9-5-14 0',
  'sports-industry-professionals': 'M3 7h18v13H3zM8 7V4h8v3m-13 6h18m-11-1h4v3h-4z',
};

loadEpisodes().then(({ episodes, sample }) => {
  if (sample) return;
  const groups = editorialCollections(episodes);
  if (!groups.length) return;

  section.querySelector('[data-collection-grid]').innerHTML = groups.map(({ slug, title, homepageDescription }) => `<a class="collection-card" href="${categoryPath(slug)}" aria-labelledby="collection-${slug}">
      <svg class="collection-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="${icons[slug]}"/>
      </svg>
      <h3 id="collection-${slug}">${esc(title)}</h3>
      <p>${esc(homepageDescription)}</p>
      <span class="text-link">Explore Interviews ${ICON.arrow}</span>
    </a>`).join('');
  section.hidden = false;
});
