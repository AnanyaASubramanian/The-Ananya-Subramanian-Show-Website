// AI answers: off by default, capped, grounded and private. No request leaves this file.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { onRequestPost } from '../functions/api/ask.js';
import { onRequestGet as page } from '../functions/journeys/[slug].js';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(await readFile(new URL('../migrations/0004_ask_usage.sql', import.meta.url), 'utf8'));
const env = {
  ASK_ENABLED: 'true', ANTHROPIC_API_KEY: 'private-anthropic', NEWSLETTER_RATE_SECRET: 'private-rate-secret-'.repeat(2),
  NEWSLETTER_DB: {
    prepare: (sql) => ({ bind: (...params) => ({ all: () => ({ results: sqlite.prepare(sql).all(...params) }) }) }),
    async batch(queries) {
      sqlite.exec('BEGIN');
      try { const results = queries.map((query) => query.all()); sqlite.exec('COMMIT'); return results; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  },
};
const origin = 'https://theananyashow.com';
const realNow = Date.now;
let now = Date.UTC(2027, 2, 15, 12);
Date.now = () => now;
const logs = [];
const realError = console.error;
console.error = (...args) => logs.push(args.join(' '));
const feed = `<rss><channel><title>Show</title><item><title>Calm | Asha Verma</title><description><![CDATA[<p>Asha explains how she handles pressure in finals.</p><p>She also describes her warm-up routine.</p>]]></description><guid>asha</guid><pubDate>Fri, 01 Jan 2027 00:00:00 GMT</pubDate><itunes:duration>1800</itunes:duration></item></channel></rss>`;
let calls = [];
let reply;
const cite = (block) => ({ type: 'content_block_location', document_index: 0, start_block_index: block, end_block_index: block + 1, cited_text: 'x' });
const good = () => Response.json({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' },
  { type: 'text', text: 'The show notes describe how Asha handles pressure in finals.', citations: [cite(0)] },
  { type: 'text', text: ' ' }, { type: 'text', text: 'Most athletes also benefit from breathing exercises every day.' }] });
globalThis.fetch = async (input, init) => {
  if (!String(input).startsWith('https://api.anthropic.com/')) return new Response(feed);
  assert.equal(String(input), 'https://api.anthropic.com/v1/messages');
  calls.push({ headers: init.headers, body: JSON.parse(init.body) });
  return reply();
};
const reset = () => { calls = []; reply = good; sqlite.exec('DELETE FROM ask_usage'); };
const ask = async (question = 'How does she handle pressure?', { settings = env, from = origin, ip = '192.0.2.1', type = 'application/json', theme } = {}) => {
  const response = await onRequestPost({ env: settings, request: new Request(`${origin}/api/ask`, { method: 'POST',
    headers: { 'Content-Type': type, 'CF-Connecting-IP': ip, ...(from ? { Origin: from } : {}) }, body: JSON.stringify({ question, theme }) }) });
  return { status: response.status, cache: response.headers.get('Cache-Control'), ...await response.json() };
};

// Off unless it is switched on with every setting present.
reset();
for (const missing of ['ASK_ENABLED', 'ANTHROPIC_API_KEY', 'NEWSLETTER_DB', 'NEWSLETTER_RATE_SECRET']) {
  assert.equal((await ask(undefined, { settings: { ...env, [missing]: undefined } })).status, 503, missing);
}
assert.equal(calls.length, 0);
const visit = async (settings) => (await page({ env: settings, params: { slug: 'ask' }, request: new Request(`${origin}/journeys/ask?q=pressure`) })).text();
assert.ok((await visit(env)).includes('data-ask="pressure"') && !(await visit({})).includes('data-ask='));
assert.equal(calls.length, 0, 'Opening the page never costs anything');

// A supported answer: only cited statements survive, each tied to the exact passage.
let result = await ask();
assert.equal(result.status, 200);
assert.equal(result.cache, 'private, no-store');
assert.equal(result.answered, true);
assert.ok(!JSON.stringify(result.segments).includes('breathing'), 'Uncited general advice is removed');
assert.deepEqual(result.segments[0].sources, [1]);
assert.equal(result.sources[0].text, 'Asha explains how she handles pressure in finals.');
assert.equal(result.sources[0].path, '/interviews/asha-verma');
assert.equal(result.sources[0].guestWords, false, 'Show notes are never labelled as the guest speaking');
const { body, headers } = calls[0];
assert.equal(headers['x-api-key'], env.ANTHROPIC_API_KEY);
assert.ok(body.max_tokens <= 3000 && body.model && !('temperature' in body));
assert.ok(body.messages[0].content.filter(({ type }) => type === 'document').every(({ citations }) => citations.enabled));
assert.ok(!JSON.stringify(result).includes('private-'));

// Unsupported, cut-off, declined and invented answers all become a clear "not in the archive".
const replies = {
  'no citation': { stop_reason: 'end_turn', content: [{ type: 'text', text: 'She is famous.' }] },
  'not in the archive': { stop_reason: 'end_turn', content: [{ type: 'text', text: 'NOT_IN_ARCHIVE' }] },
  'cut off': { stop_reason: 'max_tokens', content: [{ type: 'text', text: 'She', citations: [cite(0)] }] },
  refusal: { stop_reason: 'refusal', content: [] },
  'unknown source': { stop_reason: 'end_turn', content: [{ type: 'text', text: 'She won.', citations: [{ document_index: 9, start_block_index: 0 }] }] },
};
for (const [name, message] of Object.entries(replies)) {
  reset();
  reply = () => Response.json(message);
  result = await ask();
  assert.ok(result.answered === false && /doesn’t answer this directly/.test(result.message), name);
}
reset();
result = await ask('Explain quantum physics');
assert.ok(result.answered === false && calls.length === 0 && !sqlite.prepare('SELECT * FROM ask_usage').all().length, 'Nothing relevant costs nothing');

// An answer uses only the story theme being searched. An unknown one is ignored.
assert.ok((await ask(undefined, { theme: 'emerging-talent' })).answered === false && calls.length === 0);
assert.ok((await ask(undefined, { theme: 'made-up' })).answered);
reset();

// Bad requests are refused before anything is counted.
assert.equal((await ask(undefined, { from: 'https://attacker.example' })).status, 403);
assert.equal((await ask(undefined, { from: null })).status, 403);
assert.equal((await ask(undefined, { type: 'text/plain' })).status, 415);
for (const question of ['', '   ', 7, null, 'pressure '.repeat(40)]) assert.equal((await ask(question)).status, 400);
assert.equal(calls.length, 0);

// Limits: per visitor each hour, then per day and month for everyone, even at the same moment.
for (let i = 0; i < 6; i++) assert.equal((await ask()).status, 200);
assert.equal((await ask()).status, 429);
assert.equal((await ask(undefined, { ip: '192.0.2.2' })).status, 200);
now += 3601e3;
assert.equal((await ask()).status, 200);
const capped = async (settings, ips = 10) => {
  reset();
  const all = await Promise.all(Array.from({ length: ips }, (_, i) => ask(undefined, { settings: { ...env, ...settings }, ip: `198.51.100.${i}` })));
  return all.filter(({ status }) => status === 200).length;
};
assert.equal(await capped({ ASK_DAILY_LIMIT: '3' }), 3);
assert.equal(await capped({ ASK_MONTHLY_LIMIT: '4' }), 4);
assert.equal(await capped({ ASK_DAILY_LIMIT: '0' }), 0);
assert.equal(calls.length, 0);

// Failures stay quiet and private.
reset();
reply = () => new Response('private detail', { status: 529 });
result = await ask('How does Asha handle pressure, privately-typed?');
assert.equal(result.status, 503);
assert.ok(!JSON.stringify(result).includes('private detail'));
assert.ok(!/privately-typed|private-|192\.0\.2/.test(logs.join('\n')) && logs.length);
assert.ok(!JSON.stringify(sqlite.prepare('SELECT * FROM ask_usage').all()).includes('192.0.2'));
reset();
await ask(undefined, { settings: { ...env, ASK_MODEL: 'claude-haiku-5-5' } });
assert.ok(calls[0].body.model === 'claude-haiku-5-5' && !calls[0].body.fallbacks && !calls[0].headers['anthropic-beta']);
Date.now = realNow;
console.error = realError;
console.log('Ask passed: off by default, grounding, attribution, refusals, limits, concurrency and privacy with no network traffic.');
