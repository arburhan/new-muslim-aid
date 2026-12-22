# 13 · Recipes

## Add/change a field in an existing form
Edit only `src/lib/form-configs.ts`. Renderer, validation, admin modal and docx follow automatically.
If it must be sortable/listed: add top-level field to the model + set it in the submit route + `listColumns` + `sortable` in `lib/form-registry.ts`.

## Add a new form
1. `form-configs.ts`: new `FormConfig` (slug, listColumns, fields) + add to `formConfigs`.
2. `src/models/<X>Application.ts`: copy NikahApplication (top-level list fields + `answers` Mixed + `status`).
3. `src/app/api/form/<slug>/route.ts`: copy `nikah-aid` (JSON) or `birthCertificateReform` (files; also copy `upload/route.ts` and change the `forms/<slug>/` prefix). Add `rateLimit`.
4. Page `src/app/[locale]/form/<slug>/page.tsx`: `<FormRenderer config={x} hasFiles={bool} />`.
5. Admin: add entry in `lib/form-registry.ts` (model, sortable, docxBase); add card in `dashboard/admin/page.tsx`.
6. Link from Header/NavigationCards if public (only once the page has real content — no placeholder links).

## Add a page
`src/app/[locale]/<name>/page.tsx` (server by default; export `metadata` in Bangla). Use page bg + `container-custom` (07).
Add nav link in `components/Header.tsx` (`mainNavigation` / `resourcesNavigation` / `aboutDropdownItems`) using `/${locale}/<name>`; label via `navigation.*` in both messages JSONs or inline Bangla.

## Add an API route
```ts
import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { requireAdmin } from '@/lib/admin';          // if admin
import { rateLimit, clientIp } from '@/lib/rate-limit'; // if public write
export async function POST(req: NextRequest) {
  try { /* validate → await connectDB() → model op */ return NextResponse.json({ success: true, message: '...' }); }
  catch (err) { console.error('❌ X error:', err); return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে।' }, { status: 500 }); }
}
```
Dynamic params are Promises: `{ params }: { params: Promise<{ id: string }> }` → `const { id } = await params`.

## Add an image
Upload to Blob under `images/<group>/`, add key in `lib/blob-images.ts`, use `next/image` (host already allowed).

## Add a site setting (admin on/off switch)
Add key + default to `SETTING_DEFAULTS` in `lib/settings.ts` → read with `getSetting(key)` on server → toggle via PATCH `/api/admin/settings {key, value}`.

## Make someone admin
MongoDB: `db.users.updateOne({email:'x'}, {$set:{role:'admin'}})`; they must log out/in (role is in JWT).
