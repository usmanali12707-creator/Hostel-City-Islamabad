# Performance Report — Hostel City Islamabad

## Measured Production Build Artifacts
All sizes below are directly measured from `vite build` + `esbuild server.ts` (`ls -lh dist/ dist/assets/ server.js`):

| Artifact | Raw Size | Notes |
|---|---|---|
| `dist/index.html` | 2.8 KB | SEO meta + JSON-LD + Inter preload |
| `dist/assets/index-*.css` | 28 KB | Tailwind v4 utility CSS |
| `dist/assets/AdminPortal-*.js` | 27 KB | Lazy-loaded only when visiting `/admin` |
| `dist/assets/index-*.js` | 904 KB | React 19 + Firebase SDK + Public User Portal |
| `server.js` | 20 KB | Bundled Express server (external deps) |
| `dist/sw.js` + `workbox-*.js` | 24.6 KB | Precaching & Google Fonts CacheFirst |
| PWA PNG icons (4 files) | 13.8 KB total | 180px, 192px, 512px, maskable 512px |

## Optimizations Implemented
- **Code Splitting**: `AdminPortal` is lazy-loaded via `React.lazy` + `Suspense` so public visitors never download admin tables or management logic on first load.
- **Asset Caching**: Production Express server sets `max-age=31536000, immutable` on `/assets/*`, `1h` on root static files, and never caches `/api/*` or private Firestore data.
- **Bounded Queries**: Every Firestore query enforces explicit `limit(...)` bounds to protect read latency and quota.
- **Zero Fake Images / Zero Heavy Motion**: Clean architectural placeholders eliminate large unoptimized hero/card imagery; transitions stay <= 220ms using compositor-friendly properties and `prefers-reduced-motion`.

## Lighthouse & Core Web Vitals Notice
- Automated headless Lighthouse audits (`LCP`, `INP`, `CLS`, numeric scores) **were not executed** inside this container. Run Lighthouse in Chrome DevTools or PageSpeed Insights against the published URL to capture live Core Web Vitals.
- Optimization opportunity for post-launch: splitting the Firebase SDK (`firebase/firestore`, `firebase/auth`) into a dedicated vendor chunk via Vite 8 `output.codeSplitting.groups` to reduce the main entry chunk size and improve long-term browser caching.
