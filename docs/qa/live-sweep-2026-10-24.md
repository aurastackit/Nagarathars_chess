# Live QA sweep — 24 Oct 2026

Site: https://nagaratharschesschampionship.org (deploy `ab5cd93`). Read-only: no form
submissions, no sign-ins, no admin actions. Tested in headless Chrome (puppeteer-core) at
desktop 1366×768 and iPhone 12 390×844, plus `curl` for status codes and headers. axe-core
for accessibility. Timings are from this machine (India); the database is in Sydney.

## Summary

- **Pages swept:** 14 URLs × 2 devices = 28 runs, plus `/admin` and `/api/admin/uploads`.
- **Works (status, console, network, images, horizontal scroll):** 24/28 pass. The 4 fails are
  the soft 404s (`/players/<bad id>`, `/verify/<bad token>` on both devices).
- **Behaviour checks:** 9/10 pass. Not captured: the mobile view of the registration pop-up
  scrolled to "Continue", because headless Chrome kept timing out on that URL.
- **Findings:** 1 Blocker, 2 High, 6 Medium, 9 Low / Polish.

**Top 5 issues**

1. **F1 (Blocker):** `/register` is a live placeholder form that says "Registration received"
   but saves and sends nothing.
2. **F2 (High):** the home and About stats read "0 tournaments hosted / 0 cities / 0 completed",
   even though the 4 Jan 2026 championship is on the gallery and YouTube.
3. **F3 (High):** slow first byte on database-backed pages: 1.5–3.9 s typical, up to 7.4 s.
   Home LCP is 6.7 s on a cold desktop load.
4. **F4 (Medium):** soft 404s: bad `/players/…` and `/verify/…` URLs answer HTTP 200.
   Unknown top-level URLs now return a real 404.
5. **F5 (Medium):** every first-time visitor to a tournament page gets the registration pop-up,
   which blocks reading the event details.

## Findings

| ID  | Severity | Page                                                       | Device  | What happens                                                                                                                                                                                                                                                                                                                                                | Expected                                                                                                                     | Steps to reproduce                                                                     | Likely file/area                                                                                                    |
| --- | -------- | ---------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| F1  | Blocker  | /register                                                  | both    | A 7-section "Championship registration" form (mobile OTP, Aadhaar, Kovil, Pirivu, Sangam). Submit only flips local state to "Registration received — your details have been captured… confirm your seat shortly". Nothing is sent or saved. The page has no `noindex` (robots allows it) and differs from the real 6-step wizard. Not linked from the site. | No public page should pretend to register. Remove it, redirect it to /tournaments, or `noindex` + "not in use" notice.       | Open /register, look at the form; read `handleSubmitForm` (only `setSubmitted(true)`). | `src/app/register/page.tsx`, `src/components/community-register-wizard.tsx`                                         |
| F2  | High     | /, /about                                                  | both    | Stats band shows **0** Tournaments hosted, **0** Cities reached, **0** Tournaments completed. The gallery and the YouTube link show the 4 Jan 2026 championship took place.                                                                                                                                                                                 | Real figures (at least 1 hosted / 1 city / 1 completed), or hide the band until there's data.                                | Load / and /about, see the stats under the hero.                                       | `src/lib/tournament-stats.ts` (counts only `published` rows; the January event isn't one)                           |
| F3  | High     | /, /tournaments, /tournaments/[slug], /players, /verify    | both    | TTFB 1.5–3.9 s on cold loads (5 repeated loads of the tournament page: 1.5, 1.6, 1.6, 2.9, **7.4 s**). LCP: home desktop **6.7 s** cold, /tournaments 3.8 s, detail 2.8–2.9 s. Static pages (about, gallery, contact, privacy, classes) are 0.15–0.8 s.                                                                                                     | TTFB < 0.8 s, LCP < 2.5 s.                                                                                                   | Load / in a fresh browser; DevTools → Network → Document → Waiting.                    | Sydney database (Mumbai move in TODO); `force-dynamic` tournament page; home queries                                |
| F4  | Medium   | /players/qa-fake-id, /verify/qa-fake-token-123             | both    | HTTP **200** with "Page not found" (`noindex`). /verify has no `<h1>` at all, and its `<title>` and description are the site defaults. `/this-page-does-not-exist` **does** return 404 now.                                                                                                                                                                 | Real 404 for unknown players and tokens. Verify page: an H1 like "ID card not found".                                        | `curl -I …/players/qa-fake-id` → 200.                                                  | `src/app/players/[id]`, `src/app/verify/[token]` (root `loading.tsx` streams before `notFound()`; see TODO)         |
| F5  | Medium   | /tournaments/[slug]                                        | both    | Any visitor without the acceptance cookie gets the full-screen registration pop-up on the plain URL, not only via `?notice=1`. The page behind it is inert, Esc doesn't close it, and the only ways out are accepting or "Back to tournaments". A parent who only wants the date or venue has to dismiss the declaration first.                             | Show event details first; open the pop-up only from a Register button (`?notice=1`). Or add a "Just looking — close" option. | Open the tournament page in a private window.                                          | `src/components/registration-wizard/registration-flow.tsx` (`forced \|\| !hasAccepted`); this is a product decision |
| F6  | Medium   | all (desktop nav), tournament, /register, /my-registration | both    | axe colour-contrast failures: nav "SOON" badge #8a6416 on #eddec2 = **4.04:1** at 10px; `.text-warning` #b45309 on #f3e9dc = 4.18:1 (tournament page); /register gold step labels #c8922f on #0e4f45 = **3.42:1**; /my-registration Tamil hint 4.31:1 and `text-foreground/60` 4.13:1.                                                                      | ≥ 4.5:1 for text under 18.66px bold / 24px.                                                                                  | Run axe on any page; inspect the "Online Classes SOON" badge.                          | `site-header.tsx` badge, `text-warning` token, `community-register-wizard.tsx`, `my-registration` page              |
| F7  | Medium   | all                                                        | both    | Ticker link: `aria-label` ("Registration for … closes in 24d 3h. Register now.") doesn't contain the visible text (axe `label-content-name-mismatch`, serious), so voice-control users can't say what they see. The ticker also sits outside any landmark (axe `region`).                                                                                   | Visible text included in the accessible name; ticker inside `<header>` or its own labelled region.                           | axe on any page.                                                                       | `src/components/announcement-bar.tsx`                                                                               |
| F8  | Medium   | /tournaments/[slug]                                        | both    | Venue map: the iframe loads `google.com/maps/embed` but rendered as a **grey box** with only "Open in Maps" in headless Chrome. Could be headless-only (no map tiles); not confirmed on a real phone.                                                                                                                                                       | Map tiles visible.                                                                                                           | Open the tournament page on a real phone and scroll to Venue.                          | `src/components/venue-map.tsx` (keyless `output=embed` URL)                                                         |
| F9  | Medium   | /tournaments/[slug] (Register)                             | both    | The wizard's last step is labelled **"Review & Pay"** on a free-entry tournament.                                                                                                                                                                                                                                                                           | "Review & submit" when the fee is 0.                                                                                         | Accept the pop-up (or use `?notice=1`) and look at the stepper.                        | registration wizard stepper labels                                                                                  |
| F10 | Low      | /tournaments/[slug]                                        | both    | Header chips read "Classical · **Open** · **Open**", a duplicate chip.                                                                                                                                                                                                                                                                                      | One "Open" (or format + status chips that differ).                                                                           | Look at the chips above the title.                                                     | tournament detail header chips                                                                                      |
| F11 | Low      | all                                                        | mobile  | Tap targets under 44px: menu button **36×36**, footer links ~17px tall, "View all →" 71×17, "← Back to tournaments" 17px tall, ticker 32px tall, gallery filter chips 34px tall.                                                                                                                                                                            | ≥ 44×44 (WCAG 2.5.5 AAA). AA (2.5.8) needs 24px or enough spacing, so the 17px footer links rely on their spacing.           | Measure on a 390px viewport.                                                           | `site-header.tsx`, `site-footer.tsx`, section "View all" links                                                      |
| F12 | Low      | /                                                          | desktop | Below-the-fold sections use `content-visibility: auto` with an estimated 900px height, so the page shrinks from 11,393px to 7,344px as you scroll (the scrollbar thumb jumps). Normal scrolling: CLS 0. A very fast scroll (120ms steps) measured CLS 0.477.                                                                                                | Intrinsic size closer to the real height (about 400–850px per section).                                                      | Load / and drag the scrollbar quickly to the bottom.                                   | `.defer-render` in `globals.css` (`contain-intrinsic-size: auto 900px`)                                             |
| F13 | Low      | /tournaments/[slug]                                        | both    | Heading order: the pop-up's H2/H3s come before the page's H1 in the DOM (axe on /register also flags `heading-order` h2 → h4).                                                                                                                                                                                                                              | H1 first; the dialog title can stay H2 but render after the main heading, or use `aria-labelledby` only.                     | Outline the headings on the tournament page.                                           | `registration-flow.tsx`, `/register` form sections                                                                  |
| F14 | Low      | 404, /players, /verify                                     | both    | `<title>` is just "Nagarathar's Chess Championship" and the description is the home one.                                                                                                                                                                                                                                                                    | "Page not found \| Nagarathar's Chess Championship".                                                                         | View source on a 404.                                                                  | `src/app/not-found.tsx` metadata                                                                                    |
| F15 | Low      | / (headers)                                                | —       | `x-powered-by: Next.js` is sent. All other security headers are present.                                                                                                                                                                                                                                                                                    | `poweredByHeader: false`.                                                                                                    | `curl -I /`.                                                                           | `next.config.ts`                                                                                                    |
| F16 | Polish   | /gallery, /                                                | both    | Photos are static: they can't be opened larger (no lightbox). The home "From our gallery" grid shows 5 photos in 3 columns, leaving an empty slot.                                                                                                                                                                                                          | Tap to enlarge; home shows 3 or 6 photos.                                                                                    | Click a photo on /gallery.                                                             | `gallery-grid.tsx`, home gallery query (`take: 6` with 1 video row removed)                                         |
| F17 | Polish   | /tournaments/[slug]                                        | both    | Description reads "Tournament 2026 Edition 3". Check it's right (the gallery calls 4 Jan 2026 "our first championship").                                                                                                                                                                                                                                    | Consistent edition naming.                                                                                                   | Read the text under the action buttons.                                                | Tournament description (admin content)                                                                              |
| F18 | Polish   | /tournaments/[slug]                                        | both    | "Share on WhatsApp" and "Get directions" use `rel="noreferrer"` while the other new-tab links use `noopener noreferrer`. Harmless (`noreferrer` implies `noopener`).                                                                                                                                                                                        | Consistent.                                                                                                                  | Inspect the links.                                                                     | tournament page                                                                                                     |

## Performance (cold load, fresh browser profile, no throttling)

CLS is measured over load plus a normal-speed scroll. Weight is the transferred bytes for the
page and everything it loaded.

| Page                      | Device  | Status         | TTFB         | LCP          | CLS   | Weight (JS / images) |
| ------------------------- | ------- | -------------- | ------------ | ------------ | ----- | -------------------- |
| /                         | desktop | 200            | **3,858 ms** | **6,688 ms** | 0     | 468 KB (235 / 45)    |
| /                         | mobile  | 200            | **1,671 ms** | **2,548 ms** | 0     | 354 KB (152 / 23)    |
| /tournaments              | desktop | 200            | **2,921 ms** | **3,784 ms** | 0     | 518 KB (229 / 131)   |
| /tournaments              | mobile  | 200            | **1,472 ms** | 2,208 ms     | 0     | 368 KB (144 / 95)    |
| /tournaments/[slug]       | desktop | 200            | **1,783 ms** | **2,764 ms** | 0     | 442 KB (235 / 49)    |
| /tournaments/[slug]       | mobile  | 200            | **2,121 ms** | **2,928 ms** | 0     | 350 KB (149 / 62)    |
| /register                 | desktop | 200            | 304 ms       | 1,396 ms     | 0     | 398 KB (233 / 26)    |
| /register                 | mobile  | 200            | **806 ms**   | 2,112 ms     | 0     | 298 KB (148 / 23)    |
| /about                    | desktop | 200            | 421 ms       | 1,376 ms     | 0     | 431 KB (230 / 45)    |
| /about                    | mobile  | 200            | 763 ms       | 1,716 ms     | 0     | 311 KB (148 / 31)    |
| /gallery                  | desktop | 200            | 259 ms       | 800 ms       | 0     | 857 KB (230 / 467)   |
| /gallery                  | mobile  | 200            | 672 ms       | 1,076 ms     | 0     | 593 KB (147 / 318)   |
| /contact                  | desktop | 200            | 349 ms       | 812 ms       | 0     | 410 KB (230 / 26)    |
| /contact                  | mobile  | 200            | 253 ms       | 724 ms       | 0     | 296 KB (147 / 23)    |
| /my-registration          | desktop | 200            | 358 ms       | 864 ms       | 0     | 408 KB (234 / 26)    |
| /my-registration          | mobile  | 200            | 736 ms       | 1,556 ms     | 0     | 400 KB (231 / 23)    |
| /privacy                  | desktop | 200            | 280 ms       | 628 ms       | 0     | 382 KB (230 / 13)    |
| /privacy                  | mobile  | 200            | 329 ms       | 684 ms       | 0     | 275 KB (144 / 10)    |
| /classes                  | desktop | 200            | 414 ms       | 876 ms       | 0     | 491 KB (230 / 114)   |
| /classes                  | mobile  | 200            | 293 ms       | 764 ms       | 0     | 430 KB (221 / 65)    |
| /players/qa-fake-id       | desktop | 200 (soft 404) | **1,538 ms** | 2,128 ms     | 0.056 | 407 KB               |
| /players/qa-fake-id       | mobile  | 200 (soft 404) | **2,002 ms** | **3,160 ms** | 0     | 390 KB               |
| /verify/qa-fake-token-123 | desktop | 200 (soft 404) | **1,886 ms** | 2,392 ms     | 0.056 | 420 KB               |
| /verify/qa-fake-token-123 | mobile  | 200 (soft 404) | **2,496 ms** | **3,548 ms** | 0     | 389 KB               |
| /this-page-does-not-exist | desktop | 404            | 784 ms       | 1,248 ms     | 0     | 403 KB               |
| /this-page-does-not-exist | mobile  | 404            | 338 ms       | 628 ms       | 0     | 398 KB               |

- **Bold** = over the threshold (TTFB > 800 ms, LCP > 2.5 s, CLS > 0.1).
- The 0.056 CLS on the soft-404 pages is the footer moving down when the streamed content arrives.
- No image over 300 KB. The largest image is 101 KB (a `/_next/image` of an event photo).
- The largest JS chunk is 70 KB.
- `/admin` → 307 to `/admin/login?callbackUrl=%2Fadmin` ✓. `/api/admin/uploads` → 401 ✓.

## Behaviour checks

| Check                                    | Result                                                                                                                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ticker scrolls, pauses on hover, resumes | PASS (animation `paused` on hover, `running` after)                                                                                                                                                        |
| Hero countdown ticks                     | PASS (minutes changed 28 → 27 within 62 s)                                                                                                                                                                 |
| Trustees lineup                          | PASS: auto-advances at about 6 s, pauses on hover, Next/Prev work, Pause → "Play slideshow" and it stays put, ArrowDown moves focus, Enter selects, End jumps to the last trustee                          |
| Gallery filters                          | PASS: All 12 (+39 more), Tournament Day 12 (+7), Young Champions 6, Prize Distribution 10, Families 9, Organisers 7                                                                                        |
| Gallery lightbox                         | N/A: photos can't be opened (F16). The YouTube link opens youtube.com in a new tab with `noopener noreferrer`                                                                                              |
| FAQ                                      | N/A: the FAQ is a plain list, not an accordion (all answers visible)                                                                                                                                       |
| Mobile menu                              | PASS: opens as `role=dialog aria-modal`, focus moves inside, Tab stays trapped, body scroll locked, Esc closes and focus returns to "Open menu"                                                            |
| Registration pop-up                      | PASS on desktop: focus inside and trapped, Continue disabled until the tick box is ticked (not accepted). Esc doesn't close it (by design, F5). Mobile scroll-to-Continue not captured (headless timeouts) |
| Register buttons                         | PASS: header "Register Now", hero card, ticker and tournament cards all go to `/tournaments/<slug>?notice=1`                                                                                               |
| Skip link                                | PASS: first Tab stop, visible, targets `#main-content`                                                                                                                                                     |

## SEO and basics

- **Titles and descriptions:** unique on every public page. No page describes online classes as
  live: home says "Online classes coming soon", contact "our upcoming online classes", /classes
  "Coming Soon".
- **Canonicals:** correct on all indexable pages. `?notice=1` canonicalises to the clean URL.
  /register has none (see F1).
- **OG images:** site default `/brand/og-default.png`; the tournament page has its own
  `opengraph-image`.
- **Icons:** favicon.ico, icon.svg, apple-icon and manifest are all in `<head>`.
- **JSON-LD:** valid everywhere (FAQPage, SportsOrganization, WebSite, SportsEvent,
  BreadcrumbList).
- **Verification tags:** `google-site-verification` and `msvalidate.01` are on every page.
  `/googlebba4f9a5c36f04f1.html` and the IndexNow key file return 200.
- **robots.txt:** allows /, disallows /admin, /api and /registration, and points to the sitemap.
- **Sitemap:** /, /tournaments, /classes, /gallery, /about, /contact, /privacy and the tournament
  page. /my-registration is `noindex`, so leaving it out is correct.
- **404:** unknown top-level URLs return a real 404 ✓. `/players/*` and `/verify/*` are still
  soft 404s (F4).

## Security

- **Headers on `/`:** CSP, HSTS (2 years, preload), X-Frame-Options DENY, nosniff,
  Referrer-Policy strict-origin-when-cross-origin and Permissions-Policy are all present.
- **Secrets:** scanned 14 page sources and 20 JS chunks for AWS keys, database URLs, service-role
  keys, secrets, private keys and JWTs: **none found**.

## Works well

- No console errors on any page (only the expected 404 on the 404 page).
- No failed requests apart from cancelled prefetches.
- No broken images; every image has alt text.
- No horizontal scroll at 390px on any page.
- Visible keyboard focus on every Tab stop tested.
- All internal links return 200.
- External links are valid:
  - wa.me opens with the number and the text filled in;
  - Google Maps search and directions links work;
  - Google Calendar link works;
  - the .ics file downloads as `text/calendar` with a valid VEVENT for 27 Dec 2026.
- Static pages are fast: TTFB 0.15–0.8 s, LCP under 1.8 s.
- The contact page panel, the trustees lineup and the age-category artwork render cleanly on both
  devices.
