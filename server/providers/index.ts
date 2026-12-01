import { GeminiProvider } from './gemini.js';
import { LocalProvider, type AiProvider } from './local.js';

export function getAiProvider(): { provider: AiProvider; geminiStatus: 'ready' | 'key not set' } {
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
