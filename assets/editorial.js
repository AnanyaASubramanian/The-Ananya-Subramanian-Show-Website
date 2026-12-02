/* Editorial content that can change independently of the RSS feed. */
export const statistics = [
  { value: '≈50', label: 'Interviews in 2026' },
  { value: 'Virtual', label: 'Conversations across borders' },
  { value: '2027', label: 'Expanding across sports' },
];

export const presenterBio = [
  'Ananya Subramanian is a sports interviewer, presenter and host of The Ananya Subramanian Show, a platform dedicated to uncovering the human stories behind sport.',
  'Through in-depth conversations with athletes, coaches and influential voices in the sporting world, she explores the journeys, challenges, defining moments and ambitions that extend far beyond the scoreboard.',
  'Having built her foundation in cricket, Ananya is expanding her platform across the global sporting landscape, connecting audiences with established athletes, emerging talent and the people shaping the future of sport.',
];

export const showreelUrl = '';
export const mediaKitUrl = '';
export const privacyPolicyUrl = '';
export const studio = {
  public: false,
  photo: '',
  photoAlt: '',
  videoUrl: '',
  setup: '',
};
export const studioIsPublic = studio.public && Boolean(studio.photo && studio.photoAlt && studio.setup);

// Keys match the public interview slug. Optional fields include photo, photoAlt,
// videoUrl, bio, topics, quotes and clips (YouTube URLs).
export const featuredSlugs = ['uzma-iftikhar', 'rushil-ugarkar', 'kevin-christian'];
export const interviewDetails = {
  'uzma-iftikhar': {
    cover: '/assets/interview-covers/uzma-iftikhar.webp',
    role: 'USA cricketer',
    bio: 'Uzma Iftikhar grew up playing street cricket in Karachi and went on to represent the United States. She took four wickets for 19 runs against Canada in her first weekend of international cricket.',
    summary: 'From street cricket in Karachi to the USA jersey.',
    topics: ['Learning the game in Karachi', 'Finding her way to international cricket', 'Her first weekend in the USA jersey'],
  },
  'rushil-ugarkar': {
    cover: '/assets/interview-covers/rushil-ugarkar.webp',
    role: 'USA cricketer',
    bio: 'Rushil Ugarkar was born in Missouri, raised in Bengaluru and went on to represent the United States in cricket.',
    summary: 'From Bengaluru to a Major League Cricket title and international cricket with the USA.',
    topics: ['Growing up in Bengaluru', 'The path to Major League Cricket', 'Representing the United States'],
  },
  'kevin-christian': {
    cover: '/assets/interview-covers/kevin-christian.webp',
    role: 'Cricketer',
    bio: 'Kevin Christian played youth cricket in Guyana before finding his footing in the game in New York.',
    summary: 'Six sixes in one over, and a cricket journey from Guyana to New York.',
    topics: ['Youth cricket in Guyana', 'Finding his footing in New York', 'Hitting six sixes in one over'],
  },
  'lloyd-jodah': {
    cover: '/assets/interview-covers/lloyd-jodah.webp',
    role: 'Founder, American College Cricket',
    bio: 'Lloyd Jodah founded American College Cricket.',
    summary: 'Building a future for college cricket in the United States.',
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
