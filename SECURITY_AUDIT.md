# Security Audit — 18 Locks Report

Secret handling rule applied: zero complete secrets printed anywhere in this document.

| # | Lock | Status | File / Evidence | Risk & Fix |
|---|---|---|---|---|
| 1 | API keys & secrets | PASS | `server.ts` reads `process.env.GEMINI_API_KEY`; no `VITE_` secret prefix; no API key input UI. Firebase web config in `firebase-applet-config.json` contains scoped public web config (`apiKey` prefix `AIz...`, length 39). | Low. Keep server secrets solely in environment variables. |
| 2 | Environment files | PASS | `.gitignore` lines 7–8 ignore `.env*` while allowing `!.env.example`. `.env.example` contains only placeholders. | Low. |
| 3 | Admin routes | PASS | `server.ts` `requireAdmin` enforces Bearer token on `/api/auth/admin/me`, `/api/admin/ai-stats`, `/api/admin/backup/export`. Live check returned HTTP 401 unauthenticated and HTTP 403 for unauthenticated `scope: "admin"` AI requests. | Low. |
| 4 | User data isolation | PASS | `firestore.rules` restricts `/users/{userId}` `get` to `isOwner(userId) || isAdmin()`, `list` to `isAdmin()`, and `/conversations/{id}` to owner or admin. | Low. |
| 5 | Input validation | PASS | `src/shared/validation.ts`, `server.ts` length clamping & field stripping, and `firestore.rules` `isValid[Entity]` helpers on create/update with bounded strings and arrays. | Low. |
| 6 | Password security | PASS | `server.ts` uses Node `crypto.scryptSync` with random 16-byte salt and `crypto.timingSafeEqual` verification. Zero plaintext credentials committed. | Low. |
| 7 | XSS protection | PASS | React JSX escaping across all views; zero `dangerouslySetInnerHTML`/`innerHTML`; `isSafeHttpUrl` blocks `javascript:` and `data:` schemes on external links. | Low. |
| 8 | Brute-force protection | PASS | `server.ts` sliding-window IP rate limiter: 10 login attempts / 15 min, 5 setup attempts / 15 min, 30 AI requests / min. | Medium on multi-instance scale (in-memory store resets on restart). Migrate limiter to Redis/KV for multi-region scale. |
| 9 | API authorization | PASS | Every protected Express endpoint validates session token; Firestore rules require `email_verified == true` and block non-admins from publishing or approving events. | Low. |
| 10 | CORS | PASS | `server.ts` checks `Origin` against same host, `APP_URL`, and `ALLOWED_ORIGINS`. Never emits wildcard `*` with credentials. | Low. |
| 11 | Security headers | PASS | `server.ts` verified via `curl -sI`: sets `Content-Security-Policy` (with `frame-ancestors`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS in HTTPS prod; `X-Powered-By` disabled. | Low. Consider tightening `unsafe-inline`/`unsafe-eval` with nonces for external production deployment. |
| 12 | Production configuration | PASS | Express runs cleanly in `NODE_ENV=production` via `node server.js`; unknown `/api/*` routes return JSON 404. No test/debug routes exposed. | Low. |
| 13 | Dependencies | PASS (with note) | `bun audit` ran: 3 moderate transitive advisories inside build/lint tooling only (`vite-plugin-pwa > workbox-build > glob@11.1.0` and `eslint > minimatch`); zero critical/high runtime vulnerabilities. | Low (dev/build-time only). Monitor upstream `workbox-build` and `eslint` updates. |
| 14 | Dead code | PASS | `DRAFT_firestore.rules` removed after final audit. Clean modular file structure. | Low. |
| 15 | File uploads | NOT APPLICABLE | No binary file upload endpoints exist in this build; images use neutral architectural placeholders until a managed Cloud Storage upload pipeline is added. | N/A. |
| 16 | Database security | PASS | `firestore.rules` deployed via `fax.DeployRules`; ESLint security rules check exited 0; default-deny catch-all first; strict Event approval gate. | Low. Review rules again if adding new collections or user roles. |
| 17 | Git history | NOT APPLICABLE | Container workspace has no exposed `.git` history to scan locally in this session. Verify repository history with `gitleaks` or GitHub Secret Scanning before making repo public. | Medium until scanned externally. |
| 18 | Full security review | PASS | End-to-end tests verified: unauthenticated admin stats → `401`; unauthenticated admin AI scope → `403`; user AI call stripped unpublished pending event even when sent in payload (`200` returned only approved/published records). | Low. Remember to set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in hosting secrets before public launch. |
