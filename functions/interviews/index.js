// /interviews: the collections by profession. The searchable archive is all.js.
import { interviewsRoute, renderInterviewCollections } from '../_lib/interview-archive.js';

export const onRequestGet = interviewsRoute('/interviews', renderInterviewCollections);
export const onRequestHead = onRequestGet;
