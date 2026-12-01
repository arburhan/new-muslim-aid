# 11 · Deployment & environment

Host: Vercel (Blob, `after()`, function body limit 4.5MB → why uploads go client-direct). Site default `https://newmuslimaid.com`.

## Env vars actually read by code
| Var | Used in |
|---|---|
| `MONGODB_URI` | lib/mongodb (fallback `mongodb://127.0.0.1:27017/NAF`) |
| `AUTH_SECRET` (or `NEXTAUTH_SECRET`) | auth.ts |
| `NEXT_PUBLIC_SITE_URL` | callback URL, reset link, email links, metadataBase, dashboard referral link |
| `PAYSTATION_MERCHANT_ID`, `PAYSTATION_PASSWORD`, `PAYSTATION_IS_SANDBOX` | paystation routes (ID/PASSWORD not in local .env.local — set on Vercel) |
| `SMTP_HOST/PORT/USER/PASSWORD`, `SMTP_FROM_NAME/EMAIL` | lib/email |
| `BIRTH_CERTIFICATE_REFORM_NOTIFY_EMAILS` | birth-cert email recipients |
| `GOOGLE_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` | lib/google-sheets |
| `NEXT_PUBLIC_BLOB_BASE_URL`, `BLOB_READ_WRITE_TOKEN` | blob-images, form-upload, upload route |
| `CRON_SECRET` | cron route |
| `NEXT_PUBLIC_SANITY_*` | sanity (unused) |

Present in `.env.local` but unused: `CLOUDFLARE_R2_*`, `UPLOADTHING_SECRET`, `AFFIDAVIT_NOTIFY_EMAILS`, `NEXTAUTH_URL`.
`.env.local` has duplicate keys (`NEXT_PUBLIC_SITE_URL`, `AUTH_SECRET`) — last one wins.

## Build / run
`npm run dev` · `npm run build` · `npm start` · `npm run lint`. Node ≥20 (Next 16). `.gitignore` excludes `.env*`, `gapi.json`, `.next`.
Package manager ambiguity: `package-lock.json` and `pnpm-lock.yaml` + `pnpm-workspace.yaml` (allowBuilds) both present.
Changing `AUTH_SECRET` invalidates sessions **and unsubscribe links** — code already tolerates stale cookies.

## Local testing without touching production
`.env.local` MONGODB_URI points at Atlas (prod data). For E2E tests:
`mongod --dbpath <scratch> --port 27099 --fork --logpath <scratch>/m.log`, then
`AUTH_TRUST_HOST=true AUTH_URL=http://localhost:3123 MONGODB_URI=mongodb://127.0.0.1:27099/naftest SMTP_HOST=127.0.0.1 SMTP_PORT=1 NEXT_PUBLIC_SITE_URL=http://localhost:3123 npx next start -p 3123`
(after `npx next build`). Login via `/api/auth/csrf` + POST `/api/auth/callback/credentials`. Make admin with mongosh `$set:{role:'admin'}`.
