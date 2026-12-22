# 07 · UI system

## Tailwind v4
- Entry: `src/app/globals.css` → `@import "tailwindcss"`. **No `@theme`, no `@config`**, so `tailwind.config.ts`
  (islamic-* colors, fonts, shadows) is NOT applied → utilities like `bg-islamic-primary` don't exist.
  Use the CSS vars instead: `style={{ background: 'var(--color-islamic-primary)' }}` (pattern used in Header).
- v4 syntax in use: `bg-linear-to-br` / `bg-linear-to-r` (not `bg-gradient-to-*`).
- CSS vars (`:root`): `--color-islamic-primary #1B4332`, `-secondary #2D5A40`, `-accent #FFD700`, `-light #52B788`,
  `-dark #081C15`, `--color-bangladesh-green #006A4E`, `-red #F42A41` (dark-mode overrides exist).
- Component classes (`@layer components`): `btn-primary|secondary|accent`, `card`, `card-islamic`, `form-input|textarea|select`,
  `container-custom`, `section-padding`, `hero-gradient`, `stats-card/number/label`, `nav-link(-active)`, `footer-link`,
  `islamic-pattern`, `focus-islamic`, `animate-fade-in|slide-up|slide-down`, `spinner`.

## Visual language (copy from existing pages)
- Page bg: `min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50`.
- Cards: `bg-white rounded-2xl/3xl shadow-lg border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all`.
- Headings `font-black text-gray-900`; accent gradient text `bg-linear-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent`.
- Hero pill: small rounded-full badge with pulsing green dot.
- Icons: `@heroicons/react/24/{outline,solid}` (main), `lucide-react` (some).
- Font: `<html class="font-bengali">` → Noto Sans Bengali / Kalpurush / SolaimanLipi. Bangla numerals helper `toBengaliNumber` exists in FormRenderer (copy, not exported).

## Shell
Header (sticky, logo + 2 nav groups + "আমাদের সম্পর্কে" dropdown + login/profile + CTA to Google Form; mobile menu),
Footer (links, contact, policies), FloatingButtons (WhatsApp/Messenger). Images: `next/image` with Blob URLs from `lib/blob-images.ts`.

## Recent direction (uncommitted diff)
Header compacted (logo 40px, text-[14px] nav, zakat link added); zakat hero smaller (`text-xl md:text-3xl lg:text-4xl`, `pt-6`).
Prefer compact typography for new pages.

## Toast & confirm (no browser alert/confirm/prompt)
`components/ui/Feedback.tsx` — `FeedbackProvider` wraps the app in `[locale]/layout.tsx`.
`const { toast, confirm } = useFeedback();` → `toast.success|error|info(msg)` (top-right, auto-hide 4s / errors 6s);
`await confirm({ title, message?, confirmLabel?, cancelLabel?, tone?: 'danger', input?: { label, required?, multiline?, maxLength? } })` → `false | { value }`.
Never use `window.alert/confirm/prompt`.

## Dashboards (admin + user + volunteer) — own design system (Dec 2026)
The public site keeps its original look. Dashboards were restyled separately and must stay consistent:
- **Shell** `components/dashboard/DashboardShell.tsx`: full-height white sidebar (logo, nav groups with amber "pending" count badges,
  panel switch, user card + logout) + slim sticky top bar (breadcrumb, "ওয়েবসাইট দেখুন", user chip). Mobile: drawer.
  The public `Header` returns `null` on `/dashboard` routes (Footer/FloatingButtons already did).
- **Kit** `components/dashboard/ui.tsx` (no hooks, usable from server + client): `Card`, `SectionCard`, `StatCard`, `Badge` (tones
  green/amber/red/blue/slate/violet with dot), `Tabs` (segmented, counts), `tableClass`, `Avatar`, `EmptyState`, `SkeletonRows`,
  `DetailList`, `Notice`, `buttonClass(variant, size)`, `iconButtonClass`, `inputClass`, `bn()` (Bangla digits), status maps
  `FORM_STATUS`, `REVIEW_STATUS`, `BLOG_STATUS_TONE`. `components/dashboard/Modal.tsx` (client): header / scroll body / sticky footer.
- Rules: neutrals = `slate`, primary = `green-700`, cards `rounded-xl border-slate-200`; no emoji icons (Heroicons only); numbers in
  Bangla digits via `bn()`; loading = `SkeletonRows`, empty = `EmptyState`; never hand-write badge/button/card classes in a page.
- Only Tailwind utilities are used (nothing added to `globals.css`) so Turbopack's stale-CSS issue (docs/12) cannot break them.
