import { normalizeText } from './classifier.js';
import type { Category } from './lexicon.js';

export interface CandidateComplaint {
  id: string;
  category: Category | string;
  transcript: string;
  location: string;
  status: string;
  reportCount: number;
}

export interface DuplicateMatch {
  id: string;
  sim: number;
  reportCount: number;
  transcript: string;
  location: string;
}

function charTrigrams(input: string): Set<string> {
  const clean = normalizeText(input);
  const trigrams = new Set<string>();
  if (!clean) return trigrams;
  if (clean.length <= 3) {
    trigrams.add(clean);
    return trigrams;
  }
  for (let i = 0; i <= clean.length - 3; i++) {
    trigrams.add(clean.slice(i, i + 3));
  }
  return trigrams;
}

export function charTrigramJaccard(a: string, b: string): number {
  const setA = charTrigrams(a);
  const setB = charTrigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const gram of setA) {
    if (setB.has(gram)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const LOCATION_STOPWORDS = new Set([
  'near',
  'at',
  'in',
  'on',
  'beside',
  'behind',
  'opposite',
  'front',
  'of',
  'the',
  'and',
  'వద్ద',
  'దగ్గర',
  'के',
  'पास',
  'में',
  'पर',
]);

export function locationTokenOverlap(locA: string, locB: string): number {
  const normA = normalizeText(locA);
  const normB = normalizeText(locB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  // PIN code exact match gives strong signal
  const pinA = normA.match(/\b\d{6}\b/)?.[0];
  const pinB = normB.match(/\b\d{6}\b/)?.[0];
  if (pinA && pinB && pinA === pinB) return 0.9;

  const tokensA = new Set(normA.split(' ').filter((t) => t.length >= 2 && !LOCATION_STOPWORDS.has(t)));
  const tokensB = new Set(normB.split(' ').filter((t) => t.length >= 2 && !LOCATION_STOPWORDS.has(t)));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) {
      overlap++;
      continue;
    }
    // Relaxed substring match for landmark words (e.g., "benz" vs "benzcircle")
    for (const tokB of tokensB) {
      if (tok.length >= 4 && tokB.length >= 4 && (tok.includes(tokB) || tokB.includes(tok))) {
        overlap += 0.8;
        break;
      }
    }
  }

  const denom = Math.min(tokensA.size, tokensB.size);
  return Math.min(1, overlap / denom);
}

/**
 * Finds the best matching open complaint in the same category using
 * sim = 0.6 * charTrigramJaccard(transcript) + 0.4 * locationTokenOverlap(location).
 */
export function findDuplicateComplaint(
  transcript: string,
  location: string,
  category: string,
  candidates: CandidateComplaint[],
  threshold = 0.55,
): DuplicateMatch | null {
  let best: DuplicateMatch | null = null;

  for (const candidate of candidates) {
    if (candidate.status === 'Resolved') continue;
    if (candidate.category !== category) continue;

    const textSim = charTrigramJaccard(transcript, candidate.transcript);
    const locSim = locationTokenOverlap(location, candidate.location);

    // Require at least some location overlap if locations are provided, or very high text match
    const sim = Number((0.6 * textSim + 0.4 * locSim).toFixed(3));
    if (sim >= threshold && (!best || sim > best.sim)) {
      best = {
        id: candidate.id,
        sim,
        reportCount: candidate.reportCount,
        transcript: candidate.transcript,
        location: candidate.location,
      };
    }
  }

  return best;
}
