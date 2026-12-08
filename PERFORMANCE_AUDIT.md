# LeadZen — Performance Audit

**Project:** LeadZen (`leadzen`)  
**Branch:** `feature/better-auth-neon`  
**Build System:** Next.js `16.5.0` (Turbopack, `cacheComponents: true`, `partialPrefetching: true`)  

---

## 1. Measured Build & Asset Metrics

| Metric | Observed Value | Notes |
| :--- | :--- | :--- |
| `.next/static/chunks/` total size | `1.3 MB` | Shared client chunks across React 19, Motion 15, Base UI, Lucide, and Better Auth client |
| `public/logo.png` size | `1.4 MB` | Used for 48–56px circular `LogoBadge` via `next/image` |
| Static starter SVGs in `public/` | `0` (5 deleted) | Removed unused `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` (`F-12`) |
| Production npm dependencies | `60` (down from `284` pre-remediation) | Moved `shadcn` CLI to `devDependencies`; removed unused `next-themes` (`F-11`) |
| Route rendering modes | `/` (`○` Static), `/login` & `/dashboard` (`◐` PPR), `/api/auth/[...all]` (`ƒ` Dynamic) | Cache Components keeps `/` fully static while streaming dynamic auth checks |

---

## 2. Database & Runtime Performance

- **Neon Serverless Cold-Start Handling:** During live Neon connectivity testing, cold-starting an auto-suspended Neon branch took `6,594 ms`. `lib/db.ts` was tuned from `connectionTimeoutMillis: 5_000` to `10_000` to prevent spurious first-request timeouts while preserving `max: 5` and `idleTimeoutMillis: 10_000`.
- **Singleton Pool Reuse:** `globalThis.__leadzenPgPool` prevents pool proliferation across Next.js hot reloads and reuses warm connections across requests.
- **Optimistic Proxy Filtering:** `proxy.ts` matches only `["/dashboard/:path*"]`, adding zero overhead to `/`, `/login`, `/api/auth/*`, or static assets.

---

## 3. Remaining Performance Opportunities

- **`F-10` — `public/logo.png` (`1.4 MB`):** `LogoBadge` (`components/shared/logo.tsx`) renders a `48–56px` circular image with `scale-[1.11]` to crop opaque black corners. Replacing `public/logo.png` with an optimized transparent PNG/WebP or SVG (~5–20 KB) will reduce repository bloat and cold-start `next/image` optimization CPU/memory usage. Preserved intact pending designer/asset replacement.
- **Client Component Footprint (27 `"use client"` files):** Motion animations (`Hero`, `HeroBackground`, `Reveal`, `FinalCta`, `FloatingCta`) are already scoped to interactive/animated components, while `app/page.tsx`, `HomePage`, `Intro`, `Services`, `Process`, `Partners`, `Faq`, and `SiteFooter` remain Server Components.
- **No Unnecessary `useEffect` Loops:** Error boundaries (`app/error.tsx`, `app/global-error.tsx`) log digest once per error change; `QuoteForm` and `PartnerForm` use unmount-only timer cleanup effects (`F-04`).

