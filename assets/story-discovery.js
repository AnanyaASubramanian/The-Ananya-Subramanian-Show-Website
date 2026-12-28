import { fold, guestRoles, countryName } from './discovery.js';

// Match documented editorial themes and published episode descriptions, not inferred personal experiences.
export const storyThemes = [
  { slug: 'setbacks', title: 'Overcoming Setbacks', description: 'Rejection, recovery and second chances.', pattern: /setback|rejection|second chance|adversity|comeback|injur|recover|obstacle|overcom/ },
  { slug: 'dreams', title: 'Chasing a Dream', description: 'Origins, ambitions and paths into sport.', pattern: /journey|dream|ambition|career|early life|upbringing|debut|growing up|path to|started/, tags: ['career-journeys', 'rising-stars'] },
  { slug: 'barriers', title: 'Breaking Barriers', description: 'Opportunity, representation and progress.', pattern: /breaking barrier|representation|trailblaz|women.s cricket|women in sport|pioneering|first woman/, tags: ['women-in-sport'] },
  { slug: 'leadership', title: 'Leadership & Resilience', description: 'Captaincy, managing pressure and leading others.', pattern: /captain|leadership|resilien|handling pressure|team culture|mentorship/, tags: ['leadership-and-resilience'] },
  { slug: 'behind-the-game', title: 'Behind the Game', description: 'Coaching, athlete care and the work behind performance.', pattern: /coach|physio|analys[ti]|strength and conditioning|taping|preparation|training|officiat|performance analyst/ },
  { slug: 'beyond-sport', title: 'Life Beyond Sport', description: 'Identity, family and life away from competition.', pattern: /motherhood|fatherhood|family|identity|personal growth|life beyond|life outside|retirement|career transition|mental health/ }
];
export function storyText(ep) {
  const d = ep.details ?? {};
  return fold([ep.guest, ep.title, ep.text, d.role, d.summary, d.bio, ...(d.topics ?? []), ...(d.highlights ?? []), ...(d.aliases ?? [])].filter(Boolean).join(' '));
}
export function storyTags(ep) {
  const d = ep.details ?? {};
  const text = fold([ep.title, d.role, d.summary, ...(d.topics ?? []), ...(d.highlights ?? []), ep.text].filter(Boolean).join(' '));
  return storyThemes.filter(t => t.pattern.test(text) || t.tags?.some(tag => d.collections?.includes(tag) || d.collectionTags?.includes(tag)));
}
export function countryOptions(episodes) {
  return [...new Set(episodes.flatMap(ep => (ep.details?.countries ?? []).map(c => c.code).filter(c => /^[A-Z]{2}$/.test(c))))].sort((a,b) => countryName(a).localeCompare(countryName(b)));
}
export function storyMatches(ep, { theme = '', role = '', sport = '', country = '', q = '' } = {}) {
  return (!theme || storyTags(ep).some(t => t.slug === theme)) &&
    (!role || guestRoles(ep).includes(role)) &&
    (!sport || ep.sports?.includes(sport)) &&
    (!country || ep.details?.countries?.some(c => c.code === country)) &&
    (!q || fold(q).split(/\s+/).filter(Boolean).every(word => storyText(ep).includes(word)));
}
