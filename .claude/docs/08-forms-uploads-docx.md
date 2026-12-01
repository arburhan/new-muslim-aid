# 08 · Forms, uploads, Word export

## Config = single source of truth (`src/lib/form-configs.ts`)
```ts
FieldType = text|textarea|email|tel|number|date|radio|checkbox|select|file|section
FieldConfig { name, label, type, required?, options?, placeholder?, help? }
FormConfig  { slug, title, description?, submitPath?, listColumns:{key,label}[], fields }
```
- `section` fields split the form into steps (FormRenderer) and headings (modal, docx).
- `formConfigs` map + `getFormConfig(slug)` (aliases for naf: `birth-CertificateReform`, `birthCertificateReform`).
- Forms: `nikahAidConfig` (slug `nikah-aid`, ~50 fields, no files) · `nafConfig` (slug `naf`, submitPath `/api/form/birthCertificateReform`, 4 file fields).

## Client: `components/forms/FormRenderer.tsx` (props `config`, `hasFiles`)
Multi-step with per-step required check → on submit:
- `hasFiles=false`: POST JSON of values to `submitPath || /api/form/<slug>`.
- `hasFiles=true`: each file → `upload('forms/<slug>/<field>-<safeName>', file, { access:'public', handleUploadUrl: submitUrl+'/upload', multipart >5MB })` from `@vercel/blob/client`, then POST multipart FormData (values + blob URLs).
Success: message, confetti canvas, 8s countdown → redirect home.

## Server
- `validateSubmission(config, raw)`: skips section/file; required; radio/select/checkbox must be valid options; email regex; max length 1000 (5000 textarea). Returns Bangla error.
- `verifyUploadedUrls(config, formData)`: https, host `*.blob.vercel-storage.com` or NEXT_PUBLIC_BLOB_BASE_URL host, path contains `/forms/<slug>/`, ext in allow-list (jpg/jpeg/png/webp/heic/heif/pdf), fetches first 16 bytes and checks magic bytes.
- Upload token route restricts path prefix (`forms/naf/` hard-coded), MIME list, 10MB, random suffix.

## Word export: `lib/form-docx.ts`
`buildSubmissionDocx(config, {answers, createdAt, _id})` → Buffer. Table per section, Noto Sans Bengali (from `public/fonts`), file URLs as hyperlinks.
`docxFilename(base, id)` → `{ ascii, header }` (Content-Disposition). Used by birth-cert submit (email attachment) and admin download.
