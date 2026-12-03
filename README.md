# Buildemics Student Directory

**Live demo:** [buildemics-six.vercel.app](https://buildemics-six.vercel.app/)

**Source:** [github.com/sarthakgupta023/Buildemics](https://github.com/sarthakgupta023/Buildemics)

Buildemics connects students with PhD mentors for research projects. This directory gives students a place to share their work while keeping control over what becomes public. A student can create a private draft from a resume or project, review it, and explicitly publish a snapshot for others to discover.

## Features

- Search the directory by name, skill, subject, grade, research or project. Verified Buildemics researchers appear first; the ten seeded profiles are clearly identified as fictional demonstrations.
- Sign up or sign in, upload a private PDF or text file, add projects and research, and edit a profile in the dashboard.
- Generate an editable draft from source material with Gemini, or opt in separately to a Groq text fallback. Students can also write their profile manually.
- Preview the draft, choose whether school, grade and links are visible, and explicitly consent and approve before publishing. Withdrawing consent removes the profile from public queries.
- Open a server-rendered profile at its own URL, share it, and use its generated social preview. Profiles include Schema.org Person JSON-LD and canonical metadata; a dynamic sitemap, `robots.txt`, and `llms.txt` support discovery.

## Stack and architecture

Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth and Storage, PostgreSQL, Prisma, Gemini, Groq and Zod. The app is deployed on Vercel.

```mermaid
flowchart LR
  Visitor -->|browse and search| App[Next.js on Vercel]
  Student -->|sign in and edit| App
  App --> Auth[Supabase Auth]
  App --> DB[(PostgreSQL · Prisma)]
  App --> Storage[Private Supabase Storage]
  App -->|student consent| Gemini
  App -->|separate fallback consent| Groq
  DB -->|consent and published status| Public[Public profile snapshot]
```

Each student owns a `User` and `StudentProfile`, with related projects, research, uploads and privacy settings. Draft fields are separate from the published snapshot; saving edits does not change the public page until the student approves an update. Researcher verification is administrator-controlled. Storage policies and server-side ownership checks restrict private files and mutations to their owner. Authentication email addresses and original resumes are not included in public snapshots.

## AI and privacy

The server extracts PDF text and asks Gemini for JSON matching a schema, then validates the response with Zod. Sparse scanned PDFs can be sent to Gemini as documents. If Gemini fails, a student who separately consented to Groq processing can use a text-only fallback; Groq does not receive the raw PDF. The server filters recognizable contact details and never publishes generated content automatically. Students should review every generated claim and remove private information before publishing: redaction and grounding are best effort, not guarantees.

Gemini Flash and Flash-Lite returned provider availability errors during testing. Groq generation was successfully verified locally with fictional content; production AI availability should be checked after each deployment. Manually entered profiles remain available if generation fails.

## Local setup

1. Install Node.js 22 or later and run `npm install`.
2. Copy `.env.example` to `.env.local`. Add your Supabase project URL and publishable key, PostgreSQL connection strings, and the API keys for the providers you intend to use. Never commit real credentials.
3. Set `NEXT_PUBLIC_SITE_URL` to your local origin, such as `http://localhost:3000`. Add `<origin>/auth/callback` to the allowed redirect URLs in Supabase Auth. Enable email/password authentication and configure Google OAuth only if needed.
4. Export `DATABASE_URL` and `DIRECT_URL`, or put them in an ignored `.env` for the Prisma CLI. Run `npx prisma migrate deploy`, then `npm run dev`.
5. Run `npm run typecheck`, `npm run lint` and `npm run build` to check the project.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public project configuration for Supabase Auth and Storage. |
| `DATABASE_URL`, `DIRECT_URL` | Server-only pooled application and direct migration connections. |
| `NEXT_PUBLIC_SITE_URL` | Canonical application origin and authentication callback base. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server-only Gemini credentials and configurable model. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Server-only, optional Groq fallback credentials and model. |
| `ENABLE_GOOGLE_OAUTH` | Enables the Google sign-in option when configured in Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_SEED_EMAIL_DOMAIN` | Used only by the optional fictional seed; not needed by the running app. |

## Testing and deployment

The project has been checked with TypeScript, ESLint and a production build. End-to-end checks covered authentication, private storage isolation, publication and consent withdrawal. The live directory, fictional profiles, search, sitemap, `llms.txt` and profile JSON-LD were checked against the deployed site. See [submission notes](SUBMISSION.md) for a demo narration and proposed next steps.

For Vercel, set the application and server-only environment variables in the project settings, use `https://buildemics-six.vercel.app` for `NEXT_PUBLIC_SITE_URL`, add `https://buildemics-six.vercel.app/auth/callback` to Supabase Auth redirect URLs, and deploy after migrations are applied. The service-role key is only for seeding and should not be configured as an application runtime variable. The optional `npm run seed:demo` script creates ten labeled fictional accounts through Supabase Auth Admin without sending email; it requires a temporarily configured service-role key.

## Limitations and next steps

- Semantic search and pgvector embeddings are not implemented; keyword filtering currently operates in memory and is intended for a small directory.
- AI output can be incomplete or incorrect, and contact-detail filtering cannot catch every format. Student review is required.
- There is no administrative UI for researcher verification. Externally cached social or crawler copies cannot be recalled after consent is withdrawn.
- For broader public use, configure production email delivery and confirmation, add rate limiting and observability, and test provider and deployment behavior continuously.
