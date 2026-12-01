import { Router } from 'express';
import { getAiProvider } from '../providers/index.js';
export const classifyRouter = Router();
classifyRouter.post('/', async (req, res) => {
    const { text, language } = (req.body || {});
    if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Field "text" is required and must be a non-empty string.' });
        return;
    }
    const trimmed = text.trim().slice(0, 2000);
    const lang = typeof language === 'string' ? language : undefined;
    const { provider } = getAiProvider();
    const result = await provider.classify(trimmed, lang);
    res.json({
        category: result.category,
        confidence: result.confidence,
        severityPreview: result.severityPreview,
        matchedTerms: result.matchedTerms,
        languageGuess: result.languageGuess,
        department: result.department,
    });
});
