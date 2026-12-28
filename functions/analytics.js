import { analyticsEnabled } from './_lib/analytics.js';

const pages = new Set(['/', '/interviews', '/about', '/the-show', '/the-journey',
  '/the-studio', '/work-with-me', '/media-kit', '/be-a-guest', '/suggest-a-guest']);
const journeys = /^\/journeys(?:\/[a-z-]{1,40})?$/;
const interview = /^\/interviews\/[a-z0-9-]{1,130}$/;
const platforms = new Set(['YouTube', 'Spotify', 'Apple Podcasts', 'Instagram', 'LinkedIn']);
const rules = {
  view: (value) => pages.has(value) || interview.test(value) || journeys.test(value),
  video_start: (value) => interview.test(value),
  audio_play: (value) => interview.test(value),
  outbound: (value) => platforms.has(value),
  inquiry_sent: (value) => ['Guest', 'Partnership', 'Suggestion', 'Question'].includes(value),
};

export function onRequestPost({ request, env }) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!analyticsEnabled(env)) return new Response(null, { status: 404, headers });
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin || request.headers.get('Sec-Fetch-Site') !== 'same-origin') {
    return new Response(null, { status: 403, headers });
  }
  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') {
    return new Response(null, { status: 204, headers });
  }
  const event = url.searchParams.get('event');
  const value = url.searchParams.get('value') || '';
  if (!Object.hasOwn(rules, event) || !rules[event](value)) return new Response(null, { status: 400, headers });
  env.SHOW_ANALYTICS.writeDataPoint({ indexes: [event], blobs: [value], doubles: [1] });
  return new Response(null, { status: 204, headers });
}
