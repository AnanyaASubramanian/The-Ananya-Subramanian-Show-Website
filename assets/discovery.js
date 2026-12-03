import { guestProfessions } from './guest-profiles.js';

export const fold = (text) => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
const countryLabels = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = (code) => countryLabels.of(code);
export const sportsIndustrySlug = 'sports-industry-professionals';
export const legacySportsIndustrySlug = 'behind-the-game';

const collectionRules = {
  athletes: {
    slug: 'athletes', title: 'Athletes', roles: ['Athlete'],
    description: 'Beyond the performances, records and trophies. Discover the personal journeys of athletes shaping the world of sport.',
    homepageDescription: 'The journeys, challenges and defining moments behind sporting careers.',
  },
  'coaches-and-mentors': {
    slug: 'coaches', title: 'Coaches & Mentors', roles: ['Coach', 'Mentor'],
    description: 'Meet the people developing talent, building confidence and shaping the next generation of athletes.',
    homepageDescription: 'The people developing talent and inspiring the next generation.',
  },
  'presenters-and-broadcasters': {
    slug: 'presenters', title: 'Presenters & Broadcasters', roles: ['Presenter', 'Broadcaster', 'Commentator'],
    description: 'Explore the journeys of the voices bringing sport to audiences around the world.',
    homepageDescription: 'The voices bringing sport to audiences around the world.',
  },
  'content-creators': {
    slug: 'creators', title: 'Content Creators', roles: ['Content Creator', 'Podcaster'],
    description: 'Meet the digital storytellers, podcasters and creators transforming how audiences experience sport.',
    homepageDescription: 'The digital storytellers changing how we experience sport.',
  },
  'journalists-and-analysts': {
    slug: 'journalists-analysts', title: 'Journalists & Analysts', roles: ['Journalist', 'Analyst'],
    description: 'Discover the perspectives of the people who report, analyze and interpret the sporting world.',
    homepageDescription: 'The perspectives, insights and stories behind the headlines.',
  },
  'founders-and-entrepreneurs': {
    slug: 'founders', title: 'Founders & Entrepreneurs', roles: ['Founder', 'Entrepreneur'],
    description: 'Meet the visionaries building organizations, businesses and opportunities within sport.',
    homepageDescription: 'The visionaries building new opportunities within sport.',
  },
  'sports-leadership': {
    slug: 'leadership', title: 'Sports Leadership', roles: ['Sports Administrator', 'Sports Executive', 'Team Owner'],
    description: 'Conversations with the leaders helping shape the direction and future of sport.',
    homepageDescription: 'The leaders shaping the direction and future of sport.',
  },
  [sportsIndustrySlug]: {
    slug: sportsIndustrySlug,
    title: 'Sports Industry Professionals',
    roles: ['Sports Physiotherapist', 'Sports Psychologist', 'Umpire', 'Referee', 'Athlete Agent', 'Athlete Manager',
      'Talent Scout', 'Sports Photographer', 'Team Operations Professional', 'Strength & Conditioning Specialist',
      'Equipment Specialist', 'Sports Industry Specialist'],
    description: 'Interviews with the specialists who support sport, from strength and conditioning and athlete care to officiating and team operations.',
    homepageDescription: 'The professionals whose expertise and dedication help make sport possible.',
  },
};
const professions = new Set(guestProfessions);

export const guestRoles = (ep) => (ep.details.roles ?? []).filter((role) => professions.has(role));
export const categoryPath = (slug) => `/interviews/${slug}`;

export const interviewCategories = Object.values(collectionRules);
export function legacyCategorySlug(key, roles = []) {
  if (key === legacySportsIndustrySlug) return sportsIndustrySlug;
  if (key) {
    return (Object.hasOwn(collectionRules, key) ? collectionRules[key].slug : undefined)
      ?? interviewCategories.find(({ slug }) => slug === key)?.slug;
  }
  return roles.length ? interviewCategories.find((category) => roles.every((role) => category.roles.includes(role)))?.slug : undefined;
}

function matchesCategory(ep, key, roles) {
  return guestRoles(ep).some((role) => roles.includes(role)) ||
    (key !== sportsIndustrySlug && (ep.details.collections?.includes(key) || ep.details.collectionTags?.includes(key)));
}

export function hasSportsIndustryCategory(episodes) {
  return !episodes.some((ep) => ep.interviewSlug === sportsIndustrySlug)
    && episodes.some((ep) => matchesCategory(ep, sportsIndustrySlug, collectionRules[sportsIndustrySlug].roles));
}

export function editorialCollections(episodes) {
  const interviewSlugs = new Set(episodes.map((ep) => ep.interviewSlug));
  return Object.entries(collectionRules).filter(([, { slug }]) => !interviewSlugs.has(slug))
    .map(([key, rule]) => ({
      ...rule,
      interviews: episodes.filter((ep) => matchesCategory(ep, key, rule.roles)),
    })).filter(({ interviews }) => interviews.length);
}

// Up to three interviews that share a category with this one: most shared categories
// first, then newest. Each guest appears once, and repeat guests only fill spare places.
export function relatedInterviews(ep, episodes, limit = 3) {
  const shared = new Map();
  for (const { interviews } of editorialCollections(episodes)) {
    if (!interviews.includes(ep)) continue;
    for (const item of interviews) if (item !== ep) shared.set(item, (shared.get(item) ?? 0) + 1);
  }
  const matches = [...shared.keys()].sort((a, b) => shared.get(b) - shared.get(a) || (b.date || 0) - (a.date || 0));
  const sameGuest = (a, b) => a.guestId === b.guestId || fold(a.guest) === fold(b.guest);
  const picks = [];
  const repeats = [];
  for (const item of matches) {
    ([ep, ...picks].some((other) => sameGuest(item, other)) ? repeats : picks).push(item);
  }
  return [...picks, ...repeats].slice(0, limit);
}
