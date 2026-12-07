// Print the current review queue as JSON, with stable IDs for editorial corrections.
import { readFile } from 'node:fs/promises';
import { parseFeed, interviewsOnly } from '../assets/episodes.js';
import { EPISODE_SETTINGS } from '../assets/site.js';
import { fetchFeedXML } from '../functions/_lib/feed.js';

const snapshot = process.argv[2];
const xml = snapshot ? await readFile(snapshot, 'utf8') : await fetchFeedXML(process.env);
const review = interviewsOnly(parseFeed(xml), EPISODE_SETTINGS).filter((ep) => ep.classificationReview)
  .map(({ guid, title, guest, interviewSlug, classificationReview }) => ({
    guid, title, guest, path: `/interviews/${interviewSlug}`, reason: classificationReview,
  }));
console.log(JSON.stringify(review, null, 2));
