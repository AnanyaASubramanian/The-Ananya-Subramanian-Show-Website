// Runs before every page: one address for the site. Visitors on any domain in
// REDIRECT_DOMAINS (assets/site.js) go to the same page on SITE_URL.
// It also sets security headers and keeps the repository's internal files private.
import { SITE_URL, REDIRECT_DOMAINS } from '../assets/site.js';

import { categoryPath, hasSportsIndustryCategory, legacyCategorySlug, legacySportsIndustrySlug, sportsIndustrySlug } from '../assets/discovery.js';
import { analyticsEnabled } from './_lib/analytics.js';
import { getEpisodes } from './_lib/feed.js';

const OTHER_DOMAINS = new Set(REDIRECT_DOMAINS);

// Pages publishes the whole repository root, including files that are not part of the site.
function internalFile(pathname) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { return true; }
  path = path.replace(/[\\/]+/g, '/').toLowerCase();
  return /\/\.(?!well-known\/)/.test(path) || /^\/(?:functions|migrations|scripts|tests|workers|node_modules)(?:\/|$)/.test(path) || path.endsWith('.md');
}

export async function onRequest(context) {
  const internal = internalFile(new URL(context.request.url).pathname);
  const original = internal ? new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } }) : await route(context);
  const response = new Response(original.body, original);
  // Browsers that have visited once go straight to HTTPS for the next six months.
  response.headers.set('Strict-Transport-Security', 'max-age=15552000');
  // Other sites cannot place the forms inside a frame.
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
}

async function route({ request, next, env }) {
  const url = new URL(request.url);
  const libraryPaths = ['/guests', '/guests/', '/guests.html', '/episodes', '/episodes/', '/interviews.html', '/interviews/'];
  const path = libraryPaths.includes(url.pathname) ? '/interviews' : url.pathname;
  const oldFilters = ['collection', 'role', 'topic', 'year', 'sort', 'sport', 'q'];
  const methodSupportsRedirect = ['GET', 'HEAD'].includes(request.method);
  // The filters on /interviews reuse role, sport and topic, and always send theme, country and guest too.
  const newFilters = ['theme', 'country', 'guest'].some((key) => url.searchParams.has(key));
  const oldDirectory = path === '/interviews' && !newFilters && oldFilters.some((key) => url.searchParams.has(key));
  const oldIndustry = path.replace(/\/$/, '') === categoryPath(legacySportsIndustrySlug);
  if (methodSupportsRedirect && (oldDirectory || oldIndustry)) {
    const category = oldIndustry ? sportsIndustrySlug
      : legacyCategorySlug(url.searchParams.get('collection'), url.searchParams.getAll('role'));
    let available = Boolean(category);
    if (category === sportsIndustrySlug) {
      try { available = hasSportsIndustryCategory(await getEpisodes(env)); }
      catch { available = false; }
    }
    url.pathname = available ? categoryPath(category) : '/interviews/all';
    for (const key of oldFilters) url.searchParams.delete(key);
    const target = OTHER_DOMAINS.has(url.hostname) ? SITE_URL + url.pathname + url.search : url.href;
    return Response.redirect(target + '#', category === sportsIndustrySlug && !available ? 302 : 301);
  }
  if (OTHER_DOMAINS.has(url.hostname)) {
    return Response.redirect(SITE_URL + path + url.search, 301);
  }
  if (path !== url.pathname) {
    url.pathname = path;
    return Response.redirect(url.toString(), 301);
  }
  const response = await next();
  if (request.method !== 'GET' || !analyticsEnabled(env) || response.status !== 200 ||
      !response.headers.get('Content-Type')?.startsWith('text/html')) return response;
  return new HTMLRewriter().on('head', {
    element(head) { head.append('<script type="module" src="/assets/analytics.js"></script>', { html: true }); },
  }).transform(response);
}
