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
export const TAGLINE = 'Conversations across world sports.';
export const EMAIL = 'ananya.a.subramanian@gmail.com';

// Your channels: used by the pillars, the About page, episode pages and the footer.
export const YOUTUBE_URL = 'https://www.youtube.com/@TheAnanyaSubramanianShow';
export const INSTAGRAM_URL = 'https://www.instagram.com/theananyasubramanianshow/';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ananya-subramanian-3b38621aa/';
// Replace "TODO" with your show links. Until then, the home page hides these two
// buttons, and the footer and episode pages open a search for the show instead.
export const SPOTIFY_URL = 'TODO';          // e.g. 'https://open.spotify.com/show/XXXXXXXX'
export const APPLE_PODCASTS_URL = 'TODO';   // e.g. 'https://podcasts.apple.com/us/podcast/…/idXXXXXXXX'

/* ---------- Home page ----------
   Episode numbers below are the ones shown on the site. */

// "New here? Start with these." — episode numbers, in order, and a line for each.
export const START_HERE = [50, 49, 47];
export const START_HERE_NOTES = {
  50: 'From street cricket in Karachi to the USA jersey.',
  49: 'From Bengaluru to MLC champion.',
  47: 'Six balls. Six sixes. From Guyana to New York.',
};

// The big line under each card in "Behind the scoreline" is the first sentence of that
// episode's show notes. To write one yourself, add its episode number, e.g.
//   50: 'Four wickets on her first weekend in the USA jersey.',
export const HOOK_OVERRIDES = {
};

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
  // Used when no sport is mentioned anywhere.
  DEFAULT_SPORT: 'Cricket',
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

import { parseFeed, interviewsOnly, esc, join, epLabel, LOGO, slugify } from './episodes.js';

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
const NAV = [['home', '/', 'Home'], ['guests', '/guests', 'Guests'], ['the-show', '/the-show', 'The Show'], ['about', '/about', 'About Ananya'], ['be-a-guest', '/be-a-guest', 'Be a guest']];

// `page` = home | guests | the-show | about | be-a-guest | episode
export function headerHTML(page) {
  const links = NAV.map(([key, href, label]) => {
    const cur = key === page ? ' aria-current="page"' : (page === 'episode' && key === 'guests' ? ' aria-current="true"' : '');
    return `<a href="${href}"${cur}>${label}</a>`;
  }).join('');
  return `
    <div class="header__inner">
      <a class="brand" href="/"${page === 'home' ? ' aria-current="page"' : ''} aria-label="${esc(SHOW_NAME)}, home">
        <span class="mark"><img src="/assets/logo-mark.png" alt="" width="40" height="40"></span>
        <span class="brand__name" id="brand-name">${esc(SHOW_NAME)}</span>
      </a>
      <nav class="header__nav" aria-label="Main">${links}</nav>
      <a class="btn btn--ink btn--sm header__listen" href="${page === 'home' ? '#listen' : '/#listen'}">Listen</a>
    </div>`;
}

export function footerHTML() {
  const pages = [['/', 'Home'], ['/guests', 'Guests'], ['/the-show', 'The Show'], ['/about', 'About Ananya'], ['/be-a-guest', 'Be a guest']]
    .map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('');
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
    ${NEWSLETTER.FORM_URL ? '<button class="footer__email" type="button" data-newsletter>Get every episode by email <span aria-hidden="true">→</span></button>' : ''}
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

// Static pages carry empty placeholders; episode pages arrive already filled in by the server.
function mountChrome() {
  const header = $('#site-header');
  if (header && !header.children.length) header.innerHTML = headerHTML(header.dataset.page || '');
  // Phones: bring the current page's link into view, and fade the row's right edge while there's more to scroll.
  const nav = $('.header__nav');
  if (nav) {
    const fade = () => nav.classList.toggle('has-more', nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 2);
    const settle = () => {
      const here = $('[aria-current]', nav);
      if (here) {
        const n = nav.getBoundingClientRect(), h = here.getBoundingClientRect();
        if (h.right > n.right - 48) nav.scrollLeft += h.right - n.right + 48; // clear of the fade
      }
      fade();
    };
    nav.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', fade);
    settle();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  }
  const footer = $('#site-footer');
  if (footer) footer.outerHTML = footerHTML();
  if (!$('#player')) document.body.insertAdjacentHTML('beforeend', playerHTML());
  if (NEWSLETTER.FORM_URL && !$('#newsletter')) document.body.insertAdjacentHTML('beforeend', newsletterHTML());
}
if (isBrowser) mountChrome();

/* ---------- shrink-to-fit text ---------- */
export function fitText(el, { lines = 3, min = 24 } = {}) {
  if (!el) return;
  el.style.fontSize = '';
  let size = parseFloat(getComputedStyle(el).fontSize);
  const tooBig = () => {
    const lh = parseFloat(getComputedStyle(el).lineHeight) || size;
    return el.scrollWidth > el.clientWidth || el.scrollHeight > lh * lines + 4;
  };
  let guard = 80;
  while (tooBig() && size > min && guard--) {
    size = Math.max(min, size * 0.94);
    el.style.fontSize = `${size}px`;
  }
}
const fitters = [];
export const keepFitted = (fn) => { fitters.push(fn); fn(); };

/* ---------- scroll reveals ---------- */
const io = isBrowser && !reduceMotion && 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' })
  : null;
export function observe(root) {
  if (!isBrowser) return;
  root = root || document;
  const targets = root.matches && root.matches('.reveal, .tile') ? [root] : $$('.reveal:not(.in), .tile:not(.in)', root);
  targets.forEach((el) => {
    const r = el.getBoundingClientRect();
    const onScreen = r.width > 0 && r.top < window.innerHeight && r.bottom > 0;
    if (!io || onScreen) el.classList.add('in'); else io.observe(el);
  });
  // Safety net: nothing stays invisible for longer than this.
  if (io) setTimeout(() => targets.forEach((el) => { el.classList.add('in'); io.unobserve(el); }), 1500);
}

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
        // Local preview only: list every episode's detected sport in the browser console.
        if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
          console.table(episodes.map((ep) => ({ episode: ep.num, title: ep.title, sport: ep.sport })));
        }
        return { episodes, sample: false };
      } catch (err) { /* try the next source */ }
    }
    return { episodes: interviewsOnly(SAMPLE(), EPISODE_SETTINGS), sample: true };
  })();
  return episodesPromise;
}
export { slugify };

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
  observe();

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

  keepFitted(() => fitText($('#brand-name'), { lines: 1, min: 12 }));
  const refit = () => fitters.forEach((fn) => fn());
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(refit, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
}
