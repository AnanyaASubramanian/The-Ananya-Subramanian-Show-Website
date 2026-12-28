// Rate limits, duplicate detection and email caps for both contact forms, in D1.
import { db, emailAddress, signedBytes, timestamp } from './newsletter/common.js';
import { accountUsage } from './newsletter/usage.js';

// Each default can be changed with an optional Pages variable of the same name.
const defaults = {
  INQUIRY_IP_HOURLY_LIMIT: 5,
  INQUIRY_EMAIL_HOURLY_LIMIT: 3,
  INQUIRY_DUPLICATE_MINUTES: 10,
  INQUIRY_DAILY_LIMIT: 80,
  INQUIRY_MONTHLY_LIMIT: 2500,
};
const limit = (env, name) => (/^\d{1,6}$/.test(env[name] ?? '') ? Number(env[name]) : defaults[name]);
const duplicateSeconds = (env) => limit(env, 'INQUIRY_DUPLICATE_MINUTES') * 60;

async function hash(env, scope, value) {
  const bytes = await signedBytes(new TextEncoder().encode(env.NEWSLETTER_RATE_SECRET), `inquiry-${scope}:${value}`);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// One IPv6 visitor controls a whole /64, so count the network rather than the address.
export function network(ip) {
  return ip.includes(':') ? ip.split('::')[0].split(':').slice(0, 4).join(':') : ip;
}

// Resend's free quotas follow UTC calendar days and months.
export function periods(now) {
  const date = new Date(now * 1000);
  return { day: now - now % 86400, month: Date.UTC(date.getUTCFullYear(), date.getUTCMonth()) / 1000 };
}

function expiry(env, now) {
  return [
    db(env, `UPDATE inquiry_submissions SET visitor_hash = NULL, sender_hash = NULL, content_hash = NULL
      WHERE visitor_hash IS NOT NULL AND created_at <= ?`, now - Math.max(3600, duplicateSeconds(env))),
    db(env, 'DELETE FROM inquiry_submissions WHERE created_at < ?', Math.min(periods(now).month, now - 86400)),
  ];
}

export const expireRecords = (env) => env.NEWSLETTER_DB.batch(expiry(env, timestamp()));

// Everything sent or received on the Resend account today and this month, including
// email from outside these forms. Plans without a quota report a null limit.
async function accountTotals(env) {
  try {
    const { daily, monthly } = await accountUsage(env);
    return [daily, monthly].map(({ used, limit: quota }) => (quota === null ? 0 : used));
  } catch (error) {
    // For example, a sending-only key cannot read usage. The form's own caps still apply.
    console.warn('Inquiry usage check unavailable', error.status || error.name);
    return [0, 0];
  }
}

// ?1 now, ?2-?4 hashes, ?5 duplicate seconds, ?6 day start, ?7 month start, ?8-?9 account use,
// ?10-?13 limits. Emails from the last 30 seconds may be missing from the account figures, so they are added.
const decision = `WITH tally AS (SELECT
    COUNT(*) FILTER (WHERE visitor_hash = ?2 AND created_at > ?1 - 3600) AS visitor,
    COUNT(*) FILTER (WHERE sender_hash = ?3 AND created_at > ?1 - 3600) AS sender,
    COUNT(*) FILTER (WHERE content_hash = ?4 AND created_at > ?1 - ?5 AND status = 'accepted') AS received,
    COUNT(*) FILTER (WHERE content_hash = ?4 AND created_at > ?1 - ?5 AND status = 'sending') AS sending,
    COUNT(*) FILTER (WHERE status <> 'failed' AND created_at >= ?6) AS today,
    COUNT(*) FILTER (WHERE status <> 'failed' AND created_at >= ?7) AS month,
    COUNT(*) FILTER (WHERE status <> 'failed' AND created_at > ?1 - 30) AS recent
    FROM inquiry_submissions),
  decision AS (SELECT CASE
    WHEN received > 0 THEN 'received'
    WHEN sending > 0 THEN 'sending'
    WHEN visitor >= ?10 OR sender >= ?11 THEN 'limited'
    WHEN MAX(today, ?8 + recent) >= ?12 OR MAX(month, ?9 + recent) >= ?13 THEN 'quota'
    ELSE 'allowed' END AS result FROM tally)`;

// Checks every limit and claims a place in one transaction. D1 runs these one at a
// time, so simultaneous requests cannot share the last place.
export async function reserve(env, request, { values }) {
  const [accountDay, accountMonth] = await accountTotals(env);
  const now = timestamp();
  const { day, month } = periods(now);
  // Plus-addressing reaches the same inbox, so it shares one allowance.
  const sender = emailAddress(Object.fromEntries(values).Email).replace(/\+[^@]*/, '');
  const params = [now,
    await hash(env, 'visitor', network(request.headers.get('CF-Connecting-IP') || 'unknown')),
    await hash(env, 'sender', sender), await hash(env, 'content', JSON.stringify(values)),
    duplicateSeconds(env), day, month, accountDay, accountMonth,
    limit(env, 'INQUIRY_IP_HOURLY_LIMIT'), limit(env, 'INQUIRY_EMAIL_HOURLY_LIMIT'),
    limit(env, 'INQUIRY_DAILY_LIMIT'), limit(env, 'INQUIRY_MONTHLY_LIMIT')];
  const results = await env.NEWSLETTER_DB.batch([
    ...expiry(env, now),
    db(env, `${decision} SELECT result FROM decision`, ...params),
    db(env, `${decision} INSERT INTO inquiry_submissions (visitor_hash, sender_hash, content_hash, status, created_at)
      SELECT ?2, ?3, ?4, 'sending', ?1 FROM decision WHERE result = 'allowed' RETURNING id`, ...params),
  ]);
  return { result: results.at(-2).results[0].result, id: results.at(-1).results[0]?.id };
}

// A 'failed' row gives its place back to the daily and monthly caps. An 'uncertain' one may
// have been sent, so it keeps its place. Either can be retried straight away.
export async function settle(env, id, status) {
  try {
    await db(env, 'UPDATE inquiry_submissions SET status = ? WHERE id = ?', status, id).run();
  } catch (error) {
    console.error('Inquiry status not recorded', error.name);
  }
}
