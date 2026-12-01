# 09 · Payments (Paystation), donation, zakat, referral

## Flow
1. `/bn/donation` or `/bn/zakat-fund` (or `/bn/sadaqah/<code>`) → `DonationForm` (`pageType`, `?ref=` from URL).
2. POST `/api/paystation/initiate` {name, phone, email, amount, pageType, referralCode}
   → validates → FormData to `{base}/initiate-payment` (merchantId, password, invoice `NMA-…`, amount floored,
   `callback_url = ${NEXT_PUBLIC_SITE_URL}/bn/donation/callback`, opt_a=type, opt_b=name, opt_c=email, opt_d=ref)
   → on success saves **PendingDonation** (because transaction-status does not return opt_*) → returns `payment_url`.
3. Browser → Paystation → back to `/bn/donation/callback?status=&invoice_number=`.
4. `CallbackClient`: if `status=Canceled` → cleanup; else POST `/api/paystation/verify`.
5. Verify: POST `{base}/transaction-status` (header merchantId, form invoice_number). `trx_status` successful →
   read+delete PendingDonation → create Donation if trxId new → `submitDonationRecord` (Sheets "Donations") →
   `sendDonationInvoice`. `processing` / failed → returned to UI (failed triggers cleanup).

Base URL: `PAYSTATION_IS_SANDBOX==='true'` ? `https://sandbox.paystation.com.bd` : `https://api.paystation.com.bd`.

## Gotchas
- Verify is re-run on every callback page load; Sheets row + invoice email are sent even when the Donation already exists → duplicates (see 12).
- Never trust the callback `status` query param — always server-verify (already done).
- Registration eligibility depends on Donation records (email match, ≥৳10).
- Bank transfer details shown via `components/home/BankDetails.tsx` (static).
