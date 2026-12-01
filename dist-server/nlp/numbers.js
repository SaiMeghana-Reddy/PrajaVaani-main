import { normalizeText } from './classifier.js';
const SINGLE_WORDS = {
    // English
    zero: '0',
    oh: '0',
    o: '0',
    one: '1',
    two: '2',
    three: '3',
    four: '4',
    five: '5',
    six: '6',
    seven: '7',
    eight: '8',
    nine: '9',
    // Telugu
    సున్నా: '0',
    ఒకటి: '1',
    రెండు: '2',
    మూడు: '3',
    నాలుగు: '4',
    ఐదు: '5',
    ఆరు: '6',
    ఏడు: '7',
    ఎనిమిది: '8',
    తొమ్మిది: '9',
    sunna: '0',
    okati: '1',
    rendu: '2',
    moodu: '3',
    naalugu: '4',
    aidu: '5',
    aaru: '6',
    edu: '7',
    enimidi: '8',
    tommidi: '9',
    // Hindi
    शून्य: '0',
    एक: '1',
    दो: '2',
    तीन: '3',
    चार: '4',
    पांच: '5',
    पाँच: '5',
    छह: '6',
    सात: '7',
    आठ: '8',
    नौ: '9',
    shunya: '0',
    ek: '1',
    do: '2',
    teen: '3',
    chaar: '4',
    paanch: '5',
    chhe: '6',
    saat: '7',
    aath: '8',
    nau: '9',
};
const TEENS_AND_TENS = {
    ten: 10,
    eleven: 11,
    twelve: 12,
    thirteen: 13,
    fourteen: 14,
    fifteen: 15,
    sixteen: 16,
    seventeen: 17,
    eighteen: 18,
    nineteen: 19,
    twenty: 20,
    thirty: 30,
    forty: 40,
    fifty: 50,
    sixty: 60,
    seventy: 70,
    eighty: 80,
    ninety: 90,
};
/**
 * Parses a spoken or typed complaint ID into canonical form like "PV1024".
 * Supports "PV1024", "P V 1 0 2 4", "pee vee ten twenty four",
 * Telugu/Hindi digits & spoken number words.
 */
export function parseSpokenId(input) {
    if (!input)
        return null;
    const norm = normalizeText(input);
    // Direct match like "pv 1024", "p v 1024", "pv1024"
    const direct = norm.match(/\bp\s*v\s*(\d{3,6})\b/) || norm.match(/\bpv(\d{3,6})\b/);
    if (direct) {
        return `PV${direct[1]}`;
    }
    // Spoken prefix cleanup ("pee vee", "p v", "పి వి", "पी वी")
    const cleaned = norm
        .replace(/\b(pee\s*vee|p\s*v|pi\s*vi)\b/g, ' ')
        .replace(/(పి\s*వి|పీ\s*వీ|पी\s*वी)/g, ' ');
    const tokens = cleaned.split(/\s+/).filter(Boolean);
    let digits = '';
    for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        // Pure digits chunk
        if (/^\d+$/.test(tok)) {
            digits += tok;
            continue;
        }
        // "double two" / "triple zero"
        if ((tok === 'double' || tok === 'triple') && i + 1 < tokens.length) {
            const next = tokens[i + 1];
            const d = /^\d$/.test(next) ? next : SINGLE_WORDS[next];
            if (d) {
                digits += tok === 'double' ? d + d : d + d + d;
                i++;
                continue;
            }
        }
        // Single digit words
        if (SINGLE_WORDS[tok] !== undefined) {
            digits += SINGLE_WORDS[tok];
            continue;
        }
        // Tens + optional unit ("twenty four" -> 24, "ten twenty four" -> 1024)
        if (TEENS_AND_TENS[tok] !== undefined) {
            let val = TEENS_AND_TENS[tok];
            if (val >= 20 && i + 1 < tokens.length && SINGLE_WORDS[tokens[i + 1]] !== undefined) {
                const unit = Number(SINGLE_WORDS[tokens[i + 1]]);
                if (unit >= 1 && unit <= 9) {
                    val += unit;
                    i++;
                }
            }
            digits += String(val);
            continue;
        }
    }
    if (digits.length >= 4 && digits.length <= 6) {
        return `PV${digits}`;
    }
    // Fallback: standalone 4-digit number anywhere in text
    const standalone = norm.match(/\b(\d{4,6})\b/);
    if (standalone) {
        return `PV${standalone[1]}`;
    }
    return null;
}
/**
 * Extracts a 10-digit Indian mobile number from speech or text, if present.
 */
export function parsePhoneNumber(input) {
    const norm = normalizeText(input).replace(/\s+/g, '');
    const match = norm.match(/(\d{10})$/);
    return match ? match[1] : null;
}
