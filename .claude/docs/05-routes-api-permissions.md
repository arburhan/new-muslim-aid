# 05 · Routes, API & permissions

## Page protection
`src/proxy.ts` matcher `['/', '/(bn)/:path*']`:
- `/<loc>/dashboard...` needs session → else `/<loc>/auth/login?callbackUrl=<path>`.
- `/<loc>/dashboard/admin...` role is NOT checked from JWT in proxy — `admin/layout.tsx` checks DB role → else `/<loc>/dashboard/user`.
  (JWT `role` is stale after approve/remove; `requireAdmin()` / `requireAdminUser()` also read role from DB.)
Admin client pages also handle 403 from API (`forbidden` state).

## API (`src/app/api`)
| Method · Path | Guard | Does |
|---|---|---|
| GET,POST `/api/auth/[...nextauth]` | — | NextAuth handlers |
| POST `/api/auth/register` | must have Successful donation ≥10 by that email | create User + referralCode (409 if exists, 403 if non-donor) |
| POST `/api/auth/forgot-password` | — (always 200, no enumeration) | token 32B hex, 1h, email link `/bn/auth/reset-password?token=` |
| POST `/api/auth/reset-password` | valid unexpired token | bcrypt new pw, clear token |
| POST `/api/auth/verify-email/resend` | session, RL 3/h/user | new email-verify link (see 14) · page `/bn/auth/verify-email?token=` verifies |
| POST `/api/paystation/initiate` | RL 5/min/IP (lib/rate-limit) | validate, call Paystation, save PendingDonation, return `payment_url` |
| POST `/api/paystation/verify` | none (server re-checks with Paystation) | on success: save Donation (dedupe trxId); Sheets row + invoice email only first time |
| POST `/api/paystation/cleanup` | RL 20/min/IP, invoice must match `NMA-…` | delete PendingDonation by invoice |
| GET `/api/dashboard/my-donations?page=` | session | own successful donations, 10/page; total + count over all |
| GET `/api/dashboard/referral-donations?page=` | session | grouped referral donors, 10/page |
| POST `/api/form/nikah-aid` | RL 10/h/IP | JSON body → validateSubmission → NikahApplication |
| POST `/api/form/birthCertificateReform` | RL 5/h/IP, body ≤1MB | multipart(text + blob URLs) → validate → verify URLs → NafApplication → `after()` docx+email |
| POST `/api/form/birthCertificateReform/upload` | RL 30/h/IP | Vercel Blob client-upload token; path must start `forms/naf/` |
| GET `/api/admin/[form]?sort&order&page` | requireAdmin | list, 20/page, sort whitelist |
| GET/PATCH `/api/admin/[form]/[id]` | requireAdmin | detail (+config fields) / set status |
| GET `/api/admin/[form]/[id]/docx` | requireAdmin | download .docx |
| GET `/api/cron/monthly-nudge` | `Authorization: Bearer $CRON_SECRET` | nudge emails (signed unsubscribe link) |
| GET `/api/unsubscribe?token=<userId>.<hmac>` | HMAC verify | isSubscribed=false → redirect `/bn/unsubscribe?status=` |
| GET `/api/volunteer/status` | — | {registrationOpen, loggedIn, volunteerStatus, isAdmin, canWriteBlog} |
| POST `/api/volunteer/register` | RL 5/h/IP, registration open | logged-in: attach profile; else create account (409 `needLogin` if email exists) → pending, notify admins |
| GET,POST `/api/blog` | session; POST needs canWriteBlog, RL 20/h | my posts (`?page=`, 10/page) / create (`submit` → pending) |
| GET,PUT,DELETE `/api/blog/[id]` | own post only (404 otherwise) | read / update (→ draft or pending) / delete |
| GET `/api/admin/volunteers?status&page` · GET,PATCH `/[id]` | requireAdmin | list+counts / detail / approve·reject·pending (+email) |
| GET `/api/admin/blogs?status&page` · GET,PATCH,DELETE `/[id]` | requireAdmin | list / full post / approve·reject(note required)·pending (+email) / delete |
| GET,PATCH `/api/admin/settings` | requireAdmin | read / set `{key, value:boolean}` |
| POST `/api/admin-register` | RL 5/h/IP, valid link token | validate → atomic consume token (link auto-closes) → logged-in: attach `adminStatus:'pending'`; else create account (pw ≥8) → AdminLog `registered`, email admins |
| GET,POST `/api/admin/admins?tab=pending\|admins\|rejected\|removed` | requireAdminUser | list (≤200) + counts + link state / `{action:'open_link'\|'close_link'}` (logged) |
| PATCH `/api/admin/admins/[id]` | requireAdminUser | `{action:'approve'\|'reject'\|'remove', note?}` — approve/reject only from pending (atomic); remove: not self, ≥1 admin must remain; logged + emailed |
| GET `/api/admin/admins/logs?page=` | requireAdmin | AdminLog, 20/page, newest first |

`[form]` slugs accepted: `nikah-aid`, `naf`, `birth-CertificateReform`, `birthCertificateReform` (last 3 → NafApplication), all from `lib/form-registry.ts` (single place). Static admin segments (`volunteers`, `blogs`, `settings`, `admins`) win over `[form]`.

## Response conventions
Errors `{ error: '<Bangla>' }` + 400/401/403/404/409/413/429/500. Success `{ success:true, message }` or data object. Log server errors with `console.error('❌ ...', err)`, non-fatal with `⚠️`.

## Session shape
`session.user = { id, name, email, referralCode, role }` (cast `(session.user as {role?:string})` — no module augmentation file).
