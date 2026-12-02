import { episodeUrl, esc } from './episodes.js';
import { categoryPath, editorialCollections, guestRoles } from './discovery.js';
import { loadEpisodes } from './site.js';

const section = document.querySelector('[data-collections]');
const portrait = (ep) => ep.details.photo || ep.details.cover || ep.episodeImage;

loadEpisodes().then(({ episodes, sample }) => {
  if (sample) return;
  const groups = editorialCollections(episodes);
  if (!groups.length) return;

  const shown = new Set();
  section.querySelector('[data-collection-grid]').innerHTML = groups.map(({ slug, title, roles, interviews }) => {
    const eligible = interviews.filter((ep) => ep.details.role && portrait(ep));
    const fresh = eligible.filter((ep) => !shown.has(ep.guest));
    const guest = fresh.find((ep) => roles.includes(guestRoles(ep)[0])) || fresh[0] || eligible[0] || interviews[0];
    shown.add(guest.guest);
    const image = portrait(guest);
    const path = categoryPath(slug);
    return `<article class="collection-card">
      ${image ? `<img src="${esc(image)}" alt="${esc(guest.details.photoAlt || '')}" width="400" height="400" loading="lazy" decoding="async">` : ''}
      <div class="collection-card__body">
        <div>
          <h3><a class="collection-card__episode" href="${path}">${esc(title)}</a></h3>
          <p><span>${interviews.length} ${interviews.length === 1 ? 'interview' : 'interviews'}</span></p>
        </div>
        <p><strong>${esc(guest.guest)}</strong>${guest.details.role ? `<br><span>${esc(guest.details.role)}</span>` : ''}</p>
        <p><a class="collection-card__episode" href="${esc(episodeUrl(guest))}">${esc(guest.title)}</a></p>
        <a class="text-link" href="${path}" aria-label="Explore all ${esc(title)} interviews">Explore All</a>
      </div>
    </article>`;
  }).join('');
  section.hidden = false;
});
