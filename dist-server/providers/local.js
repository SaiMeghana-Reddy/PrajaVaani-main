import { classifyComplaint } from '../nlp/classifier.js';
import { computeSeverity } from '../nlp/severity.js';
export class LocalProvider {
    name = 'local';
    async classify(text, language) {
        const result = classifyComplaint(text, language);
        const severityPreview = computeSeverity(text, result.category, 1);
        return {
            ...result,
            severityPreview,
        };
    }
    async summarize(text) {
        const trimmed = text.trim();
        if (trimmed.length <= 140)
            return trimmed;
        return `${trimmed.slice(0, 137)}...`;
    }
}
