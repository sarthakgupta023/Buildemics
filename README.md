# Buildemics Student Directory

A consent-first public directory for student research, projects and skills. Students can create and edit a private draft, then explicitly approve a separate snapshot for publication. Visitors can search published profiles without an account.

## Features

- Email/password sign-up and sign-in with Supabase Auth; optional Google OAuth when configured.
- Private PDF and text uploads, project descriptions and links. Gemini can generate a structured, editable draft; an independently opted-in Groq fallback handles extractable text. Manual editing remains available.
- Explicit directory consent, draft preview, field-level visibility for school, grade and links, and publish, update and unpublish controls. Revoking consent removes the profile from public queries immediately.
- Search by keyword, skill, subject, grade or project, with verified Buildemics researchers listed first. The ten seeded profiles and their researcher flags are clearly marked as fictional demonstrations.
- Server-rendered profiles with clean URLs, Person JSON-LD, canonical and Open Graph metadata, generated social images, a dynamic sitemap, `robots.txt` and `llms.txt`.

## Architecture and privacy

Next.js App Router, TypeScript and Tailwind CSS provide the application; Supabase Auth handles identity, private Supabase Storage holds uploads, and PostgreSQL with Prisma stores profiles and publication snapshots. Gemini and optional Groq generation are server-side and validated with Zod. Supabase Storage policies restrict file access to the owning user, while server-side checks protect profile mutations. Resumes and authentication email addresses are never included in public snapshots. Researcher verification is administrator-controlled.

Consent defaults to false. Editing a draft does not change the published snapshot; publishing requires consent and explicit approval. Public directory, profile, social-image and sitemap queries check current consent and publication status. Externally cached crawler or social-network copies cannot be recalled by the application. Contact filtering and AI grounding are best effort, not guarantees: students must review generated content and remove private details before publishing.

## Local setup

1. Install a compatible Node.js runtime (Node 22 or later is recommended) and run `npm install`.
2. Create a Supabase project, enable email/password authentication, and copy `.env.example` to `.env.local`. Configure the Supabase URL and publishable key. Set `NEXT_PUBLIC_SITE_URL` to the exact application origin without a trailing slash. Add `<origin>/auth/callback` to Supabase Auth redirect URLs. For production, configure SMTP and appropriate email confirmation. Google OAuth is optional; enable it in Supabase and set `ENABLE_GOOGLE_OAUTH=true` if desired.
3. Set server-only `DATABASE_URL` to the Supabase transaction-pooler URL and `DIRECT_URL` to a direct or session-pooler URL suitable for migrations. The standard transaction-pooler URL uses `?pgbouncer=true`; the application adds it for the standard Supabase transaction-pooler host when omitted. Prisma CLI reads `.env` rather than `.env.local`, so export these two variables or provide an ignored `.env` for CLI commands. Never commit database URLs or credentials.
4. Apply the migrations with `npx prisma migrate deploy` using a role permitted to create the application tables and storage policies. Run `npm run dev`. Validate with `npm run typecheck`, `npm run lint`, and `npm run build`.
5. For AI generation, set server-only `GEMINI_API_KEY` and optionally `GEMINI_MODEL` (default `gemini-3.8-flash`). To enable the optional backup, set server-only `GROQ_API_KEY` and optionally `GROQ_MODEL` (default `openai/gpt-oss-20b`). Keep all keys outside browser code.

## AI processing

The dashboard requires explicit consent before sending selected files, descriptions or links to Gemini. Text-based PDFs are parsed server-side and recognizable contact details are filtered; a PDF with sparse text may be sent as a complete document for Gemini's visual processing. Links are references and are not fetched. The separate Groq checkbox permits a fallback only if Gemini fails. Groq receives extracted, contact-filtered text, descriptions and links, not raw scanned PDFs. For a scanned document without extractable text, enter a description or use the manual editor.

Both providers return structured output validated with Zod. Profile generation fills empty draft fields and never publishes; headline and biography regeneration returns suggestions for review. A student can continue manually if providers fail. Gemini Flash and Flash-Lite returned HTTP 503 during verification; availability depends on the provider, account and region. Groq generation was successfully verified with fictional text, including through the authenticated draft route. Review the providers' current terms and data-handling settings before processing student documents.

`POST /api/profile/generate` accepts `{ "processingConsent": true, "groqConsent": false, "uploadIds": [], "description": "...", "projectLinks": [], "mode": "profile" }` from an authenticated, same-origin request. Modes `headline` and `bio` return suggestions without saving. At most four owned files totaling 12 MB may be selected; individual PDFs are limited to 10 MB and 30 pages, and UTF-8 text files to 1 MB. Gemini requests have a 30-second timeout and at most one retry for transient failures. Source quotations are shown only when they can be matched to extractable text.

## Public API and discovery

`GET /api/public/profiles?q=...` and `GET /api/public/profiles/<slug>` return currently consenting, published snapshots. `/students/<slug>` is the server-rendered profile; `/sitemap.xml` lists public profiles, `/robots.txt` identifies crawler rules, and `/llms.txt` describes the directory. Public API responses and social images are uncached by the application. Profile, image and sitemap access is removed when consent is revoked.

Private profile and upload endpoints require a Supabase session; mutations require a same-origin request. `GET /api/profile` returns the caller's draft, `PUT /api/profile` saves it, and `DELETE /api/profile` removes it after uploads are deleted. `POST /api/profile/consent` changes consent, and `POST` or `DELETE /api/profile/publish` publishes or unpublishes. `POST /api/uploads` accepts a PDF or UTF-8 text file, and `DELETE /api/uploads?id=<uuid>` deletes an owned upload.

## Fictional demonstration profiles

The optional, idempotent seed creates ten labeled fictional profiles with demonstration researcher flags. It uses the Supabase Auth Admin API, refuses to overwrite non-demo accounts or profiles, and confirms the fictional accounts without sending email. To run it, temporarily set server-only `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and execute `npm run seed:demo`. Addresses use the reserved `example.com` domain by default; `DEMO_SEED_EMAIL_DOMAIN` can be set to a domain you control. Remove the service-role key afterward. The seed does not run automatically on install or deployment, and the service-role key is not needed by the application at runtime.

## Vercel deployment

Import the repository into Vercel as a Next.js project. Configure the public Supabase settings and `NEXT_PUBLIC_SITE_URL` for the production origin, plus the server-only database and AI variables required by the selected providers. Do **not** configure the seed service-role key as an application runtime variable. Apply Prisma migrations using `DIRECT_URL` before serving traffic, and add the production callback URL in Supabase Auth. Deploy and verify sign-in, consent, uploads, publishing and revocation against the production URL. Configure a custom SMTP provider and review the demo's disabled email-confirmation setting before public use.

## Known limitations

Semantic search and pgvector embeddings are not implemented; the directory uses in-memory keyword filtering of published snapshots and is intended for a small directory. AI output and contact-detail removal require human review. Gemini experienced provider availability errors during testing, although Groq generation was verified. No administrative UI for researcher verification is included.
