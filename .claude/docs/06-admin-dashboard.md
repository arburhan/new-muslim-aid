# 06 · Admin & user dashboards

## Admin (`src/app/[locale]/dashboard/admin`)
- `page.tsx` — card links: `nikah-aid`, `birth-CertificateReform`, `volunteers`, `blogs`. Add a card here when adding a form.
- `[form]/page.tsx` (client) — fetches `/api/admin/{form}?sort&order&page`; columns come from `config.listColumns`
  + createdAt + status. Clickable headers toggle sort (server whitelist `sortable` in `lib/form-registry.ts`). 20 rows/page.
  Status labels/colours: `STATUS_LABELS`, `STATUS_STYLES` (new/reviewed/contacted/archived).
- `components/forms/AdminDetailModal.tsx` — GET detail, renders every `answers[field.name]` with config labels
  (sections as headings, file fields as links), PATCH status, link to `/docx` download.
- `volunteers/page.tsx` — registration on/off switch (`/api/admin/settings`), tabs pending/approved/rejected/all with counts, row → modal (profile by volunteerConfig labels) with approve / reject / back-to-pending.
- `blogs/page.tsx` — tabs pending/approved/rejected/all, card → review modal (BlogContent preview, note textarea; reject needs note), approve&publish / send back / unpublish / delete.
- No search, filters, export-all, or analytics yet. No admin-user management UI (set `role:'admin'` in DB).

## User dashboard (`dashboard/user/page.tsx`, client, 339 lines)
- Stats: own total + count (`/api/dashboard/my-donations`), referral total + donor count.
- Referral link `${NEXT_PUBLIC_SITE_URL}/${locale}/sadaqah/${referralCode}` with copy button.
- Referral donor table, paginated 10 (`/api/dashboard/referral-donations?page=`).
- `components/dashboard/VolunteerPanel` at top: volunteer status, links to আমার ব্লগ / অ্যাডমিন প্যানেল / apply.
- `blogs/` my posts (status, review note, edit/delete) · `blogs/editor?id=` (BlogEditor: title, excerpt, content, preview, save draft / submit).
- `layout.tsx` is a pass-through.

## Public referral page
`sadaqah/[referralCode]` (server): finds user, top-50 donors (name + total only), renders `SadaqahPageClient`
which embeds the donation form with ref code.
