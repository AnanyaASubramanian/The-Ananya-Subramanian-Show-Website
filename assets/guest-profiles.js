// Profession and collection assignments verified against the published interview notes.
// RSS GUIDs keep this metadata independent of episode numbering and URLs.
// This is the one place to set or correct a guest's professions: an entry here overrides
// the show notes' "Guest roles:" line and roles carried over from an earlier interview.
// Use `roles: []` to keep a guest out of every profession page.
//
// Each guest has one full record. Their later interviews inherit it automatically when the
// title gives the same full name or one of the record's `aliases` (other names, spellings,
// platforms or social media handles). A one-word name such as "Rahul" could be anyone, so
// it also needs an alias in the title or show notes. To link an interview by hand, use
// `sameAs: "<RSS GUID of the guest's record>"`. Aliases are also searchable.
export const guestProfessions = [
  "Athlete",
  "Coach",
  "Mentor",
  "Presenter",
  "Broadcaster",
  "Commentator",
  "Content Creator",
  "Podcaster",
  "Journalist",
  "Analyst",
  "Founder",
  "Entrepreneur",
  "Sports Administrator",
  "Sports Executive",
  "Team Owner",
  "Sports Physiotherapist",
  "Sports Psychologist",
  "Umpire",
  "Referee",
  "Athlete Agent",
  "Athlete Manager",
  "Talent Scout",
  "Sports Photographer",
  "Team Operations Professional",
  "Strength & Conditioning Specialist",
  "Equipment Specialist",
  "Sports Industry Specialist"
];

// The interview whose cover represents each profession on /interviews. Without one, the newest is used.
export const categoryCovers = {
  athletes: 'a521aaf4-0c0a-4771-9fb3-321c6f15b195', // Rushil Ugarkar
  coaches: '0f5e5c46-cb9e-4a1b-a30c-9649c480c49d', // Kristopher Ramsaran
  presenters: '3cb2eaf8-bbd5-41d6-b247-232280b9232b', // Mohor Chaudhuri
  creators: 'cd1129aa-25e3-41b5-8a8c-ccdae1e3e789', // Disha Baradiya
  'journalists-analysts': '53c91211-f824-4a71-8bdb-bf233641b3b8', // Unni Krishnan
  founders: 'ddad01f4-f1b9-4bd6-b64d-9d8cfa2a8e3f', // Lloyd Jodah
  leadership: '3579abff-be66-4215-b329-0b13f5869453', // Sindhu Sriharsha
  'sports-industry-professionals': '428a1cbc-75e5-4d0c-a7d9-3815d549a77e', // Jaimin Pandya
};

export const guestProfiles = {
  // Jaimin Pandya
  "428a1cbc-75e5-4d0c-a7d9-3815d549a77e": {
    roles: ["Sports Physiotherapist"],
  },
  // Uzma Iftikhar
  "064b6a90-39c2-417f-8573-a28e02dca386": {
    roles: ["Athlete", "Founder"],
    role: "USA cricketer and co-founder of Aspire Cricket",
    collectionTags: ["sports-leadership"],
  },
  // Rushil Ugarkar
  "a521aaf4-0c0a-4771-9fb3-321c6f15b195": {
    roles: ["Athlete"],
  },
  // Lloyd Jodah
  "ddad01f4-f1b9-4bd6-b64d-9d8cfa2a8e3f": {
    roles: ["Founder", "Sports Administrator"],
    collectionTags: ["sports-leadership"],
  },
  // Kevin Christian
  "aaaffc1d-6e21-4624-a3fa-23ecfeedc3b6": {
    roles: ["Athlete"],
    collectionTags: ["sports-leadership"],
  },
  // Nikhil
  "59ecc1cb-24af-4bb5-bcf0-f17e793b3f85": {
    roles: ["Content Creator"],
    role: "Cricket creator with Wicket Wispers",
    aliases: ["Wicket Wispers"],
  },
  // Geetika Kodali
  "a4a66795-ab3c-4b9b-b048-4defb3a809d9": {
    roles: ["Athlete"],
    collectionTags: ["sports-leadership"],
  },
  // Sindhu Sriharsha
  "3579abff-be66-4215-b329-0b13f5869453": {
    roles: ["Athlete"],
    collectionTags: ["sports-leadership"],
  },
  // Sushant Modani
  "1cfd7e88-1929-40f9-bdc1-173ff356024a": {
    roles: ["Athlete"],
  },
  // Bipul Sharma
  "3f5ae8a8-433a-41cf-acef-a2656c3473ad": {
    roles: ["Athlete", "Mentor"],
    role: "Cricketer, IPL champion and player mentor",
  },
  // Kristopher Ramsaran
  "0f5e5c46-cb9e-4a1b-a30c-9649c480c49d": {
    roles: ["Athlete", "Coach"],
    role: "Cricketer and player-development coach",
  },
  // Unni Krishnan
  "53c91211-f824-4a71-8bdb-bf233641b3b8": {
    roles: ["Coach", "Analyst", "Founder"],
    role: "Cricket coach, former IPL performance analyst and founder of Scoutflix",
  },
  // Gaurav Dhiman
  "47b4a8c5-50f9-45c3-87a2-906436cd9bd4": {
    roles: ["Athlete", "Coach", "Broadcaster", "Sports Executive"],
    role: "Cricketer, broadcaster, coach and academy technical director",
    collectionTags: ["sports-leadership"],
  },
  // Nikhil
  "6534ea7c-fc5a-44b9-af1f-115d03561053": {
    sameAs: "59ecc1cb-24af-4bb5-bcf0-f17e793b3f85",
  },
  // Shaheed Keshvani
  "e68c2246-06dd-4c43-9d7c-c628bc04b3d3": {
    roles: ["Athlete", "Coach", "Strength & Conditioning Specialist"],
    role: "High-performance coach, strength and conditioning specialist, and former Canada cricketer",
  },
  // Shubham Ranjane
  "444f3600-aa39-462c-b823-fca32429315c": {
    roles: ["Athlete"],
  },
  // Mohor Chaudhuri
  "3cb2eaf8-bbd5-41d6-b247-232280b9232b": {
    roles: ["Presenter", "Broadcaster"],
  },
  // Harmeet Singh
  "de3e6fd8-3a43-45f3-bdc0-0b0dca404485": {
    roles: ["Athlete"],
  },
  // Nikhil
  "cffa2586-9bc8-434b-97cb-1e5b04d6f910": {
    name: "Nikhil",
    sameAs: "59ecc1cb-24af-4bb5-bcf0-f17e793b3f85",
  },
  // Aditi Chudasama
  "cb03858c-e1bc-4029-9306-80b42448b67b": {
    roles: ["Athlete"],
    collectionTags: ["sports-leadership"],
  },
  // Wicket Wispers
  "c77e9cb0-a66c-4bd6-9866-4ce4a464ea7a": {
    name: "Wicket Wispers",
    sameAs: "59ecc1cb-24af-4bb5-bcf0-f17e793b3f85",
  },
  // Prem Ahire
  "f0a6220a-d8b4-4376-b23f-0c27f6712217": {
    roles: ["Athlete", "Coach", "Mentor"],
    role: "Former age-group cricketer, coach and mentor",
  },
  // Sharad Lumba
  "0e485fb3-61af-40f9-9f72-e61b69e4a5b6": {
    roles: ["Athlete"],
    role: "Cricketer",
  },
  // Coach Nitish Salekar
  "f2489260-c573-4466-b498-21a53e9cbdd5": {
    roles: ["Athlete", "Coach"],
    aliases: ["Nitish Salekar"],
    role: "Former cricketer and Indonesia head coach at the time of the interview",
    collectionTags: ["sports-leadership"],
  },
  // Los Angeles Lashings
  "b20f8bc1-5868-4a6d-896c-a7d0ea6e69cb": {
    name: "Los Angeles Lashings",
    roles: ["Team Owner"],
    role: "Owner, Los Angeles Lashings",
    aliases: ["LA Lashings"],
  },
  // Sujith Gowda
  "ba5b5e55-bb38-42e6-9088-4ebc7a61db32": {
    roles: ["Athlete"],
    role: "Minor League Cricket batter",
  },
  // Sujit Nayak
  "8c13497c-1c15-4f43-8a89-a74b774a858b": {
    roles: ["Athlete"],
    role: "Cricketer",
  },
  // Ujjwal Vinnakota
  "392795aa-8b99-4b04-b7c1-4989757b28d3": {
    roles: ["Athlete"],
    role: "Cricket all-rounder",
  },
  // Shadley van Schalkwyk
  "dfad0a50-1241-4800-a32f-f55cd62bd63b": {
    roles: ["Athlete"],
    role: "USA international cricketer",
  },
  // Shashwat Kohli
  "73d081b9-1119-4396-b724-56c6158d8ee7": {
    roles: ["Athlete"],
    role: "Cricket all-rounder",
  },
  // Marty Kain
  "0d6e6454-adc0-4e63-b9b2-fffdec597008": {
    roles: ["Athlete"],
    role: "Former professional cricketer working in player development",
  },
  // Karthik Gattepalli
  "fba7edd1-1eb3-47d0-b215-9802f9e20975": {
    roles: ["Athlete"],
    role: "Former USA Under-19 cricketer",
  },
  // Saanchi Khanna
  "77f4abd7-40f0-4139-b537-bc0157256dbe": {
    roles: ["Presenter", "Content Creator", "Founder"],
    aliases: ["saanchikhanna18"],
    role: "Cricket presenter, creator and founder of Cricversee",
  },
  // Crown Cricket Academy
  "9db8c56f-31a0-494a-a6e8-2e36ef42e509": {
    name: "Crown Cricket Academy",
    roles: ["Founder", "Coach"],
    role: "Founder and coach, Crown Cricket Academy",
  },
  // Coach Vincent
  "9022510d-9a5f-42ca-b678-09277ca872b7": {
    roles: ["Athlete", "Coach"],
    role: "Former Ranji player and cricket coach",
  },
  // Navin
  "20bdc1ec-8a7a-4928-8caa-1fa37cc5f862": {
    roles: ["Content Creator", "Analyst"],
    aliases: ["insidethestumps1"],
    role: "Cricket creator and match analyst",
  },
  // Jayesh
  "550a986b-b42f-4ea9-9f7c-8c0d99718ec0": {
    roles: ["Content Creator"],
    aliases: ["jayonreel"],
    role: "Cricket creator with jayonreel",
  },
  // Mehul Chaturvedi
  "4e981238-fc14-4c67-8833-fd4f13ffad33": {
    roles: ["Content Creator"],
    aliases: ["bowledovercricket_"],
    role: "Cricket storyteller and creator",
  },
  // RJ Nivi
  "2b02cd8a-f6c9-4309-ac30-11ee68e965df": {
    roles: ["Presenter", "Broadcaster"],
    aliases: ["rjnivii"],
    role: "Radio presenter at Radio City Rajasthan",
  },
  // Rayaan Taj
  "29ea79db-8239-4e2c-b448-2b9503e98a29": {
    roles: ["Athlete"],
    role: "USA Under-19 cricketer",
  },
  // Cricbhooka
  "3ad25211-aa82-4240-a182-086886f98edf": {
    name: "Cricbhooka",
    roles: ["Athlete", "Content Creator", "Analyst", "Founder"],
    role: "Former state cricketer and creator of Cricbhooka",
  },
  // Nitish Sudini
  "4116f4b7-07ea-4efe-91d5-731237bd87c2": {
    roles: ["Athlete"],
    role: "Under-19 cricketer",
  },
  // Adnit Jhamb
  "10a8659e-715d-410f-b5eb-356db655fef3": {
    roles: ["Athlete"],
    role: "USA Under-19 cricket all-rounder",
  },
  // Ritvik Appidi
  "44bc03cd-bc97-4060-8923-650660eee21f": {
    roles: ["Athlete"],
  },
  // Utkarsh Srivastava
  "26b13cff-60d3-4181-9c73-f24a133e0e91": {
    roles: ["Athlete"],
    role: "USA Under-19 cricket captain at the time of the interview",
    collectionTags: ["sports-leadership"],
  },
  // Diya Kakkar
  "11946d70-110b-4707-b233-50e92093e36e": {
    roles: ["Presenter", "Content Creator"],
    aliases: ["12thmancornerbydiya"],
    role: "Cricket presenter and streamer",
  },
  // Arjun
  "e9b0bf64-3517-47d7-bf92-ae50c816d26a": {
    roles: ["Content Creator"],
    aliases: ["americancricketshow"],
    role: "Cricket creator with the American Cricket Show",
  },
  // Confirmed by Ananya on December 3, 2026
  // Koushik
  "32cd89c7-bd75-4cf7-a38e-8715cb77621f": {
    roles: ["Content Creator"],
    aliases: ["koushiktalkssports"],
  },
  // Rahul
  "49053908-9b0d-4ab9-9949-132437000bb8": {
    roles: ["Content Creator"],
    aliases: ["cricketwithrahul"],
  },
  // Disha Baradiya
  "5c5e337f-b17e-4e11-ab95-d21e000947c1": {
    roles: ["Content Creator"],
    aliases: ["Dishaa Baradiya", "Dishaa", "Wing It With Dishaa", "winging_it_daily"],
  },
  // Ketan Kumari
  "7cf85c39-7736-43ff-aed5-a548d5b6d1a5": {
    roles: ["Content Creator"],
    aliases: ["ketankuwari"],
  },
  // Dipak Nair
  "fcdb33f5-f152-4e8b-9579-0fd2bbe6cf87": {
    roles: ["Content Creator"],
    aliases: ["crickshots_dipak"],
  },
};
