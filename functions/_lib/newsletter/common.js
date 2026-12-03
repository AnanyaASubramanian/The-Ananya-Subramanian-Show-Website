const encoder = new TextEncoder();
const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
export const timestamp = () => Math.floor(Date.now() / 1000);
export const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async (value) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
export const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' };
export const json = (body, status = 200) => Response.json(body, { status, headers });
export const db = (env, sql, ...values) => env.NEWSLETTER_DB.prepare(sql).bind(...values);

export function emailAddress(input) {
  const email = typeof input === 'string' ? input.trim().toLowerCase() : '';
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(email)
    && !email.split('@')[0].split('.').some((part) => !part) ? email : '';
}

export function sender(env) {
  const address = emailAddress(env.RESEND_FROM_EMAIL);
  const name = typeof env.RESEND_FROM_NAME === 'string' ? env.RESEND_FROM_NAME.trim() : '';
  return address && name && name.length <= 100 && !/[<>\r\n]/.test(name) ? `${name} <${address}>` : '';
}

export const testMode = (env) => env.NEWSLETTER_TEST_MODE === 'true';

export function configured(env, request) {
  const url = new URL(request.url);
  const localTest = testMode(env) && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return Boolean(env.NEWSLETTER_DB && env.RESEND_API_KEY && sender(env) && env.NEWSLETTER_ADDRESS &&
    env.RESEND_SEGMENT_ID && (url.protocol === 'https:' || localTest) && env.NEWSLETTER_ORIGIN === url.origin &&
    env.NEWSLETTER_WEBHOOK_SECRET && env.NEWSLETTER_RATE_SECRET?.length >= 32 &&
    env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
}

export async function setting(env, key) {
  return (await db(env, 'SELECT value FROM newsletter_settings WHERE key = ?', key).first())?.value;
}

export async function setSetting(env, key, value) {
  await db(env, 'INSERT INTO newsletter_settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value).run();
}

export async function enabled(env, request) {
  return configured(env, request) && !testMode(env) && env.NEWSLETTER_ENABLED === 'true'
    && Boolean(await setting(env, 'baseline')) && (await setting(env, 'tested')) === launchKey(env);
}

export const launchKey = (env) => JSON.stringify([env.NEWSLETTER_ORIGIN, sender(env), env.NEWSLETTER_ADDRESS, env.RESEND_SEGMENT_ID]);

export async function authorized(request, secret) {
  const value = request.headers.get('Authorization');
  if (!secret || secret.length < 32 || !value || value.length > 1024) return false;
  const [left, right] = await Promise.all([digest(value), digest(`Bearer ${secret}`)]);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

export async function readBody(request, limit = 4096) {
  if (!request.body || Number(request.headers.get('Content-Length')) > limit) throw new Error('Invalid body');
  const reader = request.body.getReader();
  const chunks = new Uint8Array(limit);
  let used = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (used + value.length > limit) {
      await reader.cancel();
      throw new Error('Invalid body');
    }
    chunks.set(value, used);
    used += value.length;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(chunks.subarray(0, used));
}

export async function signedBytes(key, value) {
  const signingKey = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', signingKey, encoder.encode(value)));
}

export async function limit(env, scope, value, max, period) {
  const now = timestamp();
  const window = Math.floor(now / period);
  const id = hex(await signedBytes(encoder.encode(env.NEWSLETTER_RATE_SECRET), `${scope}:${window}:${value}`));
  const result = await db(env, `INSERT INTO newsletter_rate_limits VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET hits = hits + 1 WHERE hits < ? RETURNING hits`,
  id, (window + 1) * period, max).first();
  return Boolean(result);
}

export async function resend(env, path, method = 'GET', body, idempotencyKey) {
  const response = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const error = new Error('Email service rejected the request');
    error.status = response.status;
    try { error.code = (await response.json()).name; } catch { /* A non-JSON provider error carries its HTTP status. */ }
    throw error;
  }
  return response.json();
}
