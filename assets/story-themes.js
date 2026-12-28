// The ten Journeys themes, in menu order. Kept apart from story-discovery.js so the site menu stays small.

// `pattern` reads new interviews that have no entry in story-profiles.js. It is matched one sentence
// at a time and stays strict on purpose: "journey" or "career" alone says nothing about the story.
export const storyThemes = [
  { slug: 'overcoming-setbacks', title: 'Overcoming Setbacks', description: 'Rejection, injury, lost form and the second chances that followed.',
    pattern: /\b(setbacks?|reject(?:ed|ion)|second chances?|adversity|disappointments?|undrafted|overc[ao]m(?:e|ing) (?:an? )?(?:injur|obstacle|challenge|adversity)\w*|batting slump)\b/ },
  { slug: 'chasing-a-dream', title: 'Chasing a Dream', description: 'Where the ambition began, and how far it travelled.',
    pattern: /\b(dreams?|dreamed|dreaming|childhood ambitions?|lifelong ambition)\b/ },
  { slug: 'breaking-barriers', title: 'Breaking Barriers', description: 'Opening doors, being seen and making room for others.',
    pattern: /\b(break(?:ing)? barriers?|trailblaz\w+|pioneer\w*|first woman|first female|importance of representation|underrepresented|women in (?:sports?|cricket|football|coaching|broadcasting))\b/ },
  { slug: 'leadership-and-resilience', title: 'Leadership & Resilience', description: 'Captaincy, responsibility and holding steady under pressure.',
    pattern: /\b(captaincy|captaining|captained|leadership|resilien(?:t|ce)|perseverance|leading (?:her|his|their|a) (?:country|team|side|club))\b/ },
  { slug: 'behind-the-game', title: 'Behind the Game', description: 'The coaches, specialists and storytellers fans rarely see at work.',
    pattern: /\b(behind[- ]the[- ]scenes|away from the spotlight|physiotherap\w+|performance analys\w+|coaching philosophy|officiating|umpiring|refereeing|team operations|talent scouting)\b/ },
  { slug: 'life-beyond-sport', title: 'Life Beyond Sport', description: 'Family, identity and the life that continues away from competition.',
    pattern: /\b(life (?:after|beyond|outside|away from) (?:professional )?(?:sports?|cricket|football|the game|competition)|motherhood|fatherhood|parenthood|balancing (?:work|family|motherhood|a career|studies)|(?:his|her|their) identity|retirement)\b/ },
  { slug: 'discipline-and-preparation', title: 'Discipline & Preparation', description: 'The habits, training and patience behind performance.',
    pattern: /\b(discipline|work ethic|preparation|strength and conditioning|training (?:routine|regime|structures|habits)|dedication|daily routine)\b/ },
  { slug: 'emerging-talent', title: 'Emerging Talent', description: 'Young athletes on the rise, and the people developing them.',
    pattern: /\b(rising (?:star|talent|player)s?|emerging (?:star|talent|player)s?|under[- ]?(?:15|16|17|18|19|20|21|23)|u[- ]?(?:15|16|17|18|19|20|21|23)|next generation|talent identification|young prospects?)\b/ },
  { slug: 'success-and-sacrifice', title: 'Success & Sacrifice', description: 'What it took to win, and what was given up along the way.',
    pattern: /\b(sacrific\w+|championship[- ]winning|title[- ]winning|gold medal\w*|won the (?:title|championship|final|trophy|world cup))\b/ },
  { slug: 'career-transitions', title: 'Career Transitions', description: 'New countries, new roles and careers rebuilt from the ground up.',
    pattern: /\b(transition(?:ed|ing)? (?:from|into|to)|career (?:change|switch|transition)|reinvent\w+|reinvention|second career|new chapter|rebuil(?:t|d|ding) (?:his|her|their) (?:life|career)|walk(?:ed|ing) away from)\b/ },
];
const themeBySlug = new Map(storyThemes.map((theme) => [theme.slug, theme]));
export const themeFor = (slug) => themeBySlug.get(slug);
export const themePath = (slug) => `/journeys/${slug}`;
