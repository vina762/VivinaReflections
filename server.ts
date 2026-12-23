import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createContentStudioRouter } from './server/contentStudio';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase projectId from env or public firebase-applet-config.json (never logs secrets)
function resolveFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID) return process.env.FIREBASE_PROJECT_ID.trim();
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // ignore missing config
  }
  return '';
}

const FIREBASE_PROJECT_ID = resolveFirebaseProjectId();
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: { map: Record<string, string>; expiresAtMs: number } | null = null;

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCerts.expiresAtMs) {
    return cachedCerts.map;
  }
  const resp = await fetch(GOOGLE_CERTS_URL, { method: 'GET' });
  if (!resp.ok) {
    throw new Error('Failed to retrieve Google signing certificates.');
  }
  const data = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlMs = maxAgeMatch ? Math.max(60_000, Number(maxAgeMatch[1]) * 1000) : 3_600_000;
  cachedCerts = { map: data, expiresAtMs: now + ttlMs };
  return data;
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

interface VerifiedTokenClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedTokenClaims> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Firebase project ID is not configured on the server.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token.');
  }
  const [rawHeader, rawPayload, rawSig] = parts;
  const header = JSON.parse(base64UrlDecode(rawHeader).toString('utf8')) as {
    alg?: unknown;
    kid?: unknown;
  };
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported token algorithm or key.');
  }

  const certs = await fetchGooglePublicCerts();
  const pem = certs[header.kid];
  if (!pem) {
    throw new Error('Signing key not found.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${rawHeader}.${rawPayload}`);
  verifier.end();
  const signature = base64UrlDecode(rawSig);
  if (!verifier.verify(pem, signature)) {
    throw new Error('Invalid token signature.');
  }

  const payload = JSON.parse(base64UrlDecode(rawPayload).toString('utf8')) as {
    iss?: unknown;
    aud?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    email?: unknown;
    email_verified?: unknown;
  };

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Invalid token issuer.');
  }
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Invalid token audience.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    throw new Error('Invalid token subject.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token has expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 60) {
    throw new Error('Token issued-at time is invalid.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email.toLowerCase() : '',
    emailVerified: payload.email_verified === true,
  };
}

// Bounded in-memory per-IP sliding-window rate limiter with periodic stale-entry eviction
const rateBuckets = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const MAX_BUCKETS = 10_000;

function pruneRateBuckets(now: number): void {
  for (const [key, timestamps] of rateBuckets.entries()) {
    const active = timestamps.filter((ts) => now - ts < WINDOW_MS);
    if (active.length === 0) {
      rateBuckets.delete(key);
    } else if (active.length !== timestamps.length) {
      rateBuckets.set(key, active);
    }
  }
}

const cleanupTimer = setInterval(() => pruneRateBuckets(Date.now()), 5 * 60 * 1000);
cleanupTimer.unref();

function isRateLimited(key: string, maxRequests: number = MAX_REQUESTS_PER_WINDOW): boolean {
  const now = Date.now();
  if (rateBuckets.size >= MAX_BUCKETS && !rateBuckets.has(key)) {
    pruneRateBuckets(now);
    // If still full under extreme distributed load, evict the oldest key
    if (rateBuckets.size >= MAX_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey !== undefined) rateBuckets.delete(oldestKey);
    }
  }

  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (timestamps.length >= maxRequests) {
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

// Verify Origin matches Host / X-Forwarded-Host when Origin header is present
function isAllowedOrigin(req: Request): boolean {
  const originHeader = req.get('origin');
  if (!originHeader) return true; // Non-browser clients or same-origin requests omitting Origin

  const hostHeader = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (!hostHeader) return false;

  try {
    const originHost = new URL(originHeader).host.toLowerCase();
    return originHost === hostHeader.toLowerCase();
  } catch {
    return false;
  }
}

function buildContentSecurityPolicy(prod: boolean): string {
  const scriptSrc = prod
    ? "'self' https://apis.google.com"
    : "'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com";
  const firebaseConnect =
    'https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebase.googleapis.com https://www.googleapis.com';
  const connectSrc = prod
    ? `'self' ${firebaseConnect}`
    : `'self' ws: wss: ${firebaseConnect}`;
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "media-src 'self' https: blob:",
    "frame-src https://www.youtube-nocookie.com https://gen-lang-client-0940171942.firebaseapp.com https://accounts.google.com",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  const requireSameOrigin = (req: Request, res: Response, next: NextFunction) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Cross-origin submission rejected.' });
      return;
    }
    next();
  };

  // Baseline security headers (deliberately no X-Frame-Options to preserve iframe preview embedding)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', buildContentSecurityPolicy(isProduction));
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Content Studio server-side AI router (uses its own 256kb JSON body limit)
  app.use(
    '/api/content-studio',
    createContentStudioRouter({
      rootDir: __dirname,
      verifyIdToken: verifyFirebaseIdToken,
      requireSameOrigin,
      isRateLimited,
    })
  );

  // Strict global body limit for public enquiry/newsletter and verification routes
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Contact enquiry pre-validation endpoint (same-origin, rate limit, honeypot, input checks)
  app.post('/api/enquiries', requireSameOrigin, (req: Request, res: Response) => {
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

    res.status(200).json({
      ok: true,
      validated: true,
      message: 'Enquiry passed server-side validation.',
    });
  });

  // Newsletter sign-up validation endpoint
  app.post('/api/newsletter', requireSameOrigin, (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`newsletter:${ip}`)) {
      res.status(429).json({
        error: 'Too many sign-up attempts. Please try again in a few minutes.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};

    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(200).json({ ok: true, validated: true });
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

    res.status(200).json({
      ok: true,
      validated: true,
      message: 'Newsletter subscription passed server-side validation.',
    });
  });

  // Server-side Firebase ID token verification for authenticated administrator sessions.
  // Requires no IAM credentials; Firestore security rules remain authoritative on all data access.
  app.post('/api/admin/verify', requireSameOrigin, async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`admin_verify:${ip}`, 30)) {
      res.status(429).json({ error: 'Too many verification attempts. Please wait a few minutes.' });
      return;
    }

    const authHeader = req.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication token required.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 8192) {
      res.status(401).json({ error: 'Invalid authentication token.' });
      return;
    }

    try {
      const claims = await verifyFirebaseIdToken(token);
      if (!claims.emailVerified || !claims.email) {
        res.status(403).json({ error: 'A verified email address is required for administrator access.' });
        return;
      }
      res.status(200).json({
        ok: true,
        uid: claims.uid,
        email: claims.email,
        emailVerified: claims.emailVerified,
        verifiedAt: new Date().toISOString(),
      });
    } catch {
      res.status(401).json({ error: 'Session token could not be verified. Please sign in again.' });
    }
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
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (fs.existsSync(distDir) && fs.existsSync(indexHtmlPath)) {
      app.use(express.static(distDir, { maxAge: '1d', index: false }));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(indexHtmlPath);
      });
    } else {
      app.use((_req: Request, res: Response) => {
        res.status(503).send('Application build not found. Run npm run build first.');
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
