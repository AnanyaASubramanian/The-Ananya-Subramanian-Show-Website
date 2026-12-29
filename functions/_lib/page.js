// Shared by the Pages Functions: a full HTML page with the same <head>,
// header, footer and mini player as the static pages. Not a route.
import { SITE_URL, SHOW_NAME, headerHTML, footerHTML, playerHTML } from '../../assets/site.js';
import { esc } from '../../assets/episodes.js';
import { hasSportsIndustryCategory } from '../../assets/discovery.js';
import { publishedThemes } from '../../assets/story-discovery.js';
import { TTL } from './feed.js';

const DEFAULT_IMAGE = `${SITE_URL}/assets/social-preview-2026-12.jpg`;
const DEFAULT_IMAGE_ALT = `Every Voice. Every Sport. Every Story. ${SHOW_NAME}, Beyond the Scoreboard, with host Ananya Subramanian`;
const FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;family=Playfair+Display:ital,wght@0,500;0,600;0,700;0,800;1,500;1,600&amp;display=swap';

// Browsers keep /assets files for four hours, so raise the ?v= number here and in the .html files when site.css changes.
export function renderPage({
  title, description, path, page = '', body,
  image = '', imageAlt = '', squareImage = false, ogType = 'website',
  status = 200, cache = `public, max-age=${TTL}`, jsonLd = null, scripts = [], styles = [], noindex = false,
  episodes, // the full archive, when the page has loaded it: the menus then list only what is published
}) {
  const url = SITE_URL + path;
  const img = image ? (/^https?:/i.test(image) ? image : SITE_URL + image) : DEFAULT_IMAGE;
  const alt = esc(image ? imageAlt : DEFAULT_IMAGE_ALT);
  const imgMeta = image
    ? `<meta property="og:image:alt" content="${alt}">`
    : `<meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${alt}">`;
  const published = episodes ? { industryAvailable: hasSportsIndustryCategory(episodes), themes: publishedThemes(episodes) } : {};
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#10151e">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}

  <meta property="og:type" content="${esc(ogType)}">
  <meta property="og:site_name" content="${esc(SHOW_NAME)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(img)}">
  ${imgMeta}
  <meta name="twitter:card" content="${squareImage ? 'summary' : 'summary_large_image'}">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(img)}">
  <meta name="twitter:image:alt" content="${alt}">

  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS}" rel="stylesheet">
  ${['/assets/site.css?v=5', ...styles].map((s) => `<link rel="stylesheet" href="${s}">`).join('\n  ')}
  <link rel="alternate" type="application/rss+xml" title="${esc(SHOW_NAME)}" href="/feed">
  ${['/assets/site.js', ...scripts].map((s) => `<script type="module" src="${s}"></script>`).join('\n  ')}
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="header" id="site-header" data-page="${esc(page)}">${headerHTML(page, path, published)}</header>
${body}
${footerHTML()}
${playerHTML()}
</body>
</html>`;
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache },
  });
}

// A friendly "not found" / "try again" page.
export function messagePage({ status, title, heading, text, path }) {
  return renderPage({
    status, title, description: text, path, page: '', noindex: true,
    cache: status === 404 ? 'public, max-age=300' : 'no-store',
    body: `
  <main id="main" class="page">
    <section class="notfound">
      <p class="eyebrow">${status === 404 ? 'Not found' : 'Back soon'}</p>
      <h1 class="page-title">${esc(heading)}</h1>
      <p class="page-lead">${esc(text)}</p>
      <div class="notfound__actions">
        <a class="btn btn--accent btn--lg" href="/interviews/all">Browse All Interviews</a>
        <a class="btn btn--outline btn--lg" href="/">Go home</a>
      </div>
    </section>
  </main>`,
  });
}
