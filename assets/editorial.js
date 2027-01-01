/* Editorial content that can change independently of the RSS feed. */
export const presenterBio = [
  'Ananya Subramanian is a sports interviewer, presenter and host of The Ananya Subramanian Show, a platform dedicated to uncovering the human stories behind sport.',
  'Through in-depth conversations with athletes, coaches and influential voices in the sporting world, she explores the journeys, challenges, defining moments and ambitions that extend far beyond the scoreboard.',
  'Having built her foundation in cricket, Ananya is expanding her platform across the global sporting landscape, connecting audiences with established athletes, emerging talent and the people shaping the future of sport.',
];

export const showreelUrl = '';
export const mediaKitUrl = '';
// Media kit audience figures, one entry for each platform and reporting period. `lead` is optional text above the value.
export const audienceFigures = [
  {
    platform: 'Spotify',
    source: 'Spotify 2026 Wrapped for Creators',
    figures: [
      { lead: '2026 year-over-year', value: '+966%', label: 'audience growth' },
      { lead: '2026 year-over-year', value: '+999%', label: 'new audience growth' },
      { lead: '2026 year-over-year', value: '+225%', label: 'follower growth' },
      { lead: '2026 year-over-year', value: '+999%', label: 'total consumption time growth' },
      { lead: 'Played in', value: '12', label: 'countries worldwide' },
      { lead: 'Growth outpaced', value: '99%', label: 'of other shows' },
      { lead: 'Received more shares than', value: '84%', label: 'of other shows' },
      { lead: 'Number one show for', value: '36', label: 'fans' },
    ],
  },
  {
    platform: 'Instagram',
    source: 'Instagram Insights, December 2026 snapshot',
    figures: [
      { value: '20,133', label: 'total views' },
      { value: '12,697', label: 'viewers' },
      { value: '794', label: 'interactions' },
      { value: '92.7%', label: 'of views from non-followers' },
      { value: '344', label: 'followers recorded on December 29, 2026' },
    ],
  },
];
export const upcomingInterviews = []; // Public-safe { title, date, confirmed, approved }
// Upcoming guests who may be named publicly. Used by the homepage and the question form.
export const confirmedGuests = (now = Date.now()) => upcomingInterviews
  .filter(({ title, date, confirmed, approved }) => title && approved && confirmed && Date.parse(date) > now);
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
  { label: 'End of 2026', title: '50+ Interviews', text: 'Closing the year with over 50 episodes, meaningful conversations and connections across the cricket community, laying the foundation for a new chapter in multi-sport storytelling.' },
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
    countries: [{ code: 'GY', type: 'Upbringing' }, { code: 'US', type: 'Organization' }],
    bio: 'Lloyd Jodah founded American College Cricket.',
    summary: 'Building a future for college cricket in the United States.',
  },
  // These associations and roles are drawn from the show's published episode notes.
  'a4a66795-ab3c-4b9b-b048-4defb3a809d9': { // Geetika Kodali
    cover: '/assets/interview-covers/geetika-kodali.webp',
    role: 'USA cricketer and former U19 captain',
    countries: [{ code: 'US', type: 'Sporting representation' }],
    collections: ['women-in-sport', 'champions-and-captains', 'international-athletes'],
    topics: ['Captaincy', 'Family support', 'Handling pressure'],
    highlights: ['Captaining the USA at the Under-19 Women’s T20 World Cup', 'Taking a hat-trick in The 6ixty'],
  },
  '3579abff-be66-4215-b329-0b13f5869453': { // Sindhu Sriharsha
    cover: '/assets/interview-covers/sindhu-sriharsha.webp',
    role: 'Former USA Women’s national cricket captain',
    countries: [{ code: 'IN', type: 'Upbringing' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['women-in-sport', 'champions-and-captains', 'international-athletes', 'leadership-and-resilience'],
    topics: ['Captaincy', 'Second chances', 'Motherhood and sport'],
  },
  '1cfd7e88-1929-40f9-bdc1-173ff356024a': { // Sushant Modani
    cover: '/assets/interview-covers/sushant-modani.webp',
    role: 'USA cricketer',
    countries: [{ code: 'IN', type: 'Birthplace' }, { code: 'US', type: 'Sporting representation' }],
    collections: ['international-athletes', 'leadership-and-resilience', 'career-journeys'],
    topics: ['Selection setbacks', 'Second chances', 'International debut'],
  },
  '3f5ae8a8-433a-41cf-acef-a2656c3473ad': { // Bipul Sharma
    cover: '/assets/interview-covers/bipul-sharma.webp',
    role: 'Cricketer and 2016 IPL champion',
    countries: [{ code: 'IN', type: 'Played in' }],
    collections: ['champions-and-captains'],
    highlights: ['Taking AB de Villiers’s wicket in the 2016 IPL final'],
  },
  '0f5e5c46-cb9e-4a1b-a30c-9649c480c49d': { // Kristopher Ramsaran
    cover: '/assets/interview-covers/kristopher-ramsaran.webp',
    role: 'Cricketer and 2026 Major League Cricket champion',
    countries: [{ code: 'TT', type: 'Guest background' }, { code: 'US', type: 'Played in' }],
    collections: ['champions-and-captains'],
    topics: ['Wrist-spin', 'Minor League Cricket', 'Major League Cricket'],
  },
  'e68c2246-06dd-4c43-9d7c-c628bc04b3d3': { // Shaheed Keshvani
    role: 'High-performance coach and former Canada cricketer',
    countries: [{ code: 'CA', type: 'Sporting representation' }, { code: 'NP', type: 'Professional association' },
      { code: 'AE', type: 'Professional association' }, { code: 'US', type: 'Professional association' }],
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
  // Country associations stated in the published notes. A guest is left out when the notes name no country.
  '428a1cbc-75e5-4d0c-a7d9-3815d549a77e': { // Jaimin Pandya
    cover: '/assets/interview-covers/jaimin-pandya.webp',
    countries: [{ code: 'US', type: 'Professional association' }],
  },
  '53c91211-f824-4a71-8bdb-bf233641b3b8': { // Unni Krishnan
    cover: '/assets/interview-covers/unni-krishnan.webp',
    countries: [{ code: 'IN', type: 'Professional association' }, { code: 'AE', type: 'Professional association' }, { code: 'US', type: 'Professional association' }],
  },
  '47b4a8c5-50f9-45c3-87a2-906436cd9bd4': { // Gaurav Dhiman
    countries: [{ code: 'IN', type: 'Youth sporting representation' }],
  },
  'f0a6220a-d8b4-4376-b23f-0c27f6712217': { // Prem Ahire. Northern Ireland is part of GB
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'GB', type: 'Professional association' }, { code: 'NZ', type: 'Professional association' }, { code: 'SG', type: 'Professional association' }],
  },
  '0e485fb3-61af-40f9-9f72-e61b69e4a5b6': { // Sharad Lumba
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'US', type: 'Played in' }],
  },
  'f2489260-c573-4466-b498-21a53e9cbdd5': { // Coach Nitish Salekar
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'TH', type: 'Played in' }, { code: 'ID', type: 'Professional association' }],
  },
  'b20f8bc1-5868-4a6d-896c-a7d0ea6e69cb': { // Los Angeles Lashings
    countries: [{ code: 'US', type: 'Organization' }],
  },
  'ba5b5e55-bb38-42e6-9088-4ebc7a61db32': { // Sujith Gowda
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'US', type: 'Played in' }],
  },
  '8c13497c-1c15-4f43-8a89-a74b774a858b': { // Sujit Nayak
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'US', type: 'Played in' }],
  },
  '392795aa-8b99-4b04-b7c1-4989757b28d3': { // Ujjwal Vinnakota
    countries: [{ code: 'US', type: 'Played in' }],
  },
  'dfad0a50-1241-4800-a32f-f55cd62bd63b': { // Shadley van Schalkwyk
    countries: [{ code: 'US', type: 'Sporting representation' }],
  },
  '73d081b9-1119-4396-b724-56c6158d8ee7': { // Shashwat Kohli
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'US', type: 'Played in' }],
  },
  '0d6e6454-adc0-4e63-b9b2-fffdec597008': { // Marty Kain
    countries: [{ code: 'US', type: 'Professional association' }],
  },
  'fba7edd1-1eb3-47d0-b215-9802f9e20975': { // Karthik Gattepalli
    countries: [{ code: 'US', type: 'Youth sporting representation' }],
  },
  '9022510d-9a5f-42ca-b678-09277ca872b7': { // Coach Vincent
    countries: [{ code: 'IN', type: 'Played in' }, { code: 'US', type: 'Professional association' }],
  },
  '2b02cd8a-f6c9-4309-ac30-11ee68e965df': { // RJ Nivi
    countries: [{ code: 'IN', type: 'Professional association' }],
  },
  '29ea79db-8239-4e2c-b448-2b9503e98a29': { // Rayaan Taj
    countries: [{ code: 'US', type: 'Upbringing' }, { code: 'US', type: 'Youth sporting representation' }],
  },
  '10a8659e-715d-410f-b5eb-356db655fef3': { // Adnit Jhamb
    countries: [{ code: 'US', type: 'Youth sporting representation' }],
  },
  '26b13cff-60d3-4181-9c73-f24a133e0e91': { // Utkarsh Srivastava
    countries: [{ code: 'US', type: 'Youth sporting representation' }],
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
  "53c91211-f824-4a71-8bdb-bf233641b3b8": "RFZ9VznT3HQ",
  "47b4a8c5-50f9-45c3-87a2-906436cd9bd4": "-7bI4UdD4Ns",
  "6534ea7c-fc5a-44b9-af1f-115d03561053": "EQ9fwQVh0LQ"
};
