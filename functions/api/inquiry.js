// Receives the Be a Guest and Work With Me forms and emails them through Resend.
// Works while the newsletter is off and never touches contacts, segments or
// broadcasts. It shares the newsletter's D1 binding, Turnstile widget and hashing secret.
import { EMAIL, SITE_URL } from '../../assets/site.js';
import { digest, json, readBody, resend } from '../_lib/newsletter/common.js';
import { inquiryEmail, validateInquiry } from '../_lib/inquiry.js';
import { expireRecords, reserve, settle } from '../_lib/inquiry-limits.js';

const invalid = 'Check your details and try again.';
const unavailable = `Your inquiry could not be sent. Please try again later or email ${EMAIL}.`;
const refusals = {
  received: [409, 'This inquiry has already been submitted. There is no need to send it again.'],
  sending: [409, 'This inquiry is already being sent. Please wait a few minutes before trying again.'],
  limited: [429, `Too many inquiries in the last hour. Please try again later or email ${EMAIL}.`],
  quota: [503, unavailable],
};

const isLocal = (url) => ['localhost', '127.0.0.1'].includes(url.hostname);
// The other domains redirect here, and deployment addresses on pages.dev are refused.
const allowedHost = (url) => url.origin === SITE_URL || isLocal(url);

const configured = (env, request) => Boolean(allowedHost(new URL(request.url)) && env.RESEND_API_KEY && env.NEWSLETTER_DB &&
  env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY && env.NEWSLETTER_RATE_SECRET?.length >= 32);

// Turnstile accepts each token once and for five minutes.
async function verified(env, url, challenge) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: challenge }),
    signal: AbortSignal.timeout(8000),
  });
  const result = await response.json();
  if (result.success !== true) return false;
  // Cloudflare's public test keys report a placeholder hostname. Accept them only on this computer.
  if (result.metadata?.result_with_testing_key) return isLocal(url);
  return result.hostname === url.hostname && result.action === 'inquiry';
}

async function deliver(env, id, inquiry) {
  try {
    const email = inquiryEmail(inquiry);
    // Resend returns the original result for a repeated key within 24 hours, so a
    // retry after a timeout cannot send a second email.
    const result = await resend(env, '/emails', 'POST', email, `inquiry-${await digest(JSON.stringify(email))}`);
    if (!result?.id) throw new Error('Missing email ID');
    await settle(env, id, 'accepted');
    return true;
  } catch (error) {
    // Provider codes only. Inquiry content stays out of the logs.
    console.error('Inquiry email failed', error.name, error.status || '', error.code || '');
    // A 4xx response is a definite refusal, except 409, which means the same email is in progress.
    const refused = error.status >= 400 && error.status < 500 && error.status !== 409;
    await settle(env, id, refused ? 'failed' : 'uncertain');
    return false;
  }
}

export async function onRequestGet({ env, request }) {
  if (!configured(env, request)) {
    console.error('Inquiry form is not configured for this address');
    return json({}, 503);
  }
  // Opening a form clears expired records, so no schedule is needed. It also confirms the
  // table exists, so a visitor learns that the form is unavailable before filling it in.
  try { await expireRecords(env); } catch (error) {
    console.error('Inquiry database unavailable', error.message);
    return json({}, 503);
  }
  return json({ siteKey: env.TURNSTILE_SITE_KEY });
}

export async function onRequestPost({ env, request, waitUntil }) {
  try {
    const url = new URL(request.url);
    if (!configured(env, request)) return json({ message: unavailable }, 503);
    if (request.headers.get('Origin') !== url.origin) return json({ message: unavailable }, 403);
    if (!/^application\/json\b/i.test(request.headers.get('Content-Type') || '')) return json({ message: invalid }, 415);
    let data;
    try { data = JSON.parse(await readBody(request, 16384)); } catch { return json({ message: invalid }, 400); }
    // The hidden field is always present and empty when a person uses the form.
    if (data?.trap !== '') return json({ message: unavailable }, 400);
    const { inquiry, message, field } = validateInquiry(data);
    if (!inquiry) return json({ message, field }, 400);
    if (typeof data.challenge !== 'string' || !data.challenge || data.challenge.length > 2048) {
      return json({ message: 'Complete the verification and try again.' }, 400);
    }
    if (!await verified(env, url, data.challenge)) return json({ message: 'Verification expired. Please try again.' }, 400);

    const { result, id } = await reserve(env, request, inquiry);
    if (result !== 'allowed') return json({ message: refusals[result][1] }, refusals[result][0]);
    // Finish and record the send even if the visitor closes the page.
    const delivery = deliver(env, id, inquiry);
    waitUntil(delivery);
    if (!await delivery) return json({ message: unavailable }, 503);
    return json({ message: 'Thank you for reaching out! Your inquiry has been submitted. I look forward to connecting with you.' });
  } catch (error) {
    console.error('Inquiry failed', error.name, error.message);
    return json({ message: unavailable }, 503);
  }
}
