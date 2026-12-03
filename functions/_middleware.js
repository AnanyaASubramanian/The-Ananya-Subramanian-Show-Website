// Runs before every page: one address for the site. Visitors on any domain in
// REDIRECT_DOMAINS (assets/site.js) go to the same page on SITE_URL.
import { SITE_URL, REDIRECT_DOMAINS } from '../assets/site.js';

import { categoryPath, hasSportsIndustryCategory, legacyCategorySlug, legacySportsIndustrySlug, sportsIndustrySlug } from '../assets/discovery.js';
import { analyticsEnabled } from './_lib/analytics.js';
import { getEpisodes } from './_lib/feed.js';

const OTHER_DOMAINS = new Set(REDIRECT_DOMAINS);

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  const libraryPaths = ['/guests', '/guests/', '/guests.html', '/episodes', '/episodes/', '/interviews.html', '/interviews/'];
  const path = libraryPaths.includes(url.pathname) ? '/interviews' : url.pathname;
  const oldFilters = ['collection', 'role', 'topic', 'year', 'sort', 'sport', 'q'];
  const methodSupportsRedirect = ['GET', 'HEAD'].includes(request.method);
  const oldDirectory = path === '/interviews' && oldFilters.some((key) => url.searchParams.has(key));
  const oldIndustry = path.replace(/\/$/, '') === categoryPath(legacySportsIndustrySlug);
  if (methodSupportsRedirect && (oldDirectory || oldIndustry)) {
    const category = oldIndustry ? sportsIndustrySlug
      : legacyCategorySlug(url.searchParams.get('collection'), url.searchParams.getAll('role'));
    let available = Boolean(category);
    if (category === sportsIndustrySlug) {
      try { available = hasSportsIndustryCategory(await getEpisodes(env)); }
      catch { available = false; }
    }
    url.pathname = available ? categoryPath(category) : '/interviews';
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
