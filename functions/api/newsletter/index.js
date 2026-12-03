import { db, digest, emailAddress, enabled, json, limit, readBody, timestamp, token } from '../../_lib/newsletter/common.js';
import { accountUsage, canSendEmail, hasCapacity, quotaRejected } from '../../_lib/newsletter/usage.js';
import { sendConfirmation } from '../../_lib/newsletter/confirmation.js';

export async function onRequestGet({ env, request }) {
  try {
    return await enabled(env, request) ? json({ siteKey: env.TURNSTILE_SITE_KEY }) : json({}, 404);
  } catch { return json({}, 503); }
}

export async function onRequestPost({ env, request }) {
  try {
    if (!await enabled(env, request)) return json({ message: 'Subscriptions are temporarily unavailable.' }, 503);
    if (request.headers.get('Origin') !== env.NEWSLETTER_ORIGIN) return json({}, 403);
    let data;
    try { data = JSON.parse(await readBody(request)); } catch { return json({ message: 'Check your details and try again.' }, 400); }
    const email = emailAddress(data?.email);
    if (!email || data?.consent !== true) return json({ message: 'Enter a valid email address and agree to receive new interview emails.' }, 400);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!await limit(env, 'subscribe-ip', ip, 8, 3600)) return json({ message: 'Too many attempts. Try again later.' }, 429);
    if (typeof data.challenge !== 'string' || !data.challenge || data.challenge.length > 2048) {
      return json({ message: 'Complete the verification and try again.' }, 400);
    }
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: data.challenge }),
      signal: AbortSignal.timeout(8000),
    }).then((response) => response.json());
    if (!verification.success || verification.hostname !== new URL(request.url).hostname || verification.action !== 'subscribe') {
      return json({ message: 'Verification expired. Please try again.' }, 400);
    }

    const message = 'If this address can subscribe, check your inbox for a confirmation link.';
    const subscriber = await db(env, 'SELECT status, requested_at, consent_at FROM newsletter_subscribers WHERE email = ?', email).first();
    const now = timestamp();
    if (subscriber && (['active', 'confirming', 'bounced', 'complained'].includes(subscriber.status) ||
        (subscriber.status === 'pending' && subscriber.requested_at > now - 3600))) return json({ message }, 202);
    if (!await limit(env, 'confirmation-email', email, 2, 86400) || !await limit(env, 'confirmation-global', '', 75, 86400)) {
      return json({ message: 'Too many requests right now. Please try again later.' }, 429);
    }
    const usage = await accountUsage(env);
    if (!canSendEmail(usage) || !subscriber?.consent_at && !hasCapacity(usage.contacts)) {
      return json({ message: 'New subscriptions are temporarily paused. Please try again later.' }, 503);
    }
    const secret = token();
    const hash = await digest(secret);
    const pending = await db(env, `INSERT INTO newsletter_subscribers(email,status,token_hash,expires_at,requested_at,updated_at)
      VALUES (?, 'pending', ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET
      status='pending', token_hash=excluded.token_hash, expires_at=excluded.expires_at,
      requested_at=excluded.requested_at, updated_at=excluded.updated_at
      WHERE newsletter_subscribers.suppression_pending=0 AND (newsletter_subscribers.status='unsubscribed' OR
      (newsletter_subscribers.status='pending' AND newsletter_subscribers.requested_at <= ?))
      RETURNING email`, email, hash, now + 86400, now, now, now - 3600).first();
    if (!pending) return json({ message }, 202);
    try {
      await sendConfirmation(env, email, secret, hash);
    } catch (error) {
      if (quotaRejected(error)) return json({ message: 'Confirmation emails are temporarily paused. Please try again later.' }, 503);
      // Retain the token in case the provider accepted the request before timing out.
      return json({ message: 'Confirmation could not be verified. Check your inbox or try again later.' }, 503);
    }
    return json({ message }, 202);
  } catch { return json({ message: 'Subscriptions are temporarily unavailable.' }, 503); }
}
