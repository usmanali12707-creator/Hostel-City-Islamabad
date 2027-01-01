# Cross-Platform Compatibility Report — Hostel City Islamabad

Standards-based progressive enhancement is implemented across viewports (`375px` mobile through `1440px+` desktop), safe-area insets (`viewport-fit=cover`), `beforeinstallprompt` detection, iOS/macOS Safari guidance, and offline fallback. Physical device tests that could not be executed in this container are marked **Pending device test**.

| Platform | Browser | Website | Installation Flow | App Mode | Verification Status |
|---|---|---|---|---|---|
| Windows 10/11 | Chrome | Responsive layout | Native `beforeinstallprompt` | `standalone` | Code-verified / Pending device test |
| Windows 10/11 | Edge | Responsive layout | Native `beforeinstallprompt` | `standalone` | Code-verified / Pending device test |
| macOS | Safari | Responsive layout | File -> Add to Dock guidance | `standalone` | Code-verified / Pending device test |
| macOS | Chrome | Responsive layout | Native `beforeinstallprompt` | `standalone` | Code-verified / Pending device test |
| Linux | Firefox | Responsive layout | N/A (browser lacks native desktop PWA prompt) | Fallback guidance shown | Code-verified / Pending device test |
| Android | Chrome | Responsive layout | Native `beforeinstallprompt` + maskable PNG | `standalone` | Code-verified / Pending device test |
| Android | Samsung Internet | Responsive layout | Native install prompt where supported | `standalone` | Code-verified / Pending device test |
| iPhone (iOS) | Safari | Responsive layout | Share -> Add to Home Screen (`apple-touch-icon.png`) | `standalone` | Code-verified / Pending device test |
| iPad (iPadOS) | Safari | Responsive layout | Share -> Add to Home Screen (`apple-touch-icon.png`) | `standalone` | Code-verified / Pending device test |
| Desktop/Mobile | Brave / Opera | Responsive layout | Chromium `beforeinstallprompt` / menu install | `standalone` | Code-verified / Pending device test |

## Verified PWA Assets in Production Build
- `dist/manifest.webmanifest` (`id: "/"`, `short_name: "HostelCity"`, `display: "standalone"`, `theme_color: "#111827"`).
- `dist/pwa-192x192.png`, `dist/pwa-512x512.png` (`purpose: "any"`).
- `dist/pwa-maskable-512x512.png` (`purpose: "maskable"` with safe-zone padding).
- `dist/apple-touch-icon.png` (`180x180` PNG for iOS Safari).
- `dist/sw.js` + `dist/offline.html`.
