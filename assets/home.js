/* Home page: pixel-logo hero, intro video, this week's guest, recent guests. */
import { $, reduceMotion, loadEpisodes, player, bindPlayButton, observe, fitText, keepFitted } from './site.js';
import { tileHTML, join, epLabel, episodeUrl, esc } from './episodes.js';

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
      new ResizeObserver(() => {
        if (first) { first = false; return; } // the initial callback; init() already laid out
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          layout();
          if (done) { build(true); frame(performance.now()); } else { build(false); play(); }
        });
      }).observe(hero);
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

/* ---------- logo intro video: plays only while on screen ---------- */
(function introVideo() {
  const v = $('#intro-video');
  const btn = $('#intro-pause');
  if (!v || reduceMotion) return; // reduced motion: the poster stays, no video loads
  btn.hidden = false;
  let userPaused = false;
  const play = () => {
    if (!v.getAttribute('src')) v.src = v.dataset.src;
    v.play().catch(() => {});
  };
  v.addEventListener('pause', () => { btn.classList.add('paused'); btn.setAttribute('aria-label', 'Play intro video'); });
  v.addEventListener('play', () => { btn.classList.remove('paused'); btn.setAttribute('aria-label', 'Pause intro video'); });
  btn.addEventListener('click', () => {
    if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (!userPaused) play(); } else if (!v.paused) v.pause();
    }, { threshold: 0.35 }).observe(v);
  } else {
    play();
  }
})();

/* ---------- this week's guest + recent guests ---------- */
function renderWeek(ep) {
  const section = $('#week');
  if (!ep) { section.hidden = true; return; }
  const img = $('#week-img');
  img.src = ep.image;
  img.alt = `Episode artwork: ${ep.title}`;
  $('#week-meta').textContent = join(epLabel(ep), ep.sport, ep.minutes ? `${ep.minutes} min` : '');
  $('#week-name').textContent = ep.guest;
  const q = $('#week-quote');
  q.textContent = ep.quote ? `“${ep.quote}”` : '';
  q.hidden = !ep.quote;
  bindPlayButton($('#week-play'), ep);
  const link = $('#week-link');
  link.href = episodeUrl(ep);
  link.setAttribute('aria-label', `Episode page: ${ep.guest}`);
  link.hidden = false;
  keepFitted(() => fitText($('#week-name'), { lines: 3, min: 30 }));
}

loadEpisodes().then(({ episodes, sample }) => {
  const latest = episodes[0] || null;
  $('#feed-status').textContent = sample ? 'Showing sample guests: the live feed could not be reached.' : '';
  const playLatest = $('#play-latest');
  playLatest.disabled = !(latest && latest.audio);
  playLatest.addEventListener('click', () => player && player.start(latest));
  renderWeek(latest);

  const recent = episodes.slice(1, 5);
  const grid = $('#recent-tiles');
  grid.innerHTML = recent.length ? recent.map(tileHTML).join('') : `<p class="empty">${esc('More guests coming soon.')}</p>`;
  observe(grid);
});
