export type SpeechContext = 'name' | 'place' | 'issue' | 'digits';

const PLACE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\b(palace|palaza|palassa|pala\s*sa|pa\s*la\s*sa|palasa)\b/gi, 'Palasa'],
  [/\b(kasi\s*bugga|kasibugga|casey\s*bugga)\b/gi, 'Kasibugga'],
  [/\b(sri\s*kakulam|shree\s*kakulam|three\s*kakulam|srikakulam)\b/gi, 'Srikakulam'],
  [/\b(vijaya\s*wada|vijay\s*wada|vijayawada)\b/gi, 'Vijayawada'],
  [/\b(visakha\s*patnam|vishakha\s*patnam|visakhapatnam)\b/gi, 'Visakhapatnam'],
  [/\b(gun\s*tour|gunturu|guntur)\b/gi, 'Guntur'],
  [/\b(tiru\s*pati|tirupathi|tirupati)\b/gi, 'Tirupati'],
  [/\b(mangala\s*giri|mangalagiri)\b/gi, 'Mangalagiri'],
  [/\b(cup\s*am|kuppam)\b/gi, 'Kuppam'],
  [/\b(a\s*luru|eluru)\b/gi, 'Eluru'],
  [/\b(the\s*nali|tenali)\b/gi, 'Tenali'],
  [/\b(nail\s*lore|nellore)\b/gi, 'Nellore'],
  [/\b(car\s*nool|kurnool)\b/gi, 'Kurnool'],
  [/\b(raja\s*mundry|rajahmundry|rajamahendravaram)\b/gi, 'Rajahmundry'],
  [/\b(khaki\s*nada|kakinada)\b/gi, 'Kakinada'],
  [/\b(on\s*goal|ongole)\b/gi, 'Ongole'],
  [/\b(cuddapah|kadapa)\b/gi, 'Kadapa'],
  [/\b(ananta\s*pur|anantapur)\b/gi, 'Anantapur'],
  [/\b(war\s*angle|warangal)\b/gi, 'Warangal'],
  [/\b(nizam\s*abad|nizamabad)\b/gi, 'Nizamabad'],
  [/\b(kareem\s*nagar|karimnagar)\b/gi, 'Karimnagar'],
  [/\b(come\s*am|khammam)\b/gi, 'Khammam'],
  [/\b(bends\s*circle|benz\s*circle)\b/gi, 'Benz Circle'],
  [/\b(dwaraka\s*nagar|dwarka\s*nagar)\b/gi, 'Dwaraka Nagar'],
  [/\b(laxmi\s*puram|lakshmi\s*puram|lakshmipuram)\b/gi, 'Lakshmipuram'],
];

const NAME_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\b(me\s*gonna|may\s*gonna|me\s*ghana|may\s*ghana|meg\s*hana|make\s*hannah|megana|meghna|meghana)\b/gi, 'Meghana'],
  [/\b(sigh|say)\s+(meghana|sai)\b/gi, 'Sai $2'],
  [/\b(sigh)\b/gi, 'Sai'],
  [/\b(ready)\b/gi, 'Reddy'],
  [/\b(shree\s*nivas|seenivas|srinivas)\b/gi, 'Srinivas'],
  [/\b(venkat\s*ash|venkatesh)\b/gi, 'Venkatesh'],
  [/\b(laxmi|lucky\s*me|lakshmi)\b/gi, 'Lakshmi'],
  [/\b(pra\s*sad|prasad)\b/gi, 'Prasad'],
  [/\b(nigh\s*do|naidu)\b/gi, 'Naidu'],
];

const KNOWN_INDIAN_TERMS = [
  'palasa', 'kasibugga', 'srikakulam', 'vijayawada', 'visakhapatnam', 'guntur',
  'tirupati', 'mangalagiri', 'kuppam', 'eluru', 'tenali', 'nellore', 'kurnool',
  'rajahmundry', 'kakinada', 'ongole', 'kadapa', 'anantapur', 'warangal',
  'nizamabad', 'karimnagar', 'khammam', 'meghana', 'srinivas', 'lakshmi',
  'venkatesh', 'reddy', 'naidu',
];

function toTitleCase(text: string): string {
  return text.replace(/\b([a-z])([a-z]*)/g, (_, first: string, rest: string) => first.toUpperCase() + rest);
}

/**
 * Normalizes Web Speech recognition transcripts to correct frequent English homophones
 * of Indian town names and personal names (e.g., "palace" -> "Palasa", "me gonna" -> "Meghana").
 */
export function correctIndianSpeech(raw: string, context: SpeechContext = 'issue'): string {
  let out = (raw || '').trim();
  if (!out) return '';

  if (context === 'name') {
    for (const [pattern, replacement] of NAME_REPLACEMENTS) {
      out = out.replace(pattern, replacement);
    }
    // Strip common conversational prefixes like "my name is ..."
    out = out.replace(/^(my name is|i am|this is|name is)\s+/i, '').trim();
    if (/^[a-zA-Z\s]+$/.test(out)) {
      out = toTitleCase(out);
    }
    return out;
  }

  if (context === 'place' || context === 'issue') {
    for (const [pattern, replacement] of PLACE_REPLACEMENTS) {
      out = out.replace(pattern, replacement);
    }
    if (context === 'place') {
      out = out.replace(/^(i am from|from|near|at|in|my area is|village is)\s+/i, '').trim();
      if (/^[a-zA-Z0-9\s,.-]+$/.test(out)) {
        out = toTitleCase(out);
      }
    }
  }

  return out;
}

/**
 * Given multiple SpeechRecognition alternatives, prefers an alternative that matches
 * a known Indian proper noun before applying phonetic homophone correction.
 */
export function pickBestAlternative(
  alternatives: Array<{ transcript: string; confidence: number }>,
  context: SpeechContext,
): { transcript: string; confidence: number } {
  if (alternatives.length === 0) return { transcript: '', confidence: 0 };

  for (const alt of alternatives) {
    const lower = alt.transcript.toLowerCase();
    if (KNOWN_INDIAN_TERMS.some((term) => lower.includes(term))) {
      return {
        transcript: correctIndianSpeech(alt.transcript, context),
        confidence: alt.confidence || alternatives[0].confidence || 1,
      };
    }
  }

  return {
    transcript: correctIndianSpeech(alternatives[0].transcript, context),
    confidence: alternatives[0].confidence || 1,
  };
}
