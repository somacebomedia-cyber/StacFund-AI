# StacFund AI

**StacFund AI** is a business funding assistant built for South African entrepreneurs and SMEs. It simplifies discovering, matching, preparing, and tracking grant, loan, and equity applications using 37 verified built-in South African funding records alongside AI-powered drafting and document tools.

> **Proprietary Software** — Copyright © 2026 StacFund / Somacebo Media. All rights reserved.

---

## Core Features

- **Funding Explorer & AI Matching**: Browse and filter 37 verified South African funding programmes (grants, loans, DFIs, equity, and competitions) with profile-driven eligibility matching.
- **Application Tracker & Autofill**: Step-by-step application workflows, PDF form autofill, compliance tracking, and status monitoring.
- **Document Vault**: Secure upload, storage, and management of supporting SME compliance documents (CIPC, SARS, B-BBEE, financials).
- **AI Funding Copilot**: Context-aware funding assistant backed by a resilient multi-provider AI gateway (Gemini primary with automatic Groq, OpenRouter, and Hugging Face fallbacks).
- **Business Plan & Proposal Studios**: Long-form Business Plan Studio, Pitch Deck Builder (PDF & PPTX export), and Brand Kit tools.
- **Freemium Subscriptions & Alerts**: Paystack subscription checkout (Free / Pro / Business) plus in-app, email, WhatsApp, and push deadline/match alerts.
- **Mobile-First PWA**: Dark glassmorphism interface designed as an installable Progressive Web App.

---

## Architecture Overview

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 6, TypeScript 5.8, Tailwind CSS 3.4, Lucide Icons |
| Backend | Express 5 (`server.ts`, deployed via `api/index.ts` on Vercel) |
| Auth & Database | Firebase Authentication & Cloud Firestore (Admin SDK for server writes) |
| AI Gateway | Server-side Gemini proxy (`@google/genai`) with Groq / OpenRouter / HF fallback chain |
| Payments | Paystack (`react-paystack` on client; server-side transaction verification & webhook) |
| Hosting | Vercel (frontend static output + serverless Express API) |

---

## Quickstart

### Prerequisites
- **Node.js `>= 20`** (Node 22 recommended)
- **npm** (canonical package manager; `.npmrc` sets `legacy-peer-deps=true` — do not use yarn, pnpm, or bun)

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Fill in your keys in .env (never commit .env)

# 3. Run the development server (Express + Vite on http://localhost:3000)
npm run dev
```

---

## Environment Variables Reference

All variables are declared in `.env.example`. Never commit real secret values.

| Variable | Scope | Required | Purpose |
|---|---|---|---|
| `VITE_PAYSTACK_PUBLIC_KEY` | Client | For payments | Paystack public key for checkout popups |
| `PAYSTACK_SECRET_KEY` | Server | For payments | Paystack secret key for backend verification & webhooks |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server | Recommended | Unformatted JSON service account key for server-side subscription & alert writes |
| `GEMINI_API_KEY` | Server | Required | Primary AI provider key |
| `GROQ_API_KEY` | Server | Optional | Free fallback AI provider |
| `OPENROUTER_API_KEY` | Server | Optional | Free fallback AI provider |
| `HF_API_TOKEN` | Server | Optional | Free fallback AI provider |
| `STACFUND_ENABLE_PAID_AI` | Server | Optional | Set `true` to enable paid AI models (default `false`) |
| `PRESENTON_URL` | Server | Optional | URL for Presenton presentation service (default `http://localhost:5000`) |
| `PEXELS_API_KEY` | Server | Optional | Stock photo fallback for pitch decks |
| `PIXABAY_API_KEY` | Server | Optional | Stock photo fallback for pitch decks |
| `ADMIN_EMAILS` | Server | Recommended | Comma-separated verified Firebase Auth emails with admin access |
| `ADMIN_UIDS` | Server | Optional | Comma-separated Firebase UIDs with admin access |
| `VITE_ADMIN_EMAILS` | Client | Optional | UI hint only (server enforces `ADMIN_EMAILS`/`ADMIN_UIDS`) |
| `ADMIN_API_SECRET` | Server | Recommended | Secret header (`x-admin-secret`) for scheduled scraper runs |
| `GEMINI_EXTRACTION_MODEL` | Server | Optional | Override Gemini model for poster/PDF extraction |
| `TELEGRAM_BOT_TOKEN` | Server | Optional | Admin Telegram bot notifications for new scraped funding drafts |
| `TELEGRAM_CHAT_ID` | Server | Optional | Target Telegram chat ID for admin alerts |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ALERT_FROM_EMAIL` | Server | Optional | SMTP settings for user email alerts |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | Server | Optional | Twilio WhatsApp Business API user alerts |
| `FCM_SERVER_KEY` | Server | Optional | Legacy FCM push key (optional when `FIREBASE_SERVICE_ACCOUNT_KEY` is configured) |

---

## Firebase Setup

- **Project ID:** `fundhubv1-fixed`
- **Firestore Database ID:** `ai-studio-stacfund-949c9cb0-2c9d-4d62-bf13-b53c5576477d` (defined in `firebase-applet-config.json`)
- **Security Rules:** `firestore.rules` enforces default-deny access, ownership checks, input validation, and blocks self-escalation of admin roles or paid plans.
- Deploy rules against the configured Firestore database (ensure your `firebase.json` maps the named database above before running `firebase deploy --only firestore:rules`, or deploy via the Firebase / AI Studio console).
- Restrict the public Firebase Web API key in Google Cloud Console → Credentials using HTTP referrer restrictions (production and preview domains only) and API restrictions (Identity Toolkit, Firestore, FCM).

---

## Paystack Setup

1. Set `VITE_PAYSTACK_PUBLIC_KEY` and `PAYSTACK_SECRET_KEY` in your hosting environment.
2. Configure `FIREBASE_SERVICE_ACCOUNT_KEY` so verified payments can update the user's subscription tier in Firestore server-side.
3. Point the Paystack webhook URL in the Paystack Dashboard to your production domain's verification endpoint.

---

## Vercel Deployment Notes

- Configured via `vercel.json` (`buildCommand: "vite build"`, `outputDirectory: "dist"`, serverless Express entry at `api/index.ts` with `maxDuration: 60`).
- **Playwright:** Listed in `package.json` for full Node.js hosts; browser scraping is automatically disabled on Vercel via runtime detection (`isVercel`).
- Security headers (HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) are configured in `vercel.json`.

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start Express + Vite dev server on port 3000 |
| `npm run build` | Build client bundle (`dist/`) and server bundle (`dist/server.cjs`) |
| `npm run start` | Run the compiled production server (`node dist/server.cjs`) |
| `npm run preview` | Preview the Vite client production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run verify:records` | Validate all 37 built-in funding records for publishability |
| `npm run verify:plan` | Verify the Business Plan generation engine |
| `npm run verify:studio` | Verify pitch deck & studio upgrade pipelines |
| `npm run smoke:gateway` | Smoke-test the multi-provider AI gateway |

---

## Security

Please review [`SECURITY.md`](./SECURITY.md) for vulnerability disclosure procedures and secret rotation guidance.
