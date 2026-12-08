# LeadZen Project Audit & Application Structure

**Project:** `leadzen` (`LeadZen Solutions`)  
**Audited Path:** `/home/dev/codes/leadzen/leadzen`  
**Audit Date:** 2026-12-08  

---

## 1. Executive Summary

`leadzen` is a single-page Next.js 16 marketing and lead-capture landing application built with React 19, TypeScript, Tailwind CSS v4 (via Turbopack), Base UI / shadcn UI primitives, and Motion (`motion/react`).

The codebase is clean, modular, and passes all static and build checks (`eslint`, `tsc --noEmit`, `next build`, and `npm audit` with 0 vulnerabilities). However, **both lead-capture forms are currently UI-only simulations**, and there are minor production-readiness gaps around copy, assets, dependency hygiene, accessibility wiring, SEO/legal pages, and automated testing.

---

## 2. Automated Verification Results

All checks were executed from `/home/dev/codes/leadzen/leadzen`:

| Check | Command | Outcome | Notes |
| :--- | :--- | :--- | :--- |
| Dependency Security | `npm audit --json` | **Passed** | `0` vulnerabilities across `612` total dependencies (`260` prod, `296` dev, `93` optional, `14` peer) |
| Linting | `npm run lint` (`eslint`) | **Passed** | Exit code `0`, no errors or warnings |
| Type Checking | `npx tsc --noEmit` | **Passed** | Exit code `0` (`strict: true` in `tsconfig.json`) |
| Production Build | `npm run build` | **Passed** | Exit code `0`; routes `/` and `/_not-found` built as static pages |

---

## 3. Audit Findings

### High Priority

1. **No Backend Submission or Persistence for Lead Forms**
   - **Files:** `components/quote/quote-form.tsx`, `components/sections/partners/partner-form.tsx`
   - **Details:** Both `QuoteForm` and `PartnerForm` use `window.setTimeout` (`700ms` and `800ms`) with comments `// UI only: no backend yet. Simulate a short request.` No API routes (`app/api/*`), Server Actions, CRM webhooks, server-side validation, spam/bot protection, or submission failure handling exist yet.
   - **Recommendation:** Implement Server Actions or Route Handlers with server-side validation (e.g., Zod or shared validation rules), rate limiting / bot mitigation, and proper error feedback on network or server failures.

2. **Missing Legal / Compliance Pages & Contact Details**
   - **Files:** `lib/site-data.ts`, `components/layout/site-footer.tsx`
   - **Details:** `PARTNER_CONSENT` and FAQ #4 reference communications consent, encrypted transmission, and data deletion requests, yet there are no `/privacy`, `/terms`, or contact routes/links in `SiteFooter`.
   - **Recommendation:** Add Privacy Policy, Terms of Service, and data-deletion / contact links before launching paid traffic or collecting PII.

### Medium Priority

3. **Draft / Placeholder Copy in Final CTA & Default `README.md`**
   - **Files:** `components/sections/final-cta.tsx` (lines 52–55), `README.md`
   - **Details:** `FinalCta` currently reads: *"Choose a service, answer a few relevant questions, then use the **restored quote flow** to request help."* (`"restored quote flow"` reads like internal dev/draft text). Additionally, `README.md` is still the stock `create-next-app` README referencing the Geist font, whereas `app/layout.tsx` configures `Inter` and `Inter_Tight`.
   - **Recommendation:** Replace `"restored quote flow"` with customer-facing copy and update `README.md` with project-specific setup and architecture notes.

4. **Missing Automated Test Suite**
   - **Files:** `package.json`
   - **Details:** There are no unit, component, or end-to-end tests (`test` script is absent), leaving form validation (`lib/validation.ts`), `LeadProvider` state transitions, and dialog/form interactions untested automatically.
   - **Recommendation:** Add unit tests for `lib/validation.ts` and component/E2E tests for quote and partner submission flows.

5. **Form Accessibility & Timer Cleanup**
   - **Files:** `components/shared/form-field.tsx`, `components/quote/quote-form.tsx`, `components/sections/partners/partner-form.tsx`
   - **Details:**
     - `FormField` renders error messages with `id={`${id}-error`}` and `role="alert"`, and inputs set `aria-invalid`, but inputs do not pass `aria-describedby` pointing to `${id}-error`.
     - Neither `QuoteForm` nor `PartnerForm` clears its `window.setTimeout` on unmount, so closing `QuoteDialog` right after clicking submit can still fire `onSubmitted` / toast after unmount.

6. **SEO, Metadata & Error Boundaries**
   - **Files:** `app/layout.tsx`, `app/`
   - **Details:** `metadata` only defines `title` and `description`. There are no OpenGraph/Twitter metadata tags, `robots.ts`, `sitemap.ts`, `not-found.tsx`, or `error.tsx`.

### Low Priority

7. **Asset Weight & Unused Boilerplate Files**
   - **Files:** `public/logo.png`, `public/*.svg`, `components/shared/logo.tsx`
   - **Details:** `public/logo.png` is `1.4 MB` for a `48px–56px` circular badge and has opaque black corners clipped via CSS (`scale-[1.11]` + `rounded-full`). Five unused starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) remain in `public/`.
   - **Recommendation:** Replace `logo.png` with an optimized WebP/PNG (or transparent SVG/raster) sized appropriately, and remove unused starter SVGs.

8. **Dependency Placement & Unused Theme Integration**
   - **Files:** `package.json`, `components/ui/sonner.tsx`, `app/layout.tsx`
   - **Details:**
     - `shadcn` (`^4.24.1`) is a CLI tool placed in `dependencies` instead of `devDependencies`.
     - `next-themes` (`^0.4.6`) is in `dependencies` and imported in `components/ui/sonner.tsx`, though `app/layout.tsx` does not wrap the app in a `ThemeProvider` and hardcodes `<Toaster theme="light" ... />`.

9. **Reduced-Motion Consistency**
   - **Files:** `components/layout/floating-cta.tsx`, `components/sections/partners/partner-form.tsx`
   - **Details:** `Reveal`, `Hero`, `HeroBackground`, and `FinalCta` respect `useReducedMotion()`, whereas `FloatingCta` (entry/exit transform + `animate-ping` dot) and `PartnerForm` (`layoutId="partner-role-pill"` spring) do not explicitly guard against `prefers-reduced-motion`.

---

## 4. Application Structure (`leadzen`)

### Workspace Layout
- `/home/dev/codes/leadzen/` — Workspace root
  - `leadzen/` — Next.js application root

### Directory & Module Breakdown

```text
leadzen/
├── app/                              # Next.js App Router entrypoints & global styles
│   ├── favicon.ico                   # Site favicon
│   ├── globals.css                   # Tailwind v4 setup, brand palette (--lz-*), shadcn tokens, .shell/.eyebrow/.display utilities
│   ├── layout.tsx                    # Root layout: Inter & Inter_Tight Google Fonts, Metadata, Sonner <Toaster />
│   └── page.tsx                      # Home route (/), renders <HomePage />
│
├── components/
│   ├── home/
│   │   └── home-page.tsx             # Page composer wrapping header, 7 landing sections, footer, and floating CTA in <LeadProvider>
│   │
│   ├── providers/
│   │   └── lead-provider.tsx         # Client context (useLead): manages QuoteDialog open state, selected serviceId, formKey, and partnerRole
│   │
│   ├── layout/                       # Global navigation, chrome, and sticky CTA
│   │   ├── site-header.tsx           # Fixed header with scroll-reactive backdrop blur, ServicesMenu, anchor links, Logo, QuoteButton, MobileNav
│   │   ├── services-menu.tsx         # Desktop hover/click dropdown listing all 7 SERVICES and opening QuoteDialog
│   │   ├── mobile-nav.tsx            # Slide-over Sheet menu for mobile screens (< lg)
│   │   ├── nav-styles.ts             # Shared underline hover link class (navLinkClass)
│   │   ├── site-footer.tsx           # Brand tagline, back-to-top anchor, and copyright bar
│   │   └── floating-cta.tsx          # Scroll-triggered sticky "Find your match" pill button
│   │
│   ├── quote/                        # Modal lead-capture flow
│   │   ├── quote-dialog.tsx          # Dialog wrapper with dynamic service title/category and toast confirmation
│   │   └── quote-form.tsx            # Client-validated quote form (service, name, email, phone, ZIP, optional details)
│   │
│   ├── sections/                     # Vertical landing page sections (in render order)
│   │   ├── hero/
│   │   │   ├── hero.tsx              # Full-viewport hero with scroll parallax/fade, badge, headline, actions, stats, scroll cue
│   │   │   ├── hero-background.tsx   # Layered SVG hills, line art, watercolor/grain SVG filters, and scroll-linked springs
│   │   │   ├── hero-actions.tsx      # "I'm a buyer" / "I'm a publisher" buttons that set partnerRole and scroll to #partners
│   │   │   └── hero-stats.tsx        # Trust bar (4.9/5 rating, 15,000+ comparisons, Top 100 US providers)
│   │   ├── intro.tsx                 # Editorial intro section (#intro)
│   │   ├── services/
│   │   │   ├── services.tsx          # Dark forest section (#services) with 4-col hairline grid of 7 services + 1 filler cell
│   │   │   └── service-card.tsx      # Interactive service tile that opens QuoteDialog preselected to that service
│   │   ├── process.tsx               # 3-step sticky-heading walkthrough (#how-it-works)
│   │   ├── partners/
│   │   │   ├── partners.tsx          # Partner section (#partners)
│   │   │   └── partner-form.tsx      # Segmented Buyer/Publisher form with client validation & simulated submission
│   │   ├── faq.tsx                   # FAQ section (#faq)
│   │   ├── faq-list.tsx              # Base UI Accordion list rendered from FAQS
│   │   └── final-cta.tsx             # Closing moss section with scroll-animated concentric rings and QuoteButton
│   │
│   ├── shared/                       # Reusable domain & UI helpers
│   │   ├── arrow-link.tsx            # Animated arrow anchor link
│   │   ├── form-field.tsx            # Label + input wrapper + inline alert error + fieldInputClass
│   │   ├── logo.tsx                  # LogoMark SVG, circular LogoBadge (next/image), and Logo home anchor
│   │   ├── quote-button.tsx          # Button wrapper wired to useLead().openQuote
│   │   ├── reveal.tsx                # Viewport scroll-reveal Motion wrapper with reduced-motion support
│   │   └── service-select.tsx        # Select dropdown populated from SERVICE_SELECT_ITEMS
│   │
│   └── ui/                           # shadcn/Base UI primitives (base-nova style)
│       ├── accordion.tsx
│       ├── badge.tsx
│       ├── button.tsx                # Extended with brand, brand-outline, cream variants & pill/pill-sm sizes
│       ├── dialog.tsx
│       ├── dropdown-menu.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── select.tsx
│       ├── sheet.tsx
│       ├── sonner.tsx
│       └── textarea.tsx
│
├── lib/                              # Data, validation, and utilities
│   ├── site-data.ts                  # Central content store: SITE, SERVICES (7 verticals), NAV_LINKS, PROCESS_STEPS, FAQS, PARTNER_CONSENT
│   ├── validation.ts                 # Required, email, 10/11-digit US phone, 5/9-digit ZIP validators & phone formatter
│   └── utils.ts                      # Re-exports cn from "cn"
│
├── public/                           # Static assets (logo.png + unused create-next-app SVGs)
├── AGENTS.md                         # Next.js agent rules / upgrade / feedback directives
├── components.json                   # shadcn CLI configuration (base-nova, rsc, lucide)
├── eslint.config.mjs                 # ESLint flat config (next/core-web-vitals + next/typescript)
├── next.config.ts                    # Next.js config (cacheComponents, partialPrefetching, @tailwindcss/turbopack, agentFeedback)
├── package.json                      # Dependencies and scripts (dev, build, start, lint)
├── README.md                         # Default create-next-app documentation
└── tsconfig.json                     # Strict TypeScript config with @/* path alias
```

### Runtime Data & Interaction Flow
1. `app/page.tsx` renders `HomePage` (Server Component composition), which wraps client and server sections inside `<LeadProvider>`.
2. `LeadProvider` holds shared client UI state:
   - `openQuote(serviceId?)` increments `formKey` (resetting `QuoteForm`), optionally preselects a vertical, and opens `QuoteDialog`.
   - `goToPartners(role)` switches `partnerRole` (`"buyer"` | `"publisher"`) and smoothly scrolls to `#partners`.
3. Every service entry point (`ServicesMenu`, `MobileNav`, `ServiceCard`, `QuoteButton`, `FloatingCta`) routes users into `QuoteDialog` -> `QuoteForm`, while `HeroActions` routes B2B traffic into `PartnerForm`.

