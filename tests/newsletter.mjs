import assert from 'node:assert/strict';
import cronWorker from '../workers/newsletter-scheduler/index.js';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { onRequest as newsletterGate } from '../functions/api/newsletter/_middleware.js';
import * as backend from '../functions/api/newsletter/index.js';
import * as admin from '../functions/api/newsletter/admin.js';
import * as confirm from '../functions/api/newsletter/confirm.js';
import * as poll from '../functions/api/newsletter/poll.js';
import { onRequest as middleware } from '../functions/_middleware.js';
import * as webhook from '../functions/api/newsletter/webhook.js';
import { signedBytes } from '../functions/_lib/newsletter/common.js';
const sqlite = new DatabaseSync(':memory:');
for (const file of ['0001_newsletter.sql', '0002_newsletter_quota_alerts.sql']) {
  sqlite.exec(await readFile(new URL('../migrations/' + file, import.meta.url), 'utf8'));
}
const env = {
  NEWSLETTER_DB: {
    prepare(sql) {
      const stmt = sqlite.prepare(sql);
      return { bind: (...params) => ({
        first: async () => stmt.get(...params),
        all: async () => ({ results: stmt.all(...params) }),
        run: async () => stmt.run(...params),
        sync: () => stmt.run(...params),
      }) };
    },
    async batch(queries) {
      sqlite.exec('BEGIN');
      try { const results = queries.map((query) => query.sync()); sqlite.exec('COMMIT'); return results; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  },
  FEED_URL: 'https://podcast.example.test/configured-feed.xml',
  NEWSLETTER_ORIGIN: 'https://example.test', RESEND_API_KEY: 'mock', RESEND_FROM_EMAIL: 'episodes@updates.example.test', RESEND_FROM_NAME: 'Show',
  NEWSLETTER_ADDRESS: 'Testing address', RESEND_SEGMENT_ID: 'mock-segment',
  NEWSLETTER_WEBHOOK_SECRET: 'whsec_' + btoa('mock-webhook-secret'), NEWSLETTER_RATE_SECRET: 'r'.repeat(32),
  TURNSTILE_SITE_KEY: 'public-test', TURNSTILE_SECRET_KEY: 'private-test',
  NEWSLETTER_ENABLED: 'true', NEWSLETTER_ADMIN_TOKEN: 'a'.repeat(32), NEWSLETTER_SCHEDULER_TOKEN: 's'.repeat(32),
  NEWSLETTER_TEST_EMAIL: 'owner@example.test', NEWSLETTER_ALERT_EMAIL: 'alerts@example.test',
  NEWSLETTER_BROADCASTS_ENABLED: 'false',
};
const fixtureDate = new Date(Date.now() - 86400000).toUTCString();
let feed = `<rss xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel>
  <item><title>On cricket | Alice Johnson</title><guid>archive-one</guid><pubDate>${fixtureDate}</pubDate>
    <description>Sample episode notes for a test fixture.</description><itunes:duration>1200</itunes:duration></item>
  <item><title>A cricket journey | Penny Robbins</title><guid>archive-two</guid><pubDate>${fixtureDate}</pubDate>
    <description>Sample episode notes for a test fixture.</description><itunes:duration>1200</itunes:duration></item>
  </channel></rss>`;
let turnstile = true;
let sendFailure = false;
let draftFailure = false;
let quotaPaused = false;
let moreContacts = [];
let activeUsage = 10;
let contactQuota = 1000;
const segment = new Map();
const emails = [];
const contacts = [];
const drafts = [];
const sends = [];
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input);
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : null;
  if (url.href === env.FEED_URL) return new Response(feed);
  if (url.hostname === 'challenges.cloudflare.com') return Response.json({ success: turnstile, hostname: 'example.test', action: 'subscribe' });
  assert.equal(url.hostname, 'api.resend.com');
  if (url.pathname === '/usage') return Response.json({
    contacts: { used: activeUsage, limit: contactQuota }, broadcasts: { used: drafts.length, limit: null },
    emails: { daily: { used: quotaPaused ? 100 : 0, limit: 100 }, monthly: { used: 0, limit: 3000 } },
  });
  if (url.pathname === '/segments/mock-segment/contacts') return Response.json({
    data: [...segment, ...moreContacts].map(([email, unsubscribed], index) => ({ id: String(index), email, unsubscribed })),
    has_more: false,
  });
  if (url.pathname === '/emails') { emails.push(body); return Response.json({ id: 'email-' + emails.length }); }
  if (url.pathname.startsWith('/emails/')) return Response.json({ last_event: 'delivered' });
  if (url.pathname === '/contacts') {
    contacts.push(body);
    segment.set(body.email, body.unsubscribed);
    return Response.json({ id: 'contact' });
  }
  if (url.pathname.startsWith('/contacts/')) {
    if (typeof body?.unsubscribed === 'boolean') segment.set(decodeURIComponent(url.pathname.split('/')[2]), body.unsubscribed);
    return Response.json({ id: 'contact' });
  }
  if (url.pathname === '/broadcasts') {
    if (draftFailure) return Response.json({}, { status: 500 });
    drafts.push(body);
    return Response.json({ id: 'broadcast-' + drafts.length });
  }
  if (url.pathname.endsWith('/send')) {
    sends.push(url.pathname);
    if (sendFailure) throw new Error('Simulated ambiguous timeout');
    return Response.json({ id: 'send' });
  }
  if (url.pathname.startsWith('/broadcasts/')) return Response.json({ status: 'sent' });
  throw new Error('Unexpected service request');
};
const request = (path, body, extra = {}) => new Request(env.NEWSLETTER_ORIGIN + path, {
  method: body == null ? 'GET' : 'POST', headers: { Origin: env.NEWSLETTER_ORIGIN, ...extra },
  ...(body == null ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
});
const execAdmin = (body) => admin.onRequestPost({ env, request: request('/api/newsletter/admin', body, { Authorization: 'Bearer ' + env.NEWSLETTER_ADMIN_TOKEN }) });
const executePoll = () => poll.onRequestPost({ env, request: request('/api/newsletter/poll', {}, { Authorization: 'Bearer ' + env.NEWSLETTER_SCHEDULER_TOKEN }) });
const health = () => backend.onRequestGet({ env, request: request('/api/newsletter') });
const subscribe = (email, consent = true) => backend.onRequestPost({ env, request: request('/api/newsletter', { email, consent, challenge: 'valid' }) });
const address = (status, email) => sqlite.prepare('SELECT status FROM newsletter_subscribers WHERE email=?').get(email)?.status === status;
let hook = 0;
async function sendHook(type, data) {
  const id = 'event-' + ++hook;
  const stamp = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ type, created_at: new Date().toISOString(), data });
  const bytes = await signedBytes(new TextEncoder().encode('mock-webhook-secret'), id + '.' + stamp + '.' + body);
  const res = await webhook.onRequestPost({ env, request: request('/api/newsletter/webhook', body, {
    'svix-id': id, 'svix-timestamp': stamp, 'svix-signature': 'v1,' + btoa(String.fromCharCode(...bytes)),
  }) });
  assert.equal(res.status,200);
}
async function clickConfirmation() {
  const secret = emails.at(-1).html.match(/confirm\?t=([0-9a-f]{64})/)[1];
  assert.equal((await confirm.onRequestGet({ env, request: request('/api/newsletter/confirm?t='+secret) })).status,200);
  assert.equal((await confirm.onRequestPost({ env, request: request('/api/newsletter/confirm','token='+secret) })).status,200);
  return secret;
}
for (const flags of [{}, { NEWSLETTER_ENABLED: 'false', NEWSLETTER_BROADCASTS_ENABLED: 'false' }]) {
  let invoked = false;
  const gated = await newsletterGate({
    env: { ...env, NEWSLETTER_ENABLED: flags.NEWSLETTER_ENABLED, NEWSLETTER_BROADCASTS_ENABLED: flags.NEWSLETTER_BROADCASTS_ENABLED },
    next() { invoked = true; return new Response(); },
  });
  assert.equal(gated.status, 404);
  assert.equal(invoked, false);
  assert.deepEqual(await gated.json(), {});
}
assert.equal((await newsletterGate({ env, next: () => new Response('enabled') })).status, 200);
assert.equal((await health()).status,404);
assert.equal((await admin.onRequestGet({ env, request: request('/api/newsletter/admin') })).status,404);
assert.equal((await webhook.onRequestPost({env,request:request('/api/newsletter/webhook', {})})).status,401);
assert.equal((await execAdmin({ action: 'baseline' })).status,200);
assert.equal(sqlite.prepare('SELECT count(*) AS n FROM newsletter_notifications').get().n,2);
assert.equal((await execAdmin({ action: 'test', slug: 'alice-johnson' })).status,202);
assert.equal((await execAdmin({ action: 'pilot' })).status,202);
assert(address('pending',env.NEWSLETTER_TEST_EMAIL));
await clickConfirmation();
assert(address('active',env.NEWSLETTER_TEST_EMAIL));
segment.set(env.NEWSLETTER_TEST_EMAIL, true);
await sendHook('contact.updated',{email:env.NEWSLETTER_TEST_EMAIL,unsubscribed:true});
assert(address('unsubscribed',env.NEWSLETTER_TEST_EMAIL));
assert.equal((await execAdmin({action:'verify',optInAndUnsubscribeTested:true})).status,200);
const ready = await health();
assert.equal(ready.status,200);
assert.deepEqual(await ready.json(), { siteKey: env.TURNSTILE_SITE_KEY });
for (const key of ['RESEND_API_KEY', 'RESEND_SEGMENT_ID', 'RESEND_FROM_EMAIL', 'RESEND_FROM_NAME']) {
  const withoutBinding = { ...env };
  delete withoutBinding[key];
  const response = await backend.onRequestGet({ env: withoutBinding, request: request('/api/newsletter') });
  assert.equal(response.status, 404, key);
  assert.deepEqual(await response.json(), {});
}
for (const host of ['ananyasubramanian.com','theananyasubramanianshow.com','theananyashow.com']) {
  const url = new URL('https://' + host + '/');
  const result = await middleware({ request: new Request(url), env: {}, next: async () => new Response('site') });
  if (host === 'theananyashow.com') assert.equal(result.status, 200);
  else assert.equal(result.headers.get('Location'), 'https://theananyashow.com/');
}
env.NEWSLETTER_TEST_MODE = 'true';
assert.equal((await health()).status,404);
assert.equal((await executePoll()).status,503);
env.NEWSLETTER_TEST_MODE = 'false';
activeUsage = contactQuota;
assert.equal((await subscribe('quota@example.test')).status,503);
activeUsage = 10;
assert.equal((await subscribe('invalid')).status,400);
assert.equal((await subscribe('reader@example.test', false)).status,400);
turnstile=false;
assert.equal((await subscribe('reader@example.test')).status,400);
turnstile=true;
assert.equal((await subscribe('READER@example.test')).status,202);
assert(address('pending','reader@example.test'));
assert.equal((await subscribe('reader@example.test')).status,202);
assert.equal(emails.length,3);
assert.equal(emails[0].from, 'Show <episodes@updates.example.test>');
assert.deepEqual(emails[0].to, [env.NEWSLETTER_TEST_EMAIL]);
assert.equal(contacts.length,1);
const secret = await clickConfirmation();
assert.equal(contacts.length,2);
assert(address('active','reader@example.test'));
assert.equal((await confirm.onRequestPost({env,request:request('/api/newsletter/confirm','token='+secret)})).status,400);
assert.equal((await executePoll()).status,200);
assert.equal(sends.length,0);
const realNow=Date.now;
let now=realNow()+5000;
Date.now=()=>now;
function addEpisode(id, title) {
  feed=feed.replace('</channel>', `<item><title>${title}</title><guid>${id}</guid><pubDate>${new Date(now-1000).toUTCString()}</pubDate><description>Verified notes.</description><itunes:duration>1200</itunes:duration></item></channel>`);
}
addEpisode('new-episode','A Cricket Journey with Alex Johnson');
assert.equal((await executePoll()).status,200);
assert.equal(sends.length,0);
env.NEWSLETTER_BROADCASTS_ENABLED = 'true';
assert.equal((await executePoll()).status,200);
assert.equal(sends.length,0);
assert.equal(sqlite.prepare("SELECT status FROM newsletter_notifications WHERE interview_id='new-episode'").get().status,'baseline');
now+=5000;
addEpisode('live-episode','A Cricket Journey with Jordan Smith');
segment.set('unconfirmed@example.test', false);
assert.equal((await executePoll()).status,503);
assert.equal(sends.length,0);
segment.delete('unconfirmed@example.test');
const results=await Promise.all([executePoll(),executePoll()]);
assert(results.every(r=>r.status===200));
assert.equal(drafts.length,1);
assert.equal(sends.length,1);
assert.equal(drafts[0].send,false);
assert.equal(drafts[0].segment_id, env.RESEND_SEGMENT_ID);
assert.equal(drafts[0].from, 'Show <episodes@updates.example.test>');
assert.match(drafts[0].html,/RESEND_UNSUBSCRIBE_URL/);
feed=feed.replace('A Cricket Journey with Jordan Smith','An Updated Cricket Journey with Jordan Smith');
await executePoll();
assert.equal(sends.length,1);
assert.equal(sqlite.prepare("SELECT status FROM newsletter_notifications WHERE interview_id='live-episode'").get().status,'sent');
now+=5000;
addEpisode('retry-episode','A Cricket Journey with Charlie Robbins');
draftFailure=true;
await executePoll();
assert.equal(sqlite.prepare("SELECT status FROM newsletter_notifications WHERE interview_id='retry-episode'").get().status,'draft_failed');
assert.equal((await execAdmin({action:'retry',id:'retry-episode'})).status,200);
draftFailure=false;
sendFailure=true;
await executePoll();
assert.equal(sqlite.prepare("SELECT status FROM newsletter_notifications WHERE interview_id='retry-episode'").get().status,'uncertain');
await execAdmin({action:'retry',id:'retry-episode'});
await executePoll();
assert.equal(sends.length,2);
await sendHook('email.complained',{to:['reader@example.test'],broadcast_id:'broadcast-1'});
assert(address('complained','reader@example.test'));
const view=await admin.onRequestGet({env,request:request('/api/newsletter/admin',null,{Accept:'text/html',Authorization:'Basic '+btoa('newsletter:'+env.NEWSLETTER_ADMIN_TOKEN)})});
assert.equal(view.status,200);
assert.doesNotMatch(await view.text(),/reader@example.test/);
// Persist thresholds even while transactional quota is exhausted, then send exactly once.
env.NEWSLETTER_BROADCASTS_ENABLED = 'false';
moreContacts = Array.from({ length: 998 }, (_, index) => ['synthetic' + index + '@example.test', true]);
quotaPaused = true;
assert.equal((await executePoll()).status,200);
assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM newsletter_quota_alerts WHERE status='pending'").get().total,5);
const beforeAlerts = emails.length;
moreContacts = [];
quotaPaused = false;
assert.equal((await executePoll()).status,200);
assert.equal((await executePoll()).status,200);
assert.equal(emails.length, beforeAlerts + 5);
assert(emails.slice(beforeAlerts).every(email => email.to[0] === env.NEWSLETTER_ALERT_EMAIL));
assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM newsletter_quota_alerts WHERE status='accepted'").get().total,5);
assert.equal(sends.length,2);
Date.now=realNow;
console.log('Passed D1-backed fixtures for launch gating, opt-in, deduplication, unsubscribe, complaint, broadcasts, retry safety, private quota alerts, and the three-domain entry point.');

// The optional Cron Worker has no provider credentials and cannot follow a redirect.
const schedulerKey = 'f'.repeat(64);
let workerRequests = 0;
globalThis.fetch = async (url, options) => {
  workerRequests++;
  assert.equal(url, 'https://theananyashow.com/api/newsletter/poll');
  assert.equal(options.method, 'POST');
  assert.equal(options.redirect, 'error');
  assert.equal(options.headers.Authorization, 'Bearer ' + schedulerKey);
  return new Response('{"broadcasts":"paused"}');
};
await assert.rejects(cronWorker.scheduled({}, {}), /encrypted token/);
assert.equal(workerRequests, 0);
await cronWorker.scheduled({}, { NEWSLETTER_SCHEDULER_TOKEN: schedulerKey });
assert.equal(workerRequests, 1);
globalThis.fetch = async () => new Response(null, { status: 503 });
await assert.rejects(cronWorker.scheduled({}, { NEWSLETTER_SCHEDULER_TOKEN: schedulerKey }), /HTTP 503/);
console.log('Passed Cron Worker token, canonical endpoint and failure handling with no network traffic.');
