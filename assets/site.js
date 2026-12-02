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
// Replace "TODO" with your show links. Until then, the home page hides these two
// buttons, and the footer and episode pages open a search for the show instead.
export const SPOTIFY_URL = 'TODO';          // e.g. 'https://open.spotify.com/show/XXXXXXXX'
export const APPLE_PODCASTS_URL = 'https://podcasts.apple.com/us/podcast/the-ananya-subramanian-show/id1820471552';   // e.g. 'https://podcasts.apple.com/us/podcast/…/idXXXXXXXX'

/* ---------- Guest names ---------- */
// Fixes names read wrongly from a title, by episode number. Used everywhere.
export const GUEST_NAME_OVERRIDES = {
  46: 'Nikhil',
  43: 'Sushant Modani',   // the title doesn't name the guest; the show notes do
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
  // 4) Always show these exact titles, even if a rule above hides them.
  SHOW_EPISODES: [
    // 'From IPL Analytics to Building American Cricket | Unni Krishnan',
  ],
  // Number the remaining interviews 1, 2, 3… (oldest = 1) with no gaps.
  RENUMBER: true,

  // SPORT TAGS. The sport mentioned most in an episode's title and full show notes
  // is picked automatically. To set one yourself, add its episode number (as shown
  // on the site), e.g. 51: 'Tennis'
  SPORT_OVERRIDES: {
  },
  // Leave blank for episodes without a sport match.
  DEFAULT_SPORT: '',
};

// NEWSLETTER ("Sign me up" popup + footer link). TODO: paste the form-action
// URL from your email service. While it's empty, the popup and link stay hidden.
export const NEWSLETTER = {
  FORM_URL: '',
  EMAIL_FIELD: 'email',   // Mailchimp uses 'EMAIL'
  DELAY_SECONDS: 20,      // the popup opens by itself once per visitor (again after 30 days)
};

/* ========================================================================== */

// Everything interviewsOnly() needs, in the browser and in the Functions.
export const EPISODE_SETTINGS = { ...FILTER, GUEST_NAME_OVERRIDES, NOT_GUEST_NAMES, SHOW_NAME };

import { privacyPolicyUrl, studioIsPublic } from './editorial.js';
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

export const LISTEN_LINKS = [
  ['YouTube', LINKS.youtube, `Watch ${SHOW_NAME} on YouTube`],
  ['Instagram', LINKS.instagram, `Follow ${SHOW_NAME} on Instagram`],
  ['Spotify', LINKS.spotify, `Listen to ${SHOW_NAME} on Spotify`],
  ['Apple Podcasts', LINKS.apple, `Listen to ${SHOW_NAME} on Apple Podcasts`],
  ['RSS', LINKS.rss, `${SHOW_NAME} RSS feed`],
];

/* ---------- shared markup: header, footer, mini player ---------- */
import { categoryPath, interviewCategories } from './discovery.js';

const NAV = [
  ['home', '/', 'Home'],
  ['guests', '/interviews', 'Interviews'],
  ['about', '/about', 'Meet Ananya'],
  ['the-show', '/the-show', 'The Show'],
  ...(studioIsPublic ? [['studio', '/the-studio', 'The Studio']] : []),
  ['work', '/work-with-me', 'Work With Me'],
  ['be-a-guest', '/be-a-guest', 'Be a Guest'],
];

export function headerHTML(page, path = '') {
  const links = NAV.map(([key, href, label]) => {
    const current = key === page ? ' aria-current="page"' : '';
    if (key !== 'guests') return `<a href="${href}"${current}>${label}</a>`;

    const active = ['episode', 'interview-category'].includes(page) ? ' data-active' : '';
    const destinations = [[href, 'All Interviews'], ...interviewCategories.map(({ slug, title }) => [categoryPath(slug), title])];
    const submenu = destinations.map(([url, title]) => {
      const selected = page === 'interview-category' && url === path ? ' aria-current="page"'
        : page === 'guests' && url === href ? ' data-active' : '';
      return `<li><a href="${url}"${selected}>${esc(title)}</a></li>`;
    }).join('');
    return `<div class="header__interviews">
      <div class="header__interviews-label">
        <a href="${href}"${current}${active}>${label}</a>
        <button class="header__submenu-toggle" type="button" aria-label="Interview categories" aria-expanded="false" aria-controls="interviews-submenu">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
      <ul class="header__submenu" id="interviews-submenu" hidden>${submenu}</ul>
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
  const pages = NAV.map(([, href, label]) => `<li><a href="${href}">${label}</a></li>`).join('');
  const listen = LISTEN_LINKS.map(([label, href, aria]) => `<li>${extLink(href, aria, label, 'btn btn--outline btn--sm')}</li>`).join('');
  return `
  <footer class="footer" id="footer" aria-labelledby="footer-title">
    <div class="footer__top">
      <div class="footer__brand">
        <span class="mark"><img src="/assets/logo-mark.png" alt="" width="40" height="40"></span>
        <div>
          <h2 class="footer__name" id="footer-title">${esc(SHOW_NAME)}</h2>
          <p class="footer__tagline">${esc(TAGLINE)}</p>
        </div>
      </div>
      <nav aria-label="Site"><ul class="footer__pages">${pages}</ul></nav>
    </div>
    <h3 class="footer__title">Listen and follow</h3>
    <ul class="footer__links">${listen}</ul>
    <p class="footer__contact"><a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a> · <a href="${esc(LINKS.linkedin)}">LinkedIn</a></p>
    ${privacyPolicyUrl ? `<p><a href="${esc(privacyPolicyUrl)}">Privacy Policy</a></p>` : ''}
    ${NEWSLETTER.FORM_URL ? '<button class="footer__email" type="button" data-newsletter>Get every episode by email</button>' : ''}
    <p class="footer__legal">© ${new Date().getFullYear()} ${esc(SHOW_NAME)} · ${esc(SITE_URL.replace(/^https?:\/\//, ''))}</p>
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

function newsletterHTML() {
  return `
  <dialog class="newsletter" id="newsletter" aria-labelledby="newsletter-title">
    <form class="newsletter__form" id="newsletter-form" method="post" target="_blank">
      <button class="newsletter__close" type="button" id="newsletter-close" aria-label="Close">${ICON.close}</button>
      <span class="mark"><img src="/assets/logo-mark.png" alt="${esc(SHOW_NAME)}" width="44" height="44"></span>
      <h2 class="newsletter__title" id="newsletter-title">Get every episode by email</h2>
      <p class="newsletter__text">A note when each new guest goes live.</p>
      <label class="newsletter__label" for="newsletter-email">Email address</label>
      <input class="newsletter__input" id="newsletter-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">
      <button class="btn btn--accent btn--lg" type="submit">Sign me up</button>
      <p class="newsletter__thanks" id="newsletter-thanks" role="status" hidden>Thanks! Check your inbox to confirm.</p>
    </form>
  </dialog>`;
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

const categoryLink = '#interviews-submenu a[href^="/interviews/"]';

function mountInterviewMenu(menu) {
  const group = $('.header__interviews');
  const toggle = $('.header__submenu-toggle', group);
  const submenu = $('#interviews-submenu');
  const desktop = matchMedia('(min-width: 1120px)');
  const links = $$('a', submenu);
  const storageKey = 'tass-interview-menu';
  let keyboard = false;
  let handoff = null;

  const setOpen = (open) => {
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
      links.find((link) => link.pathname === saved.path)?.focus({ preventScroll: true });
    } else if (saved.desktop) {
      const target = document.elementFromPoint(saved.x, saved.y);
      if (!group.contains(target)) close();
    }
  }

  toggle.addEventListener('click', () => {
    if (submenu.hidden) setOpen(true);
    else close();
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
    if (event.relatedTarget && !group.contains(event.relatedTarget)) close();
  });
  group.addEventListener('click', (event) => {
    const destination = event.target.closest(categoryLink);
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
    if (!group.contains(event.target)) close();
  });
  desktop.addEventListener('change', close);
  window.addEventListener('pagehide', () => {
    if (!handoff) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify(handoff)); } catch { /* Storage may be disabled. */ }
    handoff = null;
  });
  restore();
  return { close, restore };
}

// Static pages carry empty placeholders; episode pages arrive already filled in by the server.
function mountChrome() {
  const header = $('#site-header');
  if (header && !header.children.length) header.innerHTML = headerHTML(header.dataset.page || '', location.pathname);
  const menu = $('.header__menu');
  if (menu) {
    const interviewMenu = mountInterviewMenu(menu);
    const closeMenu = () => {
      menu.setAttribute('aria-expanded', 'false');
      interviewMenu.close();
    };
    menu.addEventListener('click', () => {
      if (menu.getAttribute('aria-expanded') === 'true') closeMenu();
      else menu.setAttribute('aria-expanded', 'true');
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        closeMenu();
        interviewMenu.restore();
      }
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menu.focus();
      }
    });
    $('#main-nav').addEventListener('click', (event) => {
      if (event.target.closest('a') && !event.target.closest(categoryLink)) closeMenu();
    });
  }
  const footer = $('#site-footer');
  if (footer) footer.outerHTML = footerHTML();
  if (!$('#player')) document.body.insertAdjacentHTML('beforeend', playerHTML());
  if (NEWSLETTER.FORM_URL && !$('#newsletter')) document.body.insertAdjacentHTML('beforeend', newsletterHTML());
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

/* ---------- newsletter popup ---------- */
function newsletter() {
  const dlg = $('#newsletter');
  if (!NEWSLETTER.FORM_URL || !dlg || typeof dlg.showModal !== 'function') return; // stays hidden until set up
  const form = $('#newsletter-form');
  const KEY = 'tass-newsletter';
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  form.action = NEWSLETTER.FORM_URL;
  $('#newsletter-email').name = NEWSLETTER.EMAIL_FIELD;
  const open = () => { if (!dlg.open) { $('#newsletter-thanks').hidden = true; dlg.showModal(); } };
  $$('[data-newsletter]').forEach((b) => { b.hidden = false; b.addEventListener('click', open); });
  $('#newsletter-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click on the backdrop
  dlg.addEventListener('close', () => store.set(KEY, String(Date.now())));
  form.addEventListener('submit', () => {
    store.set(`${KEY}-done`, '1');
    $('#newsletter-thanks').hidden = false;
    setTimeout(() => dlg.close(), 2500);
  });
  const last = Number(store.get(KEY)) || 0;
  if (!store.get(`${KEY}-done`) && Date.now() - last > 30 * 864e5) {
    setTimeout(() => { if (!document.querySelector('dialog[open]')) open(); }, NEWSLETTER.DELAY_SECONDS * 1000);
  }
}

/* ---------- start-up ---------- */
if (isBrowser) {
  newsletter();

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
