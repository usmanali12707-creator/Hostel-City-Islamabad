# Deployment Report — Hostel City Islamabad

## Current Hosting Environment
- **Platform**: AI Studio managed full-stack preview (Node.js + Express + Vite 8 + Cloud Firestore).
- **Development Server**: `npm run dev` (`tsx server.ts` on port `3000`, host `0.0.0.0`).
- **Production Build Command**: `npm run build` (`vite build && esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=server.js`).
- **Production Start Command**: `npm start` (`node server.js`).
- **Build Verification**: Both `compile_applet` and `tsc --noEmit` succeeded with exit code 0.

## External Deployment Notes (Vercel vs Full-Stack Node)
- Because this application runs a persistent Express backend (`server.ts`) for admin authentication, rate limiting, security headers, backup exports, and `@google/genai` orchestration, the recommended production targets are **Cloud Run**, **Render**, **Railway**, or **Vercel with serverless API route conversion** (note: in-memory admin sessions and rate limits require a shared store such as Redis/Upstash on multi-instance or serverless deployments).
- Do not rely on ephemeral deployment filesystems for permanent data or backups. All persistent data lives in Cloud Firestore.

## Required Production Environment Variables
1. `GEMINI_API_KEY`: Server-side Gemini API key (configured via Secrets panel).
2. `APP_URL`: Live HTTPS production domain (used for trusted CORS checks).
3. `ADMIN_USERNAME`: Persistent Admin Portal username.
4. `ADMIN_PASSWORD`: Persistent Admin Portal password (hashed via salted `scrypt` in memory on boot).
5. `ALLOWED_ORIGINS` *(optional)*: Comma-separated additional trusted origins.

## Post-Deploy Checklist
- Sign into `/admin` and verify `GET /api/auth/admin/status` reports `source: "env"`.
- Sign in with your verified Google admin account (`m.ramzan.cpecc@gmail.com`) and run **Seed Demo Listings to Firestore** (or add live Islamabad listings).
- Add the production domain to **Firebase Authentication -> Authorized domains**.
- Verify `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/sw.js`, and `/api/health` return HTTP 200 on the live HTTPS domain.
