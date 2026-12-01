import { normalizeText } from './classifier.js';
import type { Category } from './lexicon.js';

export interface SeverityResult {
  score: number; // 1 to 5
  level: 'Low' | 'Medium' | 'High' | 'Critical';
  reasons: string[];
}

const URGENCY_TERMS: Array<{ term: string; reason: string; boost: number }> = [
  { term: 'accident', reason: 'Accident hazard reported', boost: 2 },
  { term: 'danger', reason: 'Safety danger mentioned', boost: 2 },
  { term: 'emergency', reason: 'Emergency flagged', boost: 2 },
  { term: 'fire', reason: 'Fire risk mentioned', boost: 2 },
  { term: 'sparking', reason: 'Electrical sparking hazard', boost: 2 },
  { term: 'live wire', reason: 'Live wire hazard', boost: 2 },
  { term: 'shock', reason: 'Electrocution risk', boost: 2 },
  { term: 'children', reason: 'Affects children', boost: 1 },
  { term: 'school', reason: 'Near school', boost: 1 },
  { term: 'hospital', reason: 'Near hospital', boost: 1 },
  { term: 'pregnant', reason: 'Affects vulnerable patients', boost: 1 },
  { term: 'elderly', reason: 'Affects elderly residents', boost: 1 },
  { term: 'no water', reason: 'Complete water outage', boost: 2 },
  { term: 'ప్రమాదం', reason: 'Accident / hazard mentioned', boost: 2 },
  { term: 'అపాయం', reason: 'Danger mentioned', boost: 2 },
  { term: 'పిల్లలు', reason: 'Affects children', boost: 1 },
  { term: 'మంటలు', reason: 'Fire risk mentioned', boost: 2 },
  { term: 'నీళ్లు లేవు', reason: 'No water supply', boost: 2 },
  { term: 'खतरा', reason: 'Danger mentioned', boost: 2 },
  { term: 'दुर्घटना', reason: 'Accident hazard mentioned', boost: 2 },
  { term: 'बच्चे', reason: 'Affects children', boost: 1 },
  { term: 'आग', reason: 'Fire risk mentioned', boost: 2 },
  { term: 'पानी नहीं', reason: 'No water supply', boost: 2 },
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  మూడు: 3,
  నాలుగు: 4,
  ఐదు: 5,
  వారంగా: 7,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  हफ्ते: 7,
};

function extractDurationDays(norm: string): number | null {
  // Numeric English: "3 days", "2 weeks", "1 month"
  const numDay = norm.match(/(\d+)\s*(day|days|రోజులు|రోజు|दिन|दिनों)/);
  if (numDay) return Number(numDay[1]);

  const numWeek = norm.match(/(\d+)\s*(week|weeks|వారం|వారాలు|हफ्ते|सप्ताह)/);
  if (numWeek) return Number(numWeek[1]) * 7;

  const numMonth = norm.match(/(\d+)\s*(month|months|నెల|నెలలు|महीने|महीना)/);
  if (numMonth) return Number(numMonth[1]) * 30;

  if (/\b(a week|one week|week|వారంగా|एक हफ्ते)\b/.test(norm) || norm.includes('వారంగా')) {
    return 7;
  }

  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    if (
      norm.includes(`${word} days`) ||
      norm.includes(`${word} రోజులు`) ||
      norm.includes(`${word} दिन`)
    ) {
      return val;
    }
  }
  return null;
}

/**
 * Computes rule-based, explainable severity score (1..5) and reasons.
 */
export function computeSeverity(
  text: string,
  category: Category,
  reportCount = 1,
): SeverityResult {
  const norm = normalizeText(text);
  let rawScore = 1;
  const reasons: string[] = [];

  // 1. Urgency keywords
  let urgencyBoost = 0;
  for (const item of URGENCY_TERMS) {
    if (norm.includes(normalizeText(item.term))) {
      urgencyBoost = Math.max(urgencyBoost, item.boost);
      if (!reasons.includes(item.reason)) {
        reasons.push(item.reason);
      }
    }
  }
  rawScore += urgencyBoost;

  // 2. Duration regex
  const days = extractDurationDays(norm);
  if (days !== null && days >= 1) {
    const durationBoost = days >= 5 ? 2 : 1;
    rawScore += durationBoost;
    reasons.push(`${days} day${days === 1 ? '' : 's'} pending`);
  }

  // 3. Safety-critical categories
  if (category === 'electricity' || category === 'drainage') {
    rawScore += 1;
    reasons.push(
      category === 'electricity'
        ? 'Public electrical safety category'
        : 'Public health / open drain category',
    );
  }

  // 4. Duplicate / neighbour reports
  if (reportCount >= 2) {
    const dupBoost = reportCount >= 6 ? 2 : reportCount >= 3 ? 1 : 0;
    rawScore += dupBoost;
    reasons.push(`${reportCount} citizens reported this`);
  }

  if (reasons.length === 0) {
    reasons.push('Standard civic service request');
  }

  const score = Math.max(1, Math.min(5, rawScore));
  const level: SeverityResult['level'] =
    score >= 5 ? 'Critical' : score === 4 ? 'High' : score === 3 ? 'Medium' : 'Low';

  return { score, level, reasons };
}
