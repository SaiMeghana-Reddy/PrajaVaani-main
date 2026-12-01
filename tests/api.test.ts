import { EventEmitter } from 'node:events';
import { PassThrough, Readable } from 'node:stream';
import type { Express } from 'express';
import { describe, expect, it } from 'vitest';
import { getDb } from '../server/db.js';
import { createApp } from '../server/index.js';

interface TestResponse {
  status: number;
  body: unknown;
}

async function invokeApp(
  app: Express,
  method: string,
  url: string,
  payload?: unknown,
): Promise<TestResponse> {
  const rawBody = payload !== undefined ? JSON.stringify(payload) : '';
  const req = new Readable({
    read() {
      if (rawBody) this.push(Buffer.from(rawBody, 'utf8'));
      this.push(null);
    },
  }) as Readable & {
    method: string;
    url: string;
    headers: Record<string, string>;
    connection: Record<string, unknown>;
    socket: Record<string, unknown>;
  };

  req.method = method;
  req.url = url;
  req.headers = {
    host: 'localhost:3000',
    'content-type': 'application/json',
    'content-length': String(Buffer.byteLength(rawBody)),
  };
  const fakeSocket = new PassThrough() as PassThrough & { remoteAddress?: string };
  fakeSocket.remoteAddress = '127.0.0.1';
  req.connection = fakeSocket as unknown as Record<string, unknown>;
  req.socket = fakeSocket as unknown as Record<string, unknown>;

  return new Promise((resolve, reject) => {
    const res = new EventEmitter() as EventEmitter & {
      statusCode: number;
      headers: Record<string, string | string[]>;
      chunks: Buffer[];
      setHeader(name: string, value: string | string[]): void;
      getHeader(name: string): string | string[] | undefined;
      removeHeader(name: string): void;
      writeHead(code: number, headers?: Record<string, string | string[]>): void;
      write(chunk: string | Buffer): boolean;
      end(chunk?: string | Buffer): void;
    };

    res.statusCode = 200;
    res.headers = {};
    res.chunks = [];
    res.setHeader = (name, value) => {
      res.headers[name.toLowerCase()] = value;
    };
    res.getHeader = (name) => res.headers[name.toLowerCase()];
    res.removeHeader = (name) => {
      delete res.headers[name.toLowerCase()];
    };
    res.writeHead = (code, headers) => {
      res.statusCode = code;
      if (headers) {
        for (const [k, v] of Object.entries(headers)) {
          res.setHeader(k, v);
        }
      }
    };
    res.write = (chunk) => {
      res.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) res.write(chunk);
      const text = Buffer.concat(res.chunks).toString('utf8');
      let parsed: unknown = text;
      try {
        parsed = text ? JSON.parse(text) : {};
      } catch {
        // leave as string
      }
      resolve({ status: res.statusCode, body: parsed });
    };

    (app as unknown as (rq: unknown, rs: unknown, next: (err?: unknown) => void) => void)(
      req,
      res,
      (err?: unknown) => {
        if (err) reject(err);
      },
    );
  });
}

describe('Express API + SQLite integration', () => {
  it('handles health, classify, create complaint, duplicate merge, lookup, and status update', async () => {
    const app = createApp(':memory:');
    const db = getDb(':memory:');
    expect(db).toBeTruthy();

    // 1. Health check (no keys)
    const healthRes = await invokeApp(app, 'GET', '/api/health');
    expect(healthRes.status).toBe(200);
    const health = healthRes.body as { ok: boolean; ai: string; gemini: string };
    expect(health.ok).toBe(true);
    expect(health.ai).toBe('local');
    expect(health.gemini).toBe('key not set');

    // 1b. Citizen phone + area + demo OTP login
    const badLogin = await invokeApp(app, 'POST', '/api/auth/login', {
      phone: '9123456789',
      otp: '000000',
      language: 'te',
    });
    expect(badLogin.status).toBe(401);

    const okLogin = await invokeApp(app, 'POST', '/api/auth/login', {
      phone: '9123456789',
      otp: '123456',
      name: 'Sita',
      area: 'Benz Circle, Vijayawada',
      language: 'te',
    });
    expect(okLogin.status).toBe(200);

    // 1c. Separate Officer login
    const badOfficer = await invokeApp(app, 'POST', '/api/auth/officer', {
      email: 'officer@ap.gov.in',
      password: 'wrong',
    });
    expect(badOfficer.status).toBe(401);

    const okOfficer = await invokeApp(app, 'POST', '/api/auth/officer', {
      email: 'officer@ap.gov.in',
      password: 'password123',
    });
    expect(okOfficer.status).toBe(200);

    // 2. Classify
    const clsRes = await invokeApp(app, 'POST', '/api/classify', {
      text: 'pothole on main road near school',
      language: 'en',
    });
    expect(clsRes.status).toBe(200);
    const cls = clsRes.body as { category: string; department: string };
    expect(cls.category).toBe('roads');

    // 3. Create new complaint
    const createRes = await invokeApp(app, 'POST', '/api/complaints', {
      phone: '9123456789',
      language: 'en',
      transcript: 'Overflowing garbage bin outside ward 9 post office',
      location: 'Ward 9 Post Office, Guntur',
    });
    expect(createRes.status).toBe(201);
    const created = createRes.body as { id: string; category: string; reportCount: number };
    expect(created.id).toMatch(/^PV\d{4}$/);
    expect(created.category).toBe('sanitation');
    expect(created.reportCount).toBe(1);

    // 4. Duplicate submission increments reportCount
    const dupRes = await invokeApp(app, 'POST', '/api/complaints', {
      phone: '9123456780',
      language: 'en',
      transcript: 'Overflowing garbage bin outside ward 9 post office smelling bad',
      location: 'Ward 9 Post Office, Guntur',
    });
    expect(dupRes.status).toBe(200);
    const dup = dupRes.body as { duplicateOf?: string; reportCount: number };
    expect(dup.duplicateOf).toBe(created.id);
    expect(dup.reportCount).toBe(2);

    // 5. Update status via PATCH and lookup via /api/status/:id
    const patchRes = await invokeApp(app, 'PATCH', `/api/complaints/${created.id}/status`, {
      status: 'In Progress',
      note: 'Sanitation truck dispatched',
    });
    expect(patchRes.status).toBe(200);

    const statusRes = await invokeApp(app, 'GET', `/api/status/${created.id}`);
    expect(statusRes.status).toBe(200);
    const statusData = statusRes.body as {
      complaint: { status: string };
      history: Array<{ status: string }>;
    };
    expect(statusData.complaint.status).toBe('In Progress');
    expect(statusData.history.length).toBeGreaterThanOrEqual(2);
  });
});
