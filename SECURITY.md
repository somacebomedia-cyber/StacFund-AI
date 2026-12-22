# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.0.x` | Yes |
| `< 1.0.0` | No |

---

## Reporting a Vulnerability

StacFund AI handles sensitive entrepreneur business profiles, compliance documents, and subscription payment flows. We take security reports seriously.

- **Do not open a public GitHub issue** for security vulnerabilities.
- Report vulnerabilities privately via email to **somacebomedia@gmail.com** with the subject line `[SECURITY] StacFund AI — <brief summary>`.
- Include reproduction steps, affected endpoints or files, potential impact, and any suggested remediation.

### Response Timeline

- **Initial acknowledgement:** within **72 hours**
- **Triage & remediation / advisory:** target within **30 days** (critical auth, payment, or data exposure issues are prioritized immediately)

---

## Secret & Key Rotation Guidance

Never commit secrets to version control. If a credential is ever suspected of exposure, rotate it immediately and redeploy:

1. **`PAYSTACK_SECRET_KEY`**
   - Regenerate the Live Secret Key in the Paystack Dashboard → Settings → API Keys & Webhooks.
   - Update `PAYSTACK_SECRET_KEY` in Vercel / production environment variables and redeploy.
   - Audit recent transactions and webhook logs in Paystack.

2. **`GEMINI_API_KEY` (and fallback provider keys: `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `HF_API_TOKEN`)**
   - Revoke the compromised key in Google AI Studio / Google Cloud Console (or the respective provider console) and generate a new key.
   - Update the environment variable on the server host and redeploy.

3. **`FIREBASE_SERVICE_ACCOUNT_KEY`**
   - Delete the compromised private key in Google Cloud Console → IAM & Admin → Service Accounts → Keys.
   - Generate a new JSON key, update `FIREBASE_SERVICE_ACCOUNT_KEY` in production env vars, and redeploy.
   - Review Firestore audit logs for unauthorized privilege or plan modifications.

4. **`ADMIN_API_SECRET`**
   - Generate a new high-entropy random secret (`openssl rand -hex 32`).
   - Update `ADMIN_API_SECRET` in both the production server environment and any scheduled job callers (e.g., Cloud Scheduler `x-admin-secret` header).

5. **Firebase Web API Key (`firebase-applet-config.json`)**
   - Firebase Web API keys are public identifiers by design, but **must** be restricted in Google Cloud Console → Credentials to authorized HTTP referrers (production and preview domains only) and restricted to required APIs (Identity Toolkit, Cloud Firestore, Firebase Cloud Messaging).
