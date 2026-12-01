# 14 · Volunteers & blog

## Volunteer flow
1. `/bn/volunteer` (server, force-dynamic) reads `getCurrentUser()` + `isVolunteerRegistrationOpen()` → `components/volunteer/VolunteerForm`.
   States: approved card (link to blogs) · pending/done card · closed card · form. Form = account fields (if logged out) + `volunteerConfig` fields rendered with FormRenderer's exported `Field`.
2. POST `/api/volunteer/register` → `validateSubmission(volunteerConfig)` + BD phone check.
   Logged-in → sets `volunteerStatus:'pending'` + profile on that user (409 if pending/approved). Logged-out → creates User (bcrypt, referralCode, pending) — **no donation requirement**; existing email → 409 `needLogin`.
   Client auto-signs-in a newly created account. Admins emailed via `after()`.
3. Admin `/bn/dashboard/admin/volunteers` → PATCH status → applicant emailed on approve/reject.
4. Registration switch: SiteSetting `volunteerRegistrationOpen` (default **true** when unset). Closed → page shows "রেজিস্ট্রেশন বন্ধ", API 403. Nav links stay visible.

## Blog flow
- Who can write: `canWriteBlog(user)` = admin OR `volunteerStatus==='approved'` (checked from DB each request).
- Author UI: `/bn/dashboard/user/blogs` (list) and `/bn/dashboard/user/blogs/editor[?id=]`. Save draft or submit (→ pending, admins emailed).
  Editing an approved post sends it back to review and unpublishes it.
- Admin UI: `/bn/dashboard/admin/blogs` review modal → approved (sets `publishedAt`) / rejected (note required, emailed) / pending (unpublish) / delete.
- Public: `/bn/blog` (12/page, `?page=`) and `/bn/blog/<slug>` (only `status:'approved'`; slug must match `^[a-z0-9-]+$`). Nav link "ব্লগ" (`navigation.blog`).
- Content format (BlogContent): blank-line paragraphs, `## ` heading, `> ` quote. Rendered as text (no HTML) → XSS-safe.

## Before this feature
No blog existed. `lib/sanity.ts` has unused GROQ `allPosts/postBySlug` queries for a Sanity CMS that was never configured — ignore or delete.
