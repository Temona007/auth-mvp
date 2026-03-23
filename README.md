# DEVICEBOUND™ MVP

Device-bound authorization using biometrics and cryptographic signatures.

## Flow

1. **Scan / Enter** — QR code or agreement ID (e.g. `NDA-001`)
2. **View Agreement** — Summary with terms
3. **Biometric Auth** — Simulated gate (WebAuthn-ready for production)
4. **Sign** — ECDSA P-256 device-bound signature (Web Crypto API)
5. **Pass** — QR pass + verification token
6. **Verify** — `/api/verify` or [Verify Pass](/verify.html)

## Demo Agreements

| ID | Type |
|----|------|
| NDA-001 | Non-Disclosure Agreement |
| EVENT-002 | Conference Access Pass |
| CONSENT-003 | Data Processing Consent |

## Local Development

```bash
npm run dev
```

This starts a local server at http://localhost:3000 with:
- Static files (HTML, CSS, JS)
- `/api/verify` endpoint

For production-like testing with Vercel serverless, run `vercel dev` (requires `vercel login`).

## Deploy to Vercel

```bash
vercel
```

## Tech Stack

- HTML / CSS / JS (vanilla)
- Web Crypto API (ECDSA P-256)
- QRCode.js
- Demo data (replace with Supabase in production)
