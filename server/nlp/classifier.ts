import {
  CATEGORY_LEXICON,
  DEPARTMENT_BY_CATEGORY,
  type Category,
  type LanguageCode,
} from './lexicon.js';

export interface ClassificationResult {
  category: Category;
  confidence: number;
  matchedTerms: string[];
  languageGuess: LanguageCode;
  department: string;
}

const TELUGU_DIGITS: Record<string, string> = {
  '౦': '0',
  '౧': '1',
  '౨': '2',
  '౩': '3',
  '౪': '4',
  '౫': '5',
  '౬': '6',
  '౭': '7',
  '౮': '8',
  '౯': '9',
};

const HINDI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

/**
 * Normalises input text: NFC, maps Telugu/Hindi digits to ASCII, lowercases,
 * strips punctuation while keeping Unicode letters, combining marks, and digits.
 */
export function normalizeText(input: string): string {
  const nfc = (input || '').normalize('NFC');
  let mapped = '';
  for (const ch of nfc) {
    if (TELUGU_DIGITS[ch] !== undefined) {
      mapped += TELUGU_DIGITS[ch];
    } else if (HINDI_DIGITS[ch] !== undefined) {
      mapped += HINDI_DIGITS[ch];
    } else {
      mapped += ch;
    }
  }
  return mapped
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectLanguageScript(text: string): LanguageCode {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';

  const norm = normalizeText(text);
  const teCues = ['roddu', 'gunta', 'neellu', 'neeru', 'chetta', 'veedhi', 'karent', 'avunu', 'kaadu', 'badi', 'asupatri', 'domalu'];
  const hiCues = ['sadak', 'gaddha', 'paani', 'bijli', 'kachra', 'kooda', 'naali', 'batti', 'haan', 'nahi', 'aspatal'];

  if (teCues.some((cue) => norm.includes(cue))) return 'te';
  if (hiCues.some((cue) => norm.includes(cue))) return 'hi';
  return 'en';
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTerm(normText: string, tokens: string[], term: string, isPhrase?: boolean): boolean {
  const normTerm = normalizeText(term);
  if (!normTerm) return false;

  if (isPhrase || normTerm.includes(' ')) {
    return normText.includes(normTerm);
  }

  // Exact token match or agglutinative substring match for non-ASCII or longer roots
  if (tokens.includes(normTerm)) return true;

  const hasNonAscii = Array.from(normTerm).some((ch) => ch.charCodeAt(0) > 127);
  if (hasNonAscii) {
    return normText.includes(normTerm);
  }

  // For ASCII single words: allow prefix/suffix agglutination for words >= 4 chars
  if (normTerm.length >= 4) {
    return tokens.some((tok) => tok === normTerm || tok.startsWith(normTerm) || normText.includes(normTerm));
  }

  // Short ASCII tokens (e.g. "bin", "tar", "nal", "tap") use word boundary
  const re = new RegExp(`(^|\\s)${escapeRegex(normTerm)}(\\s|$)`);
  return re.test(normText);
}

/**
 * Classifies a citizen complaint using weighted trilingual keywords and disambiguation rules.
 */
export function classifyComplaint(text: string, hintLang?: string): ClassificationResult {
  const norm = normalizeText(text);
  const languageGuess: LanguageCode =
    hintLang === 'te' || hintLang === 'hi' || hintLang === 'en'
      ? (/[\u0C00-\u0C7F]/.test(text) ? 'te' : /[\u0900-\u097F]/.test(text) ? 'hi' : hintLang)
      : detectLanguageScript(text);

  if (!norm) {
    return {
      category: 'other',
      confidence: 0,
      matchedTerms: [],
      languageGuess,
      department: DEPARTMENT_BY_CATEGORY.other,
    };
  }

  const tokens = norm.split(' ').filter(Boolean);
  const scores: Record<Exclude<Category, 'other'>, number> = {
    roads: 0,
    water: 0,
    electricity: 0,
    streetlights: 0,
    sanitation: 0,
    drainage: 0,
    health: 0,
    education: 0,
  };
  const matchedByCat: Record<Exclude<Category, 'other'>, string[]> = {
    roads: [],
    water: [],
    electricity: [],
    streetlights: [],
    sanitation: [],
    drainage: [],
    health: [],
    education: [],
  };

  for (const cat of Object.keys(CATEGORY_LEXICON) as Array<Exclude<Category, 'other'>>) {
    for (const entry of CATEGORY_LEXICON[cat]) {
      if (matchesTerm(norm, tokens, entry.term, entry.phrase)) {
        scores[cat] += entry.weight;
        matchedByCat[cat].push(entry.term);
      }
    }
  }

  // Disambiguation rules from spec 5.1:
  // 1) "light" + "street/pole/road/lane/వీధి/గली" -> streetlights, otherwise "light/current/power" -> electricity
  const hasLightWord =
    /\b(light|lights|లైటు|లైట్లు|लाइट|बत्ती|batti)\b/.test(norm) ||
    norm.includes('లైటు') ||
    norm.includes('लाइट') ||
    norm.includes('बत्ती');
  const hasStreetContext =
    /\b(street|pole|lane|road|veedhi|vidhi|gali|khamba)\b/.test(norm) ||
    norm.includes('వీధి') ||
    norm.includes('స్తంభం') ||
    norm.includes('गली') ||
    norm.includes('खंभ') ||
    norm.includes('स्ट्रीट');

  if (hasLightWord && hasStreetContext) {
    scores.streetlights += 4;
  } else if (hasLightWord && scores.streetlights === 0) {
    scores.electricity += 2;
  }

  // 2) "water" + "drain/sewage/overflow/gutter/stagnant/dirty" -> drainage
  const hasWaterWord =
    /\b(water|neellu|neeru|paani|pani)\b/.test(norm) ||
    norm.includes('నీరు') ||
    norm.includes('నీళ్లు') ||
    norm.includes('पानी');
  const hasDrainContext =
    /\b(drain|drains|drainage|sewage|sewer|overflow|overflowing|gutter|stagnant|naali|naala|murugu|dirty)\b/.test(norm) ||
    norm.includes('మురుగు') ||
    norm.includes('కాలువ') ||
    norm.includes('డ్రైనేజీ') ||
    norm.includes('नाली') ||
    norm.includes('सीवर') ||
    norm.includes('गंदा');

  if (hasWaterWord && hasDrainContext) {
    scores.drainage += 5;
  }

  // 3) "toilet in school" / school infrastructure -> boost education over sanitation/roads
  if (
    (norm.includes('school') || norm.includes('బడి') || norm.includes('పాఠశాల') || norm.includes('स्कूल')) &&
    (norm.includes('toilet') || norm.includes('bench') || norm.includes('classroom') || norm.includes('teacher'))
  ) {
    scores.education += 4;
  }

  // Rank categories
  const ranked = (Object.entries(scores) as Array<[Exclude<Category, 'other'>, number]>).sort(
    (a, b) => b[1] - a[1],
  );

  const [topCategory, topScore] = ranked[0];
  const secondScore = ranked[1]?.[1] ?? 0;

  if (topScore <= 0) {
    return {
      category: 'other',
      confidence: 0.2,
      matchedTerms: [],
      languageGuess,
      department: DEPARTMENT_BY_CATEGORY.other,
    };
  }

  const confidence = Number((topScore / (topScore + secondScore + 1)).toFixed(2));
  const uniqueMatches = Array.from(new Set(matchedByCat[topCategory]));

  return {
    category: topCategory,
    confidence,
    matchedTerms: uniqueMatches,
    languageGuess,
    department: DEPARTMENT_BY_CATEGORY[topCategory],
  };
}
