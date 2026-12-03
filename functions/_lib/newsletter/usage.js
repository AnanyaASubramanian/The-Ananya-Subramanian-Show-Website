import { db, digest, emailAddress, resend, sender, setSetting, timestamp } from './common.js';

const thresholds = [500, 800, 900, 950, 1000];
const quotaCodes = new Set(['daily_quota_exceeded', 'monthly_quota_exceeded', 'rate_limit_exceeded', 'contact_quota_exceeded']);

export const quotaRejected = (error) => error.status === 429 || quotaCodes.has(error.code);
export const hasCapacity = (metric) => metric.limit === null || metric.used < metric.limit;
export const canSendEmail = (usage) => hasCapacity(usage.daily) && hasCapacity(usage.monthly);

function metric(value) {
  if (!Number.isSafeInteger(value?.used) || value.used < 0 ||
      value.limit !== null && (!Number.isSafeInteger(value.limit) || value.limit < 0)) {
    throw new Error('Resend usage response is incomplete');
  }
  return { used: value.used, limit: value.limit };
}

export async function accountUsage(env) {
  const value = await resend(env, '/usage');
  return { contacts: metric(value.contacts), daily: metric(value.emails?.daily),
    monthly: metric(value.emails?.monthly), broadcasts: metric(value.broadcasts) };
}

export async function segmentContacts(env) {
  const contacts = new Map();
  let after;
  for (let page = 0; page < 24; page++) {
    const query = new URLSearchParams({ limit: '100', ...(after ? { after } : {}) });
    if (page > 0) await new Promise((resolve) => setTimeout(resolve, 520));
    const result = await resend(env, `/segments/${encodeURIComponent(env.RESEND_SEGMENT_ID)}/contacts?${query}`);
    if (!Array.isArray(result.data) || typeof result.has_more !== 'boolean') throw new Error('Invalid Resend segment response');
    for (const contact of result.data) {
      const email = emailAddress(contact.email);
      if (typeof contact.id !== 'string' || !email || typeof contact.unsubscribed !== 'boolean') {
        throw new Error('Invalid Resend contact response');
      }
      contacts.set(email, contact.unsubscribed);
    }
    if (!result.has_more) return contacts;
    const cursor = result.data.at(-1)?.id;
    if (!cursor || cursor === after) throw new Error('Invalid Resend contact cursor');
    after = cursor;
  }
  throw new Error('Segment exceeds the safety limit for a complete quota check');
}

async function sendThreshold(env, threshold, recipient) {
  const now = timestamp();
  const claim = await db(env, "UPDATE newsletter_quota_alerts SET status='sending',updated_at=? WHERE threshold=? AND status='pending' RETURNING threshold",
    now, threshold).first();
  if (!claim) return false;
  try {
    const idempotencyKey = await digest(`${env.NEWSLETTER_ORIGIN}:${env.RESEND_SEGMENT_ID}:${threshold}`);
    const result = await resend(env, '/emails', 'POST', {
      from: sender(env), to: [recipient],
      subject: `Private newsletter alert: ${threshold.toLocaleString('en-US')} segment contacts`,
      text: `Your interview newsletter reached ${threshold.toLocaleString('en-US')} contacts. Review the current Resend limits in the private newsletter dashboard. No plan changes were made.`,
    }, `newsletter-threshold-${idempotencyKey}`);
    if (!result?.id) throw new Error('Missing email ID');
    await db(env, "UPDATE newsletter_quota_alerts SET status='accepted',provider_id=?,updated_at=? WHERE threshold=?",
      result.id, timestamp(), threshold).run();
    return true;
  } catch (error) {
    if (quotaRejected(error)) {
      await db(env, "UPDATE newsletter_quota_alerts SET status='pending',updated_at=? WHERE threshold=? AND status='sending'", timestamp(), threshold).run();
      return false;
    }
    // A provider timeout can mean delivery was accepted. Keep the claim to prevent another email.
    await db(env, "UPDATE newsletter_quota_alerts SET status='uncertain',updated_at=? WHERE threshold=? AND status='sending'",
      timestamp(), threshold).run();
    return true;
  }
}

export async function monitorUsage(env) {
  const account = await accountUsage(env);
  const contacts = await segmentContacts(env);
  const capacity = Math.min(...[account.daily, account.monthly].map(({ used, limit }) => limit === null ? Infinity : Math.max(0, limit - used)));
  const recipient = emailAddress(env.NEWSLETTER_ALERT_EMAIL);
  const active = [...contacts].filter(([, unsubscribed]) => !unsubscribed).length;
  const report = { ...account, segmentContacts: contacts.size, segmentActive: active, checkedAt: timestamp() };
  await setSetting(env, 'usage', JSON.stringify(report));
  await db(env, "UPDATE newsletter_quota_alerts SET status='uncertain' WHERE status='sending' AND updated_at < ?", timestamp() - 300).run();
  const reached = thresholds.filter((threshold) => contacts.size >= threshold);
  if (reached.length) await env.NEWSLETTER_DB.batch(reached.map((threshold) => db(env,
    "INSERT OR IGNORE INTO newsletter_quota_alerts VALUES (?,'pending',NULL,?)", threshold, timestamp())));
  if (recipient && capacity > 0) {
    const { results: pending } = await db(env, "SELECT threshold FROM newsletter_quota_alerts WHERE status='pending' ORDER BY threshold").all();
    let sent = 0;
    for (const { threshold } of pending) {
      if (sent >= capacity) break;
      const attempt = await sendThreshold(env, threshold, recipient);
      if (!attempt) break;
      sent++;
    }
  }
  return { ...report, contactsInSegment: contacts };
}
