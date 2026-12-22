# 03 · Product & roles

Org: নিউমুসলিম এইড ফাউন্ডেশন (NewMuslim Aid Foundation, reg. RAJS-576/2026). Helps new Muslims in Bangladesh:
education (দ্বীনি শিক্ষা, মাদরাসাতুদ দাওয়াহ), marriage (নিকাহ এইড), legal name change, shelter, funds. Org facts: `src/app/[locale]/about/data.txt`.

## Roles
| Role | How obtained | Can |
|---|---|---|
| Visitor | — | read pages, donate/zakat, submit Nikah Aid & Birth-cert forms (no login) |
| Donor user (`role:'user'`) | register — **only if email has a Successful donation ≥ ৳10** | dashboard: own donations, referral link `/bn/sadaqah/<code>`, referral donor leaderboard |
| Volunteer (`volunteerStatus`) | `/bn/volunteer` (no donation needed; creates account or attaches to logged-in one) → admin approves | approved: write blog posts (admin reviews before publish) |
| Admin (`role:'admin'`) | set manually in MongoDB (no UI) | `/bn/dashboard/admin`: form submissions, approve volunteers, toggle volunteer registration, review/publish blogs |

## Business rules
- Referral code = `<first 8 alnum/bn chars of name>-<6 hex>`; stored on User, unique. Unsubscribe uses a separate HMAC token (`lib/tokens.ts`); old referralCode links now → invalid.
- Donations via `?ref=<code>` (or sadaqah page) store `referralCode` on Donation → counted for referrer.
- Monthly nudge: subscribed user who did NOT donate this month but someone donated via their link → email.
- Donation amount ৳1–৳5,00,000; BD phone `01[3-9]XXXXXXXX`; presets 500/1000/2000/5000/10000.
- `type` = `donation` | `zakat` (zakat-fund page passes `pageType="zakat"`).
- Form submissions status flow: new → reviewed → contacted → archived (admin-set).
- Birth-cert form: emails a .docx to `BIRTH_CERTIFICATE_REFORM_NOTIFY_EMAILS` (comma list); `emailSent` flag tracks it.

## Live vs placeholder
Live: home, about (এক নজরে, mission, board), donation, zakat-fund, sadaqah, deeni-shikkha, guidelines, policies, forms, auth, dashboards.
Placeholder pages removed (Dec 2026 — Google for Nonprofits review rejected "coming soon" content): nothing links to `/under-development` (URL redirects to `/bn`); advisors/officers/mentors/structure redirect to board and are off the menu until real data exists. Cards/links without a real page were removed (why-islam, how-to-convert, challenges, projects, legal, affidavit, shelter, security, guardian, entrepreneurs, events). **Never link to a placeholder page.**
Contact page form has no submit handler. Volunteer links (Header, Footer, home card) → `/bn/volunteer`; header CTA "ইসলাম গ্রহণ কেন জরুরি?" (Header + hero mobile) → `/bn/about#why` (owner's decision, Dec 2026; the Google Form it used to open is really the da'i sign-up form, now linked only from the home "যোগ দিন" card via its public `/viewform` URL).
