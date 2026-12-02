import { featuredSlugs } from './editorial.js';
import { guestProfessions } from './guest-profiles.js';
import { sportsIn } from './episodes.js';

export const fold = (text) => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
const countryLabels = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = (code) => countryLabels.of(code);
const collectionRules = {
  athletes: {
    slug: 'athletes', title: 'Athletes', roles: ['Athlete'],
    description: 'Beyond the performances, records and trophies. Discover the personal journeys of athletes shaping the world of sport.',
  },
  'coaches-and-mentors': {
    slug: 'coaches', title: 'Coaches & Mentors', roles: ['Coach', 'Mentor'],
    description: 'Meet the people developing talent, building confidence and shaping the next generation of athletes.',
  },
  'presenters-and-broadcasters': {
    slug: 'presenters', title: 'Presenters & Broadcasters', roles: ['Presenter', 'Broadcaster', 'Commentator'],
    description: 'Explore the journeys of the voices bringing sport to audiences around the world.',
  },
  'content-creators': {
    slug: 'creators', title: 'Content Creators', roles: ['Content Creator', 'Podcaster'],
    description: 'Meet the digital storytellers, podcasters and creators transforming how audiences experience sport.',
  },
  'journalists-and-analysts': {
    slug: 'journalists-analysts', title: 'Journalists & Analysts', roles: ['Journalist', 'Analyst'],
    description: 'Discover the perspectives of the people who report, analyze and interpret the sporting world.',
  },
  'founders-and-entrepreneurs': {
    slug: 'founders', title: 'Founders & Entrepreneurs', roles: ['Founder', 'Entrepreneur'],
    description: 'Meet the visionaries building organizations, businesses and opportunities within sport.',
  },
  'sports-leadership': {
    slug: 'leadership', title: 'Sports Leadership', roles: ['Sports Administrator', 'Sports Executive'],
    description: 'Conversations with the leaders helping shape the direction and future of sport.',
  },
  'behind-the-game': {
    slug: 'behind-the-game', title: 'Behind the Game', roles: ['Coach', 'Mentor', 'Sports Administrator', 'Sports Executive', 'Sporting Professional'],
    description: 'Discover the people whose work makes sport possible, both on and off the field.',
  },
};
const professions = new Set(guestProfessions);

export const guestRoles = (ep) => (ep.details.roles ?? []).filter((role) => professions.has(role));
export const categoryPath = (slug) => `/interviews/${slug}`;

export const interviewCategories = Object.values(collectionRules);
export function legacyCategorySlug(key, roles = []) {
  if (key) {
    return (Object.hasOwn(collectionRules, key) ? collectionRules[key].slug : undefined)
      ?? interviewCategories.find(({ slug }) => slug === key)?.slug;
  }
  return roles.length ? interviewCategories.find((category) => roles.every((role) => category.roles.includes(role)))?.slug : undefined;
}

export function editorialCollections(episodes) {
  const interviewSlugs = new Set(episodes.map((ep) => ep.interviewSlug));
  return Object.entries(collectionRules).filter(([, { slug }]) => !interviewSlugs.has(slug))
    .map(([key, rule]) => ({
      ...rule,
      interviews: episodes.filter((ep) => guestRoles(ep).some((role) => rule.roles.includes(role))
        || ep.details.collections?.includes(key) || ep.details.collectionTags?.includes(key)),
    })).filter(({ interviews }) => interviews.length);
}

export function featuredInterviews(episodes) {
  const ordered = featuredSlugs.map((slug) => episodes.find((ep) => ep.interviewSlug === slug && ep.featured)).filter(Boolean);
  return [...ordered, ...episodes.filter((ep) => ep.featured && !ordered.includes(ep))];
}

export function interviewStats(episodes) {
  return [
    { value: episodes.length, label: 'Published interviews' },
    { value: sportsIn(episodes).length, label: 'Sports covered' },
  ].filter(({ value }) => value);
}

export function relatedInterviews(ep, episodes) {
  const topics = new Set((ep.details.topics ?? []).map(fold));
  return episodes.filter((item) => item !== ep).map((item) => {
    const score = (ep.details.related ?? []).includes(item.interviewSlug) * 1000
      + item.sports.some((sport) => ep.sports.includes(sport)) * 3
      + (item.details.topics ?? []).filter((topic) => topics.has(fold(topic))).length * 4;
    return { item, score };
  }).sort((a, b) => b.score - a.score).slice(0, 4).map(({ item }) => item);
}
