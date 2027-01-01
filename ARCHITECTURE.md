# Architecture — Hostel City Islamabad

## System Overview
One shared React 19 + Vite 8 + Tailwind v4 SPA bundled as both a responsive website and an installable Progressive Web App, backed by an Express backend (`server.ts`) and Cloud Firestore + Firebase Auth.

## Layer Breakdown
- **Presentation (`src/App.tsx`, `src/components/*`)**:
  - Floating sticky top bar, mobile thumb-zone navigation (combined fixed height `<= 112px`).
  - `PublicPages.tsx`: Discovery catalog with debounced search, filters, detail drawers, Google Maps directions links, and strict `approvalStatus == 'approved' && isPublished == true` event filtering.
  - `AdminPortal.tsx` (lazy-loaded): Server-authenticated admin workspace with Events Approval Queue, CRUD tables, AI management, AdSense placement controls, and backup export.
  - `AIAssistant.tsx`: Centralized drawer & full-page chat grounded in live authorized records with clickable inline listing cards.
- **Backend API (`server.ts`)**:
  - `GET /api/health`: Service & AI key readiness check.
  - `GET /api/auth/admin/status`: Reports env vs first-run setup state.
  - `POST /api/auth/admin/setup`: One-time first-run credential claim (salted `scrypt`).
  - `POST /api/auth/admin/login` / `logout` / `GET /api/auth/admin/me`: Expiring random Bearer session tokens (2-hour TTL).
  - `GET /api/admin/ai-stats`: Protected anonymized AI query counts and unanswered question log.
  - `POST /api/admin/backup/export`: Protected JSON/CSV archive builder with SHA-256 integrity hash.
  - `POST /api/ai/chat`: Server-side `@google/genai` (`gemini-helium`, `store: false`) with strict RBAC field stripping and ID validation.
- **Persistence (`firestore.rules`, `firebase-blueprint.json`, `src/lib/firestoreRepo.ts`)**:
  - Collections: `users`, `admins`, `hostels`, `restaurants`, `services`, `rides`, `events`, `reviews`, `conversations`, `advertisements`, `platform_settings`.
  - Public queries strictly bound with `where(...)` clauses matching security rules and `limit(...)`.

## Design System
- Neutral minimalist palette: `#FAFAFA` canvas, `#FFFFFF` cards, `#E5E5E5` 1px borders, `#0A0A0A` primary ink, `#303030`/`#525252` secondary ink, `#111827` Slate Black accent.
- Typeface: `Inter` with `tabular-nums` for PKR pricing, counts, seats, ratings, and timestamps.
- Strict authentic-visuals policy: Neutral architectural icon placeholders (`ListingVisual.tsx`) instead of fabricated photography.
