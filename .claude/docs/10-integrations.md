# 10 · Integrations

## Email — `src/lib/email.ts` (Nodemailer)
Transport: `SMTP_HOST`(default smtp.gmail.com), `SMTP_PORT`(587), `SMTP_USER`, `SMTP_PASSWORD`; from `SMTP_FROM_NAME` <`SMTP_FROM_EMAIL`||SMTP_USER>.
All senders return `Promise<boolean>` and swallow errors:
- `sendDonationInvoice({donorName, donorEmail, amount, transactionId, transactionDate, paymentMethod})`
- `sendPasswordResetEmail({name, email, resetUrl})`
- `sendNudgeEmail({recipientName, recipientEmail, donorName, donorAmount, unsubscribeToken})`
- `sendBirthCerReformRequestEmail({applicantName, applicantPhone?, applicantEmail?, docxBuffer, docxFilename})` → recipients `getBirthCerReformRecipients()` from `BIRTH_CERTIFICATE_REFORM_NOTIFY_EMAILS`.
- `sendVolunteerStatusEmail`, `sendBlogReviewEmail`, `sendAdminNotification` (share private `simpleEmailHtml`/`sendSimpleEmail`; admins = `getAdminEmails()`); called inside `after()`.
Helpers: `escapeHtml` (exported) — use for any user value in HTML; `headerSafe` for subjects.
HTML templates are inline strings (most of the 460 lines) — grep, don't read whole.

## Google Sheets — `src/lib/google-sheets.ts`
google-spreadsheet + JWT (`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` with `\n` unescape, `GOOGLE_SPREADSHEET_ID`).
Used: `submitDonationRecord` → tab "Donations" (auto-created with headers). Unused: Volunteers, New Muslims, Contacts writers.

## Vercel Blob
- Static images: `NEXT_PUBLIC_BLOB_BASE_URL` + paths in `lib/blob-images.ts` (`images/sheikhs|boardMember|mtdawah|paystation/...`). Add new images there, not inline.
- Form uploads: client-direct via `@vercel/blob/client` + `BLOB_READ_WRITE_TOKEN` (see 08).

## Cron
`GET /api/cron/monthly-nudge` with `Authorization: Bearer $CRON_SECRET`. No `vercel.json` in repo → schedule lives in Vercel dashboard or an external pinger.

## Sanity
`lib/sanity.ts` client + GROQ queries exist; nothing imports them. `next-sanity`, `@portabletext/react` deps also unused.
