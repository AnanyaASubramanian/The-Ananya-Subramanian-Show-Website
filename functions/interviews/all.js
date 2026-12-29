// /interviews/all: every published interview, with search.
import { interviewsRoute, renderInterviewArchive } from '../_lib/interview-archive.js';

export const onRequestGet = interviewsRoute('/interviews/all', (episodes) => renderInterviewArchive(episodes, { episodes }));
export const onRequestHead = onRequestGet;
