import { $, LINKS, loadEpisodes, player } from './site.js';
import { presenterBio, showreelUrl, mediaKitUrl, studioIsPublic, studio, upcomingInterviews } from './editorial.js';
import { esc, tileHTML, videoEmbed } from './episodes.js';

import { featuredInterviews, interviewStats } from './discovery.js';

const stats = $('[data-statistics]');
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
  platforms.innerHTML = [['YouTube', LINKS.youtube], ['Spotify', LINKS.spotify], ['Apple Podcasts', LINKS.apple]]
    .map(([name, url]) => `<li><a class="btn btn--outline" href="${esc(url)}">${name}</a></li>`).join('');
}

const featured = $('[data-featured]');
const latest = $('[data-latest]');

if (featured || latest || stats) {
  loadEpisodes().then(({ episodes, sample }) => {
    if (sample || !episodes.length) {
      const status = $('[data-home-status]');
      if (status) status.textContent = 'Interviews are temporarily unavailable here. You can still watch the show on YouTube.';
      return;
    }

    if (stats) {
      stats.innerHTML = interviewStats(episodes).map(({ value, label }) => `<li><strong>${value}</strong><span>${esc(label)}</span></li>`).join('');
      stats.parentElement.hidden = false;
    }
    if (featured) {
      const picks = featuredInterviews(episodes);
      if (picks.length) {
        featured.querySelector('.tiles').innerHTML = picks.map((ep) => tileHTML(ep, { featured: true })).join('');
        featured.hidden = false;
      }
    }
    if (latest) {
      latest.querySelector('.tiles').innerHTML = episodes.slice(0, 4).map((ep) => tileHTML(ep)).join('');
      latest.hidden = false;
    }
    const playLatest = $('#play-latest');
    if (playLatest && episodes[0].audio && player) {
      playLatest.hidden = false;
      playLatest.addEventListener('click', () => player.start(episodes[0]));
    }
  });
}
