// What a visitor saves on this device: a watchlist, story choices and recently viewed interviews.
// Nothing here is sent anywhere. Every read is checked, because storage can be edited or disabled.
// Lists are kept in localStorage. If that is blocked or full, they last until the tab closes.
const keys = { watchlist: 'ananya-watchlist-v1', interests: 'ananya-interests-v1', recent: 'ananya-recent-v1' };
const RECENT_LIMIT = 12;
const SAVED_CHANGE = 'saved-change';

// Merely naming a blocked storage area can throw.
const area = (name) => { try { return globalThis[name] ?? null; } catch { return null; } };
function works(storage) {
  try {
    storage.setItem('ananya-storage-test', '1');
    storage.removeItem('ananya-storage-test');
    return true;
  } catch { return false; }
}
// 'browser' lasts between visits, 'session' lasts until the tab closes, and '' means nothing can be saved.
export const storageMode = () => (works(area('localStorage')) ? 'browser' : works(area('sessionStorage')) ? 'session' : '');

export function readSaved(name) {
  // A session copy exists only when the last change could not be stored permanently, so it is the newer one.
  for (const storage of [area('sessionStorage'), area('localStorage')]) {
    try {
      const value = JSON.parse(storage.getItem(keys[name]));
      if (Array.isArray(value)) return [...new Set(value.filter((item) => typeof item === 'string' && item.length <= 300))];
    } catch { /* try the next one */ }
  }
  return [];
}
// Returns where the list was stored, with the same values as storageMode().
export function writeSaved(name, list) {
  let mode = '';
  try {
    const storage = area('localStorage');
    if (list.length) storage.setItem(keys[name], JSON.stringify(list));
    else storage.removeItem(keys[name]);
    mode = 'browser';
    area('sessionStorage')?.removeItem(keys[name]);
  } catch {
    if (!mode) try {
      area('sessionStorage').setItem(keys[name], JSON.stringify(list));
      mode = 'session';
    } catch { /* nothing can be saved */ }
  }
  if (mode) globalThis.dispatchEvent?.(new Event(SAVED_CHANGE));
  return mode;
}
export function clearSaved() {
  let done = true;
  for (const key of Object.values(keys)) {
    try { area('sessionStorage').removeItem(key); } catch { /* blocked, so nothing is there */ }
    try { area('localStorage').removeItem(key); } catch {
      try { if (area('localStorage').getItem(key) !== null) done = false; } catch { /* blocked, so nothing is there */ }
    }
  }
  globalThis.dispatchEvent?.(new Event(SAVED_CHANGE));
  return done;
}
export const recordView = (slug) => writeSaved('recent', [slug, ...readSaved('recent').filter((item) => item !== slug)].slice(0, RECENT_LIMIT));

// Runs `paint` now, and whenever saved data changes on this page, in another tab or before a Back button visit.
export function onSavedChange(paint) {
  for (const event of [SAVED_CHANGE, 'storage', 'pageshow']) addEventListener(event, paint);
  paint();
}

// Wires every Save button inside `root`. `changed` runs after a visitor saves or removes something.
// `announce` receives false when the message is a problem that should be seen.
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
    const mode = writeSaved('watchlist', removing ? list.filter((item) => item !== slug) : [slug, ...list]);
    if (!mode) announce('This browser is blocking saved data, so the watchlist could not be updated.', false);
    else if (removing) announce('Removed from your watchlist.', true);
    else if (mode === 'session') announce('Saved until you close this tab. This browser isn’t keeping saved data.', false);
    else announce('Saved to your watchlist.', true);
    if (mode) changed(slug, !removing);
  });
  onSavedChange(paint);
  return paint;
}
