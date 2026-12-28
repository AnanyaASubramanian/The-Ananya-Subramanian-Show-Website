import { $, LINKS, loadEpisodes, reduceMotion } from './site.js';
import { presenterBio, showreelUrl, mediaKitUrl, studioIsPublic, studio, upcomingInterviews } from './editorial.js';
import { esc, tileHTML, videoEmbed } from './episodes.js';

const trailer = $('[data-trailer]');
if (trailer) {
  const video = $('video', trailer);
  const playButton = $('[data-trailer-play]', trailer);
  const soundButton = $('[data-trailer-sound]', trailer);
  const sync = () => {
    trailer.classList.toggle('is-playing', !video.paused);
    trailer.classList.toggle('has-sound', !video.muted);
    playButton.setAttribute('aria-label', video.paused ? 'Play trailer' : 'Pause trailer');
    soundButton.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
  };
  // A browser may refuse to play (battery saver, for example). The poster and play button remain.
  const play = () => video.play().catch(sync);

  for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, sync);
  playButton.addEventListener('click', () => (video.paused ? play() : video.pause()));
  soundButton.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted && video.paused) play();
  });

  // Visitors who ask their device for less motion see the poster until they press play.
  if (reduceMotion) {
    video.autoplay = false;
    video.preload = 'none';
    video.load();
  }
  sync();
  $('.masthead__controls', trailer).hidden = false;
}

const studioPreview = $('[data-studio-preview]');
if (studioPreview && studioIsPublic) {
  studioPreview.querySelector('img').src = studio.photo;
  studioPreview.querySelector('img').alt = studio.photoAlt;
  studioPreview.hidden = false;
}

const upcoming = $('[data-upcoming]');
if (upcoming) {
  const confirmed = upcomingInterviews.filter(({ approved, confirmed, date }) => approved && confirmed && Date.parse(date) > Date.now());
  if (confirmed.length) {
    upcoming.querySelector('ul').innerHTML = confirmed.sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
      .map(({ title, date }) => `<li><strong>${esc(title)}</strong> · <time datetime="${esc(date)}">${esc(new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date)))}</time></li>`).join('');
    upcoming.hidden = false;
  }
}

const bio = $('[data-presenter-bio]');
if (bio) bio.innerHTML = presenterBio.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('');

const reel = $('[data-showreel]');
const embed = reel && showreelUrl && videoEmbed(showreelUrl, 'Ananya Subramanian presenter showreel');
if (embed) {
  reel.insertAdjacentHTML('beforeend', embed);
  reel.hidden = false;
}

const kit = $('[data-media-kit]');
if (kit && mediaKitUrl) {
  kit.querySelector('a').href = mediaKitUrl;
  kit.hidden = false;
}

const platforms = $('[data-platforms]');
if (platforms) {
  const showIcons = platforms.hasAttribute('data-platform-icons');
  const links = [['YouTube', LINKS.youtube,
    '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none"/>']];
  if (showIcons) links.push(['Instagram', LINKS.instagram,
    '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>']);
  links.push(['Spotify', LINKS.spotify,
    '<circle cx="12" cy="12" r="9.5"/><path d="M7 9.2c3.5-1 7.2-.6 10.3 1.3m-9.7 2c2.9-.7 6-.4 8.7 1m-8 2.3c2.4-.5 4.8-.3 6.8.9"/>'],
  ['Apple Podcasts', LINKS.apple,
    '<path d="M6.7 18.5a8.5 8.5 0 1 1 10.6 0M8 15.5a5.5 5.5 0 1 1 8 0m-5.6 1.3.6 4.1a1 1 0 0 0 2 0l.6-4.1a1.6 1.6 0 0 0-3.2 0Z"/><circle cx="12" cy="11.5" r="1.4" fill="currentColor" stroke="none"/>']);
  platforms.insertAdjacentHTML('afterbegin', links.map(([name, url, glyph]) => {
    const icon = showIcons ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${glyph}</svg>` : '';
    return `<li><a class="btn ${showIcons ? 'btn--outline-light' : 'btn--outline'}" href="${esc(url)}">${icon}${name}</a></li>`;
  }).join(''));
}

const latest = $('[data-latest]');

if (latest) {
  loadEpisodes().then(({ episodes, sample }) => {
    if (sample || !episodes.length) {
      const status = $('[data-home-status]');
      if (status) {
        status.textContent = 'Interviews are temporarily unavailable here. You can still watch the show on YouTube.';
        status.hidden = false;
      }
      return;
    }

    latest.querySelector('.tiles').innerHTML = episodes.slice(0, 4).map((ep) => tileHTML(ep)).join('');
    latest.querySelector('.text-link').textContent = `View All ${episodes.length} Interviews`;
    latest.hidden = false;
  });
}
