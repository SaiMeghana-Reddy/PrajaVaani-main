import type { LanguageCode } from '../utils/i18n';

export type ClientIntent =
  | 'yes'
  | 'no'
  | 'status'
  | 'repeat'
  | 'restart'
  | 'problem'
  | 'place'
  | 'unknown';

const YES_LIST = [
  'yes', 'yeah', 'yep', 'correct', 'right', 'ok', 'okay', 'confirm',
  'avunu', 'aunu', 'sare', 'అవును', 'ఔను', 'సరే',
  'haan', 'han', 'ha', 'sahi', 'theek', 'हाँ', 'हां', 'सही', 'ठीक',
];

const NO_LIST = [
  'no', 'nope', 'wrong', 'cancel',
  'kaadu', 'kadu', 'thappu', 'కాదు', 'తప్పు', 'వద్దు',
  'nahi', 'nahin', 'galat', 'नहीं', 'नही', 'गलत',
];

const PROBLEM_LIST = ['problem', 'issue', 'complaint', 'samasya', 'సమస్య', 'समस्या'];
const PLACE_LIST = ['place', 'location', 'address', 'area', 'village', 'స్థలం', 'జగह', 'जगह', 'स्थान'];
const STATUS_LIST = ['status', 'track', 'check', 'emindi', 'ఏమైంది', 'స్థితి', 'स्थिति', 'स्टेटस'];
const REPEAT_LIST = ['repeat', 'again', 'malli', 'మళ్ళీ', 'మళ్లీ', 'फिर से', 'दोबारा'];
const RESTART_LIST = ['restart', 'start over', 'reset'];

function normalizeClient(input: string): string {
  const digitMap: Record<string, string> = {
    '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4', '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9',
    '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  };
  let out = '';
  for (const ch of (input || '').normalize('NFC')) {
    out += digitMap[ch] ?? ch;
  }
  return out.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function detectClientIntent(input: string): ClientIntent {
  const norm = normalizeClient(input);
  if (!norm) return 'unknown';
  const tokens = norm.split(' ').filter(Boolean);
  const has = (list: string[]) =>
    list.some((t) => {
      const nt = normalizeClient(t);
      const hasNonAscii = Array.from(nt).some((ch) => ch.charCodeAt(0) > 127);
      return nt.includes(' ') ? norm.includes(nt) : tokens.includes(nt) || (hasNonAscii && norm.includes(nt));
    });

  if (has(RESTART_LIST)) return 'restart';
  if (has(REPEAT_LIST)) return 'repeat';
  if (has(STATUS_LIST)) return 'status';
  if (has(PROBLEM_LIST)) return 'problem';
  if (has(PLACE_LIST)) return 'place';
  if (has(YES_LIST)) return 'yes';
  if (has(NO_LIST)) return 'no';
  return 'unknown';
}

/**
 * Detects script-based language from Unicode block for language confirmation prompt.
 */
export function detectScriptLanguage(text: string): LanguageCode | null {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return null;
}
