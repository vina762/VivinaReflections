import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Simple in-memory per-IP sliding-window rate limiter
const rateBuckets = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    rateBuckets.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return false;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(express.json({ limit: '32kb' }));

  // Baseline security headers (no X-Frame-Options to preserve iframe embedding)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Contact enquiry validation endpoint (persistent storage activates once Firebase is approved)
  app.post('/api/enquiries', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`enquiry:${ip}`)) {
      res.status(429).json({
        error: 'Too many submissions from this connection. Please wait a few minutes before trying again.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};

    // Honeypot check: automated bots filling the hidden field are silently acknowledged
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(200).json({ ok: true, previewMode: true });
      return;
    }

    const name = cleanString(body.name, 120);
    const email = cleanString(body.email, 254).toLowerCase();
    const subject = cleanString(body.subject, 160);
    const message = cleanString(body.message, 4000);
    const consent = body.consent === true;

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (subject.length < 2) {
      res.status(400).json({ error: 'Please enter a brief subject for your message.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please share a little more detail (at least 10 characters).' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please confirm that you agree to our privacy notice before sending.' });
      return;
    }

    // Do not log or store PII in memory/public files during preview
    res.status(202).json({
      ok: true,
      previewMode: true,
      message:
        'Your enquiry passed validation safely. No personal details are stored or exposed while this site is in preview mode; live encrypted delivery activates once Firebase setup is approved.',
    });
  });

  // Newsletter sign-up validation endpoint
  app.post('/api/newsletter', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`newsletter:${ip}`)) {
      res.status(429).json({
        error: 'Too many sign-up attempts. Please try again in a few minutes.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};

    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(200).json({ ok: true, previewMode: true });
      return;
    }

    const name = cleanString(body.name, 120);
    const email = cleanString(body.email, 254).toLowerCase();
    const consent = body.consent === true;

    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (name.length > 120) {
      res.status(400).json({ error: 'Please keep your name under 120 characters.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please tick the consent box to receive quiet reflections by email.' });
      return;
    }

    res.status(202).json({
      ok: true,
      previewMode: true,
      message:
        'Thank you — your subscription request is valid. While in preview mode, email addresses are not stored; saving to your private subscriber list activates once Firebase setup is approved.',
    });
  });

  // Never allow unknown API routes to fall through to HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Generic error handler — never expose internal stack traces
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    res.status(500).json({ error: 'An unexpected error occurred. Please try again shortly.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vivina Reflections running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
