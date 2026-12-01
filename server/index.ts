import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getDb } from './db.js';
import { getAiProvider } from './providers/index.js';
import { classifyRouter } from './routes/classify.js';
import { createComplaintsRouter } from './routes/complaints.js';

// Load .env if present; never fails if missing
dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

export function createApp(dbPathOverride?: string) {
  const app = express();
  const db = getDb(dbPathOverride);

  app.use(cors());
  app.use(express.json({ limit: '64kb' }));

  // Lightweight per-IP rate limiter for API routes (120 req/min)
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const bucket = rateBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    bucket.count++;
    if (bucket.count > 120) {
      res.status(429).json({ error: 'Too many requests. Please try again in a moment.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const { provider, geminiStatus } = getAiProvider();
    res.json({
      ok: true,
      ai: provider.name,
      gemini: geminiStatus,
    });
  });

  app.use('/api/classify', classifyRouter);
  app.use('/api', createComplaintsRouter(db));

  // Serve built Vite static frontend
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isDirectRun) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    const { provider, geminiStatus } = getAiProvider();
    console.log(`PrajaVaani listening on http://0.0.0.0:${PORT} (ai=${provider.name}, gemini=${geminiStatus})`);
  });
}
