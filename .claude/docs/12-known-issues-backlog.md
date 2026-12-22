# 12 · Known issues & backlog (verified against code 2026-12-01)

## Fixed 2026-12-01
Duplicate invoice email/Sheets on re-verify · public unsubscribe token (now HMAC; old links → invalid) · nikah-aid & cleanup rate limits ·
initiate limiter → lib/rate-limit · root page bg class · upload prefix from config · apple-touch-icon → /icon-192.png ·
admin MODELS duplication → lib/form-registry · ESLint flat config + `npm run lint`.

## Still open
1. Tailwind theme not loaded (v4): `*-islamic-*` utilities in Hero/Stats/NavigationCards/CTA/LanguageSwitcher are silent no-ops. Enabling `@theme` would visibly change the home page → needs a visual review first.
2. 5 pre-existing `react-hooks/set-state-in-effect` lint errors (working code; refactor carefully).
3. Upload token route is still birth-cert-specific (fine until a 2nd file form exists).
4. Rate limiter is in-memory per instance (serverless) — consider Upstash.
5. Blog: no images/cover, no categories/search/RSS; content is plain text (## heading, > quote).

## Tech debt
- Slug aliases (`naf`/`birth-CertificateReform`/`birthCertificateReform`) — pick one.
- Monthly nudge does 2 queries per user (N+1) — aggregate instead; no cron schedule in repo.
- `lib/mongodb.ts` `if (!MONGODB_URI)` check is dead (fallback string).
- Dead code: `lib/sanity.ts` (+ next-sanity, @portabletext deps), unused Sheets writers, `LanguageSwitcher`, `Testimonials` (commented out on home), `en.json` (en locale unreachable), README outdated (says Next 14 / Sanity).
- Two lockfiles.
- Auth redirect pages hard-code `/bn`.
- No session type augmentation (casts everywhere) — add `src/types/next-auth.d.ts`.
- No tests, no CI.

## Feature gaps
Contact form submit · admin search/filter/export · admin user/role UI · donation admin view & reports ·
real pages for the removed cards (আশ্রয়, legal aid, projects, events …) · about subpages advisors/officers/mentors/structure (redirect to board until data is provided) · `/bn/blog` shows an empty state when there are no approved posts (home section is hidden, menu link is not) ·
email verification on register.
