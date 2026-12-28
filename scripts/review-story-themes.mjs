// Lists interviews whose story themes need a look: automatic matches, no theme, or an excerpt that
// is no longer in the published notes. Optional argument: a saved copy of the RSS feed.
import { readFile } from 'node:fs/promises';
import { parseFeed, interviewsOnly } from '../assets/episodes.js';
import { EPISODE_SETTINGS } from '../assets/site.js';
import { storyProfile, storyTags } from '../assets/story-discovery.js';
import { storyProfiles } from '../assets/story-profiles.js';
import { fetchFeedXML } from '../functions/_lib/feed.js';

const snapshot = process.argv[2];
const episodes = interviewsOnly(parseFeed(snapshot ? await readFile(snapshot, 'utf8') : await fetchFeedXML(process.env)), EPISODE_SETTINGS);
const row = (ep) => ({ guid: ep.guid, guest: ep.guest, title: ep.title });
const missing = episodes.flatMap((ep) => storyTags(ep).filter(({ source, excerpt }) => source === 'editorial' && !excerpt).map(({ slug }) => ({ ...row(ep), theme: slug })));
console.log(JSON.stringify({
  excerptsNoLongerPublished: missing,
  automatic: episodes.filter((ep) => !storyProfile(ep).themes && storyTags(ep).length)
    .map((ep) => ({ ...row(ep), themes: Object.fromEntries(storyTags(ep).map(({ slug, excerpt }) => [slug, excerpt])) })),
  withoutThemes: episodes.filter((ep) => !storyTags(ep).length).map(row),
  profilesWithoutInterview: Object.keys(storyProfiles).filter((guid) => !episodes.some((ep) => ep.guid === guid)),
}, null, 2));
if (missing.length) process.exitCode = 1;
