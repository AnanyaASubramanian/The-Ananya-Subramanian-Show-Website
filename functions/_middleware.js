// Runs before every page: one address for the site. Visitors on any domain in
// REDIRECT_DOMAINS (assets/site.js) go to the same page on SITE_URL.
import { SITE_URL, REDIRECT_DOMAINS } from '../assets/site.js';

const OTHER_DOMAINS = new Set(REDIRECT_DOMAINS);

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  const libraryPaths = ['/guests', '/guests/', '/guests.html', '/episodes', '/episodes/'];
  const path = libraryPaths.includes(url.pathname) ? '/interviews' : url.pathname;
  if (OTHER_DOMAINS.has(url.hostname)) {
    return Response.redirect(SITE_URL + path + url.search, 301);
  }
  if (path !== url.pathname) {
    url.pathname = path;
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
