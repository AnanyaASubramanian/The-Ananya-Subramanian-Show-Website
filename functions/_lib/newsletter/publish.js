import { getEpisodes } from '../feed.js';
import { db, resend, sender, setting, timestamp } from './common.js';
import { quotaRejected } from './usage.js';
import { episodeEmail } from './template.js';

async function recordBaseline(env, key, episodes) {
  if (!episodes.length) throw new Error('Cannot initialize from an empty feed');
  const now = timestamp();
  const records = JSON.stringify(episodes.map((ep) => [ep.interviewId, ep.title]));
  await env.NEWSLETTER_DB.batch([
    db(env, `INSERT OR IGNORE INTO newsletter_notifications(interview_id,title,status,updated_at)
      SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),'baseline',? FROM json_each(?)
      WHERE NOT EXISTS (SELECT 1 FROM newsletter_settings WHERE key=?)`, now, records, key),
    db(env, 'INSERT OR IGNORE INTO newsletter_settings VALUES (?, ?)', key, String(now)),
  ]);
}

export async function baseline(env) {
  if (await setting(env, 'baseline')) return false;
  await recordBaseline(env, 'baseline', await getEpisodes(env));
  return true;
}

const change = (env, id, status, previous) =>
  db(env, 'UPDATE newsletter_notifications SET status=?, updated_at=? WHERE interview_id=? AND status=? RETURNING interview_id',
    status, timestamp(), id, previous).first();

export async function sendEpisode(env, episode) {
  const id = episode.interviewId;
  const claimed = await db(env, `UPDATE newsletter_notifications SET status='creating', updated_at=?
    WHERE interview_id=? AND status='queued' RETURNING broadcast_id`, timestamp(), id).first();
  if (!claimed) return;
  let broadcast = claimed.broadcast_id;
  if (!broadcast) {
    try {
      const draft = await resend(env, '/broadcasts', 'POST', {
        ...episodeEmail(episode, env), from: sender(env), segment_id: env.RESEND_SEGMENT_ID, send: false,
      });
      if (!draft.id) throw new Error('Missing draft ID');
      broadcast = draft.id;
    } catch (error) {
      await change(env, id, quotaRejected(error) ? 'queued' : 'draft_failed', 'creating');
      return;
    }
  }
  // Persist intent before the external send. Any ambiguous outcome must be reconciled, never resent.
  const sending = await db(env, `UPDATE newsletter_notifications SET broadcast_id=?, status='sending', updated_at=?
    WHERE interview_id=? AND status='creating' RETURNING interview_id`, broadcast, timestamp(), id).first();
  if (!sending) return;
  if ((await db(env, 'SELECT COUNT(*) AS total FROM newsletter_subscribers WHERE suppression_pending=1 OR status=\'confirming\'').first()).total) {
    await change(env, id, 'queued', 'sending');
    return;
  }
  try {
    await resend(env, `/broadcasts/${encodeURIComponent(broadcast)}/send`, 'POST', {});
  } catch (error) {
    await change(env, id, quotaRejected(error) ? 'queued' : 'uncertain', 'sending');
    return;
  }
  await change(env, id, 'accepted', 'sending');
}

export async function cleanup(env) {
  const now = timestamp();
  await env.NEWSLETTER_DB.batch([
    db(env, 'DELETE FROM newsletter_rate_limits WHERE expires_at < ?', now),
    db(env, "DELETE FROM newsletter_subscribers WHERE status='pending' AND expires_at < ?", now),
  ]);
}

export async function poll(env, usage) {
  const episodes = await getEpisodes(env);
  if (!episodes.length) throw new Error('Feed empty');
  const broadcastStart = await setting(env, 'broadcast_start');
  if (!broadcastStart) {
    await recordBaseline(env, 'broadcast_start', episodes);
    return { blocked: false, initialized: true };
  }
  const started = Number(broadcastStart);
  const now = timestamp();
  const records = JSON.stringify(episodes.filter((ep) => ep.sourceGuid && ep.date && ep.date.getTime() > started * 1000)
    .map((ep) => [ep.interviewId, ep.title]));
  await env.NEWSLETTER_DB.batch([
    db(env, `INSERT OR IGNORE INTO newsletter_notifications(interview_id,title,status,updated_at)
      SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),'queued',? FROM json_each(?)`, now, records),
    db(env, "UPDATE newsletter_notifications SET status='draft_failed' WHERE status='creating' AND updated_at < ?", now - 300),
    db(env, "UPDATE newsletter_notifications SET status='uncertain' WHERE status='sending' AND updated_at < ?", now - 300),
  ]);
  // A stuck confirmation needs operator review. It may already have been accepted by Resend.
  const blocking = await db(env, `SELECT COUNT(*) AS total FROM newsletter_subscribers
    WHERE suppression_pending=1 OR status='confirming'`).first();
  if (blocking.total) return { blocked: true };
  const { results: accepted } = await db(env, `SELECT interview_id FROM newsletter_notifications
    WHERE status IN ('accepted','uncertain') AND broadcast_id IS NOT NULL ORDER BY updated_at DESC LIMIT 5`).all();
  for (const { interview_id: id } of accepted) {
    try { await reconcile(env, id); } catch { /* Check again on a subsequent poll. */ }
  }
  if (usage.contacts.limit !== null && usage.contacts.used > usage.contacts.limit) {
    return { blocked: true, reason: 'Resend account contact limit exceeded' };
  }
  const { results: confirmed } = await db(env, "SELECT email FROM newsletter_subscribers WHERE status='active' AND consent_at IS NOT NULL").all();
  const active = new Set(confirmed.map(({ email }) => email));
  const providerActive = new Set([...usage.contactsInSegment].filter(([, unsubscribed]) => !unsubscribed).map(([email]) => email));
  if (active.size !== providerActive.size || [...providerActive].some((email) => !active.has(email))) {
    return { blocked: true, reason: 'Consent records and the Resend segment do not match' };
  }
  const { results: queued } = await db(env, `SELECT interview_id,broadcast_id FROM newsletter_notifications WHERE status='queued'
    ORDER BY updated_at, interview_id LIMIT 5`).all();
  let draftsAvailable = usage.broadcasts.limit === null ? Infinity : Math.max(0, usage.broadcasts.limit - usage.broadcasts.used);
  for (const { interview_id: id, broadcast_id: broadcastId } of queued) {
    const ep = episodes.find((episode) => episode.interviewId === id);
    if (!ep) continue;
    if (!active.size) await change(env, id, 'no_subscribers', 'queued');
    else if (broadcastId || draftsAvailable > 0) {
      if (!broadcastId) draftsAvailable--;
      await sendEpisode(env, ep);
    }
  }
  return { blocked: false, checked: queued.length };
}

export const retryDraft = (env, id) => change(env, id, 'queued', 'draft_failed');

export async function reconcile(env, id) {
  const row = await db(env, 'SELECT status,broadcast_id FROM newsletter_notifications WHERE interview_id=?', id).first();
  if (!row?.broadcast_id || !['accepted', 'uncertain'].includes(row.status)) return null;
  const detail = await resend(env, `/broadcasts/${encodeURIComponent(row.broadcast_id)}`);
  if (detail.status === 'sent') await change(env, id, 'sent', row.status);
  return { status: detail.status ?? 'unknown' };
}
