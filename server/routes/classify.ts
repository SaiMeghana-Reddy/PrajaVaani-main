import { Router, type Request, type Response } from 'express';
import { getAiProvider } from '../providers/index.js';

export const classifyRouter = Router();

classifyRouter.post('/', async (req: Request, res: Response) => {
  const { text, language } = (req.body || {}) as { text?: unknown; language?: unknown };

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
