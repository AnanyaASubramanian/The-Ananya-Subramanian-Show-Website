import { hasSportsIndustryCategory } from '../../assets/discovery.js';
import { getEpisodes } from '../_lib/feed.js';
import { messagePage } from '../_lib/page.js';
import { renderInterviewArchive } from '../_lib/interview-archive.js';

export async function onRequestGet({ env }) {
  let interviews;
  try {
    interviews = await getEpisodes(env);
  } catch {
    return messagePage({ status: 503, path: '/interviews', title: 'Interviews temporarily unavailable',
      heading: 'The interview archive will be back shortly', text: 'Please try again in a moment.' });
  }
  return renderInterviewArchive(interviews, { industryAvailable: hasSportsIndustryCategory(interviews) });
}

export const onRequestHead = onRequestGet;
