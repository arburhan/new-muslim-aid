# 01 · Architecture

```
Browser ──► src/proxy.ts (Next16 "middleware")
              ├─ /bn/dashboard/** → auth() check → redirect /bn/auth/login?callbackUrl=
              ├─ /bn/dashboard/admin/** → role!=='admin' → redirect /bn/dashboard/user
              └─ next-intl middleware (locales ['bn'], localePrefix 'always')
         ──► src/app/[locale]/layout.tsx  (html, NextIntlClientProvider, SessionProvider, Header/Footer/FloatingButtons)
         ──► pages (mostly static server components; client where interactive)
         ──► src/app/api/** route handlers ──► lib/* ──► models/* (Mongoose) ──► MongoDB
                                             └─► Paystation API, SMTP, Vercel Blob, Google Sheets
```

## Layers
- **Routing**: `src/app/[locale]/**` pages; `src/app/page.tsx` client-redirects `/` → `/bn`; `next.config.ts` also redirects `/`→`/bn` when Accept-Language has bn.
- **i18n**: `src/i18n.ts` (locales bn,en; fallback bn) but proxy + layout only accept `bn`. Messages in `src/messages/{bn,en}.json`, used by Header (`navigation.*`) and some home components. Most text is hard-coded Bangla.
- **Auth**: `src/auth.ts` NextAuth v5, Credentials (email+bcrypt), JWT 30d, cookie `naf.session-token`. JWT/session carry `id, referralCode, role`. Pages: `/bn/auth/login`. Stale-cookie JWT errors are swallowed in layout/proxy/requireAdmin.
- **Data**: Mongoose models in `src/models` (User, Donation, PendingDonation, NikahApplication, NafApplication). Cached connection in `src/lib/mongodb.ts`.
- **Forms engine**: `lib/form-configs.ts` (schema) → `components/forms/FormRenderer.tsx` (multi-step UI) → `lib/form-submit.ts` (server validation) → model → admin views + `lib/form-docx.ts`.
- **Payments**: Paystation initiate → redirect → `/bn/donation/callback` → server verify → Donation saved + Sheets + invoice email.
- **Background work**: `after()` from `next/server` (birth-cert form: docx + email after response). Cron endpoint `/api/cron/monthly-nudge` (Bearer CRON_SECRET; scheduler not in repo).

## Rendering
- Server components: layout, donation/zakat pages (wrap client form in `<Suspense>` because of `useSearchParams`), sadaqah page (DB query → client component), form pages.
- Client components: Header, Footer, all `components/home/*`, auth pages, dashboards, FormRenderer, DonationForm, CallbackClient.
- No ISR/caching config; sadaqah page queries DB per request.

## External services
Paystation (BD gateway) · SMTP (Gmail default) · Vercel Blob (images + form uploads) · Google Sheets (Donations tab) · Sanity (configured, **unused**).
