import { htmlToText } from '../../assets/episodes.js';

export const titleKey = (title) => htmlToText(title).normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export async function fetchCatalog(url, read, accept) {
  try {
    const response = await fetch(url, {
      headers: { Accept: accept, 'Accept-Language': 'en-US' },
      signal: AbortSignal.timeout(3500),
      cf: { cacheTtlByStatus: { '200-299': 300, '300-599': 0 }, cacheEverything: true },
    });
    if (response.ok) return await read(response);
  } catch {
    // A platform outage should never prevent rendering the interview.
  }
  return null;
}

// Persist confirmed matches in the existing site D1 binding so links survive
// platform outages and episodes ageing out of the public catalogs.
export async function episodePlatforms(db, guid, findApple, findYouTube) {
  let cached;
  let databaseReady = false;
  if (db && guid) {
    try {
      cached = await db.prepare('SELECT apple, youtube FROM interview_platform_links WHERE guid = ?').bind(guid).first();
      databaseReady = true;
    } catch {
      // The first verified match can initialize the table.
    }
  }
  const [apple, youtube] = await Promise.all([findApple(cached?.apple), findYouTube(cached?.youtube)]);
  if (db && guid && ((apple && apple !== cached?.apple) || (youtube && youtube !== cached?.youtube))) {
    try {
      if (!databaseReady) await db.prepare(`CREATE TABLE IF NOT EXISTS interview_platform_links (
        guid TEXT PRIMARY KEY, apple TEXT, youtube TEXT
      )`).run();
      await db.prepare(`INSERT INTO interview_platform_links (guid, apple, youtube) VALUES (?, ?, ?)
        ON CONFLICT (guid) DO UPDATE SET
          apple = COALESCE(excluded.apple, interview_platform_links.apple),
          youtube = COALESCE(excluded.youtube, interview_platform_links.youtube)`)
        .bind(guid, apple || null, youtube || null).run();
    } catch {
      // Use the verified links even if storage is temporarily unavailable.
    }
  }
  return { apple, youtube };
}
