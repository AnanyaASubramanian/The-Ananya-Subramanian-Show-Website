import { YOUTUBE_URL } from '../../assets/site.js';
import { fetchCatalog, titleKey } from './platform-catalog.js';

const channelId = 'UCo7vRkfxIsYwMiU08ThIEkg';
const videoId = /^[\w-]{11}$/;
const duration = (time) => /^\d+(?::\d\d){1,2}$/.test(time)
  ? time.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0) : 0;
const text = (value) => value?.simpleText ?? value?.runs?.map(({ text }) => text).join('') ?? '';
const clipTitle = /\b(?:shorts|teaser|trailer|sneak peek|episode clip|highlights)\b/i;

function* videoCards(value) {
  if (!value || typeof value !== 'object') return;
  if (value.videoRenderer) {
    const card = value.videoRenderer;
    yield { id: card.videoId, title: text(card.title), seconds: duration(text(card.lengthText)) };
  } else if (value.lockupViewModel?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
    const card = value.lockupViewModel;
    const badges = card.contentImage?.thumbnailViewModel?.overlays?.flatMap((overlay) =>
      overlay.thumbnailBottomOverlayViewModel?.badges ?? []) ?? [];
    yield {
      id: card.contentId,
      title: card.metadata?.lockupMetadataViewModel?.title?.content ?? '',
      seconds: Math.max(0, ...badges.map((badge) => duration(badge.thumbnailBadgeViewModel?.text))),
    };
  } else {
    for (const child of Object.values(value)) yield* videoCards(child);
  }
}

async function channelVideos(url) {
  return fetchCatalog(url, async (response) => {
    const html = await response.text();
    const json = html.match(/\bytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/)?.[1];
    if (!json) return [];
    const data = JSON.parse(json);
    if (data.metadata?.channelMetadataRenderer?.externalId !== channelId) return [];
    return [...videoCards(data.contents)];
  }, 'text/html');
}

function matchVideo(episode, videos) {
  const title = titleKey(episode.title);
  const guest = titleKey(episode.guest);
  const suitable = (videos ?? []).filter((video) => videoId.test(video.id) && !clipTitle.test(video.title)
    && video.seconds >= (episode.seconds ? Math.max(120, episode.seconds * 0.75) : 600));
  const exact = new Set(suitable.filter((video) => titleKey(video.title) === title).map(({ id }) => id));
  if (exact.size) return exact.size === 1 ? [...exact][0] : null;
  if (!guest.includes(' ')) return;

  // Allow punctuation, word order and small title edits when both titles name
  // the guest and share enough of the episode headline to distinguish repeats.
  const named = (key) => ` ${key} `.includes(` ${guest} `);
  if (!named(title)) return;
  const keywords = (key) => new Set(key.replace(guest, '').split(' ').filter((word) => word.length > 3));
  const episodeWords = keywords(title);
  const similar = new Set(suitable.filter((video) => {
    const key = titleKey(video.title);
    if (!named(key)) return false;
    const words = keywords(key);
    const shared = [...words].filter((word) => episodeWords.has(word)).length;
    return shared >= 3 && shared / Math.max(words.size, episodeWords.size) >= 0.7;
  }).map(({ id }) => id));
  if (similar.size) return similar.size === 1 ? [...similar][0] : null;
}

export async function youtubeEpisodeUrl(episode) {
  const id = matchVideo(episode, await channelVideos(`${YOUTUBE_URL}/videos`));
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  if (id === null) return ''; // The catalog contains more than one plausible upload.
  // Channel-scoped search can recover videos no longer shown on the Videos tab.
  const query = encodeURIComponent(episode.guest !== episode.title ? episode.guest : episode.title);
  const older = matchVideo(episode, await channelVideos(`${YOUTUBE_URL}/search?query=${query}`));
  return older ? `https://www.youtube.com/watch?v=${older}` : '';
}
