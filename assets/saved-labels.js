// Marks interview cards that are already on the visitor's watchlist. Loaded by site.js on every page.
import { onSavedChange, readSaved } from './saved-data.js';

const grids = document.querySelectorAll('.tiles');
function paint() {
  const saved = new Set(readSaved('watchlist'));
  for (const grid of grids) for (const tile of grid.querySelectorAll('.tile[href^="/interviews/"]')) {
    // Cards with a Save button already show this.
    if (tile.closest('.story-card')) continue;
    const on = saved.has(tile.pathname.split('/')[2]);
    const label = tile.querySelector('.tile__saved');
    if (on && !label) {
      tile.querySelector('.tile__media').append(Object.assign(document.createElement('span'), { className: 'tile__saved', textContent: 'Saved to Watchlist' }));
    } else if (!on) label?.remove();
  }
}
if (grids.length) {
  onSavedChange(paint);
  // The homepage adds its cards once the feed has loaded.
  const observer = new MutationObserver(paint);
  for (const grid of grids) observer.observe(grid, { childList: true });
}
