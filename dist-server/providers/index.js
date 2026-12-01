import { GeminiProvider } from './gemini.js';
import { LocalProvider } from './local.js';
export function getAiProvider() {
    const key = (process.env.GEMINI_API_KEY || '').trim();
    if (key && !key.startsWith('your_')) {
        return {
            provider: new GeminiProvider(key),
            geminiStatus: 'ready',
        };
    }
    return {
        provider: new LocalProvider(),
        geminiStatus: 'key not set',
    };
}
