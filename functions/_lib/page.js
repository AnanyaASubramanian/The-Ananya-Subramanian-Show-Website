// Shared by the Pages Functions: a full HTML page with the same <head>,
// header, footer and mini player as the static pages. Not a route.
import { SITE_URL, SHOW_NAME, headerHTML, footerHTML, playerHTML } from '../../assets/site.js';
import { esc } from '../../assets/episodes.js';
import { TTL } from './feed.js';

const DEFAULT_IMAGE = `${SITE_URL}/assets/poster-landscape.jpg`;
const FONTS = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,800&family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,800;1,9..144,500&family=Inter:wght@400;500;600&display=swap';

export function renderPage({
  title, description, path, page = '', body,
  image = '', imageAlt = '', squareImage = false, ogType = 'website',
  status = 200, cache = `public, max-age=${TTL}`, jsonLd = null, scripts = [], noindex = false,
}) {
  const url = SITE_URL + path;
  const img = image ? (/^https?:/i.test(image) ? image : SITE_URL + image) : DEFAULT_IMAGE;
  const imgMeta = image
    ? `<meta property="og:image:alt" content="${esc(imageAlt)}">`
    : `<meta property="og:image:width" content="1920">
  <meta property="og:image:height" content="1080">
  <meta property="og:image:alt" content="${esc(SHOW_NAME)} logo with the line Conversations across world sports">`;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#f3efe7">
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

  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS}" rel="stylesheet">
  <link rel="stylesheet" href="/assets/site.css">
  <link rel="alternate" type="application/rss+xml" title="${esc(SHOW_NAME)}" href="/feed">
  <script>document.documentElement.classList.add('js');</script>
  ${['/assets/site.js', ...scripts].map((s) => `<script type="module" src="${s}"></script>`).join('\n  ')}
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="header" id="site-header" data-page="${esc(page)}">${headerHTML(page)}</header>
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
        <a class="btn btn--accent btn--lg" href="/guests">Browse all guests</a>
        <a class="btn btn--outline btn--lg" href="/">Go home</a>
      </div>
    </section>
  </main>`,
  });
}
