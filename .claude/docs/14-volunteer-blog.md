# 14 · Volunteers & blog

## Volunteer flow
1. `/bn/volunteer` (server, force-dynamic) reads `getCurrentUser()` + `isVolunteerRegistrationOpen()` → `components/volunteer/VolunteerForm`.
   States: approved card (link to blogs) · pending/done card · closed card · form. Form = account fields (if logged out) + `volunteerConfig` fields rendered with FormRenderer's exported `Field`.
2. POST `/api/volunteer/register` → `validateSubmission(volunteerConfig)` + BD phone check.
   Logged-in → sets `volunteerStatus:'pending'` + profile on that user (409 if pending/approved). Logged-out → creates User (bcrypt, referralCode, pending) — **no donation requirement**; existing email → 409 `needLogin`.
   Client auto-signs-in a newly created account, then `router.push('/bn/volunteer/success')` (static steps page). Admins emailed via `after()`.
   **Email verification (new accounts only):** register sets `emailVerifyDeadline = now + 2 days` and emails a link
   (`lib/email-verify.ts`; token sha256-hashed in `emailVerifyTokenHash`, link valid 7 days) → `/bn/auth/verify-email?token=` (server page sets `emailVerifiedAt`, unsets deadline/token).
   `emailVerifyState(user)`: no deadline or verified → `verified` (old/donor/admin accounts untouched) · before deadline → `grace` (amber banner in user dashboard layout) ·
   after → `locked` (user dashboard layout shows only `EmailVerifyNotice` lock card; `canWriteBlog` returns false; blog APIs say "verify first").
   Resend: POST `/api/auth/verify-email/resend` (session, 3/h). Success page shows the verify step when `?verify=1`. Admin volunteer list shows "ইমেইল যাচাই হয়নি" badge.
3. Admin `/bn/dashboard/admin/volunteers` → PATCH status → applicant emailed on approve/reject.
4. Registration switch: SiteSetting `volunteerRegistrationOpen` (default **true** when unset). Closed → page shows "রেজিস্ট্রেশন বন্ধ", API 403. Nav links stay visible.

## Blog flow
- Who can write: `canWriteBlog(user)` = admin OR `volunteerStatus==='approved'` (checked from DB each request).
- Author UI: `/bn/dashboard/user/blogs` (list) and `/bn/dashboard/user/blogs/editor[?id=]`. Save draft or submit (→ pending, admins emailed).
  Editing an approved post sends it back to review and unpublishes it.
- Admin UI: `/bn/dashboard/admin/blogs` review modal → approved (sets `publishedAt`) / rejected (note required, emailed) / pending (unpublish) / delete.
- Public: `/bn/blog` (12/page, `?page=`) and `/bn/blog/<slug>` (only `status:'approved'`; slug must match `^[a-z0-9-]+$`). Nav link "ব্লগ" (`navigation.blog`).
  Home page: `components/home/LatestUpdates` (async server component) shows latest 3 approved posts; empty → CTA to /volunteer.
- Editor: `components/blog/RichTextEditor` (Tiptap v3; client-only, `immediatelyRender:false`). Toolbar: headings, font size, bold/italic/underline/strike/code,
  text colour + highlight, align, lists, quote, code block, hr, link, image/audio/video (upload or https URL), YouTube (nocookie), tables.
  Custom `audio`/`video` nodes live in that file. Paste/drop of images auto-uploads.
- Media upload: client-direct Vercel Blob via `POST /api/blog/upload` (needs `canWriteBlog`); rules in `lib/blog-media.ts`
  (image 5 MB jpg/png/webp/gif · audio 20 MB mp3/m4a/ogg/wav · video 50 MB mp4/webm), path `blog/<kind>/…`.
- Content format: new posts = HTML. `validateBlogInput` sanitises with `sanitizeBlogHtml` (`lib/blog-html.ts`) and counts
  min/max on plain text (`htmlToText`). `BlogContent` re-sanitises on render (`.blog-prose` styles in globals.css).
  **`sanitizeBlogHtml` is a dependency-free "tokenise → rebuild" allowlist sanitiser** (tags/attrs allowlist, style limited to
  colour/bg/align/font-size/width, iframes only YouTube embed, media src https only, links forced `target=_blank rel=noopener`).
  It replaced `isomorphic-dompurify` (Dec 2026): jsdom crashed at module load on Vercel, so `/api/blog`, `/bn/blog/<slug>` and the
  editor page returned 500 on live. Do not reintroduce a jsdom-based sanitiser. New editor feature → add its tag/attr to the allowlists.
  `isomorphic-dompurify` is still in package.json but unused (remove when deps are next touched).
  Legacy plain-text posts (`## ` heading, `> ` quote) still render; the editor converts them with `legacyToHtml`.

## Thumbnail (cover image) — separate from in-content images (Dec 2026)
- Field `BlogPost.thumbnail` (string URL, default `''`). Old posts without it simply show the placeholder.
- Editor: `components/blog/ThumbnailField.tsx` (client) — click or drag-drop → `uploadBlogMedia('image', file, 'thumb-')`
  (`lib/blog-upload.ts`, shared with RichTextEditor) → Blob path `blog/image/thumb-…`; preview, "ছবি বদলান", "সরিয়ে ফেলুন".
  Sent as `thumbnail` in POST/PUT `/api/blog`.
- Save-time check `cleanThumbnail` (`lib/blog-shared.ts`): https + `*.public.blob.vercel-storage.com` + path `/blog/image/` + jpg/png/webp/gif,
  query/hash stripped; anything else → 400. Display-time check `isBlogImageUrl` (host only) because `next/image` throws on unknown hosts.
- Display: `components/blog/BlogThumbnail.tsx` — fixed 1200×630 ratio (`BLOG_THUMBNAIL`), `object-cover`, optional green placeholder,
  optional hover zoom. Used by `components/blog/BlogCard.tsx` (public list + home `LatestUpdates`), the post page (top of the article card,
  `priority`), my-blogs list, admin review list + modal.
- Post page metadata: `og:image` (1200×630) + `twitter:card=summary_large_image` when a thumbnail exists.
- Replaced/removed thumbnails are not deleted from Blob (same as other blog media).

## First post seed script
`scripts/seed-first-blog.mjs` inserts one approved post ("নিউমুসলিম এইড ফাউন্ডেশন কী ও কেন?", text taken from the About + Mission pages)
so `/bn/blog` is not empty. Run: `MONGODB_URI="<target db>" node scripts/seed-first-blog.mjs` — idempotent (skips if the slug exists),
needs an admin user as author (`AUTHOR_EMAIL` optional), refuses to run without `MONGODB_URI`.
Note: `.env.local` points at the **demo** Atlas DB; the live site uses a different DB (configured on Vercel).

## Before this feature
No blog existed. `lib/sanity.ts` has unused GROQ `allPosts/postBySlug` queries for a Sanity CMS that was never configured — ignore or delete.
