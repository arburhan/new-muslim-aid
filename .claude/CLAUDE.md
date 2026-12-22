# New Muslim Aid (NAF) — Claude entry point

Bangla-first Next.js 16 site for "নিউমুসলিম এইড ফাউন্ডেশন": info pages, Paystation donations/zakat,
donor accounts with referral ("সাদকায়ে জারিয়া") links, two application forms (Nikah Aid, Birth-certificate
name reform) and an admin panel for those forms.

## Token rules (read first)
- Do NOT read: `pnpm-lock.yaml`, `package-lock.json`, `tsconfig.tsbuildinfo`, `.next/`, `node_modules/` (unless debugging a lib).
- Do NOT bulk-read the project. Open `.claude/docs/README.md`, pick the 1–2 docs for the task, then open only the files they name.
- Big UI files (Header, Footer, FormRenderer, home/*, about/*, guidelines, contact) are mostly markup — grep for the part you need.
- Never print `.env.local` values.

## Stack (one line each)
Next 16 App Router + React 19 · TypeScript strict · Tailwind v4 (`src/app/globals.css`) · next-intl (only `bn` live) ·
NextAuth v5 credentials + JWT · MongoDB/Mongoose · Paystation payments · Nodemailer SMTP · Vercel Blob uploads ·
`docx` Word export · Google Sheets (donation log). Deploy: Vercel. Path alias `@/*` → `src/*`.

## Commands
`npm run dev` · `npm run build` · `npm run lint` (= `eslint .`, flat config). No tests exist.
Lint baseline: 5 pre-existing `react-hooks/set-state-in-effect` errors (admin/[form], dashboard/user, CallbackClient) — don't add new ones (use async IIFE + cancelled flag in effects).
Two lockfiles exist (npm + pnpm) — ask before changing deps.

## Must-know conventions
- All user-facing text is Bangla, hard-coded in components (messages JSON used only by nav/home).
- Every route lives under `src/app/[locale]/`; locale is always `bn`; links built as `/${locale}/...`.
- API errors: `NextResponse.json({ error: '<Bangla msg>' }, { status })`; success: `{ success: true, message }`.
- DB access: `await connectDB()` from `@/lib/mongodb` before any model call.
- Admin API guard: `requireAdmin()` from `@/lib/admin`; page guard is in `src/proxy.ts`.
- Forms are config-driven: edit `src/lib/form-configs.ts` only (see docs/08).
- Permission checks that depend on volunteer status read the DB via `getCurrentUser()` (`@/lib/current-user`) — JWT only has id/role/referralCode.
- Testing locally against Atlas = production data. Use a throwaway local mongod + `AUTH_TRUST_HOST=true` (see docs/11).
- Code comments are Bangla; keep that style.
- Keep the existing visual design and colours — fix/add within it; do not restyle pages unless the owner asks for a redesign.
- No "coming soon" pages or links (Google for Nonprofits review). Use the spelling "Newmuslim Aid Foundation" in titles/metadata.

Docs index: `.claude/docs/README.md`
