import { authorized, configured, emailAddress, enabled, json, testMode } from '../../_lib/newsletter/common.js';
import { monitorUsage } from '../../_lib/newsletter/usage.js';
import { cleanup, poll } from '../../_lib/newsletter/publish.js';

export async function onRequestPost({ request, env }) {
  if (!await authorized(request, env.NEWSLETTER_SCHEDULER_TOKEN)) return json({}, 404);
  try {
    if (!configured(env, request) || testMode(env)) return json({}, 503);
    await cleanup(env);
    const usage = await monitorUsage(env);
    if (env.NEWSLETTER_BROADCASTS_ENABLED !== 'true') return json({ broadcasts: 'paused' });
    if (!await enabled(env, request) || !emailAddress(env.NEWSLETTER_ALERT_EMAIL)) return json({}, 503);
    const result = await poll(env, usage);
    return json(result, result.blocked ? 503 : 200);
  } catch { return json({}, 503); }
}
