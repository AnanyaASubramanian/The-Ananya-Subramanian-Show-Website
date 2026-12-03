/* Editorial content that can change independently of the RSS feed. */
export const presenterBio = [
  'Ananya Subramanian is a sports interviewer, presenter and host of The Ananya Subramanian Show, a platform dedicated to uncovering the human stories behind sport.',
  'Through in-depth conversations with athletes, coaches and influential voices in the sporting world, she explores the journeys, challenges, defining moments and ambitions that extend far beyond the scoreboard.',
  'Having built her foundation in cricket, Ananya is expanding her platform across the global sporting landscape, connecting audiences with established athletes, emerging talent and the people shaping the future of sport.',
];

export const showreelUrl = '';
export const mediaKitUrl = '';
export const audienceFigures = []; // { label, value, source, asOf }
export const upcomingInterviews = []; // Public-safe { title, date, confirmed, approved }
export const legacyCollections = {
  'champions-and-captains': 'Champions & Captains',
  'rising-stars': 'Rising Stars',
  'women-in-sport': 'Women in Sport',
  'international-athletes': 'International Athletes',
  'leadership-and-resilience': 'Leadership & Resilience',
  'career-journeys': 'Career Journeys',
};

// The timeline on /the-journey. `future` gives upcoming milestones an outlined marker and a dashed line.
export const journey = [
  { label: 'The Beginning', title: 'Growing Up With Football', text: 'Growing up in Texas, the NFL became my first love and introduced me to the world of sports.' },
  { label: '2011', title: 'Discovering Cricket', text: 'Watching India lift the Cricket World Cup with my family introduced me to another sporting world.' },
  { label: '2024', title: 'Rediscovering the Game', text: 'USA’s historic victory over Pakistan reignited my passion for cricket and inspired me to learn everything I could.' },
  { label: '2025', title: 'Finding My Voice', text: 'Beginning with solo cricket analysis, I discovered that my real passion was exchanging perspectives and telling athletes’ stories.' },
  { label: 'Early 2026', title: 'From Yorker to The Ananya Subramanian Show', text: 'A cricket-focused platform evolved into a personal brand built around meaningful sporting conversations.' },
  // Remove `future: true` here once the last 2026 episodes are out.
  { label: 'End of 2026', title: '50+ Episodes', text: 'Closing the year with over 50 episodes, meaningful conversations and connections across the cricket community, laying the foundation for a new chapter in multi-sport storytelling.', future: true },
  { label: '2027 · The Next Chapter', title: 'Beyond Boundaries', text: 'Expanding across sports, establishing a signature virtual studio and bringing more athletes’ stories to a global audience.', future: true },
];
export const studio = {
  public: false,
  photo: '',
  photoAlt: '',
  videoUrl: '',
  setup: '',
  equipment: [],
  philosophy: '',
  workflow: [],
};
export const studioIsPublic = studio.public && Boolean(studio.photo && studio.photoAlt && studio.setup);

// Keys are RSS GUIDs or existing interview slugs. This module is public.
// See README.md for the optional metadata fields.
export const interviewDetails = {
  'uzma-iftikhar': {
    cover: '/assets/interview-covers/uzma-iftikhar.webp',
    role: 'USA cricketer',
    countries: [{ code: 'PK', type: 'Upbringing' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['women-in-sport', 'international-athletes', 'career-journeys'],
    bio: 'Uzma Iftikhar grew up playing street cricket in Karachi and went on to represent the United States. She took four wickets for 19 runs against Canada in her first weekend of international cricket.',
    summary: 'From street cricket in Karachi to the USA jersey.',
    topics: ['Learning the game in Karachi', 'Finding her way to international cricket', 'Her first weekend in the USA jersey'],
  },
  'rushil-ugarkar': {
    cover: '/assets/interview-covers/rushil-ugarkar.webp',
    role: 'USA cricketer',
    countries: [{ code: 'US', type: 'Birthplace' }, { code: 'US', type: 'Sporting representation' }, { code: 'IN', type: 'Upbringing' }],
    collections: ['champions-and-captains', 'international-athletes'],
    bio: 'Rushil Ugarkar was born in Missouri, raised in Bengaluru and went on to represent the United States in cricket.',
    summary: 'From Bengaluru to a Major League Cricket title and international cricket with the USA.',
    topics: ['Growing up in Bengaluru', 'The path to Major League Cricket', 'Representing the United States'],
  },
  'kevin-christian': {
    cover: '/assets/interview-covers/kevin-christian.webp',
    role: 'Cricketer',
    countries: [{ code: 'GY', type: 'Played in' }, { code: 'US', type: 'Played in' }],
    bio: 'Kevin Christian played youth cricket in Guyana before finding his footing in the game in New York.',
    collections: ['career-journeys'],
    summary: 'Six sixes in one over, and a cricket journey from Guyana to New York.',
    topics: ['Youth cricket in Guyana', 'Finding his footing in New York', 'Hitting six sixes in one over'],
  },
  'lloyd-jodah': {
    cover: '/assets/interview-covers/lloyd-jodah.webp',
    role: 'Founder, American College Cricket',
    organization: 'American College Cricket',
    countries: [{ code: 'US', type: 'Organization' }],
    bio: 'Lloyd Jodah founded American College Cricket.',
    summary: 'Building a future for college cricket in the United States.',
  },
  // These associations and roles are drawn from the show's published episode notes.
  'a4a66795-ab3c-4b9b-b048-4defb3a809d9': { // Geetika Kodali
    role: 'USA cricketer and former U19 captain',
    countries: [{ code: 'US', type: 'Sporting representation' }],
    collections: ['women-in-sport', 'champions-and-captains', 'international-athletes'],
    topics: ['Captaincy', 'Family support', 'Handling pressure'],
    highlights: ['Captaining the USA at the Under-19 Women’s T20 World Cup', 'Taking a hat-trick in The 6ixty'],
  },
  '3579abff-be66-4215-b329-0b13f5869453': { // Sindhu Sriharsha
    role: 'Former USA Women’s national cricket captain',
    countries: [{ code: 'IN', type: 'Upbringing' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['women-in-sport', 'champions-and-captains', 'international-athletes', 'leadership-and-resilience'],
    topics: ['Captaincy', 'Second chances', 'Motherhood and sport'],
  },
  '1cfd7e88-1929-40f9-bdc1-173ff356024a': { // Sushant Modani
    role: 'USA cricketer',
    countries: [{ code: 'IN', type: 'Birthplace' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['international-athletes', 'leadership-and-resilience', 'career-journeys'],
    topics: ['Selection setbacks', 'Second chances', 'International debut'],
  },
  '3f5ae8a8-433a-41cf-acef-a2656c3473ad': { // Bipul Sharma
    role: 'Cricketer and 2016 IPL champion',
    countries: [{ code: 'IN', type: 'Played in' }],
    collections: ['champions-and-captains'],
    highlights: ['Taking AB de Villiers’s wicket in the 2016 IPL final'],
  },
  '0f5e5c46-cb9e-4a1b-a30c-9649c480c49d': { // Kristopher Ramsaran
    role: 'Cricketer and 2026 Major League Cricket champion',
    countries: [{ code: 'TT', type: 'Guest background' }, { code: 'US', type: 'Played in' }],
    collections: ['champions-and-captains'],
    topics: ['Wrist-spin', 'Minor League Cricket', 'Major League Cricket'],
  },
  'e68c2246-06dd-4c43-9d7c-c628bc04b3d3': { // Shaheed Keshvani
    role: 'High-performance coach and former Canada cricketer',
    countries: [{ code: 'CA', type: 'Sporting representation' }],
    collections: ['international-athletes'],
    topics: ['High-performance coaching', 'Strength and conditioning', 'Recovery'],
  },
  '444f3600-aa39-462c-b823-fca32429315c': { // Shubham Ranjane
    role: 'USA cricketer',
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['international-athletes'],
    highlights: ['Making his T20I and World Cup debut for the USA at Mumbai’s Wankhede Stadium'],
  },
  '3cb2eaf8-bbd5-41d6-b247-232280b9232b': { // Mohor Chaudhuri
    role: 'Sports presenter',
    organization: 'RevSportz',
    collections: ['women-in-sport', 'career-journeys'],
    topics: ['Sports broadcasting', 'Confidence on camera'],
  },
  'de3e6fd8-3a43-45f3-bdc0-0b0dca404485': { // Harmeet Singh
    role: 'USA cricketer and 2012 Under-19 World Cup champion',
    countries: [{ code: 'IN', type: 'Youth sporting representation' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['champions-and-captains', 'international-athletes'],
    topics: ['Under-19 World Cup', '2024 T20 World Cup', 'Major League Cricket'],
  },
  'cb03858c-e1bc-4029-9306-80b42448b67b': { // Aditi Chudasama
    role: 'USA Women’s cricket captain at the time of the interview',
    countries: [{ code: 'US', type: 'Sporting representation' }],
    collections: ['women-in-sport', 'champions-and-captains', 'international-athletes', 'leadership-and-resilience'],
    topics: ['Captaincy', 'Women’s cricket', 'Handling pressure'],
  },
  '44bc03cd-bc97-4060-8923-650660eee21f': { // Ritvik Appidi
    role: 'USA Under-19 cricketer',
    countries: [{ code: 'US', type: 'Youth sporting representation' }],
    collections: ['rising-stars'],
    topics: ['Bowling craft', 'Handling pressure', 'Player development'],
  },
};

// Full interviews matched by title against the official YouTube channel.
export const interviewVideos = {
  "064b6a90-39c2-417f-8573-a28e02dca386": "QfbgHDDSCjg",
  "a521aaf4-0c0a-4771-9fb3-321c6f15b195": "zHi1qIZmCiw",
  "ddad01f4-f1b9-4bd6-b64d-9d8cfa2a8e3f": "yUWp9jlcK6Y",
  "aaaffc1d-6e21-4624-a3fa-23ecfeedc3b6": "HHCPFfVX86s",
  "59ecc1cb-24af-4bb5-bcf0-f17e793b3f85": "AMgYPu05QiY",
  "a4a66795-ab3c-4b9b-b048-4defb3a809d9": "dytOjrElL44",
  "3579abff-be66-4215-b329-0b13f5869453": "08Mutspt9g8",
  "1cfd7e88-1929-40f9-bdc1-173ff356024a": "4MczThHT5zc",
  "3f5ae8a8-433a-41cf-acef-a2656c3473ad": "r7V4MbWmuMs",
  "0f5e5c46-cb9e-4a1b-a30c-9649c480c49d": "yp4XaKkAYPU",
  "47b4a8c5-50f9-45c3-87a2-906436cd9bd4": "-7bI4UdD4Ns",
  "6534ea7c-fc5a-44b9-af1f-115d03561053": "EQ9fwQVh0LQ"
};
