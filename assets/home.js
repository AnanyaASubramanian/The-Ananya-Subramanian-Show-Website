/* Home page: pixel-logo hero, start here, the episode carousel. The settings are at the top of site.js. */
import {
  $, $$, reduceMotion, loadEpisodes, player, bindPlayButton, observe, fitText, keepFitted, isSet, ICON,
  SPOTIFY_URL, APPLE_PODCASTS_URL, START_HERE, START_HERE_NOTES, HOOK_OVERRIDES,
} from './site.js';
import { hookOf, join, epLabel, episodeUrl, esc } from './episodes.js';

// Listen buttons in the hero: only the ones with a real link. (Before the logo is measured.)
for (const [name, url] of [['spotify', SPOTIFY_URL], ['apple', APPLE_PODCASTS_URL]]) {
  const li = $(`[data-needs="${name}"]`);
  if (li) li.hidden = !isSet(url);
}

/* ---------- hero: the logo assembles from pixels ---------- */
(function pixelHero() {
  const hero = $('#hero');
  const canvas = $('#hero-canvas');
  const stage = $('#hero-stage');
  const replayBtn = $('#hero-replay');
  if (!hero) return;
  const showText = () => hero.classList.remove('hero--intro');
  if (!canvas || !canvas.getContext) { showText(); return; }
  const ctx = canvas.getContext('2d');
  // Keyboard users never land on invisible buttons: show the text as soon as anything in it gets focus.
  hero.addEventListener('focusin', showText);
  // The header's Listen button points at the buttons in here, so show them right away.
  const toListen = () => { if (location.hash === '#listen') showText(); };
  toListen();
  window.addEventListener('hashchange', toListen);
  if (reduceMotion) { showText(); replayBtn.hidden = true; }

  const CREAM = [243, 239, 231], ORANGE = [242, 107, 58], GOLD = [233, 180, 76];
  const img = new Image();
  img.src = '/assets/logo-mark-large.png';

  let W = 0, H = 0, dpr = 1, logo = null, parts = [];
  let start = 0, done = false, inView = true, raf = 0;
  const masks = {};
  const pointer = { x: 0, y: 0, on: false };

  // Logo cells: sample alpha onto an N×N grid, dilate by one cell, keep alpha ≥ 40.
  function cellsFor(N) {
    if (masks[N]) return masks[N];
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data;
    const out = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let m = 0;
        for (let j = Math.max(0, y - 1); j <= Math.min(N - 1, y + 1); j++)
          for (let i = Math.max(0, x - 1); i <= Math.min(N - 1, x + 1); i++)
            m = Math.max(m, d[(j * N + i) * 4 + 3]);
        if (m >= 40) out.push([x, y]);
      }
    }
    return (masks[N] = out);
  }

  function layout() {
    const r = hero.getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const N = W < 600 ? 70 : 100;
    const size = Math.max(0, Math.min(W * 0.74, st.height * 0.9, 540));
    logo = { N, size, cell: size / N, x: (W - size) / 2, y: (st.top - r.top) + (st.height - size) / 2 };
  }

  function scatter(p) {
    p.sx = -0.1 * W + Math.random() * 1.2 * W;
    p.sy = -0.1 * H + Math.random() * 1.2 * H;
    p.delay = Math.random() * 0.9 + (p.cy / logo.N) * 0.35; // slight top-to-bottom stagger
    p.dur = 1.1 + Math.random() * 0.6;
    p.spin = (Math.random() - 0.5) * Math.PI * 6;
    p.grow = 2 + Math.random() * 1.5; // starts bigger, shrinks to its final size
  }

  function build(landed) {
    parts = cellsFor(logo.N).map(([cx, cy]) => {
      const r = Math.random();
      const p = {
        cx, cy, tx: logo.x + (cx + 0.5) * logo.cell, ty: logo.y + (cy + 0.5) * logo.cell,
        kind: r < 0.11 ? 'o' : r < 0.19 ? 'g' : 'c', phase: Math.random() * Math.PI * 2,
        ox: 0, oy: 0, vx: 0, vy: 0,
      };
      scatter(p);
      if (landed) { p.delay = -10; p.dur = 1; }
      return p;
    });
  }

  const rgb = (c) => `rgb(${c.join(',')})`;
  const mix = (a, b, m) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * m)).join(',')})`;
  const easeOutExpo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));

  function frame(now) {
    raf = 0;
    if (!logo) return;
    const t = (now - start) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const base = logo.cell * 0.86;
    const R = Math.max(40, logo.size * 0.16);
    let landed = 0;
    for (const p of parts) {
      const k = Math.min(1, Math.max(0, (t - p.delay) / p.dur));
      if (k >= 1) landed++;
      const e = easeOutExpo(k);
      // Pointer pushes pixels away; a spring pulls them back.
      if (!reduceMotion) {
        if (pointer.on) {
          const dx = p.tx + p.ox - pointer.x, dy = p.ty + p.oy - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R && d2 > 0.01) {
            const d = Math.sqrt(d2), f = (1 - d / R) * 2.4;
            p.vx += (dx / d) * f; p.vy += (dy / d) * f;
          }
        }
        if (p.ox || p.oy || p.vx || p.vy) {
          p.vx = (p.vx - p.ox * 0.07) * 0.84;
          p.vy = (p.vy - p.oy * 0.07) * 0.84;
          p.ox += p.vx; p.oy += p.vy;
          if (Math.abs(p.ox) + Math.abs(p.oy) + Math.abs(p.vx) + Math.abs(p.vy) < 0.05) p.ox = p.oy = p.vx = p.vy = 0;
        }
      }
      const x = p.sx + (p.tx - p.sx) * e + p.ox;
      const y = p.sy + (p.ty - p.sy) * e + p.oy;
      const size = base * (p.grow + (1 - p.grow) * e);
      const angle = p.spin * (1 - e);
      ctx.fillStyle = p.kind === 'o' ? rgb(ORANGE)
        : p.kind === 'g' ? mix(GOLD, CREAM, Math.min(1, Math.max(0, (t - p.delay - p.dur) / 0.6)))
          : rgb(CREAM);
      // A faint shimmer once settled.
      ctx.globalAlpha = reduceMotion || k < 1 ? 1 : 0.86 + 0.14 * Math.sin(now / 650 + p.phase);
      if (Math.abs(angle) < 0.01) {
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    if (!done && landed === parts.length) { done = true; showText(); }
    if (!reduceMotion) kick();
  }
  function kick() { if (!raf && inView && logo) raf = requestAnimationFrame(frame); }

  function play() {
    parts.forEach(scatter);
    done = false;
    start = performance.now();
    kick();
  }

  function init() {
    layout();
    if (reduceMotion) { build(true); done = true; frame(performance.now()); return; }
    build(false);
    play();
  }

  img.onload = () => {
    init();
    // Rebuild the targets on resize; once the animation is done, it doesn't replay.
    if ('ResizeObserver' in window) {
      let pending = 0, first = true;
      const ro = new ResizeObserver(() => {
        if (first) { first = false; return; } // the initial callback; init() already laid out
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          layout();
          if (done) { build(true); frame(performance.now()); } else { build(false); play(); }
        });
      });
      ro.observe(hero);
      ro.observe(stage); // the space above the text changes when fonts load
    }
  };
  img.onerror = showText;
  setTimeout(showText, 4500); // never leave the buttons hidden

  replayBtn.addEventListener('click', () => { if (logo && !reduceMotion) play(); });

  // Pointer and touch near the logo push pixels away.
  const at = (x, y) => { const r = hero.getBoundingClientRect(); pointer.x = x - r.left; pointer.y = y - r.top; pointer.on = true; kick(); };
  hero.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') at(e.clientX, e.clientY); });
  hero.addEventListener('pointerleave', () => { pointer.on = false; });
  hero.addEventListener('touchstart', (e) => at(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  hero.addEventListener('touchmove', (e) => at(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  hero.addEventListener('touchend', () => { pointer.on = false; });

  // One loop, and only while the hero is on screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; if (inView && !reduceMotion) kick(); }, { threshold: 0 }).observe(hero);
  }
})();

const playBtn = (cls, label, text = 'Play') => `<button class="btn ${cls} play-btn" type="button" aria-label="${esc(label)}">${ICON.play}${ICON.pause}<span class="label">${text}</span></button>`;

/* ---------- start here ---------- */
function renderStart(episodes) {
  const picks = START_HERE.map((n) => episodes.find((ep) => ep.num === n)).filter(Boolean);
  if (!picks.length) return;
  const grid = $('#start-grid');
  grid.innerHTML = picks.map((ep) => `
    <article class="start-card">
      <img class="art start-card__art" src="${esc(ep.image)}" alt="${esc(ep.alt)}" width="600" height="600" loading="lazy" decoding="async">
      <div class="start-card__body">
        <h3 class="start-card__name">${esc(ep.guest)}</h3>
        <p class="start-card__meta">${esc(join(ep.sport, epLabel(ep), ep.minutes ? `${ep.minutes} min` : ''))}</p>
        ${START_HERE_NOTES[ep.num] ? `<p class="start-card__note">${esc(START_HERE_NOTES[ep.num])}</p>` : ''}
        <div class="start-card__actions">
          ${playBtn('btn--accent', `Play the episode with ${ep.guest}`)}
          <a class="btn btn--outline" href="${esc(episodeUrl(ep))}" aria-label="Episode page: ${esc(ep.guest)}">Episode page</a>
        </div>
      </div>
    </article>`).join('');
  $$('.play-btn', grid).forEach((btn, i) => bindPlayButton(btn, picks[i]));
  $('#start-all').firstChild.textContent = `View all ${episodes.length} guests `;
  $('#start').hidden = false;
}

/* ---------- behind the scoreline: every interview, one at a time ---------- */
function renderLatest(episodes) {
  const section = $('#latest'), stage = $('#latest-stage'), n = episodes.length;
  $('#latest-prev').insertAdjacentHTML('afterend', episodes.map((ep, i) => {
    const { hook, line } = hookOf(ep, HOOK_OVERRIDES);
    const length = ep.minutes ? `${ep.minutes} min` : '';
    // The other pills already say "Ep. N", so it isn't repeated next to them.
    const meta = i === 0 ? join(epLabel(ep), ep.sport, length) : join(ep.sport, length);
    return `
      <div class="latest__item" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}">
        <article class="cover">
          <div class="cover__art"><img class="art" data-src="${esc(ep.image)}" alt="${esc(ep.alt)}" width="380" height="380" loading="lazy" decoding="async" draggable="false"></div>
          <div class="cover__body">
            <p class="cover__meta"><span class="tag tag--accent">${i === 0 ? 'This week' : esc(epLabel(ep))}</span> <span>${esc(meta)}</span></p>
            <h3 class="cover__name${ep.guest.length > 30 ? ' cover__name--title' : ''}">${esc(ep.guest)}</h3>
            ${line ? `<p class="cover__line">${esc(line)}</p>` : ''}
            <div class="cover__actions">
              ${playBtn('btn--accent', `Play episode: ${ep.guest}`, 'Play episode')}
              <a class="btn btn--outline-light" href="${esc(episodeUrl(ep))}" aria-label="Episode page: ${esc(ep.guest)}">Episode page</a>
            </div>
          </div>
        </article>
        <div class="hook${hook.length > 90 ? ' hook--long' : ''}">
          <p class="hook__text">${esc(hook)}</p>
          <p class="hook__name">${esc(ep.guest)}</p>
        </div>
      </div>`;
  }).join(''));

  const slides = $$('.latest__item', stage);
  $$('.play-btn', stage).forEach((btn, i) => bindPlayButton(btn, episodes[i]));
  $('#latest-all').firstChild.textContent = `See all ${n} guests `;
  section.hidden = false;
  // Long names (and titles, for episodes that don't name a guest) shrink to fit 3 lines.
  const longNames = $$('.cover__name', stage).filter((el) => el.textContent.length > 18);
  keepFitted(() => longNames.forEach((el) => fitText(el, { lines: 3, min: 24 })));

  const wrap = (i) => (i + n) % n;
  const art = (i) => {
    const img = $('.art', slides[wrap(i)]);
    if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    return img;
  };

  let target = 0, shown = -1; // where the visitor asked to be, and what's on screen
  function show(i) {
    const old = slides[shown], next = slides[i];
    // If a button in the old card had focus, the same button in the new card takes over.
    const held = old && old.contains(document.activeElement) ? $$('button, a', old).indexOf(document.activeElement) : -1;
    if (old) old.classList.remove('is-on');
    next.classList.add('is-on');
    shown = i;
    if (held > -1) ($$('button:not([hidden]), a', next)[held] || $('a', next)).focus({ preventScroll: true });
    // Screen readers hear each change, but nothing when the page first loads.
    if (old) $('#latest-live').textContent = `${episodes[i].guest}, episode ${episodes[i].num ?? i + 1}`;
    art(i); art(i + 1); art(i - 1); // the neighbours are ready before they're needed
  }
  function go(step) {
    target = wrap(target + step);
    const want = target, img = art(want);
    img.loading = 'eager';
    for (const near of [want + 1, want - 1]) art(near).loading = 'eager';
    if (img.complete) { show(want); return; }
    // Quick tapping can outrun the artwork: wait for it briefly, so it never flashes blank.
    Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))])
      .then(() => { if (target === want && shown !== want) show(want); });
  }
  show(0);

  if (n < 2) { $$('.latest__arrow', stage).forEach((el) => { el.hidden = true; }); return; }
  $('#latest-prev').addEventListener('click', () => go(-1));
  $('#latest-next').addEventListener('click', () => go(1));
  section.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });

  // Swipe (touch and pen; a mouse can still select text). Scrolling up and down works as usual.
  let from = null, swiped = 0;
  stage.addEventListener('pointerdown', (e) => { from = e.pointerType !== 'mouse' && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
  stage.addEventListener('pointercancel', () => { from = null; });
  window.addEventListener('pointerup', (e) => {
    if (!from || !e.isPrimary) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    swiped = Date.now();
    go(dx < 0 ? 1 : -1);
  });
  // A swipe that starts on a button shouldn't also press it.
  stage.addEventListener('click', (e) => { if (Date.now() - swiped < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
}

/* ---------- go ---------- */
loadEpisodes().then(({ episodes, sample }) => {
  if (sample) episodes = []; // the feed failed: leave the episode sections hidden
  const latest = episodes[0] || null;

  const playLatest = $('#play-latest');
  if (latest && latest.audio) {
    playLatest.disabled = false;
    playLatest.addEventListener('click', () => player && player.start(latest));
  } else {
    playLatest.hidden = true;
  }

  if (!latest) return;

  const count = $('#proof-count');
  count.textContent = `${episodes.length} conversation${episodes.length === 1 ? '' : 's'} and counting`;
  count.hidden = false;
  renderStart(episodes);
  renderLatest(episodes);
  observe();
});
