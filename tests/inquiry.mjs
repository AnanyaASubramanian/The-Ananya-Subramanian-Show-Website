import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { onRequestGet, onRequestPost } from '../functions/api/inquiry.js';
import { onRequest as middleware } from '../functions/_middleware.js';
import { validateInquiry } from '../functions/_lib/inquiry.js';

// Only the inquiry migration: the forms must work without any newsletter table.
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(await readFile(new URL('../migrations/0003_inquiries.sql', import.meta.url), 'utf8'));
const env = {
  RESEND_API_KEY: 'private-resend', TURNSTILE_SITE_KEY: 'public-site', TURNSTILE_SECRET_KEY: 'private-turnstile',
  NEWSLETTER_RATE_SECRET: 'private-rate-secret-'.repeat(2), NEWSLETTER_ENABLED: 'false', NEWSLETTER_BROADCASTS_ENABLED: 'false',
  NEWSLETTER_DB: {
    prepare: (sql) => ({ bind: (...params) => {
      const all = () => ({ results: sqlite.prepare(sql).all(...params) });
      return { all, run: async () => all() };
    } }),
    // Like D1, a batch is one transaction and batches never interleave.
    async batch(queries) {
      sqlite.exec('BEGIN');
      try { const results = queries.map((query) => query.all()); sqlite.exec('COMMIT'); return results; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  },
};
const origin = 'https://theananyashow.com';
const success = 'Thank you for reaching out! Your inquiry has been submitted. I look forward to connecting with you.';
const directEmail = /ananya\.a\.subramanian@gmail\.com/;
const topic = 'Introduction or proposed interview topic';
const guest = {
  'Full name': 'Jane O’Neil', Email: 'Jane.Visitor@example.com', 'Athlete or guest name': 'Sam Lee', Sport: 'Hockey',
  'Organization or team': 'City <b>Club</b>', 'Professional role': 'Captain', 'Social media or website': '@samlee',
  'I am reaching out as': 'Agent', [topic]: 'First line\r\nSecond <script>line</script>',
};
const partner = { 'Full name': 'Ali Khan', Organization: 'Brand', Email: 'ali@example.com', Website: '', 'Partnership type': 'Other', Message: 'Hello' };

const realNow = Date.now;
let now;
Date.now = () => now;
let turnstile;
let provider;
let usage;
let sent = [];
let verifications = 0;
let spent = new Set();
let serial = 0;
const logs = [];
const realConsole = { error: console.error, warn: console.warn };
console.error = console.warn = (...args) => logs.push(args.join(' '));
const defaults = () => {
  now = Date.UTC(2027, 2, 15, 12);
  turnstile = { success: true, hostname: 'theananyashow.com', action: 'inquiry' };
  provider = () => Response.json({ id: 'email-id' });
  usage = () => Response.json({ contacts: { used: 0, limit: 1000 }, broadcasts: { used: 0, limit: null },
    emails: { daily: { used: 0, limit: 100 }, monthly: { used: 0, limit: 3000 } } });
  sent = [];
  verifications = 0;
  spent = new Set();
  sqlite.exec('DELETE FROM inquiry_submissions');
};
const account = (daily, monthly, limits = [100, 3000]) => () => Response.json({ contacts: { used: 0, limit: 1000 }, broadcasts: { used: 0, limit: null },
  emails: { daily: { used: daily, limit: limits[0] }, monthly: { used: monthly, limit: limits[1] } } });
globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    verifications++;
    const token = init.body.get('response');
    if (spent.has(token)) return Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    spent.add(token);
    return typeof turnstile === 'function' ? turnstile() : Response.json(turnstile);
  }
  if (url === 'https://api.resend.com/usage') return usage();
  // Any other Resend path (contacts, segments, broadcasts) is a failure.
  assert.equal(url, 'https://api.resend.com/emails');
  sent.push({ body: JSON.parse(init.body), headers: init.headers });
  return provider();
};
async function post(body, { base = origin, from = base, ip = '192.0.2.1', settings = env, type = 'application/json' } = {}) {
  const headers = { 'CF-Connecting-IP': ip };
  if (from) headers.Origin = from;
  if (type) headers['Content-Type'] = type;
  const request = new Request(base + '/api/inquiry', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const waiting = [];
  const response = await onRequestPost({ env: settings, request, waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);
  return { status: response.status, ...await response.json() };
}
const payload = (fields, type = 'Guest') => ({ type, fields, challenge: `token-${++serial}`, trap: '' });
const submit = (fields = guest, type = 'Guest', options) => post(payload(fields, type), options);
// A different visitor, address and message each time, so only the site-wide caps apply.
const unique = (options) => {
  const n = ++serial;
  return submit({ ...partner, Email: `visitor${n}@example.com`, Message: `Message ${n}` }, 'Partnership',
    { ip: `10.${n >> 16}.${(n >> 8) & 255}.${n & 255}`, ...options });
};
const rows = () => sqlite.prepare('SELECT * FROM inquiry_submissions ORDER BY id').all();
const fill = (count, status, at) => sqlite.prepare(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?)
  INSERT INTO inquiry_submissions (status, created_at) SELECT ?, ? FROM n`).run(count, status, at / 1000);

// Public configuration exposes only the site key, on the canonical site.
defaults();
const open = (base, settings = env) => onRequestGet({ env: settings, request: new Request(base + '/api/inquiry') });
assert.deepEqual(await (await open(origin)).json(), { siteKey: 'public-site' });
assert.equal((await open('https://abc.the-ananya-subramanian-show-website.pages.dev')).status, 503);
assert.equal((await open(origin, {})).status, 503);
// A missing migration is reported when the form opens, before anyone fills it in.
assert.equal((await open(origin, { ...env, NEWSLETTER_DB: { ...env.NEWSLETTER_DB, batch: async () => { throw new Error('no such table'); } } })).status, 503);

// Legitimate submissions, Reply-To and fixed addresses.
assert.deepEqual(await submit(), { status: 200, message: success });
const { body } = sent[0];
assert.deepEqual(Object.keys(body).sort(), ['from', 'html', 'reply_to', 'subject', 'text', 'to']);
assert.equal(body.from, 'The Ananya Subramanian Show <inquiries@updates.theananyashow.com>');
assert.deepEqual(body.to, ['ananya.a.subramanian@gmail.com']);
assert.equal(body.reply_to, 'Jane.Visitor@example.com');
assert.equal(body.subject, 'Guest inquiry from Jane O’Neil');
for (const [label, value] of Object.entries(guest)) {
  assert(body.html.includes(label));
  assert(body.text.includes(`${label}:\n${value.replace('\r\n', '\n')}`));
}
assert(body.html.includes('First line<br>Second &lt;script&gt;'));
assert(!body.html.includes('<script>') && !body.html.includes('<b>Club'));
assert.equal((await submit(partner, 'Partnership')).status, 200);
assert.equal(sent[1].body.subject, 'Partnership inquiry from Ali Khan');
assert(!sent[1].body.text.includes('Website:'));
assert.deepEqual(rows().map(({ status }) => status), ['accepted', 'accepted']);

// Malicious and malformed input stops before Turnstile, D1 and Resend.
defaults();
for (const [field, value] of [['Full name', '  '], ['Email', 'nope'], ['Email', 'a@example.com, b@example.com'],
  ['Email', 'a@example.com\r\nBcc: b@example.com'], ['Email', 'A <a@example.com>'], ['Sport', 'x'.repeat(141)],
  ['I am reaching out as', 'Robot'], [topic, 'x'.repeat(1201)]]) {
  const result = await submit({ ...guest, [field]: value });
  assert.equal(result.status, 400);
  assert.equal(result.field, field);
}
assert.equal((await submit({ ...partner, Website: 'javascript:alert(1)' }, 'Partnership')).field, 'Website');
for (const bad of ['{', 'null', '[]', payload(guest, 'toString'), { ...payload(guest), fields: undefined }, payload({ ...guest, to: 'x@example.com' }),
  payload({ ...guest, Sport: 5 }), 'x'.repeat(16385),
  { ...payload(guest), trap: 'filled by a bot' }, { ...payload(guest), trap: undefined },
  { ...payload(guest), challenge: undefined }, { ...payload(guest), challenge: '' }, { ...payload(guest), challenge: 'x'.repeat(2049) },
]) assert.equal((await post(bad)).status, 400);
assert.equal((await submit(guest, 'Guest', { from: 'https://attacker.example' })).status, 403);
assert.equal((await submit(guest, 'Guest', { from: null })).status, 403);
assert.equal((await submit(guest, 'Guest', { type: 'text/plain' })).status, 415);
assert.equal((await submit(guest, 'Guest', { base: 'https://abc.the-ananya-subramanian-show-website.pages.dev' })).status, 503);
assert.deepEqual([verifications, sent.length, rows().length], [0, 0, 0]);
const cleaned = validateInquiry({ type: 'Guest', fields: { ...guest, 'Full name': 'Jane\r\nBcc: x@example.com‮' } });
assert.equal(cleaned.inquiry.values[0][1], 'Jane Bcc: x@example.com');
// Recipient and sender values outside the form fields are ignored.
await post({ ...payload(guest), to: 'x@example.com', from: 'x@example.com' });
assert.deepEqual([sent[0].body.to, sent[0].body.from], [body.to, body.from]);
// The longest valid inquiry fits in the request limit.
assert.equal((await submit({ ...guest, [topic]: '語'.repeat(1200) })).status, 200);

// The other domains redirect without running the endpoint.
for (const host of ['ananyasubramanian.com', 'theananyasubramanianshow.com', 'www.theananyashow.com']) {
  const response = await middleware({ env, request: new Request(`https://${host}/api/inquiry`, { method: 'POST', body: '{}' }),
    next() { throw new Error('Reached the endpoint'); } });
  assert.equal(response.headers.get('Location'), origin + '/api/inquiry');
}

// Security headers on every response, and no internal repository files.
const visit = (path, base = origin) => middleware({ env, request: new Request(base + path), next: async () => new Response('site', { headers: { 'X-Kept': 'yes' } }) });
for (const response of [await visit('/be-a-guest'), await visit('/be-a-guest', 'https://ananyasubramanian.com'), await visit('/README.md')]) {
  assert.match(response.headers.get('Strict-Transport-Security'), /max-age=\d{7,}/);
  assert.equal(response.headers.get('X-Frame-Options'), 'SAMEORIGIN');
}
for (const path of ['/README.md', '/%52EADME.md', '//README.md', '/GUEST-CLASSIFICATION-AUDIT.md', '/.dev.vars.example', '/%2edev.vars', '/.github/workflows/newsletter.yml',
  '/.gitignore', '/migrations/0003_inquiries.sql', '/%6digrations/0003_inquiries.sql', '/migrations%2f0003_inquiries.sql', '/tests/inquiry.mjs', '/workers/newsletter-scheduler/index.js', '/%']) {
  assert.equal((await visit(path)).status, 404, path);
}
for (const path of ['/', '/be-a-guest', '/api/inquiry', '/privacy', '/interviews/uzma-iftikhar', '/robots.txt', '/.well-known/security.txt']) {
  const response = await visit(path);
  assert.deepEqual([response.status, response.headers.get('X-Kept')], [200, 'yes'], path);
}

// Turnstile: invalid, expired, wrong host, wrong action, test keys, outage and reuse.
for (const result of [{ success: false, 'error-codes': ['invalid-input-response'] }, { success: false, 'error-codes': ['timeout-or-duplicate'] },
  { success: true, hostname: 'other.example', action: 'inquiry' }, { success: true, hostname: 'theananyashow.com', action: 'subscribe' },
  { success: true, hostname: 'theananyashow.com' }, { success: true, hostname: 'example.com', metadata: { result_with_testing_key: true } }]) {
  defaults();
  turnstile = result;
  assert.equal((await submit()).status, 400);
  assert.deepEqual([sent.length, rows().length], [0, 0]);
}
assert.equal((await submit(guest, 'Guest', { base: 'http://localhost:8788' })).status, 200);
defaults();
turnstile = () => { throw new DOMException('timed out', 'TimeoutError'); };
assert.equal((await submit()).status, 503);
assert.equal(sent.length, 0);
defaults();
const reused = payload(guest);
assert.equal((await post(reused)).status, 200);
assert.equal((await post({ ...reused, fields: { ...guest, Sport: 'Cricket' } })).status, 400);
assert.equal(sent.length, 1);

// Identical inquiries are refused for 10 minutes, from any address and in parallel.
defaults();
const parallel = await Promise.all(Array.from({ length: 10 }, (_, i) => submit(guest, 'Guest', { ip: `192.0.2.${i}` })));
assert.equal(parallel.filter(({ status }) => status === 200).length, 1);
assert.equal(parallel.filter(({ status }) => status === 409).length, 9);
now += 599e3;
assert.match((await submit()).message, /already been submitted/);
assert.equal(sent.length, 1);
now += 1e3;
assert.equal((await submit()).status, 200);
// Past that period, Resend's 24-hour key still prevents a second copy.
assert.equal(sent[1].headers['Idempotency-Key'], sent[0].headers['Idempotency-Key']);
assert.deepEqual(sent[1].body, sent[0].body);

// Five per IP address and hour, shared by both forms, in a rolling window.
defaults();
const fromIp = (n, ip) => (n % 2 ? submit({ ...partner, Email: `p${n}@example.com` }, 'Partnership', { ip })
  : submit({ ...guest, Email: `g${n}@example.com` }, 'Guest', { ip }));
const burst = await Promise.all(Array.from({ length: 12 }, (_, n) => fromIp(n, '192.0.2.9')));
assert.equal(burst.filter(({ status }) => status === 200).length, 5);
const blocked = burst.find(({ status }) => status === 429);
assert.match(blocked.message, directEmail);
assert.equal((await fromIp(20, '192.0.2.10')).status, 200);
now += 3599e3;
assert.equal((await fromIp(21, '192.0.2.9')).status, 429);
now += 1e3;
assert.equal((await fromIp(22, '192.0.2.9')).status, 200);
defaults();
for (let n = 0; n < 5; n++) assert.equal((await fromIp(n, `2001:db8:1:2::${n + 1}`)).status, 200);
assert.equal((await fromIp(6, '2001:db8:1:2:a:b:c:d')).status, 429);

// Three per email address and hour. Case and plus-tags do not add allowance.
defaults();
const fromEmail = (Email, n) => submit({ ...guest, Email, Sport: `Sport ${n}` }, 'Guest', { ip: `198.51.100.${n}` });
const sameSender = await Promise.all(['a@example.com', 'A@Example.com', 'a+1@example.com', 'a+2@example.com', 'a@example.com'].map(fromEmail));
assert.equal(sameSender.filter(({ status }) => status === 200).length, 3);
assert.equal((await fromEmail('b@example.com', 9)).status, 200);

// Daily cap under simultaneous requests, then a new UTC day.
defaults();
fill(75, 'accepted', now - 7200e3);
const day = await Promise.all(Array.from({ length: 20 }, () => unique()));
assert.equal(day.filter(({ status }) => status === 200).length, 5);
assert.match(day.find(({ status }) => status === 503).message, directEmail);
assert.equal(sent.length, 5);
now = Date.UTC(2027, 2, 16);
assert.equal((await unique()).status, 200);

// Monthly cap under simultaneous requests, then a new month.
defaults();
fill(2497, 'accepted', now - 5 * 86400e3);
assert.equal((await Promise.all(Array.from({ length: 10 }, () => unique()))).filter(({ status }) => status === 200).length, 3);
now = Date.UTC(2027, 3, 1, 1);
assert.equal((await unique()).status, 200);

// Other email on the Resend account uses the same allowance, including during a burst.
defaults();
usage = account(78, 100);
assert.equal((await Promise.all(Array.from({ length: 10 }, () => unique()))).filter(({ status }) => status === 200).length, 2);
for (const [daily, monthly] of [[80, 100], [0, 2500]]) {
  defaults();
  usage = account(daily, monthly);
  assert.equal((await unique()).status, 503);
  assert.equal(sent.length, 0);
}
// A null quota or an unreadable usage figure leaves the form's own caps in charge.
for (const reading of [account(500, 9000, [null, null]), () => Response.json({ name: 'restricted_api_key' }, { status: 401 }),
  () => { throw new DOMException('timed out', 'TimeoutError'); }]) {
  defaults();
  usage = reading;
  fill(79, 'accepted', now - 7200e3);
  assert.equal((await unique()).status, 200);
  assert.equal((await unique()).status, 503);
}

// Optional limits. Invalid values fall back to the defaults and zero pauses the forms.
defaults();
assert.equal((await unique({ settings: { ...env, INQUIRY_DAILY_LIMIT: '0' } })).status, 503);
assert.equal((await unique({ settings: { ...env, INQUIRY_DAILY_LIMIT: 'unlimited' } })).status, 200);
assert.equal((await unique({ settings: { ...env, INQUIRY_IP_HOURLY_LIMIT: '1' } })).status, 200);

// A refusal gives its place back. An uncertain result keeps it. Both allow a retry.
for (const [failure, status, counted] of [[() => Response.json({ name: 'daily_quota_exceeded' }, { status: 429 }), 'failed', 0],
  [() => Response.json({ name: 'monthly_quota_exceeded' }, { status: 429 }), 'failed', 0],
  [() => Response.json({ name: 'validation_error' }, { status: 422 }), 'failed', 0],
  [() => Response.json({ name: 'concurrent_idempotent_requests' }, { status: 409 }), 'uncertain', 1],
  [() => Response.json({}, { status: 500 }), 'uncertain', 1], [() => Response.json({}), 'uncertain', 1],
  [() => { throw new DOMException('timed out', 'TimeoutError'); }, 'uncertain', 1]]) {
  defaults();
  provider = failure;
  const result = await submit();
  assert.equal(result.status, 503);
  assert.match(result.message, directEmail);
  assert.equal(sent.length, 1);
  assert.equal(rows()[0].status, status);
  provider = () => Response.json({ id: 'email-id' });
  assert.equal((await submit(guest, 'Guest', { settings: { ...env, INQUIRY_DAILY_LIMIT: '1' } })).status, counted ? 503 : 200);
  assert.equal((await submit()).status, counted ? 200 : 409);
  assert.equal(sent[1].headers['Idempotency-Key'], sent[0].headers['Idempotency-Key']);
}

// A database outage sends nothing. Failing to record an accepted email still reports success.
defaults();
assert.equal((await submit(guest, 'Guest', { settings: { ...env, NEWSLETTER_DB: { prepare: env.NEWSLETTER_DB.prepare, batch: async () => { throw new Error('down'); } } } })).status, 503);
assert.equal(sent.length, 0);
assert.equal((await submit(guest, 'Guest', { settings: { ...env, NEWSLETTER_DB: { batch: env.NEWSLETTER_DB.batch,
  prepare: (sql) => ({ bind: (...params) => ({ ...env.NEWSLETTER_DB.prepare(sql).bind(...params), run: async () => { throw new Error('down'); } }) }) } } })).status, 200);
for (const name of ['RESEND_API_KEY', 'TURNSTILE_SECRET_KEY', 'NEWSLETTER_RATE_SECRET']) {
  assert.equal((await submit(guest, 'Guest', { settings: { ...env, [name]: '' } })).status, 503);
}

// Stored data is hashes only. Opening a form clears them after an hour and removes old rows later.
defaults();
await submit();
const [row] = rows();
for (const key of ['visitor_hash', 'sender_hash', 'content_hash']) assert.match(row[key], /^[0-9a-f]{64}$/);
const cleanup = () => open(origin);
now += 3599e3;
await cleanup();
assert(rows()[0].visitor_hash);
now += 1e3;
await cleanup();
assert.deepEqual([rows()[0].visitor_hash, rows()[0].sender_hash, rows()[0].content_hash, rows()[0].status], [null, null, null, 'accepted']);
now = Date.UTC(2027, 3, 2);
await cleanup();
assert.equal(rows().length, 0);

assert(logs.length && !/Jane|example\.com|192\.0\.2|First line|private-|token-/.test(logs.join('\n')));
Object.assign(console, realConsole);
Date.now = realNow;

// Browsers keep scripts for hours. The version in the page must change with the script,
// or returning visitors run an old script against a new form and the button does nothing.
const script = await readFile(new URL('../assets/inquiry.js', import.meta.url));
const version = createHash('sha256').update(script).digest('hex').slice(0, 8);

// The server's field rules match the two forms.
for (const [file, type] of [['be-a-guest.html', 'Guest'], ['work-with-me.html', 'Partnership']]) {
  const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
  // Without this, a browser that submits before the script runs would put the message in the page address.
  assert.match(html, /<form class="inquiry-form"[^>]* method="post"/);
  assert(html.includes(`src="/assets/inquiry.js?v=${version}"`), `Update the script address in ${file} to /assets/inquiry.js?v=${version}`);
  const source = type === 'Guest' ? guest : partner;
  const names = [...html.matchAll(/<(?:input|select|textarea)[^>]* name="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(names, [...Object.keys(source), 'trap']);
  const [, select, options] = html.match(/<select name="([^"]+)"[^>]*>(.*?)<\/select>/);
  const choices = [...options.matchAll(/<option>([^<]+)/g)].map((match) => match[1]);
  assert(choices.length);
  for (const choice of choices) assert(validateInquiry({ type, fields: { ...source, [select]: choice } }).inquiry, choice);
}
// Suggest a Guest is rendered on the server, and its question form follows the announced guests.
const { onRequestGet: suggestPage } = await import('../functions/suggest-a-guest.js');
const { upcomingInterviews } = await import('../assets/editorial.js');
const announced = [...upcomingInterviews];
const contact = { 'Full name': 'Jane', Email: 'jane@example.com' };
const suggestion = { ...contact, 'I would like to suggest': 'A guest', 'Athlete or sporting professional': 'Sam Lee', 'Sport or profession': 'Hockey', 'Public link': 'https://example.com/sam', Suggestion: 'A great story' };
const question = { ...contact, 'Confirmed guest': 'Asha Verma', Question: 'How did it start?' };
upcomingInterviews.length = 0;
assert(!validateInquiry({ type: 'Question', fields: question }).inquiry, 'No announced guest, no questions');
upcomingInterviews.push({ title: 'Asha Verma', date: '2999-01-01', confirmed: true, approved: true }, { title: 'Past Guest', date: '2020-01-01', confirmed: true, approved: true });
const suggestHTML = await (await suggestPage()).text();
assert(suggestHTML.includes(`src="/assets/inquiry.js?v=${version}"`), `Update the script address in suggest-a-guest.js to ?v=${version}`);
for (const [type, source] of [['Suggestion', suggestion], ['Question', question]]) {
  const form = suggestHTML.match(new RegExp(`<form class="inquiry-form" data-inquiry="${type}" method="post"[\\s\\S]*?</form>`))[0];
  assert.deepEqual([...form.matchAll(/<(?:input|select|textarea)[^>]* name="([^"]+)"/g)].map((match) => match[1]), [...Object.keys(source), 'trap']);
  const [, select, options] = form.match(/<select name="([^"]+)"[^>]*>(.*?)<\/select>/);
  for (const [, choice] of options.matchAll(/<option>([^<]+)/g)) assert(validateInquiry({ type, fields: { ...source, [select]: choice } }).inquiry, choice);
}
assert(!validateInquiry({ type: 'Question', fields: { ...question, 'Confirmed guest': 'Past Guest' } }).inquiry);
assert(!validateInquiry({ type: 'Suggestion', fields: { ...suggestion, 'Public link': 'javascript:alert(1)' } }).inquiry);
upcomingInterviews.splice(0, Infinity, ...announced);
console.log('Passed inquiry validation, Turnstile, honeypot, rate limits, duplicates, concurrency, quota caps, Resend failures, Reply-To, privacy and form parity with no network traffic.');
