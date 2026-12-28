// Story data for each published interview, kept apart from professions (guest-profiles.js).
// Keys are RSS GUIDs. This module is public.
//
// themes: the story collections an interview belongs to. Each value is an excerpt copied word for
//   word from that interview's published title or show notes, and is shown as the reason it is there.
//   An entry here replaces the "Story themes:" line in the notes and the automatic rules.
//   Use `themes: {}` to keep an interview out of every collection, as for match and tournament discussions.
// career: documented milestones, taken from the published notes. Order follows the notes.
// affiliations: keys of `affiliations` below. Two guests are connected only when the notes for
//   both interviews name the same team or organization. This never implies they worked together.
// chapters: optional [{ seconds, title }] checked against the published video.
//
// Run `node scripts/review-story-themes.mjs` after editing. It confirms every excerpt.
export const affiliations = {
  'usa-women': 'USA Women’s cricket',
  'usa-men': 'USA men’s international cricket',
  'usa-u19': 'USA Under-19 cricket',
  'usa-cricket-staff': 'coaching and support work with USA Cricket',
  'aspire-cricket': 'Aspire Cricket',
  'la-knight-riders': 'the Los Angeles Knight Riders',
  'mi-new-york': 'MI New York',
  'mumbai-indians': 'the Mumbai Indians setup',
  maharashtra: 'Maharashtra cricket',
  mumbai: 'Mumbai domestic cricket',
  punjab: 'Punjab cricket',
  karnataka: 'Karnataka cricket',
};

// The interview whose cover represents each collection. Without one, the newest is used.
export const themeCovers = {
  'overcoming-setbacks': '1cfd7e88-1929-40f9-bdc1-173ff356024a', // Sushant Modani
  'chasing-a-dream': 'a4a66795-ab3c-4b9b-b048-4defb3a809d9', // Geetika Kodali
  'breaking-barriers': '064b6a90-39c2-417f-8573-a28e02dca386', // Uzma Iftikhar
  'leadership-and-resilience': 'aaaffc1d-6e21-4624-a3fa-23ecfeedc3b6', // Kevin Christian
  'behind-the-game': '428a1cbc-75e5-4d0c-a7d9-3815d549a77e', // Jaimin Pandya
  'life-beyond-sport': '3579abff-be66-4215-b329-0b13f5869453', // Sindhu Sriharsha
  'discipline-and-preparation': 'a521aaf4-0c0a-4771-9fb3-321c6f15b195', // Rushil Ugarkar
  'emerging-talent': '53c91211-f824-4a71-8bdb-bf233641b3b8', // Unni Krishnan
  'success-and-sacrifice': '3f5ae8a8-433a-41cf-acef-a2656c3473ad', // Bipul Sharma
  'career-transitions': '0f5e5c46-cb9e-4a1b-a30c-9649c480c49d', // Kristopher Ramsaran
};

export const storyProfiles = {
  // Disha Baradiya
  "cd1129aa-25e3-41b5-8a8c-ccdae1e3e789": {
    themes: {
      "breaking-barriers": "someone I consider a trailblazer in women's cricket coverage, who continues to use her platform to champion the women's game",
    },
  },
  // Jaimin Pandya
  "428a1cbc-75e5-4d0c-a7d9-3815d549a77e": {
    themes: {
      "behind-the-game": "there's a team of professionals working away from the spotlight",
      "overcoming-setbacks": "The mental and emotional side of sporting injuries",
      "discipline-and-preparation": "Fitness and recovery advice for young cricketers",
    },
    career: [
      "Built a career in sports physiotherapy",
      "Worked at the international level with USA Cricket",
    ],
    affiliations: ["usa-cricket-staff"],
  },
  // Uzma Iftikhar
  "064b6a90-39c2-417f-8573-a28e02dca386": {
    themes: {
      "chasing-a-dream": "Years later, she pulled on the USA jersey",
      "breaking-barriers": "co-founding Aspire Cricket gave her a way to help more girls find their place in the game",
    },
    career: [
      "Played street cricket in Karachi from the age of five",
      "Took four wickets for 19 runs against Canada in her first weekend of international cricket",
      "Represented the USA at the global T20 qualifier in Scotland",
      "Co-founded Aspire Cricket",
    ],
    affiliations: ["usa-women", "aspire-cricket"],
  },
  // Rushil Ugarkar
  "a521aaf4-0c0a-4771-9fb3-321c6f15b195": {
    themes: {
      "chasing-a-dream": "Returning to America to pursue his international cricketing dream",
      "discipline-and-preparation": "a story of ambition, dedication, and delivering under pressure",
      "success-and-sacrifice": "Defending 12 runs in the final over of the 2025 MLC final",
    },
    career: [
      "Discovered cricket while growing up in Bengaluru",
      "Came through Minor League Cricket to MI New York",
      "Defended 12 runs in the final over of the 2025 Major League Cricket final",
      "Took a maiden ODI five-wicket haul for the USA",
    ],
    affiliations: ["usa-men", "mi-new-york", "mumbai-indians"],
  },
  // Lloyd Jodah
  "ddad01f4-f1b9-4bd6-b64d-9d8cfa2a8e3f": {
    themes: {
      "leadership-and-resilience": "this is a conversation about perseverance, opportunity, and building something bigger than yourself",
      "behind-the-game": "We dive into the challenges of building collegiate cricket programs",
      "breaking-barriers": "opportunities for women's collegiate cricket",
      "emerging-talent": "creating opportunities for young players",
    },
    career: [
      "Grew up in Guyana",
      "Founded American College Cricket in 2008",
      "Helped develop collegiate cricket across the United States",
    ],
  },
  // Kevin Christian
  "aaaffc1d-6e21-4624-a3fa-23ecfeedc3b6": {
    themes: {
      "chasing-a-dream": "how he found his footing in New York",
      "leadership-and-resilience": "what he’s learned as a captain",
    },
    career: [
      "Played youth cricket in Guyana",
      "Scored 104 off 44 balls for West Coast Warriors, including six sixes in one over",
      "Moved into Minor League Cricket",
    ],
  },
  // Nikhil
  "59ecc1cb-24af-4bb5-bcf0-f17e793b3f85": {
    themes: {},
  },
  // Geetika Kodali
  "a4a66795-ab3c-4b9b-b048-4defb3a809d9": {
    themes: {
      "chasing-a-dream": "turn a childhood interest into an international cricket journey",
      "leadership-and-resilience": "the lessons that come with leadership",
      "success-and-sacrifice": "her family’s sacrifices",
      "emerging-talent": "captaining USA at the Under-19 Women’s T20 World Cup",
      "overcoming-setbacks": "how she navigates ambition, pressure, and setbacks",
    },
    career: [
      "Captained the USA at the Under-19 Women’s T20 World Cup",
      "Took a hat-trick in The 6ixty",
      "Represented the USA in international cricket",
    ],
    affiliations: ["usa-women", "usa-u19"],
  },
  // Sindhu Sriharsha
  "3579abff-be66-4215-b329-0b13f5869453": {
    themes: {
      "overcoming-setbacks": "Overcoming disappointment and finding second chances",
      "chasing-a-dream": "pursuing her dream of representing India",
      "leadership-and-resilience": "the responsibilities of leading a national team",
      "life-beyond-sport": "balancing motherhood, a professional career, and international cricket",
      "success-and-sacrifice": "the sacrifices that often go unseen behind an athlete's achievements",
      "breaking-barriers": "her passion for creating opportunities for the next generation of female cricketers",
      "career-transitions": "Life after professional cricket",
    },
    career: [
      "Grew up in Bengaluru with the dream of representing India",
      "Built an international career in the United States",
      "Captained the USA Women’s National Cricket Team",
      "Creates opportunities for young female cricketers through Aspire Cricket",
    ],
    affiliations: ["usa-women", "aspire-cricket"],
  },
  // Sushant Modani
  "1cfd7e88-1929-40f9-bdc1-173ff356024a": {
    themes: {
      "overcoming-setbacks": "facing repeated setbacks in India, and eventually stepping away from the game",
      "chasing-a-dream": "finding your way back to the dream you thought was over",
      "leadership-and-resilience": "This is a story about resilience, second chances",
      "career-transitions": "a move to the United States gave him an unexpected second chance",
    },
    career: [
      "Represented Maharashtra at Under-15 level",
      "Stepped away from the game after repeated setbacks",
      "Restarted his cricket career in the United States",
      "Made his USA debut in his 30s",
      "Scored an ODI century against Oman",
    ],
    affiliations: ["usa-men", "maharashtra"],
  },
  // Bipul Sharma
  "3f5ae8a8-433a-41cf-acef-a2656c3473ad": {
    themes: {
      "success-and-sacrifice": "the setbacks and family responsibilities that shaped his career",
      "overcoming-setbacks": "the setbacks and family responsibilities that shaped his career",
      "emerging-talent": "mentoring younger players",
    },
    career: [
      "Early cricket in Chandigarh",
      "Played for Punjab, Himachal Pradesh, Sikkim and Chandigarh",
      "Won the 2016 IPL with Sunrisers Hyderabad, taking AB de Villiers’s wicket in the final",
      "Mentors younger players",
    ],
    affiliations: ["punjab"],
  },
  // Kristopher Ramsaran
  "0f5e5c46-cb9e-4a1b-a30c-9649c480c49d": {
    themes: {
      "career-transitions": "Kristopher shares how he rebuilt his career in the United States",
      "discipline-and-preparation": "remaining prepared when opportunities are limited",
      "overcoming-setbacks": "navigating the uncertainty that followed his early opportunities",
      "chasing-a-dream": "continuing to believe in yourself when the journey takes longer than expected",
      "emerging-talent": "began helping develop the next generation through coaching",
    },
    career: [
      "Represented Combined Campuses and Colleges in West Indian domestic cricket",
      "Rebuilt his career in the United States through Minor League Cricket",
      "Began coaching the next generation",
      "Selected by the Los Angeles Knight Riders",
      "Part of their 2026 Major League Cricket championship-winning squad",
    ],
    affiliations: ["la-knight-riders"],
  },
  // Unni Krishnan
  "53c91211-f824-4a71-8bdb-bf233641b3b8": {
    themes: {
      "behind-the-game": "the evolution of cricket analytics, his coaching philosophy",
      "emerging-talent": "identifying and developing talent",
      "career-transitions": "From working as a performance analyst with the Deccan Chargers and Pune Warriors in the IPL to coaching at the ICC Academy in Dubai",
    },
    career: [
      "Performance analyst with the Deccan Chargers and Pune Warriors in the IPL",
      "Coached at the ICC Academy in Dubai",
      "Coached within the USA Cricket pathway",
      "Founded Scoutflix",
    ],
    affiliations: ["usa-cricket-staff"],
  },
  // Gaurav Dhiman
  "47b4a8c5-50f9-45c3-87a2-906436cd9bd4": {
    themes: {
      "overcoming-setbacks": "limited opportunities, injury and mental-health struggles; and the people who helped him rebuild his life",
      "career-transitions": "beginning a new chapter as a player, broadcaster, BCCI Level II coach and Technical Director at Roar Cricket Academy",
      "life-beyond-sport": "reclaiming his identity through cricket",
      "emerging-talent": "the difficult transition from youth cricket to the senior level",
    },
    career: [
      "Represented India at two Under-19 World Cups",
      "Scored 423 runs in the 2005 Afro-Asia Under-19 Cup",
      "Represented Karnataka and joined the Mumbai Indians and Royal Challengers Bangalore setups",
      "Became a broadcaster and BCCI Level II coach",
      "Technical Director at Roar Cricket Academy",
    ],
    affiliations: ["karnataka", "mumbai-indians"],
  },
  // Nikhil
  "6534ea7c-fc5a-44b9-af1f-115d03561053": {
    themes: {},
  },
  // Shaheed Keshvani
  "e68c2246-06dd-4c43-9d7c-c628bc04b3d3": {
    themes: {
      "career-transitions": "his evolution from player to high-performance coach and strength and conditioning specialist",
      "success-and-sacrifice": "the sacrifices his father made for his career",
      "discipline-and-preparation": "the science behind strength, conditioning, fielding, recovery and psychological preparation",
      "behind-the-game": "Shaheed explains what modern high-performance coaching truly requires",
      "emerging-talent": "preparing the next generation of elite athletes",
    },
    career: [
      "Represented Canada in international cricket",
      "Became a high-performance coach and strength and conditioning specialist",
      "Coached across Nepal Cricket, GT20 Canada, the Abu Dhabi T10, USA Cricket and Major League Cricket",
      "Has worked with international cricketers and NHL athletes",
    ],
    affiliations: ["usa-cricket-staff"],
  },
  // Shubham Ranjane
  "444f3600-aa39-462c-b823-fca32429315c": {
    themes: {
      "chasing-a-dream": "finding another route toward a dream when the original path does not unfold as expected",
      "overcoming-setbacks": "the uncertainty surrounding his career in India",
      "leadership-and-resilience": "difficult decisions, resilience",
      "career-transitions": "what it took to rebuild his life and cricket career in a new country",
    },
    career: [
      "Grew up in a three-generation cricketing family",
      "Represented Maharashtra, Mumbai and Goa",
      "Joined the Rajasthan Royals setup",
      "Rebuilt his career in the United States",
      "Made his T20I and World Cup debut for the USA at the Wankhede Stadium in 2026",
    ],
    affiliations: ["usa-men", "maharashtra", "mumbai"],
  },
  // Mohor Chaudhuri
  "3cb2eaf8-bbd5-41d6-b247-232280b9232b": {
    themes: {
      "chasing-a-dream": "how she got into sports media",
      "breaking-barriers": "what it takes to grow as a young female presenter in an incredibly competitive space",
      "behind-the-game": "the realities of breaking into sports broadcasting",
    },
    career: [
      "Entered sports media",
      "Trainee sports anchor at RevSportz at the time of the interview",
    ],
  },
  // Harmeet Singh
  "de3e6fd8-3a43-45f3-bdc0-0b0dca404485": {
    themes: {
      "career-transitions": "rebuilding his career in the United States and representing Team USA on the world stage",
      "leadership-and-resilience": "A conversation about cricket, resilience, reinvention",
      "success-and-sacrifice": "India's 2012 U19 World Cup triumph",
    },
    career: [
      "Came through Mumbai cricket",
      "Won the 2012 Under-19 World Cup with India",
      "Rebuilt his career in the United States",
      "Played in the USA’s 2024 T20 World Cup campaign, including the victory over Pakistan",
    ],
    affiliations: ["usa-men", "mumbai"],
  },
  // Nikhil
  "cffa2586-9bc8-434b-97cb-1e5b04d6f910": {
    themes: {},
  },
  // Aditi Chudasama
  "cb03858c-e1bc-4029-9306-80b42448b67b": {
    themes: {
      "leadership-and-resilience": "what captaincy has taught her about leadership, pressure, and belief",
      "breaking-barriers": "why young girls need to see women playing, leading, and succeeding in cricket",
    },
    career: [
      "Developed as a right-hand batter and right-arm offbreak bowler",
      "USA Women’s captain at the time of the interview",
    ],
    affiliations: ["usa-women"],
  },
  // Wicket Wispers
  "c77e9cb0-a66c-4bd6-9866-4ce4a464ea7a": {
    themes: {},
  },
  // Prem Ahire
  "f0a6220a-d8b4-4376-b23f-0c27f6712217": {
    themes: {
      "career-transitions": "those experiences shaped his transition into coaching",
      "behind-the-game": "what separates talented players from successful ones",
      "emerging-talent": "how coaches can help young athletes navigate setbacks, pressure, and expectations",
    },
    career: [
      "Represented Maharashtra age-group teams",
      "Coached players across India, Northern Ireland, New Zealand and Singapore",
      "Works with CricKingdom Singapore and school cricket programs",
    ],
    affiliations: ["maharashtra"],
  },
  // Sharad Lumba
  "0e485fb3-61af-40f9-9f72-e61b69e4a5b6": {
    themes: {
      "overcoming-setbacks": "suffering a grade three side strain before camp",
      "discipline-and-preparation": "the patience required to stay ready through the highs and lows of professional cricket",
      "leadership-and-resilience": "This interview about resilience, opportunity, mindset",
    },
    career: [
      "Early years in Punjab cricket",
      "Selected by Mumbai Indians in the IPL auction",
      "Part of MI New York",
      "Joined the Seattle Orcas for the 2026 Major League Cricket season",
    ],
    affiliations: ["punjab", "mumbai-indians", "mi-new-york"],
  },
  // Coach Nitish Salekar
  "f2489260-c573-4466-b498-21a53e9cbdd5": {
    themes: {
      "career-transitions": "what inspired his transition into coaching",
      "behind-the-game": "what it takes to build belief, confidence, and long-term development in emerging cricket countries",
      "leadership-and-resilience": "his current role as Head Coach of Indonesia’s men’s and women’s programs",
    },
    career: [
      "Early playing days with Maharashtra and Thailand cricket",
      "Gained experience with Thailand Women’s cricket",
      "Head coach of Indonesia’s men’s and women’s programs at the time of the interview",
    ],
    affiliations: ["maharashtra"],
  },
  // Los Angeles Lashings
  "b20f8bc1-5868-4a6d-896c-a7d0ea6e69cb": {
    themes: {
      "behind-the-game": "how organizations like the Lashings are helping build a professional cricket ecosystem in Los Angeles",
    },
  },
  // Sujith Gowda
  "ba5b5e55-bb38-42e6-9088-4ebc7a61db32": {
    themes: {
      "overcoming-setbacks": "being left undrafted the following season, and going through a difficult batting slump that tested him mentally",
      "leadership-and-resilience": "This is an interview about records, resilience, pressure, self-belief",
      "chasing-a-dream": "what it would mean to finally walk out and play in Major League Cricket",
    },
    career: [
      "Played for Karnataka at Under-23 level",
      "Scored over 1,000 runs in his first 30 Minor League Cricket games",
      "Earned a spot with Washington Freedom in the inaugural Major League Cricket season",
      "Became Minor League Cricket’s all-time leading run-scorer",
    ],
    affiliations: ["karnataka"],
  },
  // Sujit Nayak
  "8c13497c-1c15-4f43-8a89-a74b774a858b": {
    themes: {
      "career-transitions": "how a vacation trip to the USA turned into a new chapter in Seattle",
      "discipline-and-preparation": "the grind of club and corporate cricket",
    },
    career: [
      "Came through club and corporate cricket in Mumbai",
      "Part of the Mumbai Ranji setup",
      "Part of the IPL circuit with Mumbai Indians and Delhi Daredevils",
      "Continued his career in Seattle",
    ],
    affiliations: ["mumbai", "mumbai-indians"],
  },
  // Ujjwal Vinnakota
  "392795aa-8b99-4b04-b7c1-4989757b28d3": {
    themes: {
      "life-beyond-sport": "what it’s really like balancing competitive cricket with a professional career",
    },
    career: [
      "Grew up around Indian cricket culture",
      "Competes in the US system as an all-rounder, including Minor League Cricket",
    ],
  },
  // Shadley van Schalkwyk
  "dfad0a50-1241-4800-a32f-f55cd62bd63b": {
    themes: {
      "overcoming-setbacks": "After going wicketless in 2024, Shadley came back in 2026 and took 13 wickets in just four group-stage matches",
      "discipline-and-preparation": "how he approached pressure, and what it takes to perform at the highest level",
    },
    career: [
      "Went wicketless at the 2024 T20 World Cup",
      "Took 13 wickets in four group-stage matches at the 2026 T20 World Cup",
      "Plays Major League Cricket with the LA Knight Riders",
    ],
    affiliations: ["usa-men", "la-knight-riders"],
  },
  // Shashwat Kohli
  "73d081b9-1119-4396-b724-56c6158d8ee7": {
    themes: {
      "career-transitions": "the transition to cricket in the US",
    },
    career: [
      "Played in the Ranji Trophy, Vijay Hazare Trophy and Syed Mushtaq Ali Trophy",
      "Competes in Minor League Cricket",
    ],
  },
  // Marty Kain
  "0d6e6454-adc0-4e63-b9b2-fffdec597008": {
    themes: {
      "career-transitions": "From playing professional cricket to now working closely with player development in the United States",
      "behind-the-game": "We also dive into the role of coaching",
      "emerging-talent": "how young players can approach their development in an evolving cricket landscape",
      "discipline-and-preparation": "the importance of mindset",
    },
    career: [
      "Played professional cricket",
      "Works closely with player development in the United States",
    ],
  },
  // Karthik Gattepalli
  "fba7edd1-1eb3-47d0-b215-9802f9e20975": {
    themes: {
      "emerging-talent": "what it takes for young players to break through",
      "life-beyond-sport": "balancing a career outside the game",
      "discipline-and-preparation": "the grind, growth, and mindset required to push to the next level",
    },
    career: [
      "Played for the USA at Under-19 level",
      "Established himself in Minor League Cricket",
      "Selected by the Los Angeles Knight Riders in the Major League Cricket domestic draft",
    ],
    affiliations: ["usa-u19", "la-knight-riders"],
  },
  // Saanchi Khanna
  "77f4abd7-40f0-4139-b537-bc0157256dbe": {
    themes: {
      "chasing-a-dream": "has built her own platform and turned it into opportunities across major leagues",
      "behind-the-game": "honest insights into what it really takes to break into presenting",
    },
    career: [
      "Started the cricket platform Cricversee",
      "Moved into cricket media and presenting across major leagues",
    ],
  },
  // Crown Cricket Academy
  "9db8c56f-31a0-494a-a6e8-2e36ef42e509": {
    themes: {
      "emerging-talent": "What does it actually take to develop the next generation of cricketers?",
      "behind-the-game": "explore their journey, coaching philosophy, and approach to player development",
      "discipline-and-preparation": "From training structures and match preparation to mindset and handling pressure",
    },
  },
  // Coach Vincent
  "9022510d-9a5f-42ca-b678-09277ca872b7": {
    themes: {
      "career-transitions": "We discuss his journey from India to the United States",
      "emerging-talent": "what it takes to develop young cricketers in a growing system like USA cricket",
      "behind-the-game": "insights from coaching at the U19 World Cup",
    },
    career: [
      "Played Ranji cricket for Andhra",
      "Qualified as a BCCI Level 2 coach",
      "Working across the USA Under-19 and senior teams at the time of the interview",
    ],
    affiliations: ["usa-u19", "usa-cricket-staff"],
  },
  // Navin
  "20bdc1ec-8a7a-4928-8caa-1fa37cc5f862": {
    themes: {
      "behind-the-game": "what goes into creating match analysis that actually connects with viewers",
    },
  },
  // Jayesh
  "550a986b-b42f-4ea9-9f7c-8c0d99718ec0": {
    themes: {
      "behind-the-game": "touching on storytelling in cricket content, how audiences engage with the game",
    },
  },
  // Mehul Chaturvedi
  "4e981238-fc14-4c67-8833-fd4f13ffad33": {
    themes: {
      "career-transitions": "his transition into sports media, the risks of choosing a non-conventional path",
      "chasing-a-dream": "how someone can break into the space—even without coming from a cricketing background",
    },
    career: [
      "Worked as an engineer",
      "Built a path in sports media by turning matches into narratives",
    ],
  },
  // RJ Nivi
  "2b02cd8a-f6c9-4309-ac30-11ee68e965df": {
    themes: {
      "chasing-a-dream": "carving your identity in sports",
      "behind-the-game": "the realities of working on-air",
      "breaking-barriers": "her thoughts on women in sports, the challenges and opportunities in the space",
    },
    career: [
      "Radio jockey at Radio City Rajasthan",
      "Building a space at the intersection of media and sports",
    ],
  },
  // Rayaan Taj
  "29ea79db-8239-4e2c-b448-2b9503e98a29": {
    themes: {
      "emerging-talent": "USA U19 cricketer Rayaan Taj joins Yorkerpod to talk about his cricket journey",
      "discipline-and-preparation": "what it takes to stay ready at the highest level",
    },
    career: [
      "Represented the USA at Under-19 level",
      "Took a three-wicket spell in the Scotland match",
    ],
    affiliations: ["usa-u19"],
  },
  // Cricbhooka
  "3ad25211-aa82-4240-a182-086886f98edf": {
    themes: {
      "career-transitions": "his journey from playing state-level cricket to building a content platform",
      "breaking-barriers": "why these stories deserve more visibility in today’s cricket media landscape",
    },
    career: [
      "Played state-level cricket",
      "Built the Cricbhooka platform",
      "Created the Ground Zero series on grassroots stories",
    ],
  },
  // Nitish Sudini
  "4116f4b7-07ea-4efe-91d5-731237bd87c2": {
    themes: {
      "emerging-talent": "some of the most promising young players in the game",
      "leadership-and-resilience": "his approach under pressure, how he built partnerships, and the mindset required to navigate a difficult match situation",
    },
    career: [
      "Scored an unbeaten 117 at the Under-19 World Cup after his team was 40/5",
    ],
  },
  // Adnit Jhamb
  "10a8659e-715d-410f-b5eb-356db655fef3": {
    themes: {
      "emerging-talent": "what it was like representing the USA U19 team",
      "discipline-and-preparation": "the mindset required to perform at the U19 level",
    },
    career: [
      "Represented the USA at Under-19 level",
      "Scored 68 not out and an unbeaten 116 in the tournament",
    ],
    affiliations: ["usa-u19"],
  },
  // Ritvik Appidi
  "44bc03cd-bc97-4060-8923-650660eee21f": {
    themes: {
      "emerging-talent": "his journey as a developing bowler and part of the next generation of American cricket",
      "discipline-and-preparation": "what he focuses on when building a bowling spell",
    },
    affiliations: ["usa-u19"],
  },
  // Utkarsh Srivastava
  "26b13cff-60d3-4181-9c73-f24a133e0e91": {
    themes: {
      "leadership-and-resilience": "we discuss leadership at 18",
      "emerging-talent": "the next generation of USA cricket",
    },
    career: [
      "Captained the USA at the Under-19 World Cup",
    ],
    affiliations: ["usa-u19"],
  },
  // Koushik
  "32cd89c7-bd75-4cf7-a38e-8715cb77621f": {
    themes: {},
  },
  // Rahul
  "49053908-9b0d-4ab9-9949-132437000bb8": {
    themes: {},
  },
  // Diya Kakkar
  "11946d70-110b-4707-b233-50e92093e36e": {
    themes: {
      "chasing-a-dream": "how she found her voice, built confidence on camera, and learned to navigate cricket spaces as a presenter and creator",
    },
    career: [
      "Found her way into cricket media as a presenter and streamer",
    ],
  },
  // Disha Baradiya
  "5c5e337f-b17e-4e11-ab95-d21e000947c1": {
    themes: {},
  },
  // Ketan Kumari
  "7cf85c39-7736-43ff-aed5-a548d5b6d1a5": {
    themes: {
      "leadership-and-resilience": "We discuss leadership under pressure, captaincy narratives",
    },
  },
  // Arjun
  "e9b0bf64-3517-47d7-bf92-ae50c816d26a": {
    themes: {
      "behind-the-game": "where real progress is happening behind the scenes",
    },
  },
  // Dipak Nair
  "fcdb33f5-f152-4e8b-9579-0fd2bbe6cf87": {
    themes: {},
  },
};
