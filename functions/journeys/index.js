// /journeys: the story collections, and every interview through combined filters.
import { interviewFinder } from '../_lib/interview-finder.js';
import { breadcrumbs, collectionContents, renderJourneys, withEpisodes } from '../_lib/journeys.js';
import { storyTags, storyThemes, themePath } from '../../assets/story-discovery.js';
import { themeCovers } from '../../assets/story-profiles.js';

export function themeGroups(episodes) {
  return storyThemes.map((theme) => {
    const interviews = episodes.filter((ep) => storyTags(ep).some(({ slug }) => slug === theme.slug));
    return { ...theme, interviews, cover: interviews.find(({ guid }) => guid === themeCovers[theme.slug]) ?? interviews[0] };
  }).filter(({ interviews }) => interviews.length);
}

export const themeContents = (groups) => collectionContents(groups, themePath);

export function onRequestGet({ request, env }) {
  return withEpisodes(env, '/journeys', (episodes) => {
    const params = new URL(request?.url ?? 'https://theananyashow.com/journeys').searchParams;
    const { active, html: finder } = interviewFinder({
      episodes, params, path: '/journeys', order: ['theme', 'role', 'sport', 'country', 'guest', 'topic'],
      heading: 'Find a specific story', count: ['story', 'stories'], button: 'Find Stories',
    });
    const collections = `<section aria-labelledby="themes-title">
        <h2 class="h2 journeys-h2" id="themes-title">Choose a story, not a name.</h2>
        ${themeContents(themeGroups(episodes))}
      </section>`;

    return renderJourneys({
      episodes, view: '', title: active ? 'Find a Story' : 'Journeys', heading: 'Every Journey Tells a Story.',
      lead: 'Setbacks, ambitions, reinventions and quiet work. Discover the human experiences that shape the people of sport.',
      description: 'Explore published interviews by story: overcoming setbacks, chasing a dream, breaking barriers, career transitions and more.',
      content: active ? finder + collections.replace('Choose a story, not a name.', 'Or choose a collection') : collections + finder,
      params, jsonLd: { '@context': 'https://schema.org', ...breadcrumbs() },
    });
  });
}
export const onRequestHead = onRequestGet;
