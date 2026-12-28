// What a visitor saves on this device: a watchlist, story choices and recently viewed interviews.
// Nothing here is sent anywhere. Every read is checked, because storage can be edited or disabled.
const keys = { watchlist: 'ananya-watchlist-v1', interests: 'ananya-interests-v1', recent: 'ananya-recent-v1' };
const RECENT_LIMIT = 12;

export function readSaved(name) {
  try {
    const value = JSON.parse(localStorage.getItem(keys[name]));
    return Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === 'string' && item.length <= 300))] : [];
  } catch { return []; }
}
export function writeSaved(name, list) {
  try {
    if (list.length) localStorage.setItem(keys[name], JSON.stringify(list));
    else localStorage.removeItem(keys[name]);
    return true;
  } catch { return false; }
}
export const clearSaved = () => Object.keys(keys).map((name) => writeSaved(name, [])).every(Boolean);
export const recordView = (slug) => writeSaved('recent', [slug, ...readSaved('recent').filter((item) => item !== slug)].slice(0, RECENT_LIMIT));

// Wires every Save button inside `root`. `changed` runs after a visitor saves or removes something.
export function bindSaveButtons(root, { announce = () => {}, changed = () => {} } = {}) {
  const paint = () => {
    const saved = new Set(readSaved('watchlist'));
    for (const button of root.querySelectorAll('[data-save-episode]')) {
      const on = saved.has(button.dataset.saveEpisode);
      button.hidden = false;
      button.setAttribute('aria-pressed', String(on));
      button.querySelector('[data-save-label]').textContent = on ? 'Saved to Watchlist' : 'Save to Watchlist';
    }
  };
  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-save-episode]');
    if (!button) return;
    const slug = button.dataset.saveEpisode;
    const list = readSaved('watchlist');
    const removing = list.includes(slug);
    const stored = writeSaved('watchlist', removing ? list.filter((item) => item !== slug) : [slug, ...list]);
    announce(!stored ? 'This browser is blocking saved data, so the watchlist could not be updated.'
      : removing ? 'Removed from your watchlist.' : 'Saved to your watchlist.', stored);
    paint();
    if (stored) changed(slug, !removing);
  });
  // Keep the buttons right after the Back button or a change in another tab.
  addEventListener('pageshow', paint);
  addEventListener('storage', paint);
  paint();
  return paint;
}
