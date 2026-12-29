// POST { question, theme } → an AI answer with citations. Visitors press a button for each answer, so page
// views and crawlers never cost anything. Questions are neither stored nor logged.
import { answerQuestion, askEnabled, MAX_QUESTION, reserveAnswer } from '../_lib/ask.js';
import { getEpisodes } from '../_lib/feed.js';
import { json, readBody } from '../_lib/newsletter/common.js';
import { searchStories } from '../_lib/story-search.js';
import { themeFor } from '../../assets/story-themes.js';

const unavailable = 'AI answers are resting right now. The interviews below still speak to your question.';
const unsupported = 'The published archive doesn’t answer this directly. The interviews below come closest.';

export async function onRequestPost({ request, env }) {
  try {
    if (!askEnabled(env)) return json({ message: unavailable }, 503);
    if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ message: unavailable }, 403);
    if (!/^application\/json\b/i.test(request.headers.get('Content-Type') || '')) return json({ message: unavailable }, 415);
    let question;
    let theme;
    try { ({ question, theme } = JSON.parse(await readBody(request, 2048))); } catch { return json({ message: unavailable }, 400); }
    question = typeof question === 'string' ? question.replace(/[\p{Cc}\s]+/gu, ' ').trim() : '';
    if (!question || question.length > MAX_QUESTION) return json({ message: `Ask a question of up to ${MAX_QUESTION} characters.` }, 400);

    // With nothing relevant in the archive there is no need to pay for an answer.
    const results = searchStories(await getEpisodes(env), question, { limit: 6, passages: 20, theme: typeof theme === 'string' && themeFor(theme) ? theme : '' });
    if (!results.length) return json({ answered: false, message: unsupported });
    if (!await reserveAnswer(env, request)) return json({ message: 'That’s the limit for AI answers for now. Please try again later. The interviews below still speak to your question.' }, 429);
    const answer = await answerQuestion(env, question, results);
    return json(answer.answered ? answer : { answered: false, message: unsupported });
  } catch (error) {
    console.error('Ask the Show failed', error.name, error.status || '');
    return json({ message: unavailable }, 503);
  }
}
