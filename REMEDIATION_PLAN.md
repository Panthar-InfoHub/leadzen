# LeadZen — Remediation Plan

**Branch:** `feature/better-auth-neon`  
**Source Audit:** [PRODUCTION_READINESS_AUDIT.md](file:///home/dev/codes/leadzen/leadzen/PRODUCTION_READINESS_AUDIT.md)

---

## Execution Order & Approval Gates

### Gate 1 — Items Requiring Product / Legal Decision (Paused Pending Approval)

| Finding | Severity | Description | Action Required Before Implementation |
| :--- | :--- | :--- | :--- |
| **F-01** | P1 | QuoteForm & PartnerForm are UI-only simulations (`window.setTimeout`) showing `"Request received"` toasts | Choose: (a) keep UI-only and change toast/copy to clarify preview mode, OR (b) approve a separate lead-capture API + Neon schema proposal |
| **F-02** | P1 | Missing `/privacy`, `/terms`, and data-deletion contact pages | Provide approved legal copy / contact email before publishing `/privacy` and `/terms` routes |

---

### Gate 2 — Safe Independent Codebase Remediations (Ready to Execute in Priority Order)

1. **P2 — Error Boundaries & Custom 404 (`F-06`)**
   - Add `app/error.tsx`, `app/global-error.tsx`, and `app/not-found.tsx` using LeadZen typography and palette, without exposing sensitive error details.

2. **P2 — Route Protection & SEO / Indexing (`F-07`, `F-08`)**
   - Add `proxy.ts` (Next.js 16 convention) for optimistic `better-auth` session-cookie check on `/dashboard` (returns `307` → `/login` when cookie is absent, while `app/dashboard/page.tsx` continues full server-side `getServerSession()` validation).
   - Add `robots: { index: false, follow: false }` to `app/dashboard/page.tsx` and `app/login/page.tsx`.
   - Add `metadataBase`, OpenGraph, and Twitter metadata to `app/layout.tsx`.
   - Add `app/robots.ts` and `app/sitemap.ts`.

3. **P2 — Production Copy, Timer Cleanup & Accessibility (`F-03`, `F-04`, `F-05`)**
   - Replace `"restored quote flow"` in `components/sections/final-cta.tsx`.
   - Add timeout cleanup on unmount and synchronous `submittingRef` guard in `components/quote/quote-form.tsx` and `components/sections/partners/partner-form.tsx`.
   - Add `aria-describedby` wiring for field errors in `QuoteForm` and `PartnerForm`.
   - Respect `useReducedMotion()` in `components/layout/floating-cta.tsx` and `components/sections/partners/partner-form.tsx`.

4. **P2 — Automated Testing (`F-09`)**
   - Add zero-dependency unit & security tests under `tests/` using `node --test` (covering `lib/validation.ts`, `lib/safe-redirect.ts`, `lib/db.ts` and `lib/auth.ts` env validation) and add `"test"` script in `package.json`.

5. **P3 — Cleanup & Documentation (`F-11`, `F-12`, `F-13`, `F-14`)**
   - Remove unused `next-themes` hook usage from `components/ui/sonner.tsx` (default `theme="light"`).
   - Remove unused starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) from `public/`.
   - Update `README.md` with accurate LeadZen documentation.
   - Re-run `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm audit`, and `npm test`, then generate `REMEDIATION_REPORT.md`, `SECURITY_AUDIT.md`, `PERFORMANCE_AUDIT.md`, and `TEST_COVERAGE_REPORT.md`.

---

## Asset Note (`F-10`)
- `public/logo.png` (`1.4 MB`): Flagged in `PERFORMANCE_AUDIT.md` for image compression/replacement with a smaller transparent asset.

