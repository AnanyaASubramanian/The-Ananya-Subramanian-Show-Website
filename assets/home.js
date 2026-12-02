import { $, LINKS, loadEpisodes, player } from './site.js';
import { featuredSlugs, statistics, presenterBio, showreelUrl, mediaKitUrl } from './editorial.js';
import { esc, sportSlug, sportsIn, tileHTML, videoEmbed } from './episodes.js';

const stats = $('[data-statistics]');
if (stats) {
  stats.innerHTML = statistics.map(({ value, label }) => `<li><strong>${esc(value)}</strong><span>${esc(label)}</span></li>`).join('');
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
const sports = $('[data-published-sports]');

if (featured || latest || sports) {
  loadEpisodes().then(({ episodes, sample }) => {
    if (sample || !episodes.length) {
      const status = $('[data-home-status]');
      if (status) status.textContent = 'Interviews are temporarily unavailable here. You can still watch the show on YouTube.';
      return;
    }

    if (featured) {
      const picks = featuredSlugs.map((slug) => episodes.find((ep) => ep.interviewSlug === slug)).filter(Boolean);
      if (picks.length) {
        featured.querySelector('.tiles').innerHTML = picks.map((ep) => tileHTML(ep, { featured: true })).join('');
        featured.hidden = false;
      }
    }
    if (latest) {
      latest.querySelector('.tiles').innerHTML = episodes.slice(0, 4).map((ep) => tileHTML(ep)).join('');
      latest.hidden = false;
    }
    if (sports) {
      sports.innerHTML = sportsIn(episodes).map((name) => `<li><a class="btn btn--outline" href="/interviews#${sportSlug(name)}">${esc(name)}</a></li>`).join('');
    }

    const playLatest = $('#play-latest');
    if (playLatest && episodes[0].audio && player) {
      playLatest.hidden = false;
      playLatest.addEventListener('click', () => player.start(episodes[0]));
    }
  });
}
