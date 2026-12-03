import { dashboard } from '../../_lib/newsletter/dashboard.js';
import { getEpisodes } from '../../_lib/feed.js';
import { authorized, configured, db, digest, emailAddress, headers, json, launchKey, limit, readBody, resend, sender, setting, setSetting, timestamp, token } from '../../_lib/newsletter/common.js';
import { baseline, reconcile, retryDraft } from '../../_lib/newsletter/publish.js';
import { accountUsage, canSendEmail, hasCapacity } from '../../_lib/newsletter/usage.js';
import { sendConfirmation } from '../../_lib/newsletter/confirmation.js';
import { episodeEmail } from '../../_lib/newsletter/template.js';

async function status(env) {
  const [subscribers, notifications, delivery, quotaAlerts, usage] = await Promise.all([
    db(env, 'SELECT status, COUNT(*) AS count FROM newsletter_subscribers GROUP BY status').all(),
    db(env, 'SELECT interview_id,title,status,broadcast_id,updated_at FROM newsletter_notifications ORDER BY updated_at DESC LIMIT 100').all(),
    db(env, 'SELECT event_type, COUNT(*) AS count FROM newsletter_delivery_events GROUP BY event_type').all(),
    db(env, 'SELECT threshold,status,updated_at FROM newsletter_quota_alerts ORDER BY threshold').all(),
    setting(env, 'usage'),
  ]);
  return { subscribers: subscribers.results, notifications: notifications.results, delivery: delivery.results, quotaAlerts: quotaAlerts.results, usage: usage ? JSON.parse(usage) : null };
}

async function adminAccess(request, env) {
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Basic ')) return authorized(request, env.NEWSLETTER_ADMIN_TOKEN);
  if (header.length > 1024 || request.method !== 'GET' && request.headers.get('Origin') !== env.NEWSLETTER_ORIGIN) return false;
  try {
    const credentials = atob(header.slice(6));
    if (!credentials.startsWith('newsletter:')) return false;
    return authorized(new Request(request.url, { headers: { Authorization: `Bearer ${credentials.slice(11)}` } }), env.NEWSLETTER_ADMIN_TOKEN);
  } catch { return false; }
}

export async function onRequestGet({ request, env }) {
  if (!configured(env, request)) return json({}, 404);
  const html = request.headers.get('Accept')?.includes('text/html');
  if (!await adminAccess(request, env)) return html
    ? new Response('Administrator access required.', { status: 401, headers: { ...headers, 'WWW-Authenticate': 'Basic realm="Interview Email Administration", charset="UTF-8"' } })
    : json({}, 404);
  try {
    const slug = new URL(request.url).searchParams.get('preview');
    if (!slug) {
      const data = await status(env);
      return html ? dashboard(data) : json(data);
    }
    const ep = (await getEpisodes(env)).find((item) => item.interviewSlug === slug);
    if (!ep) return json({}, 404);
    const preview = episodeEmail(ep, env, `${env.NEWSLETTER_ORIGIN}/privacy`);
    return new Response(preview.html, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; img-src https:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'" } });
  } catch { return json({ error: 'Newsletter status is unavailable.' }, 503); }
}

export async function onRequestPost({ request, env }) {
  if (!configured(env, request) || !await adminAccess(request, env)) return json({}, 404);
  let body;
  try { body = JSON.parse(await readBody(request)); } catch { return json({}, 400); }
  try {
    if (body?.action === 'baseline') return json({ initialized: await baseline(env) });
    if (body?.action === 'retry' && typeof body.id === 'string') return json({ queued: Boolean(await retryDraft(env, body.id)) });
    if (body?.action === 'reconcile' && typeof body.id === 'string') return json(await reconcile(env, body.id) ?? {});
    if (body?.action === 'suppress' && emailAddress(body.email)) {
      if (!await authorized(request, env.NEWSLETTER_ADMIN_TOKEN)) return json({}, 404);
      const email = emailAddress(body.email);
      const changed = await db(env, `UPDATE newsletter_subscribers SET suppression_pending=1,status='unsubscribed',
        token_hash=NULL, expires_at=NULL, updated_at=? WHERE email=? AND status='confirming' AND updated_at<=?
        RETURNING email`, timestamp(), email, timestamp() - 120).first();
      if (!changed) {
        const pending = await db(env, "SELECT email FROM newsletter_subscribers WHERE email=? AND status='unsubscribed' AND suppression_pending=1", email).first();
        if (!pending) return json({}, 409);
      }
      try { await resend(env, `/contacts/${encodeURIComponent(email)}`, 'PATCH', { unsubscribed: true }); }
      catch (error) { if (error.status !== 404) throw error; }
      await db(env, 'UPDATE newsletter_subscribers SET suppression_pending=0 WHERE email=?', email).run();
      return json({ suppressed: true });
    }
    if (body?.action === 'pilot') {
      const recipient = emailAddress(env.NEWSLETTER_TEST_EMAIL);
      if (!recipient) return json({}, 400);
      if (!await limit(env, 'admin-pilot', '', 5, 3600)) return json({}, 429);
      const usage = await accountUsage(env);
      if (!canSendEmail(usage) || !hasCapacity(usage.contacts)) return json({ error: 'Resend quota exhausted.' }, 503);
      const secret = token();
      const hash = await digest(secret);
      const now = timestamp();
      const pending = await db(env, `INSERT INTO newsletter_subscribers(email,status,token_hash,expires_at,requested_at,updated_at)
        VALUES (?, 'pending', ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET
        status='pending', token_hash=excluded.token_hash, expires_at=excluded.expires_at,
        requested_at=excluded.requested_at, updated_at=excluded.updated_at
        WHERE newsletter_subscribers.suppression_pending=0 AND newsletter_subscribers.status IN ('unsubscribed','pending')
        RETURNING email`, recipient, hash, now + 86400, now, now).first();
      if (!pending) return json({}, 409);
      await setSetting(env, 'pilot_hash', hash);
      await sendConfirmation(env, recipient, secret, hash);
      return json({ accepted: true }, 202);
    }
    if (body?.action === 'test') {
      const recipient = emailAddress(env.NEWSLETTER_TEST_EMAIL);
      if (!recipient || typeof body.slug !== 'string') return json({}, 400);
      if (!await limit(env, 'admin-test', '', 5, 3600)) return json({}, 429);
      if (!canSendEmail(await accountUsage(env))) return json({ error: 'Resend sending quota exhausted.' }, 503);
      const ep = (await getEpisodes(env)).find((item) => item.interviewSlug === body.slug);
      if (!ep) return json({}, 404);
      const message = episodeEmail(ep, env, `${env.NEWSLETTER_ORIGIN}/privacy`);
      const test = await resend(env, '/emails', 'POST', {
        ...message, subject: `[TEST] ${message.subject}`, from: sender(env), to: [recipient],
      }, `newsletter-test-${await digest(launchKey(env) + body.slug + Math.floor(timestamp() / 60))}`);
      if (!test.id) return json({}, 503);
      await setSetting(env, 'test_email', JSON.stringify([test.id, launchKey(env)]));
      return json({ id: test.id }, 202);
    }
    if (body?.action === 'verify') {
      const [id, config] = JSON.parse(await setting(env, 'test_email') || '[]');
      if (!id || config !== launchKey(env) || body.optInAndUnsubscribeTested !== true) return json({}, 409);
      const email = await resend(env, `/emails/${encodeURIComponent(id)}`);
      const pilot = await db(env, "SELECT status,consent_at FROM newsletter_subscribers WHERE email=?", emailAddress(env.NEWSLETTER_TEST_EMAIL)).first();
      if (!pilot?.consent_at || pilot.status !== 'unsubscribed' || !['delivered', 'opened', 'clicked'].includes(email.last_event)) return json({ verified: false }, 409);
      await setSetting(env, 'tested', config);
      return json({ verified: true });
    }
    return json({}, 400);
  } catch { return json({ error: 'Newsletter operation failed.' }, 503); }
}
