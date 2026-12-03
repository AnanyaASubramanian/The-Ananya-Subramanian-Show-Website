import { accountUsage, hasCapacity, quotaRejected } from '../../_lib/newsletter/usage.js';
import { esc } from '../../../assets/episodes.js';
import { configured, db, digest, enabled, headers, readBody, resend, setting, timestamp } from '../../_lib/newsletter/common.js';

function page(heading, body, status = 200) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(heading)}</title><link rel="stylesheet" href="/assets/site.css">
    <main class="page editorial-flow"><h1 class="page-title">${esc(heading)}</h1><div>${body}</div>
    <p><a class="text-link" href="/">Return to the show</a></p></main></html>`, {
    status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" },
  });
}

const invalid = () => page('Confirmation link unavailable', '<p>Return to the homepage to request another link.</p>', 400);
const unavailable = () => page('Confirmation temporarily unavailable', '<p>Try the link again shortly.</p>', 503);
const validToken = (value) => /^[0-9a-f]{64}$/.test(value ?? '');

async function canConfirm(env, request, hash) {
  return await enabled(env, request) ||
    (configured(env, request) && Boolean(hash) && hash === await setting(env, 'pilot_hash'));
}

export async function onRequestGet({ env, request }) {
  try {
    const secret = new URL(request.url).searchParams.get('t');
    if (!validToken(secret)) return invalid();
    if (!await canConfirm(env, request, await digest(secret))) return unavailable();
    return page('Confirm your subscription', `<p>Confirm that you want new interview emails from The Ananya Subramanian Show.</p>
      <form action="/api/newsletter/confirm" method="post">
        <input type="hidden" name="token" value="${esc(secret)}">
        <button class="btn btn--accent" type="submit">Confirm subscription</button>
      </form>`);
  } catch { return unavailable(); }
}

export async function onRequestPost({ env, request }) {
  try {
    if (request.headers.get('Origin') !== env.NEWSLETTER_ORIGIN) return invalid();
    const secret = new URLSearchParams(await readBody(request, 1024)).get('token');
    if (!validToken(secret)) return invalid();
    const hash = await digest(secret);
    if (!await canConfirm(env, request, hash)) return unavailable();
    const now = timestamp();
    const candidate = await db(env, "SELECT consent_at FROM newsletter_subscribers WHERE token_hash=? AND expires_at>? AND status='pending'", hash, now).first();
    if (candidate && !candidate.consent_at && !hasCapacity((await accountUsage(env)).contacts)) {
      return page('Confirmation temporarily paused', '<p>Try this link again later.</p>', 503);
    }
    const row = await db(env, `UPDATE newsletter_subscribers SET status='confirming', consent_at=?, updated_at=?
      WHERE token_hash=? AND expires_at>? AND suppression_pending=0 AND
      (status='pending' OR (status='confirming' AND updated_at < ?)) RETURNING email`,
    now, now, hash, now, now - 120).first();
    if (!row) return invalid();
    try {
      await resend(env, '/contacts', 'POST', {
        email: row.email, unsubscribed: false, segments: [{ id: env.RESEND_SEGMENT_ID }],
      });
    } catch (error) {
      if (quotaRejected(error)) {
        await db(env, "UPDATE newsletter_subscribers SET status='pending', consent_at=?, updated_at=? WHERE token_hash=? AND status='confirming'",
          candidate?.consent_at ?? null, timestamp(), hash).run();
        return page('Confirmation temporarily paused', '<p>Try this link again later.</p>', 503);
      }
      if (![409, 422].includes(error.status)) return unavailable();
      try {
        const contact = await resend(env, `/contacts/${encodeURIComponent(row.email)}`);
        await resend(env, `/contacts/${encodeURIComponent(contact.id)}/segments/${encodeURIComponent(env.RESEND_SEGMENT_ID)}`, 'POST');
        await resend(env, `/contacts/${encodeURIComponent(contact.id)}`, 'PATCH', { unsubscribed: false });
      } catch { return unavailable(); }
    }
    const completed = await db(env, `UPDATE newsletter_subscribers SET status='active', token_hash=NULL,
      expires_at=NULL, updated_at=? WHERE token_hash=? AND status='confirming' RETURNING email`, timestamp(), hash).first();
    if (!completed) return unavailable();
    return page('You’re subscribed', '<p>We’ll email you when new interviews go live. Every episode email includes an unsubscribe link.</p>');
  } catch { return unavailable(); }
}
