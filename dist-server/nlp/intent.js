import { normalizeText } from './classifier.js';
const YES_TERMS = [
    'yes',
    'yeah',
    'yep',
    'correct',
    'right',
    'ok',
    'okay',
    'confirm',
    'sure',
    'avunu',
    'aunu',
    'sare',
    'sari',
    'అవును',
    'ఔను',
    'సరే',
    'haan',
    'han',
    'ha',
    'sahi',
    'theek',
    'thik',
    'हाँ',
    'हां',
    'सही',
    'ठीक',
];
const NO_TERMS = [
    'no',
    'nope',
    'wrong',
    'incorrect',
    'cancel',
    'kaadu',
    'kadu',
    'thappu',
    'కాదు',
    'తప్పు',
    'వద్దు',
    'nahi',
    'nahin',
    'na',
    'galat',
    'नहीं',
    'नही',
    'गलत',
];
const STATUS_TERMS = [
    'status',
    'track',
    'check',
    'emindi',
    'emaindi',
    'sthiti',
    'ఏమైంది',
    'స్థితి',
    'ట్రాక్',
    'स्थिति',
    'kya hua',
    'स्टेटस',
];
const REPEAT_TERMS = [
    'repeat',
    'again',
    'pardon',
    'malli',
    'మళ్ళీ',
    'మళ్లీ',
    'phir se',
    'dobara',
    'फिर से',
    'दोबारा',
];
const RESTART_TERMS = [
    'restart',
    'start over',
    'reset',
    'new complaint',
    'మొదటి నుండి',
    'नए सिरे',
];
const PROBLEM_TERMS = [
    'problem',
    'issue',
    'complaint',
    'samasya',
    'సమస్య',
    'ఫిర్యాదు',
    'समस्या',
    'शिकायत',
];
const PLACE_TERMS = [
    'place',
    'location',
    'address',
    'village',
    'area',
    'sthalam',
    'స్థలం',
    'ప్రాంతం',
    'जगह',
    'स्थान',
    'पता',
];
function containsAny(norm, tokens, terms) {
    for (const t of terms) {
        const nt = normalizeText(t);
        if (!nt)
            continue;
        const hasNonAscii = Array.from(nt).some((ch) => ch.charCodeAt(0) > 127);
        if (nt.includes(' ')) {
            if (norm.includes(nt))
                return true;
        }
        else if (tokens.includes(nt) || (hasNonAscii && norm.includes(nt))) {
            return true;
        }
    }
    return false;
}
export function detectIntent(input) {
    const norm = normalizeText(input);
    if (!norm)
        return 'unknown';
    const tokens = norm.split(' ').filter(Boolean);
    if (containsAny(norm, tokens, RESTART_TERMS))
        return 'restart';
    if (containsAny(norm, tokens, REPEAT_TERMS))
        return 'repeat';
    if (containsAny(norm, tokens, STATUS_TERMS))
        return 'status';
    if (containsAny(norm, tokens, PROBLEM_TERMS))
        return 'problem';
    if (containsAny(norm, tokens, PLACE_TERMS))
        return 'place';
    if (containsAny(norm, tokens, YES_TERMS))
        return 'yes';
    if (containsAny(norm, tokens, NO_TERMS))
        return 'no';
    return 'unknown';
}
