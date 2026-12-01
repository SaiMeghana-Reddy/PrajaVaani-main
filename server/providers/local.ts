import { classifyComplaint, type ClassificationResult } from '../nlp/classifier.js';
import { computeSeverity, type SeverityResult } from '../nlp/severity.js';

export interface AiProvider {
  name: 'local' | 'gemini';
  classify(text: string, language?: string): Promise<ClassificationResult & { severityPreview: SeverityResult }>;
  summarize(text: string): Promise<string>;
}

export class LocalProvider implements AiProvider {
  public readonly name = 'local' as const;

  async classify(text: string, language?: string) {
    const result = classifyComplaint(text, language);
    const severityPreview = computeSeverity(text, result.category, 1);
    return {
      ...result,
      severityPreview,
    };
  }

  async summarize(text: string): Promise<string> {
    const trimmed = text.trim();
    if (trimmed.length <= 140) return trimmed;
    return `${trimmed.slice(0, 137)}...`;
  }
}
