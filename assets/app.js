/* ==========================================================================
   The Ananya Subramanian Show — site script
   --------------------------------------------------------------------------
   SETTINGS: everything you are likely to change lives in this block.
   ========================================================================== */

// Your podcast RSS feed (Spotify for Creators / Anchor). The page first tries
// /feed (the Cloudflare Pages Function), then this URL, then sample episodes.
const FEED_URL = 'https://anchor.fm/s/1060d0c44/podcast/rss';

// INTERVIEWS ONLY ----------------------------------------------------------
// 1) Hide any episode whose TITLE has a word starting with one of these
//    (case-insensitive). 'analy' catches analysis, analyst, analytics, etc.
const EXCLUDE_WORDS = ['analy'];

// 2) Hide any episode shorter than this many minutes. The old match-analysis
//    episodes in the feed run 2–7 minutes; every interview runs 11+.
//    Set to 0 to switch this rule off.
const MIN_MINUTES = 10;

// 3) Hide specific episodes by exact title (quotes/case don't matter) or by
//    the feed's own episode number (itunes:episode), e.g. 12.
const HIDE_EPISODES = [
  'Bay Area Women’s Open Final & Third-Place Match: Results, Standout Performances & Takeaways with Amal',
  'Bay Area Women’s Open Day 1 & 2: Results, Performances & What Stood Out',
  'MLC Preview with Amal: Teams, Storylines & What’s Ahead',
  "Women's T20 World Cup 2026 Preview: India's Chances, Key Players & Predictions with Dishaa",
];

// 4) Always show these episodes (exact titles), even if a rule above hides them.
//    Useful for an interview whose title happens to contain "analytics".
const SHOW_EPISODES = [
  // 'From IPL Analytics to Building American Cricket | Unni Krishnan',
];

// Number the remaining interviews 1, 2, 3… (oldest = 1) with no gaps.
const RENUMBER = true;

// Your channels. These two are used everywhere: the pillars, the host strip's
// Instagram button, the footer's YouTube button, and "Watch on YouTube" on this
// week's card when the episode's show notes have no YouTube link of their own.
const YOUTUBE_URL = 'https://www.youtube.com/@TheAnanyaSubramanianShow';
const INSTAGRAM_URL = 'https://www.instagram.com/theananyasubramanianshow/';

// All your links. Empty ones are TODO: until filled in, Spotify / Apple point
// to a search for the show.
const LINKS = {
  linkedin: 'https://www.linkedin.com/in/ananya-subramanian-3b38621aa/',
  youtube: YOUTUBE_URL,
  instagram: INSTAGRAM_URL,
  spotify: '',   // TODO: e.g. 'https://open.spotify.com/show/XXXXXXXX'
  apple: '',     // TODO: e.g. 'https://podcasts.apple.com/us/podcast/…/idXXXXXXXX'
};

// How many guest tiles to show at first, and per "Show more guests".
const PAGE_SIZE = 8;

// NEWSLETTER ("Sign me up" popup + footer link) ----------------------------
// TODO: paste the form-action URL from your email service (Buttondown, Kit,
// Mailchimp, Substack, …). While this is empty, the popup and link stay hidden.
const NEWSLETTER_FORM_URL = '';
// The name your service expects for the email field (usually 'email';
// Mailchimp uses 'EMAIL').
const NEWSLETTER_EMAIL_FIELD = 'email';
// Seconds before the popup opens by itself (once per visitor, then again after 30 days).
const NEWSLETTER_DELAY_SECONDS = 20;

/* ========================================================================== */

(() => {
  'use strict';

  const ITUNES = 'http://www.itunes.com/dtds/podcast-1.0.dtd';
  const CONTENT = 'http://purl.org/rss/1.0/modules/content/';
  const LOGO = 'assets/logo.png';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const SPORTS = [
    ['Cricket', /\b(cricket\w*|ipl|bbl|the hundred|mlc|milc|wpl|t20\w*|odi|test match)\b/i],
    ['Football', /\b(football|soccer|premier league|nwsl|mls)\b/i],
    ['Basketball', /\b(basketball|nba|wnba)\b/i],
    ['Tennis', /\btennis\b/i],
    ['Baseball', /\b(baseball|mlb)\b/i],
    ['Athletics', /\b(track|athletics|marathon|olympic\w*)\b/i],
  ];
  const OTHER = 'Other';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const htmlToText = (html) => {
    if (!html) return '';
    const text = new DOMParser().parseFromString(html, 'text/html').body.textContent || '';
    return text
      .replace(/https?:\/\/\S+|www\.\S+/gi, '')
      .replace(/\s+([.,;:!?])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  };
  const fmtTime = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
  };
  const durationToSeconds = (d) => {
    if (!d) return 0;
    d = d.trim();
    if (/^\d+$/.test(d)) return +d;
    return d.split(':').map(Number).reduce((acc, n) => acc * 60 + (n || 0), 0);
  };
  const child = (el, local, ns) => Array.from(el.children).find((n) => n.localName === local && (!ns || n.namespaceURI === ns));
  const text = (el, local, ns) => { const n = el && child(el, local, ns); return n ? n.textContent.trim() : ''; };

  /* ---------- guest name from the title ---------- */
  const NAME_WORD = "[A-Z][\\p{L}.'’\\-]*";
  const NAME = `${NAME_WORD}(?:\\s(?:van|de|da|von|der|del)\\s${NAME_WORD}|\\s${NAME_WORD}){0,2}`;
  const STOP = new Set(['usa', 'us', 'ipl', 'mlc', 'cricket', 'world', 'team', 'the', 'american', 'college', 'journey', 'cup',
    'from', 'building', 'beyond', 'inside', 'leading', "women's", 'breaking', 'making', 'understanding', 'talking', 'reading',
    'how', 'why', 'what', 'when', 'where', 'who', 'women', 'men', 'across', 'more', 'six', 'sixes', 'over', 'india', "india's", 'test', 'league', 'academy', 'show', 'podcast', 'episode']);
  const isName = (s) => {
    const words = s.trim().split(/\s+/);
    if (words.length < 2 || words.length > 4 || s.length > 32) return false;
    return words.every((w) => /^(van|de|da|von|der|del)$/.test(w) || (new RegExp(`^${NAME_WORD}$`, 'u').test(w) && !STOP.has(norm(w))));
  };
  const PREFIX = /^(?:(?:USA|US|India|Team)\s+)?(?:U-?19\s+)?(?:Star|Captain|Bowler|Batter|Coach|Owner|Founder)\s+/;
  function guestFromTitle(title) {
    const t = title.replace(/\s+/g, ' ').trim();
    let m;
    if ((m = t.match(/\b(?:ft\.?|feat\.?|featuring)\s+([^|:–—]+)$/i))) return m[1].trim();
    if ((m = t.match(new RegExp(`\\bwith\\s+(${NAME})\\s*(?:\\([^)]*\\))?$`, 'u')))) return m[1];
    const parts = t.split(/\s*(?:\||:|—|–)\s*/);
    for (const p of parts) {
      const seg = p.replace(PREFIX, '');
      if ((m = seg.match(new RegExp(`^(${NAME})\\s+on\\b`, 'u'))) && !STOP.has(norm(m[1].split(' ')[0]))) return m[1];
    }
    if ((m = t.match(new RegExp(`(${NAME})[’']s\\s+(?:Journey|Untold|Full|Incredible|Cricket|Breakout|Story|Road|Path|Rise|\\d)`, 'u')))) {
      const words = m[1].split(' ');
      while (words.length && STOP.has(norm(words[0]))) words.shift();
      const full = words.join(' ');
      if (/^Coach\s\S/.test(full)) return full;
      const name = full.replace(PREFIX, '');
      if (isName(name)) return name;
    }
    for (const p of parts) if (isName(p.replace(PREFIX, ''))) return p.replace(PREFIX, '');
    return '';
  }

  function sportOf(title, desc) {
    for (const [name, re] of SPORTS) if (re.test(title)) return name;
    for (const [name, re] of SPORTS) if (re.test(desc)) return name;
    return OTHER;
  }

  // Name shown on the cover and tiles: the matcher above first, then the text
  // after "with", or before " | " / " - ", then the whole title.
  function displayGuest(title) {
    const found = guestFromTitle(title);
    if (found) return found;
    let m;
    if ((m = title.match(/\bwith\s+(.+)$/i)) && m[1].length <= 40) return m[1].trim();
    for (const sep of [' | ', ' - ']) {
      const i = title.indexOf(sep);
      if (i > 0 && i <= 40) return title.slice(0, i).trim();
    }
    return title;
  }

  // Cover quote: the first sentence of the show notes (no emoji or hashtags).
  function quoteOf(desc) {
    if (!desc) return '';
    const clean = desc.replace(/^[^\p{L}\p{N}“"']+/u, '').replace(/#\w+/g, '').trim();
    const first = (clean.match(/^.+?[.!?](?=\s|$)/) || [clean])[0].trim();
    if (first.length <= 200) return first;
    return first.slice(0, 200).replace(/\s+\S*$/, '') + '…';
  }

  /* ---------- feed parsing ---------- */
  function parseFeed(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Feed is not valid XML');
    const channel = doc.querySelector('channel');
    if (!channel) throw new Error('No channel in feed');
    const chImgEl = child(channel, 'image', ITUNES);
    const chImg = (chImgEl && chImgEl.getAttribute('href')) || text(child(channel, 'image') || null, 'url') || LOGO;

    return Array.from(channel.getElementsByTagName('item')).map((item, i) => {
      const title = text(item, 'title').replace(/\s+/g, ' ').trim();
      const rawHtml = text(item, 'encoded', CONTENT) || text(item, 'description') || text(item, 'summary', ITUNES);
      const desc = htmlToText(rawHtml);
      const enclosure = child(item, 'enclosure');
      const imgEl = child(item, 'image', ITUNES);
      const yt = (rawHtml.match(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|live\/|shorts\/|embed\/)|youtu\.be\/)[\w\-?=&;.%]+/i) || [])[0];
      const seconds = durationToSeconds(text(item, 'duration', ITUNES));
      const epNum = parseInt(text(item, 'episode', ITUNES), 10);
      const pub = new Date(text(item, 'pubDate'));
      return {
        id: 'ep' + i,
        title,
        guest: displayGuest(title),
        quote: quoteOf(desc) || title,
        audio: enclosure ? enclosure.getAttribute('url') : '',
        image: (imgEl && imgEl.getAttribute('href')) || chImg || LOGO,
        feedNum: isNaN(epNum) ? null : epNum,
        seconds,
        minutes: seconds ? Math.round(seconds / 60) : null,
        date: isNaN(pub) ? null : pub,
        link: text(item, 'link'),
        youtube: yt ? yt.replace(/&amp;/g, '&') : '',
        sport: sportOf(title, desc),
      };
    });
  }

  /* ---------- interviews-only filter (runs before anything renders) ---------- */
  function interviewsOnly(episodes) {
    const wordRes = EXCLUDE_WORDS.filter(Boolean).map((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu'));
    const hideTitles = new Set(HIDE_EPISODES.filter((h) => typeof h === 'string').map(norm));
    const hideNums = new Set(HIDE_EPISODES.filter((h) => typeof h === 'number' || /^\d+$/.test(h)).map(Number));
    const showTitles = new Set(SHOW_EPISODES.map(norm));

    const kept = episodes.filter((ep) => {
      if (showTitles.has(norm(ep.title))) return true;
      if (wordRes.some((re) => re.test(ep.title))) return false;
      if (hideTitles.has(norm(ep.title))) return false;
      if (ep.feedNum != null && hideNums.has(ep.feedNum)) return false;
      if (MIN_MINUTES > 0 && ep.minutes != null && ep.minutes < MIN_MINUTES) return false;
      return true;
    });

    kept.sort((a, b) => (b.date || 0) - (a.date || 0));
    kept.forEach((ep, i) => { ep.num = RENUMBER ? kept.length - i : ep.feedNum; });
    return kept;
  }

  /* ---------- sample episodes (offline preview only) ---------- */
  const SAMPLE = [
    ['Sample: From the academy nets to the national team', 'Cricket', 41],
    ['Sample: Building a club from the ground up', 'Football', 38],
    ['Sample: Life on the WNBA bench', 'Basketball', 44],
    ['Sample: The long road through the qualifying rounds', 'Tennis', 39],
    ['Sample: Ninety miles an hour and a second chance', 'Baseball', 42],
    ['Sample: What the marathon teaches you', 'Athletics', 37],
    ['Sample: Captaincy at twenty-one', 'Cricket', 40],
    ['Sample: Telling sport stories online', 'Football', 36],
  ].map(([title, sport, minutes], i) => ({
    id: 'sample' + i, title, guest: `Sample guest ${i + 1}`, sport, minutes, seconds: minutes * 60,
    quote: title.replace('Sample: ', ''), audio: '', image: LOGO, feedNum: null, link: '', youtube: '',
    date: new Date(Date.now() - i * 864e6),
  }));

  async function loadEpisodes() {
    const sources = [];
    if (/^https?:$/.test(location.protocol)) sources.push('/feed');
    sources.push(FEED_URL);
    for (const src of sources) {
      try {
        const res = await fetch(src, { cache: 'no-cache' });
        if (!res.ok) continue;
        const all = parseFeed(await res.text());
        if (!all.length) continue;
        return { episodes: interviewsOnly(all), sample: false };
      } catch (err) { /* try the next source */ }
    }
    return { episodes: interviewsOnly(SAMPLE), sample: true };
  }

  /* ---------- small display helpers ---------- */
  const sportLabel = (s) => (s === OTHER ? 'Interview' : s);
  const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const epLabel = (ep) => (ep.num != null ? `Ep. ${ep.num}` : '');
  const join = (...bits) => bits.filter(Boolean).join(' · ');

  // Shrink an element's font-size until it fits its box (no sideways overflow,
  // at most `lines` lines). Runs again on resize and once web fonts load.
  function fitText(el, { lines = 3, min = 24 } = {}) {
    if (!el) return;
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize);
    const tooBig = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || size;
      return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > lh * lines + 4;
    };
    let guard = 80;
    while (tooBig() && size > min && guard--) {
      size = Math.max(min, size * 0.94);
      el.style.fontSize = `${size}px`;
    }
  }

  /* ---------- state ---------- */
  const state = { all: [], cover: null, previous: [], filter: 'All', shown: PAGE_SIZE };

  /* ---------- 3. ON AIR card: "Episode N with [newest guest]" ---------- */
  function renderOnAir(ep) {
    const el = $('#onair-ep');
    if (!ep) { el.textContent = ''; return; }
    el.textContent = ep.num != null ? `Episode ${ep.num} with ${ep.guest}` : `Latest episode with ${ep.guest}`;
  }

  /* ---------- 4. previous guests ---------- */
  function tile(ep, i) {
    const meta = join(sportLabel(ep.sport), epLabel(ep), ep.date ? dateFmt.format(ep.date) : '');
    const playable = !!ep.audio;
    const tag = playable ? 'button' : 'div';
    const attrs = playable
      ? `type="button" data-play="${ep.id}" aria-label="Play ${esc(join(epLabel(ep), ep.guest))}"`
      : '';
    return `
      <${tag} class="tile${audio.dataset.id === ep.id ? ' is-playing' : ''}" ${attrs} style="--d:${i % PAGE_SIZE}">
        <span class="tile__media">
          <img class="art" src="${esc(ep.image)}" alt="" loading="lazy" decoding="async" width="400" height="400">
        </span>
        <span class="tile__name">${esc(ep.guest)}</span>
        <span class="tile__meta">${esc(meta)}</span>
      </${tag}>`;
  }

  function filtered() {
    return state.previous.filter((ep) => state.filter === 'All' || ep.sport === state.filter);
  }

  function renderTiles() {
    const list = filtered();
    const grid = $('#tiles');
    grid.innerHTML = list.length
      ? list.slice(0, state.shown).map(tile).join('')
      : '<p class="empty">More guests coming soon.</p>';
    $('#guests-count').textContent = `${list.length} conversation${list.length === 1 ? '' : 's'}`;
    $('#more').hidden = state.shown >= list.length;
    observe(grid);
  }

  function renderChips() {
    const present = new Set(state.previous.map((e) => e.sport));
    const sports = [...SPORTS.map(([n]) => n), OTHER].filter((s) => present.has(s));
    const chips = $('#chips');
    // A single sport needs no filter row.
    chips.hidden = sports.length < 2;
    chips.innerHTML = ['All', ...sports].map((s) =>
      `<button class="chip" type="button" data-sport="${esc(s)}" aria-pressed="${s === state.filter}">${esc(s === OTHER ? 'Other' : s)}</button>`).join('');
  }

  /* ---------- 4. this week's guest ---------- */
  function renderWeek(ep) {
    const section = $('#week');
    if (!ep) { section.hidden = true; return; }
    section.hidden = false;
    const img = $('#week-img');
    img.src = ep.image;
    img.alt = `Episode artwork: ${ep.title}`;
    $('#week-meta').textContent = join(epLabel(ep), sportLabel(ep.sport), ep.minutes ? `${ep.minutes} min` : '');
    $('#week-name').textContent = ep.guest;
    const q = $('#week-quote');
    const quote = ep.quote && ep.quote !== ep.title ? ep.quote : '';
    q.textContent = quote ? `“${quote}”` : '';
    q.hidden = !quote;
    $('#week-play').hidden = !ep.audio;
    const yt = $('#week-yt');
    // The episode's own video if its show notes link one, otherwise the channel.
    const ytHref = ep.youtube || LINKS.youtube;
    yt.hidden = !ytHref;
    if (ytHref) {
      yt.href = ytHref;
      yt.setAttribute('aria-label', ep.youtube
        ? `Watch this episode with ${ep.guest} on YouTube (opens in a new tab)`
        : 'Watch The Ananya Subramanian Show on YouTube (opens in a new tab)');
    }
    fitText($('#week-name'), { lines: 3, min: 30 });
  }

  function render(episodes, isSample) {
    state.all = episodes;
    $('#feed-status').textContent = isSample ? 'Showing sample guests: the live feed could not be reached.' : '';
    state.cover = episodes[0] || null;
    $('#play-latest').disabled = !(state.cover && state.cover.audio);
    renderOnAir(state.cover);
    renderWeek(state.cover);
    state.previous = episodes.slice(1); // everyone before this week's guest
    renderChips();
    renderTiles();
  }

  $('#chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sport]');
    if (!b) return;
    state.filter = b.dataset.sport;
    state.shown = PAGE_SIZE;
    $$('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    renderTiles();
  });
  $('#more').addEventListener('click', () => {
    const first = state.shown;
    state.shown += PAGE_SIZE;
    renderTiles();
    const next = $$('#tiles .tile')[first];
    if (next) next.focus({ preventScroll: true });
  });

  /* ---------- 8. mini player ---------- */
  const player = $('#player');
  const audio = $('#audio');
  const seek = $('#player-seek');
  const toggle = $('#player-toggle');
  let seeking = false;

  function syncPlaying() {
    const playing = !audio.paused && !audio.ended;
    const id = audio.dataset.id;
    player.classList.toggle('playing', playing);
    toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $$('#tiles .tile').forEach((t) => t.classList.toggle('is-playing', t.dataset.play === id));
    const weekOn = playing && state.cover && id === state.cover.id;
    $('#week-play').classList.toggle('playing', !!weekOn);
    $('#week-play .label').textContent = weekOn ? 'Pause' : 'Play episode';
  }

  function playEpisode(ep) {
    if (!ep || !ep.audio) return;
    if (audio.dataset.id === ep.id) {
      if (audio.paused) audio.play().catch(() => {}); else audio.pause();
    } else {
      audio.src = ep.audio;
      audio.dataset.id = ep.id;
      $('#player-title').textContent = join(ep.guest, epLabel(ep));
      $('#player-art').src = ep.image;
      seek.value = 0;
      $('#player-time').textContent = '0:00';
      audio.play().catch(() => {});
    }
    player.hidden = false;
    document.body.classList.add('has-player');
    void player.offsetWidth; // commit the off-screen position so the slide-up runs
    player.classList.add('open');
    syncPlaying();
  }

  function closePlayer() {
    audio.pause();
    player.classList.remove('open');
    document.body.classList.remove('has-player');
    setTimeout(() => { if (!player.classList.contains('open')) player.hidden = true; }, reduceMotion ? 0 : 600);
  }

  ['play', 'pause', 'ended'].forEach((ev) => audio.addEventListener(ev, syncPlaying));
  audio.addEventListener('timeupdate', () => {
    if (!seeking && audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
    $('#player-time').textContent = fmtTime(audio.currentTime);
  });
  seek.addEventListener('input', () => {
    seeking = true;
    if (audio.duration) $('#player-time').textContent = fmtTime((seek.value / 100) * audio.duration);
  });
  seek.addEventListener('change', () => {
    if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
    seeking = false;
  });
  toggle.addEventListener('click', () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
  $('#player-close').addEventListener('click', closePlayer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !player.hidden) closePlayer(); });

  // Intro button always starts (or resumes) the newest episode, never pauses it.
  $('#play-latest').addEventListener('click', () => {
    const ep = state.cover;
    if (ep && audio.dataset.id === ep.id && !audio.paused) { player.hidden = false; return; }
    playEpisode(ep);
  });

  /* ---------- 2. intro video ---------- */
  (function introVideo() {
    const v = $('#intro-video');
    const btn = $('#intro-pause');
    if (!v || reduceMotion) return; // reduced motion: the poster image stays, no video loads
    const wide = window.matchMedia('(min-width: 601px)');
    let userPaused = false;
    const pick = () => {
      const src = wide.matches ? v.dataset.landscape : v.dataset.vertical;
      if (v.dataset.current === src) return;
      v.dataset.current = src;
      v.classList.remove('ready');
      v.poster = wide.matches ? v.dataset.posterLandscape : v.dataset.posterVertical;
      v.src = src;
      v.load();
      if (!userPaused) v.play().catch(() => {});
    };
    v.addEventListener('playing', () => { v.classList.add('ready'); btn.hidden = false; });
    v.addEventListener('pause', () => { btn.classList.add('paused'); btn.setAttribute('aria-label', 'Play intro video'); });
    v.addEventListener('play', () => { btn.classList.remove('paused'); btn.setAttribute('aria-label', 'Pause intro video'); });
    btn.addEventListener('click', () => {
      userPaused = !v.paused;
      if (v.paused) v.play().catch(() => {}); else v.pause();
    });
    // Save battery: pause while scrolled out of view (unless the visitor paused it).
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        if (userPaused) return;
        if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
      }, { threshold: 0.15 }).observe(v);
    }
    if (wide.addEventListener) wide.addEventListener('change', pick); else wide.addListener(pick);
    pick();
  })();
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-play]');
    if (t) playEpisode(state.all.find((ep) => ep.id === t.dataset.play));
  });

  /* ---------- links ---------- */
  const showQ = encodeURIComponent('The Ananya Subramanian Show');
  const linkFor = {
    linkedin: LINKS.linkedin,
    instagram: LINKS.instagram,
    youtube: LINKS.youtube || `https://www.youtube.com/results?search_query=${showQ}`,
    spotify: LINKS.spotify || `https://open.spotify.com/search/${showQ}/podcasts`,
    apple: LINKS.apple || `https://podcasts.apple.com/us/search?term=${showQ}`,
    rss: FEED_URL,
  };
  $$('[data-link]').forEach((a) => {
    const href = linkFor[a.dataset.link];
    if (href) a.href = href; else a.remove();
  });
  $('#year').textContent = new Date().getFullYear();

  /* ---------- newsletter popup ---------- */
  (function newsletter() {
    const dlg = $('#newsletter');
    if (!NEWSLETTER_FORM_URL || !dlg || typeof dlg.showModal !== 'function') return; // stays hidden until set up
    const form = $('#newsletter-form');
    const KEY = 'tass-newsletter';
    const store = {
      get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
      set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    };
    form.action = NEWSLETTER_FORM_URL;
    $('#newsletter-email').name = NEWSLETTER_EMAIL_FIELD;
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
      setTimeout(() => { if (!document.querySelector('dialog[open]')) open(); }, NEWSLETTER_DELAY_SECONDS * 1000);
    }
  })();

  /* ---------- scroll reveals ---------- */
  const io = !reduceMotion && 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' })
    : null;
  function observe(root = document) {
    const targets = root.matches && root.matches('.reveal, .tile')
      ? [root]
      : $$('.reveal:not(.in), .tile:not(.in)', root);
    targets.forEach((el) => (io ? io.observe(el) : el.classList.add('in')));
  }
  observe();

  /* ---------- fit the header name ---------- */
  const refit = () => {
    fitText($('#brand-name'), { lines: 1, min: 12 });
    fitText($('#week-name'), { lines: 3, min: 30 });
  };

  /* ---------- artwork: square art fills its square box; anything else is shown whole ---------- */
  const checkArt = (img) => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    img.classList.toggle('art--contain', Math.abs(img.naturalWidth / img.naturalHeight - 1) > 0.02);
  };
  document.addEventListener('load', (e) => { if (e.target.matches && e.target.matches('img.art')) checkArt(e.target); }, true);
  $$('img.art').forEach((img) => { if (img.complete) checkArt(img); });
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(refit, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  refit();

  /* ---------- go ---------- */
  loadEpisodes().then(({ episodes, sample }) => render(episodes, sample));
})();
