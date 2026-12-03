import { json } from '../../_lib/newsletter/common.js';

export function onRequest({ env, next }) {
  if (env.NEWSLETTER_ENABLED !== 'true' && env.NEWSLETTER_BROADCASTS_ENABLED !== 'true') {
    return json({}, 404);
  }
  return next();
}
