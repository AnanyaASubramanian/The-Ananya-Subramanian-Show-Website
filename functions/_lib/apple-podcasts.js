// Finds an episode's own page on Apple Podcasts. Not a route.
// Published episodes are listed here by RSS GUID, so their pages never wait for Apple.
// Newer ones are matched by GUID through Apple's free lookup, which covers the latest 200 episodes.
import { APPLE_PODCASTS_URL } from '../../assets/site.js';
import { fetchCatalog, titleKey } from './platform-catalog.js';

const knownEpisodes = {
  '428a1cbc-75e5-4d0c-a7d9-3815d549a77e': 1000806083662, // Jaimin Pandya
  '064b6a90-39c2-417f-8573-a28e02dca386': 1000804616555, // Uzma Iftikhar
  'a521aaf4-0c0a-4771-9fb3-321c6f15b195': 1000804439315, // Rushil Ugarkar
  'ddad01f4-f1b9-4bd6-b64d-9d8cfa2a8e3f': 1000803821240, // Lloyd Jodah
  'aaaffc1d-6e21-4624-a3fa-23ecfeedc3b6': 1000803321862, // Kevin Christian
  '59ecc1cb-24af-4bb5-bcf0-f17e793b3f85': 1000802778165, // Nikhil
  'a4a66795-ab3c-4b9b-b048-4defb3a809d9': 1000799253670, // Geetika Kodali
  '3579abff-be66-4215-b329-0b13f5869453': 1000796046021, // Sindhu Sriharsha
  '1cfd7e88-1929-40f9-bdc1-173ff356024a': 1000794535306, // Sushant Modani
  '3f5ae8a8-433a-41cf-acef-a2656c3473ad': 1000793129032, // Bipul Sharma
  '0f5e5c46-cb9e-4a1b-a30c-9649c480c49d': 1000792113054, // Kristopher Ramsaran
  '53c91211-f824-4a71-8bdb-bf233641b3b8': 1000790432708, // Unni Krishnan
  '47b4a8c5-50f9-45c3-87a2-906436cd9bd4': 1000788376446, // Gaurav Dhiman
  '6534ea7c-fc5a-44b9-af1f-115d03561053': 1000787085434, // Nikhil
  'e68c2246-06dd-4c43-9d7c-c628bc04b3d3': 1000785625697, // Shaheed Keshvani
  '444f3600-aa39-462c-b823-fca32429315c': 1000785343682, // Shubham Ranjane
  '3cb2eaf8-bbd5-41d6-b247-232280b9232b': 1000783718931, // Mohor Chaudhuri
  'de3e6fd8-3a43-45f3-bdc0-0b0dca404485': 1000782837832, // Harmeet Singh
  'cffa2586-9bc8-434b-97cb-1e5b04d6f910': 1000778630027, // Nikhil
  'cb03858c-e1bc-4029-9306-80b42448b67b': 1000775577011, // Aditi Chudasama
  'c77e9cb0-a66c-4bd6-9866-4ce4a464ea7a': 1000773812616, // Wicket Wispers
  'f0a6220a-d8b4-4376-b23f-0c27f6712217': 1000772442654, // Prem Ahire
  '0e485fb3-61af-40f9-9f72-e61b69e4a5b6': 1000771492300, // Sharad Lumba
  'f2489260-c573-4466-b498-21a53e9cbdd5': 1000769562205, // Coach Nitish Salekar
  'b20f8bc1-5868-4a6d-896c-a7d0ea6e69cb': 1000769113440, // Los Angeles Lashings
  'ba5b5e55-bb38-42e6-9088-4ebc7a61db32': 1000768639026, // Sujith Gowda
  '8c13497c-1c15-4f43-8a89-a74b774a858b': 1000768298009, // Sujit Nayak
  '392795aa-8b99-4b04-b7c1-4989757b28d3': 1000767000774, // Ujjwal Vinnakota
  'dfad0a50-1241-4800-a32f-f55cd62bd63b': 1000765961240, // Shadley van Schalkwyk
  '73d081b9-1119-4396-b724-56c6158d8ee7': 1000764218607, // Shashwat Kohli
  '0d6e6454-adc0-4e63-b9b2-fffdec597008': 1000763692707, // Marty Kain
  'fba7edd1-1eb3-47d0-b215-9802f9e20975': 1000763503334, // Karthik Gattepalli
  '77f4abd7-40f0-4139-b537-bc0157256dbe': 1000762088873, // Saanchi Khanna
  '9db8c56f-31a0-494a-a6e8-2e36ef42e509': 1000761913954, // Crown Cricket Academy
  '9022510d-9a5f-42ca-b678-09277ca872b7': 1000760873834, // Coach Vincent
  '20bdc1ec-8a7a-4928-8caa-1fa37cc5f862': 1000759834191, // Navin
  '550a986b-b42f-4ea9-9f7c-8c0d99718ec0': 1000759396339, // Jayesh
  '4e981238-fc14-4c67-8833-fd4f13ffad33': 1000758554035, // Mehul Chaturvedi
  '2b02cd8a-f6c9-4309-ac30-11ee68e965df': 1000758115509, // RJ Nivi
  '29ea79db-8239-4e2c-b448-2b9503e98a29': 1000757961115, // Rayaan Taj
  '3ad25211-aa82-4240-a182-086886f98edf': 1000756786862, // Cricbhooka
  '4116f4b7-07ea-4efe-91d5-731237bd87c2': 1000756523362, // Nitish Sudini
  '10a8659e-715d-410f-b5eb-356db655fef3': 1000755198110, // Adnit Jhamb
  '44bc03cd-bc97-4060-8923-650660eee21f': 1000753829601, // Ritvik Appidi
  '26b13cff-60d3-4181-9c73-f24a133e0e91': 1000750834384, // Utkarsh Srivastava
  '32cd89c7-bd75-4cf7-a38e-8715cb77621f': 1000749688983, // Koushik
  '49053908-9b0d-4ab9-9949-132437000bb8': 1000749495025, // Rahul
  '11946d70-110b-4707-b233-50e92093e36e': 1000747605394, // Diya Kakkar
  '5c5e337f-b17e-4e11-ab95-d21e000947c1': 1000747514506, // Disha Baradiya
  '7cf85c39-7736-43ff-aed5-a548d5b6d1a5': 1000746748543, // Ketan Kumari
  'e9b0bf64-3517-47d7-bf92-ae50c816d26a': 1000746284939, // Arjun
  'fcdb33f5-f152-4e8b-9579-0fd2bbe6cf87': 1000745820156, // Dipak Nair
};

function publicEpisodeId(html, episode, show) {
  const schema = html.match(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])(?=[^>]*\bid=(?:["']schema:show["']|schema:show(?=\s|>)))[^>]*>([\s\S]*?)<\/script>/i);
  const title = titleKey(episode.title);
  if (!schema || !title || !episode.date) return null;
  const matches = JSON.parse(schema[1]).workExample?.filter((item) =>
    titleKey(item.name) === title && Math.abs(Date.parse(item.datePublished) - episode.date.getTime()) < 2 * 864e5);
  if (matches?.length !== 1 || !URL.canParse(matches[0].url)) return null;
  const url = new URL(matches[0].url);
  if (url.origin !== 'https://podcasts.apple.com' || !url.pathname.endsWith(`/id${show}`)) return null;
  return Number(url.searchParams.get('i')) || null;
}

export async function appleEpisodeUrl(episode) {
  const show = APPLE_PODCASTS_URL.match(/\/id(\d+)/)?.[1];
  if (!show) return '';
  let id = knownEpisodes[episode.guid];
  if (!id) {
    id = await fetchCatalog(`https://itunes.apple.com/lookup?id=${show}&entity=podcastEpisode&limit=200&country=us`,
      async (res) => (await res.json()).results?.find((item) => episode.sourceGuid && item.episodeGuid === episode.sourceGuid)?.trackId,
      'application/json');
    if (!Number.isSafeInteger(id)) {
      id = await fetchCatalog(APPLE_PODCASTS_URL, async (res) => publicEpisodeId(await res.text(), episode, show), 'text/html');
    }
  }
  return Number.isSafeInteger(id) && id > 0 ? `${APPLE_PODCASTS_URL}?i=${id}` : '';
}
