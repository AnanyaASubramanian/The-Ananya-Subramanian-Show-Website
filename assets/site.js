/* ==========================================================================
   The Ananya Subramanian Show — shared site script (every page)
   --------------------------------------------------------------------------
   SETTINGS: everything you are likely to change lives in this first block.
   The Cloudflare Functions (episode pages, sitemap, /feed) read it too.
   ========================================================================== */

export const SITE_URL = 'https://theananyashow.com';
// Every other address for the site sends visitors to SITE_URL (see functions/_middleware.js).
// Each one must also be added to the Cloudflare Pages project under Custom domains.
export const REDIRECT_DOMAINS = [
  'www.theananyashow.com',
  'theananyasubramanianshow.com', 'www.theananyasubramanianshow.com',
  'ananyasubramanian.com', 'www.ananyasubramanian.com',
];
export const SHOW_NAME = 'The Ananya Subramanian Show';
export const TAGLINE = 'Independent sports interviews. Stories beyond the scoreboard.';
export const EMAIL = 'ananya.a.subramanian@gmail.com';

// Your channels: used by the pillars, the About page, episode pages and the footer.
export const YOUTUBE_URL = 'https://www.youtube.com/@TheAnanyaSubramanianShow';
export const INSTAGRAM_URL = 'https://www.instagram.com/theananyasubramanianshow/';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ananya-subramanian-3b38621aa/';
// Your show pages. If one is set to "TODO", its links open a search for the show instead.
export const SPOTIFY_URL = 'https://open.spotify.com/show/2jhzCDHB9ojx3Z6WfryauG';
export const APPLE_PODCASTS_URL = 'https://podcasts.apple.com/us/podcast/the-ananya-subramanian-show/id1820471552';   // e.g. 'https://podcasts.apple.com/us/podcast/…/idXXXXXXXX'

/* ---------- Guest names ---------- */
// Fixes names read wrongly from a title, by the episode's RSS GUID. Used everywhere.
export const GUEST_NAME_OVERRIDES = {
  '59ecc1cb-24af-4bb5-bcf0-f17e793b3f85': 'Nikhil',
  '1cfd7e88-1929-40f9-bdc1-173ff356024a': 'Sushant Modani',   // the title doesn't name the guest; the show notes do
};
// Shows and channels that must never be used as a guest's name (dots and spaces don't matter).
export const NOT_GUEST_NAMES = ['The Ananya Subramanian Show', 'Yorker', 'Wicket Wispers'];

// Your podcast RSS feed (Spotify for Creators / Anchor). Pages first try /feed
// (the Cloudflare Function), then this URL, then a few sample episodes.
export const FEED_URL = 'https://anchor.fm/s/1060d0c44/podcast/rss';

// INTERVIEWS ONLY: applied everywhere before anything is shown.
export const FILTER = {
  // 1) Hide any episode whose TITLE has a word starting with one of these
  //    (case-insensitive). 'analy' catches analysis, analyst, analytics, etc.
  EXCLUDE_WORDS: ['analy'],
  //    Only for episodes shorter than this, so a full interview with an analyst still appears.
  EXCLUDE_WORDS_UNDER_MINUTES: 20,
  // 2) Hide any episode shorter than this many minutes (the old recaps run
  //    2–7 minutes; every interview runs 11+). Set to 0 to switch it off.
  MIN_MINUTES: 10,
  // 3) Hide specific episodes by exact title (quotes/case don't matter) or by
  //    the feed's own episode number (itunes:episode), e.g. 12.
  HIDE_EPISODES: [
    'Bay Area Women’s Open Final & Third-Place Match: Results, Standout Performances & Takeaways with Amal',
    'Bay Area Women’s Open Day 1 & 2: Results, Performances & What Stood Out',
    'MLC Preview with Amal: Teams, Storylines & What’s Ahead',
    "Women's T20 World Cup 2026 Preview: India's Chances, Key Players & Predictions with Dishaa",
  ],
  // 4) Always show these exact titles, even if a rule above hides them. An episode
  //    with a "Guest roles:" line in its show notes also skips rules 1 and 2.
  SHOW_EPISODES: [
  ],
  // Number the remaining interviews 1, 2, 3… (oldest = 1) with no gaps.
  RENUMBER: true,

  // SPORT TAGS. The sport mentioned most in an episode's title and full show notes
  // is picked automatically. To set one yourself, add its RSS GUID,
  // e.g. '064b6a90-39c2-417f-8573-a28e02dca386': 'Tennis'
  SPORT_OVERRIDES: {
  },
  // Leave blank for episodes without a sport match.
  DEFAULT_SPORT: '',
};

/* ========================================================================== */

// Everything interviewsOnly() needs, in the browser and in the Functions.
export const EPISODE_SETTINGS = { ...FILTER, GUEST_NAME_OVERRIDES, NOT_GUEST_NAMES, SHOW_NAME };

import { studioIsPublic } from './editorial.js';
import { parseFeed, interviewsOnly, esc, join, epLabel, LOGO } from './episodes.js';

const showQ = encodeURIComponent(SHOW_NAME);
export const isSet = (url) => !!url && url !== 'TODO';
export const LINKS = {
  youtube: YOUTUBE_URL || `https://www.youtube.com/results?search_query=${showQ}`,
  instagram: INSTAGRAM_URL,
  linkedin: LINKEDIN_URL,
  spotify: isSet(SPOTIFY_URL) ? SPOTIFY_URL : `https://open.spotify.com/search/${showQ}/podcasts`,
  apple: isSet(APPLE_PODCASTS_URL) ? APPLE_PODCASTS_URL : `https://podcasts.apple.com/us/search?term=${showQ}`,
  rss: FEED_URL,
};
export const mailto = (subject) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

// An outside link that opens in a new tab and says so to screen readers.
export const extLink = (href, label, inner, cls = '') =>
  `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)} (opens in a new tab)">${inner}</a>`;

export const ICON = {
  play: '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
  pause: '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};

const FOOTER_LINKS = [
  ['YouTube', LINKS.youtube, '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none"/>'],
  ['Instagram', LINKS.instagram, '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>'],
  ['Spotify', LINKS.spotify, '<circle cx="12" cy="12" r="9.5"/><path d="M7 9.2c3.5-1 7.2-.6 10.3 1.3m-9.7 2c2.9-.7 6-.4 8.7 1m-8 2.3c2.4-.5 4.8-.3 6.8.9"/>'],
  ['Apple Podcasts', LINKS.apple, '<path d="M6.7 18.5a8.5 8.5 0 1 1 10.6 0M8 15.5a5.5 5.5 0 1 1 8 0m-5.6 1.3.6 4.1a1 1 0 0 0 2 0l.6-4.1a1.6 1.6 0 0 0-3.2 0Z"/><circle cx="12" cy="11.5" r="1.4" fill="currentColor" stroke="none"/>'],
  ['LinkedIn', LINKS.linkedin, '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M7.5 11v6m4 0v-6m0 2a2.5 2.5 0 0 1 5 0v4"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none"/>'],
  ['Email', `mailto:${EMAIL}`, '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>'],
];

/* ---------- shared markup: header, footer, mini player ---------- */
import { categoryPath, hasSportsIndustryCategory, interviewCategories, sportsIndustrySlug } from './discovery.js';
import { storyThemes, themePath } from './story-themes.js';

const NAV = [
  ['home', '/', 'Home'],
  ['guests', '/interviews', 'Interviews'],
  ['journeys', '/journeys', 'Journeys'],
  ['about', '/about', 'Meet Ananya'],
  ['the-show', '/the-show', 'The Show'],
  ...(studioIsPublic ? [['studio', '/the-studio', 'The Studio']] : []),
  ['work', '/work-with-me', 'Work With Ananya'],
  ['be-a-guest', '/be-a-guest', 'Be a Guest'],
  ['for-you', '/journeys/for-you', 'For You'],
];

// The For You menu. The first page is also where the For You tab itself leads.
export const forYouPages = [
  { slug: 'for-you', label: 'Recommended for You' },
  { slug: 'story-vault', label: 'The Story Vault' },
  { slug: 'ask', label: 'Ask the Show' },
  { slug: 'sporting-world', label: 'The Sporting World' },
  { slug: 'career-pathways', label: 'Career Pathways' },
  { slug: 'watchlist', label: 'My Watchlist' },
];

// Tabs with a dropdown. `within` lists the pages below a tab, which keep it underlined. The first item
// is the tab's own page. A page rendered without the feed gets a `check` attribute, and the browser
// then compares the menu with the published interviews (see checkPublished).
const DROPDOWNS = {
  guests: ({ industryAvailable }) => ({
    id: 'interviews', label: 'Interview categories', within: ['episode', 'interview-category'],
    check: industryAvailable === undefined ? ' data-check-industry' : '',
    items: [['/interviews', 'All Interviews'], ...interviewCategories
      .filter(({ slug }) => slug !== sportsIndustrySlug || industryAvailable).map(({ slug, title }) => [categoryPath(slug), title])],
  }),
  journeys: ({ themes }) => ({
    id: 'journeys', label: 'Journeys themes', within: ['journeys-theme'],
    check: themes === undefined ? ' data-check-themes' : '',
    items: [['/journeys', 'All Journeys'], ...storyThemes
      .filter(({ slug }) => !themes || themes.includes(slug)).map(({ slug, title }) => [themePath(slug), title])],
  }),
  'for-you': () => ({
    id: 'for-you', label: 'For You pages', within: ['for-you-page'], check: '',
    items: forYouPages.map(({ slug, label }) => [`/journeys/${slug}`, label]),
  }),
};

export function headerHTML(page, path = '', published = {}) {
  const links = NAV.map(([key, href, label]) => {
    const current = key === page ? ' aria-current="page"' : '';
    if (!DROPDOWNS[key]) return `<a href="${href}"${current}>${label}</a>`;

    const { id, label: toggleLabel, within, check, items } = DROPDOWNS[key](published);
    const active = within.includes(page) ? ' data-active' : '';
    const submenu = items.map(([url, title]) => {
      const selected = url === href ? (key === page ? ' data-active' : '') : url === path ? ' aria-current="page"' : '';
      return `<li><a href="${url}"${selected}>${esc(title)}</a></li>`;
    }).join('');
    return `<div class="header__interviews">
      <div class="header__interviews-label">
        <a href="${href}"${current}${active}>${label}</a>
        <button class="header__submenu-toggle" type="button" aria-label="${toggleLabel}" aria-expanded="false" aria-controls="${id}-submenu">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
      <ul class="header__submenu" id="${id}-submenu"${check} hidden>${submenu}</ul>
    </div>`;
  }).join('');
  return `
    <div class="header__inner">
      <a class="brand" href="/"${page === 'home' ? ' aria-current="page"' : ''} aria-label="${esc(SHOW_NAME)}, home">
        <span class="mark"><img src="/assets/logo-mark.png" alt="" width="40" height="40"></span>
        <span class="brand__name" id="brand-name">${esc(SHOW_NAME)}</span>
      </a>
      <button class="btn btn--outline btn--sm header__menu" type="button" aria-controls="main-nav" aria-expanded="false">Menu</button>
      <nav class="header__nav" id="main-nav" aria-label="Main">
        ${links}<a class="header__watch-mobile" href="${esc(LINKS.youtube)}">Watch the Show</a>
      </nav>
      <a class="btn btn--ink btn--sm header__listen" href="${esc(LINKS.youtube)}">Watch the Show</a>
    </div>`;
}

export function footerHTML() {
  const links = FOOTER_LINKS.map(([label, href, glyph]) => {
    const newTab = ['YouTube', 'Instagram', 'Spotify', 'Apple Podcasts'].includes(label);
    const description = newTab ? `${label} (opens in a new tab)` : label === 'Email' ? `Email ${SHOW_NAME}` : label;
    return `<li><a class="footer__icon" href="${esc(href)}"${newTab ? ' target="_blank" rel="noopener"' : ''} aria-label="${esc(description)}" title="${esc(label)}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${glyph}</svg>
    </a></li>`;
  }).join('');
  return `
  <footer class="footer" id="footer" aria-labelledby="footer-title">
    <div class="footer__top">
      <div class="footer__brand">
        <span class="mark"><img src="/assets/logo-mark.png" alt="" width="40" height="40"></span>
        <div>
          <h2 class="footer__name" id="footer-title">${esc(SHOW_NAME)}</h2>
          <p class="footer__tagline">Stories beyond the scoreboard.</p>
        </div>
      </div>
      <ul class="footer__links" aria-label="Social platforms and email">${links}</ul>
    </div>
    <div class="footer__legal">
      <small>© ${new Date().getFullYear()} ${esc(SHOW_NAME)}</small>
      <a href="/privacy">Privacy Policy</a>
    </div>
  </footer>`;
}

export function playerHTML() {
  return `
  <div class="player" id="player" role="region" aria-label="Audio player" hidden>
    <img class="player__art art" id="player-art" src="${LOGO}" alt="${esc(SHOW_NAME)}" width="48" height="48">
    <div class="player__body">
      <p class="player__title">
        <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span id="player-title">—</span>
      </p>
      <div class="player__seekrow">
        <label class="sr-only" for="player-seek">Seek</label>
        <input class="player__seek" id="player-seek" type="range" min="0" max="100" step="0.1" value="0">
        <span class="player__time" id="player-time">0:00</span>
      </div>
    </div>
    <button class="player__toggle" type="button" id="player-toggle" aria-label="Play">
      ${ICON.play}${ICON.pause}<span class="player__resume">Resume</span>
    </button>
    <button class="player__close" type="button" id="player-close" aria-label="Close player">${ICON.close}</button>
    <audio id="audio" preload="none"></audio>
  </div>`;
}



/* ==========================================================================
   Browser only from here on (the Functions import the settings and markup above).
   ========================================================================== */
const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
export const reduceMotion = isBrowser && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (sel, root) => (root || document).querySelector(sel);
export const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

const pad = (n) => String(n).padStart(2, '0');
export const fmtTime = (s) => {
  if (!isFinite(s) || s < 0) s = 0;
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
};

// Every item except the first. Choosing one keeps its menu open on the next page.
const submenuLink = '.header__submenu li + li a';
const desktop = isBrowser && matchMedia('(min-width: 1240px)');

// Static pages are built without the feed, so the first opening compares the menu with what is published.
async function checkPublished(submenu) {
  const industry = submenu.hasAttribute('data-check-industry');
  const themes = submenu.hasAttribute('data-check-themes');
  if (!industry && !themes) return;
  submenu.removeAttribute('data-check-industry');
  submenu.removeAttribute('data-check-themes');
  const { episodes, sample } = await loadEpisodes();
  if (sample) return;
  if (industry && hasSportsIndustryCategory(episodes)) {
    const category = interviewCategories.find(({ slug }) => slug === sportsIndustrySlug);
    submenu.insertAdjacentHTML('beforeend', `<li><a href="${categoryPath(category.slug)}">${esc(category.title)}</a></li>`);
  }
  if (themes) {
    const { publishedThemes } = await import('./story-discovery.js');
    const paths = publishedThemes(episodes).map(themePath);
    for (const link of $$('li + li a', submenu)) if (!paths.includes(link.pathname)) link.parentElement.remove();
  }
}

function mountDropdown(group, menu, closeOthers) {
  const toggle = $('.header__submenu-toggle', group);
  const submenu = $('.header__submenu', group);
  const storageKey = `tass-menu-${submenu.id}`;
  let keyboard = false;
  let handoff = null;

  const setOpen = (open) => {
    if (open) {
      closeOthers();
      checkPublished(submenu);
    }
    toggle.setAttribute('aria-expanded', String(open));
    submenu.hidden = !open;
  };
  const close = () => {
    handoff = null;
    setOpen(false);
  };

  function restore() {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(storageKey));
      sessionStorage.removeItem(storageKey);
    } catch {
      return;
    }
    if (saved?.path !== location.pathname || saved.desktop !== desktop.matches) return;
    if (!saved.desktop) menu.setAttribute('aria-expanded', 'true');
    setOpen(true);
    keyboard = saved.keyboard;
    if (keyboard) {
      $$('a', submenu).find((link) => link.pathname === saved.path)?.focus({ preventScroll: true });
    } else if (saved.desktop) {
      const target = document.elementFromPoint(saved.x, saved.y);
      if (!group.contains(target)) close();
    }
  }

  toggle.addEventListener('click', () => {
    if (submenu.hidden) {
      setOpen(true);
      // On a phone, a menu closing above can move this one out of view.
      if (!desktop.matches) group.firstElementChild.scrollIntoView({ block: 'nearest' });
    } else close();
  });
  group.addEventListener('pointerenter', (event) => {
    if (desktop.matches && event.pointerType === 'mouse') setOpen(true);
  });
  group.addEventListener('pointerdown', () => { keyboard = false; });
  group.addEventListener('pointerleave', (event) => {
    if (desktop.matches && event.pointerType === 'mouse' &&
        !(keyboard && submenu.contains(document.activeElement))) close();
  });
  group.addEventListener('focusout', (event) => {
    if (!desktop.matches && !keyboard) return;
    if (event.relatedTarget && !group.contains(event.relatedTarget)) close();
  });
  group.addEventListener('click', (event) => {
    const destination = event.target.closest(submenuLink);
    if (!destination || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    handoff = {
      path: destination.pathname,
      desktop: desktop.matches,
      keyboard: event.detail === 0,
      x: event.clientX,
      y: event.clientY,
    };
  });
  group.addEventListener('keydown', (event) => {
    keyboard = true;
    if (event.key === 'Escape' && !submenu.hidden) {
      event.stopPropagation();
      close();
      toggle.focus();
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = event.key === 'ArrowDown';
      const links = $$('a', submenu);
      const focused = links.indexOf(document.activeElement);
      const index = focused < 0 ? (next ? 0 : links.length - 1)
        : (focused + (next ? 1 : -1) + links.length) % links.length;
      setOpen(true);
      links[index].focus();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  document.addEventListener('pointerover', (event) => {
    if (desktop.matches && event.pointerType === 'mouse' && !keyboard && !group.contains(event.target)) close();
  });
  document.addEventListener('pointerdown', (event) => {
    if (group.contains(event.target)) return;
    keyboard = false;
    // In the phone menu, closing here would move the tab being tapped before the tap lands.
    if (desktop.matches || !event.target.closest('#main-nav')) close();
  });
  desktop.addEventListener('change', close);
  window.addEventListener('pagehide', () => {
    if (!handoff) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify(handoff)); } catch { /* Storage may be disabled. */ }
    handoff = null;
  });
  return { close, restore };
}

// Static pages carry empty placeholders; episode pages arrive already filled in by the server.
function mountChrome() {
  const header = $('#site-header');
  if (header && !header.children.length) header.innerHTML = headerHTML(header.dataset.page || '', location.pathname);
  const menu = $('.header__menu');
  if (menu) {
    const dropdowns = [];
    for (const group of $$('.header__interviews')) {
      const dropdown = mountDropdown(group, menu, () => dropdowns.forEach((other) => { if (other !== dropdown) other.close(); }));
      dropdowns.push(dropdown);
    }
    dropdowns.forEach(({ restore }) => restore());
    const closeMenu = () => {
      menu.setAttribute('aria-expanded', 'false');
      dropdowns.forEach(({ close }) => close());
    };
    menu.addEventListener('click', () => {
      if (menu.getAttribute('aria-expanded') === 'true') closeMenu();
      else menu.setAttribute('aria-expanded', 'true');
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        closeMenu();
        dropdowns.forEach(({ restore }) => restore());
      }
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menu.focus();
      }
    });
    $('#main-nav').addEventListener('click', (event) => {
      if (event.target.closest('a') && !event.target.closest(submenuLink)) closeMenu();
    });
  }
  const footer = $('#site-footer');
  if (footer) footer.outerHTML = footerHTML();
  if (!$('#player')) document.body.insertAdjacentHTML('beforeend', playerHTML());
}
if (isBrowser) mountChrome();

/* ---------- mini player (keeps your place across pages) ---------- */
function createPlayer() {
  const el = $('#player');
  const audio = $('#audio');
  const seek = $('#player-seek');
  const toggle = $('#player-toggle');
  const time = $('#player-time');
  const KEY = 'tass-player';
  const listeners = new Set();
  let current = null, seeking = false, pendingTime = null, lastSave = 0, resumable = false;

  const store = {
    get() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } },
    set(v) { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } },
  };
  const save = () => { if (current) store.set({ ep: current, t: pendingTime ?? audio.currentTime ?? 0 }); };
  const isPlaying = () => !audio.paused && !audio.ended;

  function emit() {
    const playing = isPlaying();
    el.classList.toggle('playing', playing);
    el.classList.toggle('resumable', resumable);
    toggle.setAttribute('aria-label', resumable && current ? `Resume ${current.guest}` : playing ? 'Pause' : 'Play');
    listeners.forEach((fn) => fn({ id: current && current.id, playing }));
  }
  function show() {
    if (!el.hidden && el.classList.contains('open')) return;
    el.hidden = false;
    document.body.classList.add('has-player');
    void el.offsetWidth; // commit the off-screen position so the slide-up runs
    el.classList.add('open');
  }
  function load(ep, t = 0) {
    current = ep;
    // "#t=95" tells the browser where to start; loadedmetadata below sets it too, for older browsers.
    audio.src = t > 0 ? `${ep.audio}#t=${Math.floor(t)}` : ep.audio;
    $('#player-title').textContent = join(ep.guest, epLabel(ep));
    $('#player-art').src = ep.image || LOGO;
    $('#player-art').alt = `${ep.guest} on ${SHOW_NAME}`;
    seek.value = 0;
    time.textContent = fmtTime(t);
    pendingTime = t > 0 ? t : null;
  }
  audio.addEventListener('loadedmetadata', () => {
    if (pendingTime != null) { audio.currentTime = pendingTime; pendingTime = null; }
  });

  // Toggle: play this episode, or pause/resume it if it's already loaded.
  function play(ep) {
    if (!ep || !ep.audio) return;
    if (current && current.id === ep.id && audio.getAttribute('src')) {
      if (audio.paused) audio.play().catch(() => {}); else audio.pause();
    } else {
      load(ep);
      audio.play().catch(() => {});
    }
    resumable = false;
    show(); emit(); save();
  }
  // Start: like play(), but never pauses (for "Play the latest episode").
  function start(ep) {
    if (current && ep && current.id === ep.id && isPlaying()) { show(); return; }
    play(ep);
  }
  function close() {
    current = null; // first, so the pause below doesn't save the episode again
    store.set(null);
    audio.pause();
    el.classList.remove('open');
    document.body.classList.remove('has-player');
    setTimeout(() => { if (!el.classList.contains('open')) el.hidden = true; }, reduceMotion ? 0 : 600);
  }

  ['play', 'pause', 'ended'].forEach((ev) => audio.addEventListener(ev, () => {
    if (ev === 'play') resumable = false;
    emit(); save();
  }));
  audio.addEventListener('timeupdate', () => {
    if (!seeking && audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
    time.textContent = fmtTime(audio.currentTime);
    const now = Date.now();
    if (now - lastSave > 2000) { lastSave = now; save(); }
  });
  seek.addEventListener('input', () => {
    seeking = true;
    if (audio.duration) time.textContent = fmtTime((seek.value / 100) * audio.duration);
  });
  seek.addEventListener('change', () => {
    if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
    seeking = false;
  });
  toggle.addEventListener('click', () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
  $('#player-close').addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.hidden && !document.querySelector('dialog[open]')) close();
  });
  window.addEventListener('pagehide', save);

  // Coming from another page: show where you were, with a Resume button (browsers block autoplay).
  const saved = store.get();
  if (saved && saved.ep && saved.ep.audio) {
    load(saved.ep, saved.t || 0);
    audio.preload = 'metadata';
    resumable = true;
    show(); emit();
  }

  return {
    play, start, close,
    get current() { return current; },
    isPlaying: (id) => !!current && current.id === id && isPlaying(),
    onChange(fn) { listeners.add(fn); fn({ id: current && current.id, playing: isPlaying() }); },
  };
}
export const player = isBrowser ? createPlayer() : null;

// Wire a "Play episode" button: plays/pauses that episode and keeps its label in sync.
export function bindPlayButton(btn, ep) {
  if (!btn || !player) return;
  if (!ep || !ep.audio) { btn.hidden = true; return; }
  btn.hidden = false;
  btn.disabled = false;
  const label = btn.querySelector('.label');
  const idle = label ? label.textContent : '';
  btn.addEventListener('click', () => player.play(ep));
  player.onChange(({ id, playing }) => {
    const on = playing && id === ep.id;
    btn.classList.toggle('playing', on);
    if (label) label.textContent = on ? 'Pause' : idle;
  });
}

/* ---------- episodes from the feed (memoised: one fetch per page) ---------- */
const SAMPLE = () => [
  ['Sample: From the academy nets to the national team', 41],
  ['Sample: Building a club from the ground up', 38],
  ['Sample: Life on the WNBA bench', 44],
  ['Sample: The long road through the qualifying rounds in tennis', 39],
  ['Sample: Ninety miles an hour and a second chance in baseball', 42],
  ['Sample: What the marathon teaches you', 37],
  ['Sample: Captaincy at twenty-one in cricket', 40],
  ['Sample: Telling football stories online', 36],
].map(([title, minutes], i) => ({
  id: `sample${i}`, title, guest: `Sample guest ${i + 1}`, html: `<p>${title}.</p>`, text: title, quote: '',
  audio: '', image: LOGO, feedNum: null, seconds: minutes * 60, minutes, link: '', youtube: '',
  date: new Date(Date.now() - i * 864e6), sport: /cricket/i.test(title) ? 'Cricket' : /football|club/i.test(title) ? 'Football'
    : /wnba/i.test(title) ? 'Basketball' : /tennis/i.test(title) ? 'Tennis' : /baseball/i.test(title) ? 'Baseball' : 'Athletics',
}));

let episodesPromise = null;
export function loadEpisodes() {
  if (episodesPromise) return episodesPromise;
  episodesPromise = (async () => {
    const sources = [];
    if (/^https?:$/.test(location.protocol)) sources.push('/feed');
    sources.push(FEED_URL);
    for (const src of sources) {
      try {
        const res = await fetch(src, { cache: 'no-cache' });
        if (!res.ok) continue;
        const all = parseFeed(await res.text());
        if (!all.length) continue;
        const episodes = interviewsOnly(all, EPISODE_SETTINGS);
        return { episodes, sample: false };
      } catch (err) { /* try the next source */ }
    }
    return { episodes: interviewsOnly(SAMPLE(), EPISODE_SETTINGS), sample: true };
  })();
  return episodesPromise;
}

if (isBrowser) {

  // Links written into a page's HTML take their address from the settings above.
  $$('[data-link]').forEach((a) => { const href = LINKS[a.dataset.link]; if (href) a.href = href; });
  $$('[data-mailto]').forEach((a) => { a.href = mailto(a.dataset.mailto); });
  $$('[data-email]').forEach((el) => { el.textContent = EMAIL; });

  // Artwork is square: fill the square box. Anything that isn't is shown whole on dark.
  const checkArt = (img) => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    img.classList.toggle('art--contain', Math.abs(img.naturalWidth / img.naturalHeight - 1) > 0.02);
  };
  document.addEventListener('load', (e) => { if (e.target.matches && e.target.matches('img.art')) checkArt(e.target); }, true);
  $$('img.art').forEach((img) => { if (img.complete) checkArt(img); });

}
