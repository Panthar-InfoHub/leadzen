# LeadZen — Complete Form Inventory

**Discovery Date:** 2026-12-09  
**Branch:** `feature/better-auth-neon`  
**Scope:** Complete read-only inspection of `app/`, `components/`, `lib/`, `proxy.ts`, and `scripts/`.

---

## 1. Classification Summary

| Category | Count | Items |
| :--- | :---: | :--- |
| **Public Persistent-Candidate Forms (Currently Simulated)** | 2 | `QuoteForm`, `PartnerForm` |
| **Authentication / Session Controls (Already Persisted via Better Auth)** | 2 | `GoogleSignInButton`, `SignOutButton` |
| **Administrative Forms** | 0 | None present in codebase (`app/dashboard/page.tsx` is a personal user session view) |
| **Newsletter / Contact / Search / Upload Forms** | 0 | None present in codebase |
| **Non-Persistent UI Navigation / Disclosure Controls** | 7 | `ServicesMenu`, `MobileNav`, `ServiceCard`, `QuoteButton`, `FloatingCta`, `HeroActions`, `FaqList` |

---

## 2. Detailed Form Inventory

### Form 1: Quote Request Form (`QuoteForm`)

| Attribute | Observed Code Detail |
| :--- | :--- |
| **Form Name** | Quote Request Form (`QuoteForm`) |
| **Component File Path** | `components/quote/quote-form.tsx` (wrapped by `components/quote/quote-dialog.tsx`, mounted by `components/providers/lead-provider.tsx`) |
| **Page / Section** | Homepage (`/`) modal dialog (`Dialog`), reachable from Header (`ServicesMenu`, `QuoteButton`), `MobileNav`, `#services` (`ServiceCard`), `#how-it-works`, `#faq`, `FinalCta`, and `FloatingCta` |
| **Purpose & Intended User** | Public consumer lead-capture form allowing visitors to request local quotes for a chosen service vertical |
| **Fields & Types** | 1. `service`: `string \| null` (select dropdown from `SERVICES`, 7 vertical IDs)<br>2. `name`: `string` (`Input`, `autoComplete="name"`)<br>3. `email`: `string` (`Input type="email"`, `autoComplete="email"`)<br>4. `phone`: `string` (`Input type="tel"`, `autoComplete="tel"`, auto-formatted `(555) 000-0000`)<br>5. `zip`: `string` (`Input inputMode="numeric"`, `maxLength={10}`, `autoComplete="postal-code"`)<br>6. `details`: `string` (`Textarea`) |
| **Required vs. Optional** | **Required:** `service`, `name`, `email`, `phone`, `zip`<br>**Optional:** `details` |
| **Existing Validation Rules** | Client-side only via `lib/validation.ts`: non-empty `service`; `validateRequired(name, "Full name")`; `validateEmail(email)` (`/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`); `validatePhone(phone)` (10 digits or 11 starting with `1`); `validateZip(zip)` (`/^\d{5}(-\d{4})?$/`); `details` unvalidated |
| **Current Submission Handler** | `handleSubmit` (`components/quote/quote-form.tsx:50-73`): `// UI only: no backend yet. Simulate a short request.` Uses `window.setTimeout(..., 700)` with `submittingRef` guard |
| **Current Success & Error Behavior** | Inline field errors with `role="alert"` and `aria-describedby`. On simulated timeout completion, calls `onSubmitted(service)` in `QuoteDialog`, closes dialog, and triggers `toast.success("Request received", ...)` |
| **Currently Persisted?** | **No** (UI-only simulation) |
| **Authentication Required?** | **No** (public visitor flow; optional server-side association with signed-in `user.id` if authenticated) |
| **Database Table Strategy** | New tables: `contacts` + `quote_requests` referencing `service_verticals` (and optional `user.id`) |
| **Related Entities / FKs** | `quote_requests.contact_id -> contacts.id`, `quote_requests.service_vertical_id -> service_verticals.id`, `quote_requests.submitted_by_user_id -> "user".id` |

---

### Form 2: Partner Access Application Form (`PartnerForm`)

| Attribute | Observed Code Detail |
| :--- | :--- |
| **Form Name** | Partner Access Application Form (`PartnerForm`) |
| **Component File Path** | `components/sections/partners/partner-form.tsx` |
| **Page / Section** | Homepage (`/`), `#partners` section (`components/sections/partners/partners.tsx`) |
| **Purpose & Intended User** | B2B onboarding inquiry form for **Buyers** (requesting lead supply) and **Publishers** (offering traffic supply) |
| **Fields & Types** | 1. `role`: `"buyer" \| "publisher"` (`role="radiogroup"` toggle via `LeadContext.partnerRole`, default `"buyer"`)<br>2. `vertical`: `string \| null` (`ServiceSelect` from `SERVICES`, defaults to `"health-life"`)<br>3. `name`: `string` (`Input`, `autoComplete="name"`)<br>4. `company`: `string` (`Input`, `autoComplete="organization"`)<br>5. `email`: `string` (`Input type="email"`, `autoComplete="email"`)<br>6. `phone`: `string` (`Input type="tel"`, `autoComplete="tel"`, auto-formatted `(555) 000-0000`)<br>7. `message`: `string` (`Textarea`) |
| **Required vs. Optional** | **Required:** `role`, `vertical`, `name`, `company`, `email`, `phone`<br>**Optional:** `message` |
| **Existing Validation Rules** | Client-side only via `lib/validation.ts`: non-empty `vertical`; `validateRequired(form.name, "Full name")`; `validateRequired(form.company, "Company")`; `validateEmail(form.email)`; `validatePhone(form.phone)`; `message` unvalidated |
| **Current Submission Handler** | `handleSubmit` (`components/sections/partners/partner-form.tsx:87-113`): `// UI only: no backend yet. Simulate a short request.` Uses `window.setTimeout(..., 800)` with `submittingRef` guard |
| **Current Success & Error Behavior** | Inline field errors with `role="alert"` and `aria-describedby`. On simulated timeout completion, resets form to `initialForm` and triggers `toast.success("Thanks, we’ll be in touch", ...)` |
| **Currently Persisted?** | **No** (UI-only simulation) |
| **Authentication Required?** | **No** (public B2B inquiry; optional server-side association with signed-in `user.id` if authenticated) |
| **Database Table Strategy** | New tables: `contacts` + `companies` + `partner_applications` referencing `service_verticals` (and optional `user.id`) |
| **Related Entities / FKs** | `partner_applications.contact_id -> contacts.id`, `partner_applications.company_id -> companies.id`, `partner_applications.service_vertical_id -> service_verticals.id`, `partner_applications.submitted_by_user_id -> "user".id` |

---

### Form 3: Google OAuth Sign-In (`GoogleSignInButton`)

| Attribute | Observed Code Detail |
| :--- | :--- |
| **Form Name** | Google OAuth Sign-In Trigger |
| **Component File Path** | `components/auth/google-sign-in-button.tsx` |
| **Page / Section** | `/login` (`app/login/page.tsx`) |
| **Purpose & Intended User** | Unauthenticated users signing in or registering via Google OAuth 2.0 |
| **Fields & Types** | No form inputs; passes validated internal `callbackUrl` (`lib/safe-redirect.ts`) |
| **Required vs. Optional** | Google OAuth consent handled externally by Google |
| **Existing Validation Rules** | `getSafeCallbackUrl(callbackUrl, "/dashboard")`, Better Auth `trustedOrigins`, PKCE + OAuth `state` verification |
| **Current Submission Handler** | `handleGoogleSignIn` calls `signIn.social({ provider: "google", callbackURL: safeCallbackUrl })` (`lib/auth-client.ts`) -> `POST /api/auth/sign-in/social` |
| **Current Success & Error Behavior** | Redirects to Google OAuth, returns to `/api/auth/callback/google`, creates session, redirects to `callbackURL`; displays inline `role="alert"` and `toast.error` on failure |
| **Currently Persisted?** | **Yes** — Better Auth persists to Neon tables `user`, `account`, `session`, `verification` |
| **Authentication Required?** | Public entry point (already-authenticated users are redirected server-side from `/login` to `callbackUrl`) |
| **Database Table Strategy** | Reuses existing Better Auth tables (`user`, `account`, `session`, `verification`) — no changes needed |

---

### Form 4: Session Sign-Out (`SignOutButton`)

| Attribute | Observed Code Detail |
| :--- | :--- |
| **Form Name** | Session Sign-Out Action |
| **Component File Path** | `components/auth/sign-out-button.tsx` |
| **Page / Section** | `/dashboard` (`app/dashboard/page.tsx`) |
| **Purpose & Intended User** | Authenticated users terminating their active session |
| **Fields & Types** | None (button trigger) |
| **Current Submission Handler** | `handleSignOut` calls `signOut()` (`lib/auth-client.ts`) -> `POST /api/auth/sign-out` |
| **Current Success & Error Behavior** | Shows `toast.success("Signed out")`, navigates to `/login` (`router.replace` + `router.refresh`); shows `toast.error` on failure |
| **Currently Persisted?** | **Yes** — Better Auth revokes/deletes the row in `session` |
| **Authentication Required?** | Yes (rendered inside server-protected `/dashboard`) |
| **Database Table Strategy** | Reuses existing Better Auth `session` table |

---

## 3. Non-Persistent UI Controls (No Database Persistence Required)

- `components/layout/services-menu.tsx`: Header dropdown listing the 7 `SERVICES` and opening `QuoteDialog` via `useLead().openQuote(service.id)`.
- `components/layout/mobile-nav.tsx`: Slide-out navigation drawer opening `QuoteDialog` or linking to `/login` / `/dashboard`.
- `components/sections/services/service-card.tsx`: Clickable service tile calling `openQuote(service.id)`.
- `components/shared/quote-button.tsx`: Reusable CTA button calling `openQuote(serviceId)`.
- `components/layout/floating-cta.tsx`: Scroll-triggered floating CTA button calling `openQuote()`.
- `components/sections/hero/hero-actions.tsx`: `"I'm a buyer"` / `"I'm a publisher"` buttons calling `goToPartners(role)` to preselect the role toggle in `PartnerForm` and scroll to `#partners`.
- `components/sections/faq-list.tsx`: Accordion disclosure UI for `FAQS`.

