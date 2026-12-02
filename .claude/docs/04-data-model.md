# 04 · Data model (MongoDB via Mongoose, `src/models`)

All models: `timestamps: true`, exported via `defineModel(name, schema)` from `@/lib/model` (dev: drops the cached model so schema edits apply after HMR; prod: reuses cache). DB default name `NAF`.

## User
`name`(req, ≤100) · `email`(unique, lowercase) · `passwordHash`(bcrypt 12) · `referralCode`(unique) ·
`role` 'user'|'admin' (default user) · `isSubscribed`(default true) · `resetToken?` · `resetTokenExpiry?`(1h) ·
`volunteerStatus` none|pending|approved|rejected (default none, indexed) · `volunteerProfile?` Mixed (volunteerConfig answers) · `volunteerAppliedAt?` · `volunteerReviewedAt?` · `emailVerifiedAt?` · `emailVerifyDeadline?` (set only for volunteer-created accounts) · `emailVerifyTokenHash?` (sparse idx) · `emailVerifyTokenExpiry?` · `adminStatus` none|pending|approved|rejected|removed (default none, indexed; DB-made admins stay none) · `adminApplication?` {phone, note} · `adminAppliedAt?` · `adminReviewedAt?`

## Donation
`donorName` · `donorEmail`(lowercase) · `donorPhone` · `amount`(Number ≥1) · `transactionId`(unique = Paystation trx_id) ·
`paymentMethod` · `status`(default 'Successful'; only successful ones are saved) · `type` 'donation'|'zakat' ·
`referralCode?` · `date`. Indexes: donorEmail, referralCode, date desc.

## PendingDonation (bridge between initiate and verify)
`invoiceNumber`(unique, `NMA-<ts>-<uuid8>`) · `referralCode?` · `donorName` · `donorEmail` · `pageType`.
TTL index: auto-delete 1h after createdAt. Deleted on verify success or cancel/fail (cleanup route).

## NikahApplication
Top-level (for list/sort): `candidateName`(req) · `lookingFor` · `guardianPhone` · `status` new|reviewed|contacted|archived.
`answers`: Mixed — every field of `nikahAidConfig` keyed by `field.name`.

## NafApplication (birth-certificate name reform)
Top-level: `newNameBn`(req) · `phone` · `birthDate` · `status` · `emailSent`(bool).
`answers`: Mixed — `nafConfig` fields; file fields hold Vercel Blob https URLs.

## BlogPost
`title`(≤150) · `slug`(unique, ASCII `<ascii-title>-<8hex>` or `post-<8hex>`) · `excerpt`(≤300) · `content`(plain text) ·
`author`(ObjectId→User) · `authorName` · `status` draft|pending|approved|rejected · `reviewNote` · `submittedAt?` · `publishedAt?` · `reviewedAt?`.
Indexes: {status, publishedAt:-1}, {author, updatedAt:-1}. Author edit → back to draft/pending and `publishedAt` cleared.

## SiteSetting
`key`(unique) · `value` Mixed. Keys + defaults in `lib/settings.ts` (`volunteerRegistrationOpen`: true).
Key `adminRegistration` (not in settings.ts — managed by `lib/admin-registration.ts`): value `{token, openedAt, openedBy}` or null = closed.

## AdminLog (append-only, no delete API)
`action` link_opened|link_closed|registered|approved|rejected|removed · `actor` {userId,name,email} snapshot · `target?` same · `note?` (≤500) · `ip?` · `createdAt` (idx -1).

## Query patterns in use
- My donations: `find({donorEmail, status:'Successful'}).sort({date:-1})`.
- Referral leaderboard: aggregate `$match referralCode+Successful` → `$group by donorEmail` (sum, count, max date) → sort total desc → slice in JS (dashboard) / `$limit 50` (sadaqah page).
- Admin list: `find({}).sort({[col]:±1}).skip().limit(20)` + `countDocuments`.
