import { CATEGORIES, DEPARTMENT_BY_CATEGORY, type Category } from '../nlp/lexicon.js';
import { computeSeverity } from '../nlp/severity.js';
import { LocalProvider, type AiProvider } from './local.js';

/**
 * Optional Gemini provider. Only active when GEMINI_API_KEY is explicitly configured.
 * Falls back cleanly to LocalProvider on any network or parsing error.
 */
export class GeminiProvider implements AiProvider {
  public readonly name = 'gemini' as const;
  private readonly fallback = new LocalProvider();

  constructor(private readonly apiKey: string) {}

  async classify(text: string, language?: string) {
    try {
      const prompt = `Classify this Indian civic grievance into one category from [${CATEGORIES.join(', ')}].
Text: "${text}"
Return ONLY JSON: {"category":"...","confidence":0.9}`;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(this.apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });
      if (!res.ok) return this.fallback.classify(text, language);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned) as { category?: string; confidence?: number };
      const cat = (CATEGORIES.includes(parsed.category as Category) ? parsed.category : 'other') as Category;
      const local = await this.fallback.classify(text, language);
      return {
        category: cat,
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : local.confidence,
        matchedTerms: local.matchedTerms,
        languageGuess: local.languageGuess,
        department: DEPARTMENT_BY_CATEGORY[cat],
        severityPreview: computeSeverity(text, cat, 1),
      };
    } catch {
      return this.fallback.classify(text, language);
    }
  }

  async summarize(text: string): Promise<string> {
    return this.fallback.summarize(text);
  }
}
