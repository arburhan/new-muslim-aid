# 02 · Folder map (≈105 tracked files, ~13k lines)

```
next.config.ts        next-intl plugin, / → /bn redirect, remote images (cdn.sanity.io, *.public.blob.vercel-storage.com)
tailwind.config.ts    v3-style config — NOT loaded by Tailwind v4 (no @config). See 07.
eslint.config.mjs     next/core-web-vitals + next/typescript
public/               logo.png, icons, manifest.json, fonts/NotoSansBengali-{Regular,Bold}.ttf (used by docx)
src/
  proxy.ts            auth gate for /dashboard + next-intl middleware
  auth.ts             NextAuth config (exports handlers, auth, signIn, signOut)
  i18n.ts             next-intl request config
  messages/bn.json en.json   keys: navigation, home, footer, whyIslam, ..., common
  models/             User(+volunteer fields), Donation, PendingDonation(TTL 1h), NikahApplication, NafApplication, BlogPost, SiteSetting
  lib/
    mongodb.ts        connectDB() cached
    admin.ts          requireAdmin(), getAdminEmails()
    current-user.ts   getCurrentUser() (DB doc), canWriteBlog(user)
    settings.ts       SETTING_DEFAULTS, getSetting/setSetting, isVolunteerRegistrationOpen()
    form-registry.ts  getFormEntry(slug) → {model, sortable, docxBase}; APPLICATION_STATUSES
    tokens.ts         make/verifyUnsubscribeToken (HMAC with AUTH_SECRET)
    referral.ts       generateReferralCode(name)
    blog.ts           makeSlug, validateBlogInput, autoExcerpt (server) · blog-shared.ts: BLOG_LIMITS, BLOG_STATUS_LABELS (client-safe) · blog-notify.ts
    rate-limit.ts     in-memory rateLimit(key,limit,windowMs), clientIp(headers)
    form-configs.ts   FieldConfig/FormConfig + nikahAidConfig, nafConfig, getFormConfig(slug)
    form-submit.ts    validateSubmission(config, raw)
    form-upload.ts    ALLOWED_UPLOAD_TYPES, MAX_FILE_SIZE(10MB), verifyUploadedUrls()
    form-docx.ts      buildSubmissionDocx(config, src), docxFilename(base,id)
    email.ts          sendDonationInvoice, sendPasswordResetEmail, sendNudgeEmail, sendBirthCerReformRequestEmail, escapeHtml (460 lines, mostly HTML templates)
    google-sheets.ts  submitDonationRecord (+ unused volunteer/newMuslim/contact writers)
    org-identity.ts   ORG_IDENTITY_EN — English identity sentence shown in Footer + About (Google for Nonprofits)
    blob-images.ts    blobImages.{sheikhs,boardMembers,mtdawah,paystation,updates} URLs
    sanity.ts         client/queries — unused
  components/
    Header.tsx(369) Footer.tsx(329) FloatingButtons LanguageSwitcher(unused)
    home/             Hero, NavigationCards, StatsSection, LatestUpdates, MadrasatudDawah, CallToAction, BankDetails, Testimonials
    donation/         DonationForm(Paystation form, ?ref=), DonationCards, CallbackClient(verify UI)
    forms/            FormRenderer(616, multi-step + blob upload + confetti; exports Field), AdminDetailModal
    volunteer/VolunteerForm  blog/BlogContent(plain-text renderer) blog/BlogEditor  dashboard/{DashboardShell,ui(kit),Modal,Pagination,VolunteerPanel,EmailVerifyNotice}
  app/
    layout.tsx page.tsx globals.css
    [locale]/
      layout.tsx page.tsx(home)
      about/ page(এক নজরে) mission board(client, blob photos) advisors|officers|mentors|structure(redirect → board) data.txt(org info)
      auth/ login register forgot-password reset-password (client)
      dashboard/user (+ blogs/, blogs/editor?id=) · dashboard/admin (+ [form], volunteers, blogs)
      volunteer/ · blog/ · blog/[slug]
      donation/ page + DonationCardsWrapper + callback/
      zakat-fund/ page + ZakatFundCardsWrapper
      sadaqah/[referralCode]/ page(server) + SadaqahPageClient
      form/nikah-aid · form/birthCertificateReform
      deeni-shikkha guidelines contact privacy-policy refund-policy terms under-development unsubscribe
    api/  (see 05)
```
