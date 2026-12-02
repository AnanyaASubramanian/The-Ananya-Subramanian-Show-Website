// Runs before every page: one address for the site. Visitors on any domain in
// REDIRECT_DOMAINS (assets/site.js) go to the same page on SITE_URL.
import { SITE_URL, REDIRECT_DOMAINS } from '../assets/site.js';

const OTHER_DOMAINS = new Set(REDIRECT_DOMAINS);

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (OTHER_DOMAINS.has(url.hostname)) {
    return Response.redirect(SITE_URL + url.pathname + url.search, 301);
  }
  return next();
}
