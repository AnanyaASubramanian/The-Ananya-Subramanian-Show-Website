import { configured, db, emailAddress, json, readBody, resend, signedBytes, timestamp } from '../../_lib/newsletter/common.js';

async function signatureMatches(request, secret, body) {
  const id = request.headers.get('svix-id');
  const stamp = request.headers.get('svix-timestamp');
  const signatures = request.headers.get('svix-signature');
  if (!id || id.length > 128 || !/^\d{1,12}$/.test(stamp ?? '') || !signatures ||
    signatures.length > 4096 || Math.abs(timestamp() - Number(stamp)) > 300 || !secret.startsWith('whsec_')) return false;
  const bytes = Uint8Array.from(atob(secret.slice(6)), (c) => c.charCodeAt(0));
  const expected = btoa(String.fromCharCode(...await signedBytes(bytes, `${id}.${stamp}.${body}`)));
  return signatures.split(' ').some((signature) => {
    const [version, value] = signature.split(',');
    if (version !== 'v1' || value?.length !== expected.length) return false;
    let difference = 0;
    for (let i = 0; i < value.length; i++) difference |= value.charCodeAt(i) ^ expected.charCodeAt(i);
    return difference === 0;
  });
}

const deliveryEvents = new Set(['email.sent', 'email.delivered', 'email.delivery_delayed', 'email.failed', 'email.bounced', 'email.complained']);

export async function onRequestPost({ request, env }) {
  if (!configured(env, request)) return json({}, 404);
  let event;
  try {
    const body = await readBody(request, 32768);
    if (!await signatureMatches(request, env.NEWSLETTER_WEBHOOK_SECRET, body)) return json({}, 401);
    event = JSON.parse(body);
  } catch { return json({}, 400); }
  const data = event.data ?? {};
  const type = event.type;
  try {
    const at = Math.floor(Date.parse(event.created_at) / 1000);
    if (!Number.isSafeInteger(at)) return json({}, 400);
    const suppressed = type === 'email.bounced' ? 'bounced' : type === 'email.complained' ? 'complained'
      : (type === 'contact.deleted' || type === 'contact.updated' && data.unsubscribed === true) ? 'unsubscribed' : '';
    if (suppressed) {
      const candidates = Array.isArray(data.to) ? data.to : [data.email];
      for (const email of candidates.map(emailAddress).filter(Boolean)) {
        const needsSync = Number(suppressed !== 'unsubscribed');
        const row = await db(env, `UPDATE newsletter_subscribers SET status=?, token_hash=NULL, expires_at=NULL,
          suppression_pending=?, updated_at=? WHERE email=? AND updated_at<=? AND status NOT IN ('bounced','complained')
          RETURNING email`, suppressed, needsSync, at, email, at).first();
        const pending = row && needsSync || (await db(env, 'SELECT suppression_pending FROM newsletter_subscribers WHERE email=?', email).first())?.suppression_pending;
        if (pending) {
          try { await resend(env, `/contacts/${encodeURIComponent(email)}`, 'PATCH', { unsubscribed: true }); }
          catch (error) { if (error.status !== 404) throw error; }
          await db(env, 'UPDATE newsletter_subscribers SET suppression_pending=0 WHERE email=?', email).run();
        }
      }
    }
    if (deliveryEvents.has(type)) {
      await db(env, 'INSERT OR IGNORE INTO newsletter_delivery_events VALUES (?,?,?,?)',
        request.headers.get('svix-id'), typeof data.broadcast_id === 'string' ? data.broadcast_id.slice(0,128) : null, type, at).run();
    }
    return json({});
  } catch { return json({}, 503); }
}
