# 06 · Admin & user dashboards

## Shell (both dashboards)
- `components/dashboard/DashboardShell.tsx` (client): left sidebar (desktop sticky card, mobile drawer via ☰ bar), active link by pathname,
  red count badges, user chip + logout, "ওয়েবসাইটে ফিরুন", optional switch link (admin ⇄ user). Also exports `PageHeader` — use it for every dashboard page title.
- Nav items come from the server layouts (`admin/layout.tsx`, `user/layout.tsx`); icons are passed by name (`NavIcon`) because layouts are server components.
- Site Footer hides itself on `/dashboard/*`. Pages must NOT add their own `min-h-screen`/background/back-to-dashboard links.
- After a status change, admin pages call `router.refresh()` so layout badges update.

## Admin (`src/app/[locale]/dashboard/admin`)
- `layout.tsx` (server) — re-checks `role==='admin'` from DB, badge counts from `lib/admin-stats.getAdminCounts()`. Add a nav item here when adding a form.
- `page.tsx` (server) — overview: action cards (new/pending counts), donation/zakat totals, user count, 4 recent lists (`getAdminOverview()`).
- `[form]/page.tsx` (client) — fetches `/api/admin/{form}?sort&order&page`; columns come from `config.listColumns`
  + createdAt + status. Clickable headers toggle sort (server whitelist `sortable` in `lib/form-registry.ts`). 20 rows/page.
  Status labels/colours: `STATUS_LABELS`, `STATUS_STYLES` (new/reviewed/contacted/archived).
- `components/forms/AdminDetailModal.tsx` — GET detail, renders every `answers[field.name]` with config labels
  (sections as headings, file fields as links), PATCH status, link to `/docx` download.
- `volunteers/page.tsx` — registration on/off switch (`/api/admin/settings`), tabs pending/approved/rejected/all with counts, row → modal (profile by volunteerConfig labels) with approve / reject / back-to-pending.
- `blogs/page.tsx` — tabs pending/approved/rejected/all, card → review modal (BlogContent preview, note textarea; reject needs note), approve&publish / send back / unpublish / delete.
- `admins/page.tsx` — অ্যাডমিন ব্যবস্থাপনা: registration-link switch (on → secret one-use link `/bn/admin-register?token=` with copy; auto-closes after one application),
  tabs pending / current admins / rejected / removed with approve·reject·remove, and the AdminLog list (who did what to whom). Public form: `components/admin/AdminRegisterForm`.
  First admin still has to be made in DB (`role:'admin'`).
- No search, filters, export-all, or analytics yet.

## User dashboard (`dashboard/user/page.tsx`, client, 339 lines)
- Stats: own total + count (`/api/dashboard/my-donations`), referral total + donor count.
- Referral link `${NEXT_PUBLIC_SITE_URL}/${locale}/sadaqah/${referralCode}` with copy button.
- Referral donor table, paginated 10 (`/api/dashboard/referral-donations?page=`, `$facet` in DB). My donation history also paginated 10. Shared pager: `components/dashboard/Pagination.tsx`.
- `components/dashboard/VolunteerPanel` at top: volunteer status, links to আমার ব্লগ / অ্যাডমিন প্যানেল / apply.
- `blogs/` my posts (status, review note, edit/delete) · `blogs/editor?id=` (BlogEditor: title, excerpt, content, preview, save draft / submit).
- `layout.tsx` (server) — sidebar: ড্যাশবোর্ড · আমার ব্লগ/নতুন লেখা (if `canWriteBlog`) · স্বেচ্ছাসেবক হোন/আবেদনের অবস্থা (non-approved, non-admin) · switch to admin (admin).

## Public referral page
`sadaqah/[referralCode]` (server): finds user, top-50 donors (name + total only), renders `SadaqahPageClient`
which embeds the donation form with ref code.
