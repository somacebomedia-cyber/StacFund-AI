import express from "express";
import rateLimit from "express-rate-limit";
import path from "path";
import axios from "axios";
import crypto from "node:crypto";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

// Force IPv4-first lookup to prevent 30-second timeouts on IPv6 in Linux containers
dns.setDefaultResultOrder('ipv4first');

import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';
import fs from 'fs';

// Load .env manually if it exists to support local configuration
const envPath = path.join(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach((line) => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || '';
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.substring(1, value.length - 1);
      } else if (value.startsWith("'") && value.endsWith("'")) {
        value = value.substring(1, value.length - 1);
      }
      process.env[key] = value.trim();
    }
  });
}

import { startScraper, runAdvancedScraper } from './services/advancedScraper';
import { registerIntakeRoutes } from './services/intakeRoutes';
import { getAlertPrefs } from './services/userAlerts';
import { ensurePlaywrightBrowserLinks, getChromiumLaunchOptions } from './utils/chromiumHelper';
import {
  canUseVisualExports,
  getPlanAmountInCents,
  isValidBillingCycle,
  isValidPaidPlan,
  PAYSTACK_CURRENCY,
  USERS_COLLECTION,
  type BillingCycle,
  type PaidPlan,
} from './utils/pricing';

const isVercel = Boolean(process.env.VERCEL);

// Ensure browser binary links exist for Playwright on full Node/container hosts
if (!isVercel) {
  ensurePlaywrightBrowserLinks();
}

// Initialize Firebase Admin (singleton-safe for serverless re-entry)
let db: FirebaseFirestore.Firestore | null = null;
let adminAuth: Auth | null = null;
let config: any = {};
try {
  const serviceAccountKeyStr = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    const app = existingApps[0];
    db = getFirestore(app, config.firestoreDatabaseId || '(default)');
    adminAuth = getAuth(app);
  } else if (serviceAccountKeyStr) {
    const serviceAccount = JSON.parse(serviceAccountKeyStr);
    const app = initializeApp({
      credential: cert(serviceAccount),
      projectId: config.projectId || serviceAccount.project_id
    });
    db = getFirestore(app, config.firestoreDatabaseId || '(default)');
    adminAuth = getAuth(app);
    console.log("Firebase Admin SDK initialized successfully with Service Account Key.");
  } else if (config.projectId) {
    // Graceful fallback: initialize with Application Default Credentials (ADC) or project default config
    const app = initializeApp({
      projectId: config.projectId
    });
    db = getFirestore(app, config.firestoreDatabaseId || '(default)');
    adminAuth = getAuth(app);
    console.log("Firebase Admin SDK initialized with Application Default Credentials (ADC).");
  } else {
    console.warn("FIREBASE_SERVICE_ACCOUNT_KEY is not set. Set it in your deployment environment so Paystack subscriptions sync securely to Firestore.");
  }
} catch (error) {
  console.error("Failed to initialize Firebase Admin SDK:", error);
}

// ─── SSRF protection helpers ────────────────────────────────────────────────
// FIX (2026-06-28): The previous version only checked the *literal* hostname
// against an IP regex/blocklist, then let axios follow redirects with a
// validateStatus check that didn't actually re-inspect the destination host.
// That's vulnerable to DNS rebinding: a hostname can resolve to a public IP
// the moment we check it, then to an internal IP by the time the request
// actually connects (or a redirect can point straight at an internal host).
//
// The real fix is to validate the IP at the point of TCP connection, not just
// once up front. We do that with a custom `lookup` function passed into a
// dedicated http/https Agent — every connection this agent makes (including
// ones from automatic redirect-following) goes through this check.
//
// This blocklist is pragmatic, not exhaustive — for example it won't catch
// every obscure IP-literal encoding. It's meaningfully better than before,
// but if /api/brand-sync ever needs to be hardened further, the gold
// standard is an allowlist of known-safe domains rather than a blocklist.

function isPrivateIPv4(ip: string): boolean {
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = m.slice(1).map(Number);
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a === 127 ||                  // loopback
    (a === 169 && b === 254) ||   // link-local / cloud metadata (169.254.169.254)
    a === 0 ||                    // "this network"
    a >= 224                      // multicast + reserved
  );
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;          // loopback / unspecified
  if (lower.startsWith('fe80:') || lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return true; // link-local fe80::/10
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique local fc00::/7
  const mapped = lower.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (mapped) return isPrivateIPv4(mapped[1]); // IPv4-mapped IPv6
  return false;
}

function isBlockedIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIPv4(ip);
  if (family === 6) return isPrivateIPv6(ip);
  return true; // not a recognizable IP at all — fail closed
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost', 'ip6-localhost', 'metadata.google.internal',
]);

/**
 * Custom DNS lookup enforced at the actual connection step. Used as the
 * `lookup` option on the http/https Agent so every connection this agent
 * makes — including ones axios's redirect-follower opens for you — gets
 * re-validated, not just the first hostname you typed in.
 */
function safeLookup(hostname: string, options: any, callback: any) {
  const opts = typeof options === 'function' ? {} : options;
  const cb = typeof options === 'function' ? options : callback;

  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return cb(err, null as any, null as any);
    const list = Array.isArray(addresses) ? addresses : [addresses as any];
    const blocked = list.find((a: any) => isBlockedIp(a.address));
    if (blocked) {
      return cb(new Error(`Blocked host: ${hostname} resolves to a private/internal address (${blocked.address})`), null as any, null as any);
    }
    if (opts?.all) {
      return cb(null, list as any, (list[0]?.family || 4) as any);
    }
    cb(null, list[0].address, list[0].family);
  });
}

const safeHttpAgent = new http.Agent({ lookup: safeLookup as any });
const safeHttpsAgent = new https.Agent({ lookup: safeLookup as any });


async function verifyFirebaseIdToken(token: string): Promise<{ uid: string; email?: string; email_verified?: boolean; [key: string]: unknown }> {
  if (adminAuth) {
    try {
      const decodedToken = await adminAuth.verifyIdToken(token);
      return decodedToken as unknown as { uid: string; email?: string; email_verified?: boolean; [key: string]: unknown };
    } catch (adminErr: any) {
      // Only fall back to Firebase Auth REST lookup if the Admin SDK itself failed to obtain
      // credentials/project config — NEVER fall back on a genuine token rejection error.
      const code = String(adminErr?.code || '');
      if (code.startsWith('auth/')) {
        throw adminErr;
      }
    }
  }

  const apiKey = typeof config?.apiKey === 'string' ? config.apiKey : process.env.VITE_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error('Firebase Auth verification is not configured');
  }

  const lookupRes = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    { idToken: token },
    { timeout: 5000, validateStatus: (s) => s === 200 }
  );

  const account = lookupRes.data?.users?.[0];
  if (!account?.localId) {
    throw new Error('Invalid or expired Firebase ID token');
  }

  return {
    uid: String(account.localId),
    email: typeof account.email === 'string' ? account.email : undefined,
    email_verified: Boolean(account.emailVerified),
  };
}

function applySameOriginCors(req: express.Request, res: express.Response, methods: string, headers: string): boolean {
  const origin = req.headers.origin;
  const rawForwardedHost = req.headers['x-forwarded-host'];
  const forwardedHost = Array.isArray(rawForwardedHost) ? rawForwardedHost[0] : rawForwardedHost;
  const allowedHosts = new Set(
    [req.headers.host, forwardedHost]
      .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
      .map((h) => h.split(',')[0].trim().toLowerCase())
  );
  if (origin && allowedHosts.size > 0) {
    try {
      const parsed = new URL(origin);
      if (allowedHosts.has(parsed.host.toLowerCase())) {
        res.header('Access-Control-Allow-Origin', origin);
        res.header('Vary', 'Origin');
      }
    } catch {
      // Ignore malformed origin header
    }
  }
  res.header('Access-Control-Allow-Methods', methods);
  res.header('Access-Control-Allow-Headers', headers);
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return true;
  }
  return false;
}

const requireAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: "Unauthorized: Missing token" });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: "Unauthorized: Missing token" });
  }

  try {
    const decodedToken = await verifyFirebaseIdToken(token);
    (req as any).user = decodedToken;
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized: Invalid or expired token" });
  }
};

const geminiLimiter = rateLimit({ windowMs: 60 * 1000, max: 150 });
const paystackLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });
// FIX (2026-07-08): Pexels/Pixabay keys are shared server-side across every
// user of the app — Pexels' free tier caps at 200 req/hr and Pixabay at
// 100/min, TOTAL, not per-user. Without a limiter here, one buggy client
// loop (or one user) can burn the whole app's quota, which is especially
// bad since this endpoint is the fallback for when Imagen fails.
const stockPhotosLimiter = rateLimit({ windowMs: 60 * 1000, max: 20 });

// ─── Stock photo search helpers (Pexels + Pixabay) ──────────────────────────
// Used by the /api/stock-photos/search route. Returns a unified StockPhoto[]
// shape so the client doesn't need to know which source each photo came from
// (the source is preserved in the `source` field for attribution).

interface StockPhoto {
  url: string;              // direct image URL (large size — typically 800-1280px wide)
  thumbUrl: string;         // smaller thumbnail for preview UIs
  photographer: string;     // for attribution
  photographerUrl: string;  // link to photographer profile
  source: 'pexels' | 'pixabay';
  width: number;
  height: number;
}

async function searchPexels(apiKey: string, query: string, orientation: 'landscape' | 'portrait', perPage: number): Promise<StockPhoto[]> {
  // Pexels API: https://www.pexels.com/api/documentation/#photos-search
  const params = new URLSearchParams({
    query,
    per_page: String(perPage),
    orientation,
    size: 'large',
  });
  const response = await axios.get(`https://api.pexels.com/v1/search?${params.toString()}`, {
    headers: { Authorization: apiKey },
    timeout: 8000,
    validateStatus: (s) => s === 200,
  });
  const photos = (response.data?.photos || []) as any[];
  return photos.map(p => ({
    url: p.src?.large || p.src?.medium || p.src?.original,
    thumbUrl: p.src?.small || p.src?.tiny,
    photographer: p.photographer || 'Unknown',
    photographerUrl: p.photographer_url || 'https://www.pexels.com',
    source: 'pexels' as const,
    width: p.width || 0,
    height: p.height || 0,
  })).filter(p => p.url);
}

async function searchPixabay(apiKey: string, query: string, orientation: 'landscape' | 'portrait', perPage: number): Promise<StockPhoto[]> {
  // Pixabay API: https://pixabay.com/api/docs/
  const params = new URLSearchParams({
    key: apiKey,
    q: query,
    image_type: 'photo',
    orientation: orientation === 'portrait' ? 'vertical' : 'horizontal',
    per_page: String(perPage),
    safesearch: 'true',
  });
  const response = await axios.get(`https://pixabay.com/api/?${params.toString()}`, {
    timeout: 8000,
    validateStatus: (s) => s === 200,
  });
  const hits = (response.data?.hits || []) as any[];
  return hits.map(h => ({
    url: h.largeImageURL,
    thumbUrl: h.previewURL || h.webformatURL,
    photographer: h.user || 'Unknown',
    photographerUrl: h.pageURL || 'https://pixabay.com',
    source: 'pixabay' as const,
    width: h.imageWidth || 0,
    height: h.imageHeight || 0,
  })).filter(p => p.url);
}

let cachedAppPromise: Promise<express.Express> | null = null;

async function createApp(): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline browser security headers across both Node/Cloud Run and Vercel deployments
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.use((req, res, next) => {
    const url = req.originalUrl || req.url;
    // Skip logging static assets, source files, and hot reload requests to keep logs clean and prevent false-positives in log monitors
    if (url.match(/\.(ts|tsx|js|css|png|jpg|jpeg|gif|svg|ico|json|map)$/i) || url.includes('/@vite/') || url.includes('/@fs/') || url.includes('/@id/')) {
      return next();
    }
    console.log(`[Request] ${req.method} ${url}`);
    next();
  });

  // Same-origin CORS middleware for Gemini proxy endpoints
  app.use(['/api/gemini', '/api/v1beta', '/api/v1', '/v1beta', '/v1'], (req, res, next) => {
    if (applySameOriginCors(req, res, 'GET, POST, PUT, DELETE, OPTIONS', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, User-Agent, user-agent')) {
      return;
    }
    next();
  });

  // Proxy for Gemini API (placed before express.json() so raw body streaming is preserved)
  app.use(
    ['/api/gemini', '/api/v1beta', '/api/v1', '/v1beta', '/v1'],
    requireAuth,
    geminiLimiter,
    createProxyMiddleware({
      target: 'https://generativelanguage.googleapis.com',
      changeOrigin: true,
      pathRewrite: (path, req: any) => {
        let newPath = req.originalUrl || path;
        const [pathname, search] = newPath.split('?');
        let cleanedPath = pathname;
        if (cleanedPath.startsWith('/api/gemini')) {
          cleanedPath = cleanedPath.replace(/^\/api\/gemini/, '');
        } else if (cleanedPath.startsWith('/api/v1beta') || cleanedPath.startsWith('/api/v1')) {
          cleanedPath = cleanedPath.replace(/^\/api/, '');
        }
        if (!cleanedPath.startsWith('/')) {
          cleanedPath = '/' + cleanedPath;
        }
        // Only normalize legacy/retired text model identifiers — preserve image models like gemini-2.5-flash-image intact
        if (/models\/gemini-(3\.8-flash|3\.5-flash|flash-latest)(?=:|$)/.test(cleanedPath)) {
          cleanedPath = cleanedPath.replace(/models\/gemini-(3\.8-flash|3\.5-flash|flash-latest)(?=:|$)/, 'models/gemini-2.5-flash');
        }
        return search ? `${cleanedPath}?${search}` : cleanedPath;
      },
      on: {
        error: (err, req: any, res: any) => {
          console.error('[Gemini Proxy Error]:', err);
          if (!res.headersSent) {
            res.status(500).json({ 
              error: {
                code: 500,
                message: `Proxy error contacting Gemini API: ${err.message}`,
                status: 'INTERNAL'
              }
            });
          }
        },
        proxyReq: (proxyReq, req: any) => {
          proxyReq.removeHeader('Authorization');
          proxyReq.removeHeader('x-custom-gemini-key');

          const apiKeyToUse = process.env.GEMINI_API_KEY;
          if (apiKeyToUse) {
            proxyReq.setHeader('x-goog-api-key', apiKeyToUse);
          }
          proxyReq.setHeader('user-agent', 'aistudio-build');

          // Ensure any query parameter key= is stripped from proxyReq.path to prevent upstream gateway from validating 'proxy'
          let targetPath = proxyReq.path;
          if (targetPath && targetPath.includes('key=')) {
            targetPath = targetPath.replace(/[?&]key=[^&]+/g, '');
            targetPath = targetPath.replace(/\?$/, '');
            targetPath = targetPath.replace(/\?&/, '?');
            proxyReq.path = targetPath;
          }

          // In case express.json() or other parser was triggered upstream, restore body
          fixRequestBody(proxyReq, req);
        },
      },
    })
  );

  // Proxy Firebase Auth helper iframe & handler (/__/auth/*) to resolve cross-origin iframe
  // restrictions in preview containers that cause auth/network-request-failed
  app.use(
    '/__/auth',
    createProxyMiddleware({
      target: `https://${config.authDomain || 'fundhubv1-fixed.firebaseapp.com'}/__/auth`,
      changeOrigin: true,
      secure: true,
      on: {
        error: (err, req: any, res: any) => {
          console.error('[Firebase Auth Proxy Error]:', err);
          if (!res.headersSent) {
            res.status(502).send('Auth proxy error');
          }
        },
      },
    })
  );

  // Admin intake / review-queue routes. They accept uploads larger than express.json()'s default
  // 100 kB limit, so they parse their own bodies and MUST be registered before the global parser below.
  registerIntakeRoutes(app, { db, adminAuth });

  // Paystack server-to-server webhook — MUST be registered before express.json() so we can verify
  // the HMAC-SHA512 signature over the exact raw payload bytes.
  app.post("/api/paystack/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return res.status(500).json({ error: "PAYSTACK_SECRET_KEY is not configured" });
    }

    const signatureHeader = req.headers["x-paystack-signature"];
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ""), "utf8");

    if (!signature || typeof signature !== "string") {
      return res.status(401).json({ error: "Missing Paystack signature" });
    }

    const expectedHash = crypto
      .createHmac("sha512", paystackSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expectedHash, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(401).json({ error: "Invalid Paystack signature" });
    }

    let event: {
      event?: string;
      data?: {
        reference?: string;
        status?: string;
        amount?: number;
        currency?: string;
        metadata?: {
          userId?: string;
          plan?: string;
          cycle?: string;
        };
      };
    };

    try {
      event = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }

    if (event.event === "charge.success" && event.data?.status === "success") {
      const { reference, amount, currency, metadata } = event.data;
      const userId = typeof metadata?.userId === "string" ? metadata.userId.trim() : "";
      const plan = metadata?.plan;
      const cycle: BillingCycle = isValidBillingCycle(metadata?.cycle) ? metadata.cycle : "monthly";

      if (
        reference &&
        userId &&
        isValidPaidPlan(plan) &&
        currency === PAYSTACK_CURRENCY &&
        amount === getPlanAmountInCents(plan, cycle)
      ) {
        if (db) {
          try {
            await db.collection(USERS_COLLECTION).doc(userId).set(
              {
                subscriptionPlan: plan,
                billingCycle: cycle,
                subscriptionUpdatedAt: new Date().toISOString(),
                paystackReference: reference,
              },
              { merge: true }
            );
            console.log(`[Paystack Webhook] Activated ${plan} (${cycle}) for user ${userId} (ref ${reference})`);
          } catch (firestoreErr) {
            console.error("[Paystack Webhook] Failed to update Firestore:", firestoreErr);
          }
        } else {
          console.warn(`[Paystack Webhook] Verified ref ${reference}, but Firestore Admin SDK is unavailable.`);
        }
      } else {
        console.warn("[Paystack Webhook] Skipping charge.success with incomplete or mismatched metadata/amount:", {
          reference,
          currency,
          amount,
          hasUserId: Boolean(userId),
          plan,
          cycle,
        });
      }
    }

    return res.sendStatus(200);
  });

  app.use(express.json());

  // Initialise the AI Gateway usage tracker with Firestore (for durable usage records).
  // Falls back to in-memory only if Firestore is unavailable. The gateway itself
  // is loaded lazily on first request, so we don't fail boot if a provider key is missing.
  try {
    const { initUsageTracker, gateway } = await import('./services/ai-gateway');
    initUsageTracker(db);
    // Eagerly init the gateway so provider init errors surface at boot, not first request.
    gateway.getConfigs();
    console.log('[Server] AI Gateway initialised.');
  } catch (e) {
    console.error('[Server] AI Gateway failed to initialise:', e);
  }

  // Mount the multi-provider AI Gateway routes under /api/ai/gateway/*.
  // Every gateway route requires a verified Firebase ID token.
  try {
    const { mountGatewayRoutes } = await import('./services/ai-gateway/httpRoutes');
    app.use('/api/ai/gateway', (req, res, next) => {
      if (applySameOriginCors(req, res, 'GET, POST, OPTIONS', 'Origin, X-Requested-With, Content-Type, Accept, Authorization')) {
        return;
      }
      next();
    }, requireAuth);
    mountGatewayRoutes(app);
  } catch (e) {
    console.error('[Server] Failed to mount AI Gateway routes:', e);
  }

  // Initialize the funding scraper (daily cron + manual trigger endpoint) on long-lived servers only.
  // Serverless platforms like Vercel should trigger POST /api/scraper/run via scheduled cron jobs instead.
  if (!isVercel) {
    startScraper(db);
  }

  // API route to initialize a Paystack transaction using authoritative server-side pricing
  app.post("/api/paystack/initialize", requireAuth, paystackLimiter, async (req, res) => {
    try {
      const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
      if (!paystackSecret) {
        return res.status(500).json({ error: "PAYSTACK_SECRET_KEY environment variable is missing" });
      }

      const authUser = (req as express.Request & { user?: { uid?: string; email?: string } }).user;
      const uid = authUser?.uid;
      if (!uid) {
        return res.status(401).json({ error: "Unauthorized: Missing authenticated user" });
      }

      const { email, plan, cycle } = req.body as {
        email?: unknown;
        plan?: unknown;
        cycle?: unknown;
      };

      if (!isValidPaidPlan(plan)) {
        return res.status(400).json({ error: "Invalid subscription plan" });
      }
      const billingCycle: BillingCycle = isValidBillingCycle(cycle) ? cycle : "monthly";
      const customerEmail =
        typeof email === "string" && email.includes("@")
          ? email.trim()
          : authUser?.email;

      if (!customerEmail) {
        return res.status(400).json({ error: "A valid customer email is required" });
      }

      const amount = getPlanAmountInCents(plan, billingCycle);

      const response = await axios.post(
        "https://api.paystack.co/transaction/initialize",
        {
          email: customerEmail,
          amount,
          currency: PAYSTACK_CURRENCY,
          metadata: {
            userId: uid,
            plan,
            cycle: billingCycle,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
            "Content-Type": "application/json",
          },
        }
      );

      res.json(response.data);
    } catch (error: unknown) {
      const errObj = error as { response?: { data?: unknown }; message?: string };
      console.error("Paystack initialize error:", errObj.response?.data || errObj.message);
      res.status(500).json({ error: "Failed to initialize payment" });
    }
  });

  // API route to verify a Paystack transaction and securely update subscription
  app.post("/api/paystack/verify", requireAuth, paystackLimiter, async (req, res) => {
    try {
      const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
      if (!paystackSecret) {
        return res.status(500).json({ error: "PAYSTACK_SECRET_KEY environment variable is missing" });
      }

      const authUser = (req as express.Request & { user?: { uid?: string; email?: string } }).user;
      const uid = authUser?.uid;
      if (!uid) {
        return res.status(401).json({ error: "Unauthorized: Missing authenticated user" });
      }

      const { reference, plan, cycle } = req.body as {
        reference?: unknown;
        plan?: unknown;
        cycle?: unknown;
      };

      if (typeof reference !== "string" || !/^[A-Za-z0-9_-]{6,120}$/.test(reference)) {
        return res.status(400).json({ error: "Invalid or missing Paystack transaction reference" });
      }

      if (!isValidPaidPlan(plan)) {
        return res.status(400).json({ error: "Invalid subscription plan" });
      }

      const billingCycle: BillingCycle = isValidBillingCycle(cycle) ? cycle : "monthly";
      const expectedAmount = getPlanAmountInCents(plan, billingCycle);

      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
          },
        }
      );

      const verificationData = response.data as {
        status?: boolean;
        data?: {
          status?: string;
          amount?: number;
          currency?: string;
          metadata?: {
            userId?: string;
            plan?: PaidPlan;
            cycle?: BillingCycle;
          };
        };
      };

      // Ensure the payment was successful
      if (verificationData.status === true && verificationData.data?.status === "success") {
        // CRITICAL: verify currency, amount, and owner metadata match the authenticated caller
        const paidCurrency = verificationData.data.currency;
        if (paidCurrency !== PAYSTACK_CURRENCY) {
          console.error(`[Paystack] Currency mismatch: expected ${PAYSTACK_CURRENCY}, got ${paidCurrency} for ref ${reference}`);
          return res.status(400).json({
            error: "Currency mismatch — payment currency does not match expected ZAR currency",
          });
        }

        const paidAmount = verificationData.data.amount;
        if (paidAmount !== expectedAmount) {
          console.error(`[Paystack] Amount mismatch: expected ${expectedAmount}, got ${paidAmount} for ref ${reference}`);
          return res.status(400).json({
            error: "Amount mismatch — payment does not match expected plan price",
            expected: expectedAmount,
            paid: paidAmount,
          });
        }

        const metadataUserId = verificationData.data.metadata?.userId;
        if (metadataUserId && metadataUserId !== uid) {
          console.error(`[Paystack] User mismatch: token uid ${uid} tried to claim ref ${reference} owned by ${metadataUserId}`);
          return res.status(403).json({
            error: "Transaction does not belong to the signed-in account",
          });
        }

        // Securely update the authenticated user's subscription in Firestore
        let firestoreUpdated = false;
        if (db) {
          try {
            await db.collection(USERS_COLLECTION).doc(uid).set(
              {
                subscriptionPlan: plan,
                billingCycle,
                subscriptionUpdatedAt: new Date().toISOString(),
                paystackReference: reference,
              },
              { merge: true }
            );
            firestoreUpdated = true;
            console.log(`Updated subscription for user ${uid} to ${plan} (${billingCycle}) — verified R${expectedAmount / 100}`);
          } catch (firestoreErr) {
            console.warn("Payment verified by Paystack, but server-side Firestore write failed (client fallback will persist):", firestoreErr);
          }
        } else {
          console.warn("Payment verified, but Firestore Admin SDK is unavailable (client fallback will persist).");
        }

        return res.json({
          ...verificationData,
          verified: true,
          plan,
          cycle: billingCycle,
          firestoreUpdated,
        });
      }

      return res.status(400).json({ error: "Payment verification failed" });
    } catch (error: unknown) {
      const errObj = error as { response?: { data?: unknown }; message?: string };
      console.error("Paystack verify error:", errObj.response?.data || errObj.message);
      return res.status(500).json({ error: "Failed to verify payment" });
    }
  });

  // API route for Brand Sync (extract colors/fonts from URL)
  // SECURITY: SSRF-protected. Blocks private/internal IP ranges and metadata
  // endpoints, and — unlike before — re-validates every DNS resolution at
  // the actual connection step via a custom Agent, so a hostname that
  // resolves to a public IP now and a private one a moment later (DNS
  // rebinding) is still blocked, and so is a redirect straight into a
  // private host.
  app.post("/api/brand-sync", requireAuth, async (req, res) => {
    try {
      const { url } = req.body;
      if (!url) return res.status(400).json({ error: "URL is required" });

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch {
        return res.status(400).json({ error: "Invalid URL" });
      }
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return res.status(400).json({ error: "Only http/https URLs are allowed" });
      }

      // Fast literal check (handles raw IP literals and obvious local hostnames
      // before we even attempt a DNS lookup).
      const hostname = parsedUrl.hostname.toLowerCase();
      if (
        BLOCKED_HOSTNAMES.has(hostname) ||
        hostname.endsWith('.local') ||
        hostname.endsWith('.internal') ||
        (net.isIP(hostname) && isBlockedIp(hostname))
      ) {
        return res.status(400).json({ error: "Blocked host" });
      }

      const response = await axios.get(url, {
        timeout: 5000,
        maxContentLength: 1024 * 1024, // 1MB cap
        maxRedirects: 3,
        validateStatus: (s) => s === 200,
        // Every hop — including redirect targets — connects through this
        // agent, which re-resolves and re-checks the destination IP.
        httpAgent: safeHttpAgent,
        httpsAgent: safeHttpsAgent,
      });
      const html = typeof response.data === 'string' ? response.data : '';

      // Basic extraction of colors
      const hexRegex = /#([a-fA-F0-9]{6}|[a-fA-F0-9]{3})\b/g;
      const matches = html.match(hexRegex) || [];
      const colors = [...new Set(matches)].slice(0, 5); // top 5 colors

      res.json({
        primaryColor: colors[0] || '#4F46E5', // fallback indigo
        secondaryColor: colors[1] || '#06b6d4',
        accentColor: colors[2] || '#a855f7',
        font: 'font-sans'
      });
    } catch (error: any) {
      console.error("Brand sync error:", error.message);
      res.status(500).json({ error: "Failed to sync brand", details: error.message });
    }
  });

  // Presenton API proxy route
  // SECURITY: Requires a real, cryptographically-verified Firebase ID token
  // (not just a non-empty Bearer header), plus caps input size to prevent
  // abuse of the Presenton backend service.
  //
  // FIX (2026-06-28): the previous version only checked that the
  // Authorization header started with "Bearer " — any string would pass,
  // it never actually verified the token. This now calls
  // `adminAuth.verifyIdToken()`, which cryptographically validates the JWT
  // against Firebase. If the Admin SDK isn't configured, we fail CLOSED
  // (reject everything) rather than silently accepting unverified requests.
  app.post("/api/presenton/generate", requireAuth, async (req, res) => {
    try {
      const { businessPlan, template, deckType } = req.body;

      if (!businessPlan) {
        return res.status(400).json({
          error: "businessPlan is required"
        });
      }

      // Cap input at 50k chars to protect the Presenton service
      const MAX_PLAN_LENGTH = 50000;
      if (typeof businessPlan !== 'string' || businessPlan.length > MAX_PLAN_LENGTH) {
        return res.status(400).json({
          error: `businessPlan must be a string under ${MAX_PLAN_LENGTH} chars`,
          receivedLength: typeof businessPlan === 'string' ? businessPlan.length : 'non-string'
        });
      }

      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const idToken = authHeader.slice('Bearer '.length).trim();

      if (!adminAuth) {
        // We can't cryptographically verify the token without the Admin SDK,
        // so fail closed instead of accepting any non-empty header.
        console.warn('[Presenton] Rejecting request: Firebase Admin Auth is not initialized (FIREBASE_SERVICE_ACCOUNT_KEY missing).');
        return res.status(503).json({ error: "Auth verification unavailable. Set FIREBASE_SERVICE_ACCOUNT_KEY." });
      }

      let uid: string;
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        uid = decoded.uid;
      } catch (e: any) {
        console.warn('[Presenton] Token verification failed:', e?.message || e);
        return res.status(401).json({ error: "Invalid or expired authentication token" });
      }

      const presentonUrl = process.env.PRESENTON_URL || "http://localhost:5000";

      const prompt = `
Create a professional investor pitch deck.

Deck Type:
${deckType || "Investor Pitch Deck"}

Use this business plan:

${businessPlan}

Include these slides:

1. Cover
2. Problem
3. Solution
4. Market Opportunity
5. Business Model
6. Funding Request
7. Financial Projections
8. Social Impact
9. Team
10. Closing
`;

      console.log(`[Presenton] Generating deck for verified user ${uid}`);

      const response = await axios.post(
        `${presentonUrl}/api/generate`,
        {
          prompt,
          template: template || "stacfund-template"
        },
        {
          timeout: 120000, // 2 min — Presenton can be slow
          maxContentLength: 10 * 1024 * 1024, // 10MB response cap
        }
      );

      res.json(response.data);

    } catch (error: any) {
      console.error("Presenton generation error:", error.response?.data || error.message);
      res.status(500).json({
        error: "Failed to generate presentation",
        details: error.response?.data
      });
    }
  });

  // Manual scraper trigger — admin-only. Useful for testing or forcing a
  // refresh outside the daily cron schedule. Returns immediately and runs
  // the scraper in the background (can take 10+ minutes for all 37 sites).
  app.post("/api/scraper/run", async (req, res) => {
    // Basic admin check: requires a secret header set in env
    const adminSecret = process.env.ADMIN_API_SECRET;
    if (!adminSecret || req.headers['x-admin-secret'] !== adminSecret) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    // Fire-and-forget — don't block the request
    runAdvancedScraper().catch(e => console.error('[Scraper] Manual run failed:', e));
    res.json({ status: 'started', message: 'Scraper running in background' });
  });

  // ─── User alert preferences ───────────────────────────────────────────────
  // Each signed-in user can opt into email / push / WhatsApp alerts for
  // new funding matches. The doc lives at users/{uid}/alert_prefs/main.
  // Firestore rules block browser writes to anything outside users/{uid}/*
  // owned by the caller, so this endpoint is just a thin wrapper that
  // validates the body shape.
  app.get("/api/alerts/prefs", requireAuth, async (req, res) => {
    if (!db) return res.status(503).json({ error: "Database is not configured" });
    const uid = (req as any).user?.uid as string | undefined;
    if (!uid) return res.status(401).json({ error: "No user on token" });
    try {
      const prefs = await getAlertPrefs(db, uid);
      res.json(prefs);
    } catch (e: any) {
      console.error("[Alerts] GET /prefs failed:", e);
      res.status(500).json({ error: "Could not read alert preferences" });
    }
  });

  app.put("/api/alerts/prefs", requireAuth, async (req, res) => {
    if (!db) return res.status(503).json({ error: "Database is not configured" });
    const uid = (req as any).user?.uid as string | undefined;
    if (!uid) return res.status(401).json({ error: "No user on token" });
    const body = req.body ?? {};
    // Whitelist + normalise. Unknown keys are dropped; required booleans
    // default to false; phone numbers are stripped to digits-with-plus.
    const prefs: Record<string, unknown> = {
      emailOptIn: Boolean(body.emailOptIn),
      whatsappOptIn: Boolean(body.whatsappOptIn),
      pushOptIn: Boolean(body.pushOptIn),
      whatsappNumber: typeof body.whatsappNumber === 'string' && body.whatsappNumber.trim()
        ? ('+' + body.whatsappNumber.replace(/[^\d]/g, '')) // e.g. +27821234567
        : null,
      email: typeof body.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
        ? body.email.trim().toLowerCase()
        : null,
      digest: body.digest === 'daily' ? 'daily' : 'immediate',
      updated_at: new Date().toISOString(),
    };
    try {
      await db.collection('users').doc(uid).collection('alert_prefs').doc('main').set(prefs, { merge: true });
      res.json(prefs);
    } catch (e: any) {
      console.error("[Alerts] PUT /prefs failed:", e);
      res.status(500).json({ error: "Could not save alert preferences" });
    }
  });

  // Register a device token for push notifications. Called by the browser
  // when it gets an FCM token. Token lives at users/{uid}/device_tokens/{token}.
  app.post("/api/alerts/device-token", requireAuth, async (req, res) => {
    if (!db) return res.status(503).json({ error: "Database is not configured" });
    const uid = (req as any).user?.uid as string | undefined;
    if (!uid) return res.status(401).json({ error: "No user on token" });
    const token = typeof req.body?.token === 'string' ? req.body.token.trim().slice(0, 500) : '';
    if (!token) return res.status(400).json({ error: "token is required" });
    try {
      await db.collection('users').doc(uid).collection('device_tokens').doc(token).set({
        token,
        registered_at: new Date().toISOString(),
        platform: typeof req.body?.platform === 'string' ? req.body.platform.slice(0, 30) : 'web',
      });
      res.json({ ok: true });
    } catch (e: any) {
      console.error("[Alerts] POST /device-token failed:", e);
      res.status(500).json({ error: "Could not register device token" });
    }
  });

  // ─── Stock Photos API (Pexels + Pixabay proxy) ────────────────────────────
  // Provides a unified endpoint for the client to search stock photos from
  // both Pexels and Pixabay in parallel. Used as a fallback (or alternative)
  // to AI image generation (Imagen) for pitch deck slides.
  //
  // Why server-side proxy (not direct client calls):
  //   1. API keys stay server-side — never exposed to the browser
  //   2. requireAuth middleware prevents anonymous quota burn
  //   3. stockPhotosLimiter caps each authenticated user at 20 req/min —
  //      Pexels/Pixabay quotas are shared app-wide, not per-user, so one
  //      runaway client loop could otherwise exhaust them for everyone
  //   4. Parallel fetch + merge happens server-side (one round-trip for client)
  //
  // Required env vars (both optional — route returns empty array if missing):
  //   PEXELS_API_KEY  — get one free at https://www.pexels.com/api/
  //   PIXABAY_API_KEY — get one free at https://pixabay.com/api/docs/
  app.all("/api/stock-photos/search", requireAuth, stockPhotosLimiter, async (req, res) => {
    try {
      const bodyQuery = req.body?.query || req.body?.q;
      const urlQuery = req.query?.query || req.query?.q;
      const query = bodyQuery || urlQuery;

      const bodyOrientation = req.body?.orientation;
      const urlOrientation = req.query?.orientation;
      const orientation = bodyOrientation || urlOrientation || 'landscape';

      const bodyPerPage = req.body?.perPage || req.body?.per_page;
      const urlPerPage = req.query?.perPage || req.query?.per_page;
      const perPage = bodyPerPage || urlPerPage || 15;

      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'query is required' });
      }
      // Cap perPage to prevent abuse (both APIs allow up to 80/page)
      const safePerPage = Math.min(Math.max(Number(perPage) || 15, 1), 30);
      const safeOrientation = orientation === 'portrait' ? 'portrait' : 'landscape';
      const safeQuery = String(query).slice(0, 100).trim();
      if (!safeQuery) return res.status(400).json({ error: 'query must not be empty' });

      const pexelsKey = process.env.PEXELS_API_KEY;
      const pixabayKey = process.env.PIXABAY_API_KEY;

      // Run both searches in parallel. If a key is missing, that source is skipped.
      const [pexelsResults, pixabayResults] = await Promise.allSettled([
        pexelsKey ? searchPexels(pexelsKey, safeQuery, safeOrientation, safePerPage) : Promise.resolve([]),
        pixabayKey ? searchPixabay(pixabayKey, safeQuery, safeOrientation, safePerPage) : Promise.resolve([]),
      ]);

      const pexelsPhotos = pexelsResults.status === 'fulfilled' ? pexelsResults.value : [];
      const pixabayPhotos = pixabayResults.status === 'fulfilled' ? pixabayResults.value : [];

      // Log failures for debugging (don't fail the whole request — partial results are useful)
      if (pexelsResults.status === 'rejected') {
        console.warn('[Stock Photos] Pexels search failed:', pexelsResults.reason?.message);
      }
      if (pixabayResults.status === 'rejected') {
        console.warn('[Stock Photos] Pixabay search failed:', pixabayResults.reason?.message);
      }

      // Interleave results from both sources so the user sees variety
      const merged: StockPhoto[] = [];
      const maxLen = Math.max(pexelsPhotos.length, pixabayPhotos.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < pexelsPhotos.length) merged.push(pexelsPhotos[i]);
        if (i < pixabayPhotos.length) merged.push(pixabayPhotos[i]);
      }

      res.json({
        photos: merged,
        sources: {
          pexels: pexelsResults.status === 'fulfilled',
          pixabay: pixabayResults.status === 'fulfilled',
        },
      });
    } catch (error: any) {
      console.error('[Stock Photos] Search error:', error.message);
      res.status(500).json({ error: 'Failed to search stock photos', details: error.message });
    }
  });

  // ─── Business plan PDF export (text-based, Chromium print) ───────────────
  // The client sends the fully-paginated, inline-styled page HTML as a
  // text/plain body (express.json skips it; this route parses it with a
  // larger limit). Chromium prints it to a real A4 text PDF — selectable,
  // searchable, a fraction of image-PDF size. Each .pdf-page div maps to
  // exactly one A4 page via the embedded @page CSS.
  app.post(
    "/api/plan/export-pdf",
    requireAuth,
    express.text({ type: ['text/plain', 'text/plain; charset=utf-8'], limit: '32mb' }),
    async (req, res) => {
      try {
        // Enforce paid-tier visual export gate server-side when Firestore Admin is available
        const uid = (req as express.Request & { user?: { uid?: string } }).user?.uid;
        if (db && uid) {
          try {
            const snap = await db.collection(USERS_COLLECTION).doc(uid).get();
            if (snap.exists) {
              const plan = (snap.data() as { subscriptionPlan?: string } | undefined)?.subscriptionPlan;
              if (!canUseVisualExports(plan)) {
                return res.status(403).json({
                  error: 'Branded PDF export requires an Orbital or Constellation subscription.',
                });
              }
            }
          } catch {
            // Proceed if Admin SDK read is unavailable in preview
          }
        }

        const html = typeof req.body === 'string' ? req.body : '';
        if (!html || html.length < 200) {
          return res.status(400).json({ error: 'Empty document — nothing to export.' });
        }
        if (html.length > 30_000_000) {
          return res.status(413).json({ error: 'Document too large to render.' });
        }

        const filename =
          String(req.query.filename || 'Business_Plan.pdf')
            .replace(/[^\w.\- ]/g, '')
            .slice(0, 140) || 'Business_Plan.pdf';

        if (isVercel) {
          return res.status(503).json({
            error: 'Server-side Chromium PDF rendering is unavailable on serverless hosting; using browser PDF export.',
          });
        }

        let browser: { newPage: () => Promise<any>; close: () => Promise<void> } | null = null;
        try {
          const { chromium } = await import('playwright');
          browser = await chromium.launch(getChromiumLaunchOptions());
          const page = await browser.newPage();
          await page.setContent(html, { waitUntil: 'networkidle', timeout: 90_000 });

          // Ensure web fonts (Source Serif 4 / Inter) are fully loaded before print.
          await page.evaluate(() => {
            const d = document as Document & { fonts?: { ready: Promise<unknown> } };
            return d.fonts ? d.fonts.ready.then(() => undefined) : Promise.resolve();
          });

          await page.emulateMedia({ media: 'print' });
          const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
          });

          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
          res.setHeader('Content-Length', pdfBuffer.length);
          return res.send(pdfBuffer);
        } finally {
          if (browser) await browser.close().catch(() => undefined);
        }
      } catch (error: any) {
        console.error('[Plan Export] PDF rendering failed:', error?.message || error);
        return res.status(500).json({ error: 'PDF rendering failed on the server. Try again or use the image-PDF fallback.' });
      }
    }
  );

  // ─── Word (.docx) exports — plan + proposal ──────────────────────────────
  // Same transport pattern as the PDF export above: the typed document JSON
  // arrives as a text/plain body (bypasses the global express.json 100kb
  // limit; this route parses it with an explicit larger limit), and the
  // server builds a real, fully editable .docx with the `docx` package.
  // requireAuth prevents anonymous build-quota burn.
  const sanitizeDocxBrand = (raw: any): {
    businessName?: string;
    tagline?: string;
    logoDataUrl?: string;
    logoWidth?: number;
    logoHeight?: number;
    accentColor?: string;
  } | undefined => {
    if (!raw || typeof raw !== 'object') return undefined;
    const logo = String(raw.logoDataUrl || '');
    const safeLogo =
      /^data:image\/(png|jpe?g);base64,/i.test(logo) && logo.length < 600_000 ? logo : undefined;
    const accent = /^#?[0-9a-fA-F]{6}$/.test(String(raw.accentColor || '').trim())
      ? String(raw.accentColor).trim()
      : undefined;
    return {
      businessName: raw.businessName ? String(raw.businessName).slice(0, 120) : undefined,
      tagline: raw.tagline ? String(raw.tagline).slice(0, 200) : undefined,
      logoDataUrl: safeLogo,
      logoWidth: Number(raw.logoWidth) || undefined,
      logoHeight: Number(raw.logoHeight) || undefined,
      accentColor: accent,
    };
  };

  const resolveDocxPlainTextOnly = async (req: express.Request, requestedPlainText: boolean): Promise<boolean> => {
    if (requestedPlainText) return true;
    const uid = (req as express.Request & { user?: { uid?: string } }).user?.uid;
    if (db && uid) {
      try {
        const snap = await db.collection(USERS_COLLECTION).doc(uid).get();
        if (snap.exists) {
          const plan = (snap.data() as { subscriptionPlan?: string } | undefined)?.subscriptionPlan;
          return !canUseVisualExports(plan);
        }
      } catch {
        // Fallback to requested flag if Admin SDK read is unavailable in preview
      }
    }
    return false;
  };

  app.post(
    "/api/plan/export-docx",
    requireAuth,
    express.text({ type: ['text/plain', 'text/plain; charset=utf-8'], limit: '12mb' }),
    async (req, res) => {
      try {
        let payload: any;
        try {
          payload = JSON.parse(typeof req.body === 'string' ? req.body : '{}');
        } catch {
          return res.status(400).json({ error: 'Malformed request body.' });
        }
        const plan = payload?.plan;
        if (!plan || !Array.isArray(plan.chapters) || !plan.chapters.length) {
          return res.status(400).json({ error: 'No business plan document supplied.' });
        }
        if (JSON.stringify(plan).length > 10_000_000) {
          return res.status(413).json({ error: 'Plan too large to convert.' });
        }

        const filename =
          String(req.query.filename || 'Business_Plan.docx').replace(/[^\w.\- ]/g, '').slice(0, 140) ||
          'Business_Plan.docx';

        const plainTextOnly = await resolveDocxPlainTextOnly(req, Boolean(payload?.plainTextOnly));
        const { planDocxBuffer } = await import('./services/docx/planDocx');
        const buffer = await planDocxBuffer(
          plan,
          plainTextOnly ? undefined : sanitizeDocxBrand(payload?.brand),
          { plainTextOnly }
        );

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', buffer.length);
        return res.send(buffer);
      } catch (error: any) {
        console.error('[Plan Export] DOCX build failed:', error?.message || error);
        return res.status(500).json({ error: 'Word export failed on the server. Please try again.' });
      }
    }
  );

  app.post(
    "/api/proposal/export-docx",
    requireAuth,
    express.text({ type: ['text/plain', 'text/plain; charset=utf-8'], limit: '6mb' }),
    async (req, res) => {
      try {
        let payload: any;
        try {
          payload = JSON.parse(typeof req.body === 'string' ? req.body : '{}');
        } catch {
          return res.status(400).json({ error: 'Malformed request body.' });
        }
        const proposal = payload?.proposal;
        if (!proposal || !Array.isArray(proposal.sections)) {
          return res.status(400).json({ error: 'No proposal document supplied.' });
        }

        const filename =
          String(req.query.filename || 'Funding_Proposal.docx').replace(/[^\w.\- ]/g, '').slice(0, 140) ||
          'Funding_Proposal.docx';

        const plainTextOnly = await resolveDocxPlainTextOnly(req, Boolean(payload?.plainTextOnly));
        const { proposalDocxBuffer } = await import('./services/docx/proposalDocx');
        const buffer = await proposalDocxBuffer(
          proposal,
          plainTextOnly ? undefined : sanitizeDocxBrand(payload?.brand),
          { plainTextOnly }
        );

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', buffer.length);
        return res.send(buffer);
      } catch (error: any) {
        console.error('[Proposal Export] DOCX build failed:', error?.message || error);
        return res.status(500).json({ error: 'Word export failed on the server. Please try again.' });
      }
    }
  );

  // On Vercel, static assets & SPA fallback are served directly by Vercel's CDN via vercel.json
  if (!isVercel) {
    if (process.env.NODE_ENV !== "production") {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*all", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  return app;
}

export function getApp(): Promise<express.Express> {
  if (!cachedAppPromise) {
    cachedAppPromise = createApp();
  }
  return cachedAppPromise;
}

if (!isVercel) {
  const PORT = Number(process.env.PORT) || 3000;
  getApp()
    .then((app) => {
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
