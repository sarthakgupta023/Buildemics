<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Product and design

Build the Buildemics Student Public Directory. Students opt in before any profile is public, can upload a resume or projects, review and edit AI-generated information, and revoke consent at any time. Public visitors can browse, search and filter profiles. Featured Buildemics researchers are identified by an admin-controlled flag and appear first. Public profiles need clean URLs, server rendering, Person JSON-LD, a sitemap and llms.txt. The assignment PDF is the source of product requirements; do not invent production data or imply an unfinished integration works.

Use Inter and the brand palette: Spark #5C1FD0, Deep #2F1AA3, Lilac #BA8CEE, Ink #252829, Chalk #F1F5F6 and Lavender #F4F2FF. Purple is an accent. Aim for an editorial, research-oriented interface: restrained typography, thin borders, compact navigation, consistent spacing, subtle hover states and responsive layouts. Avoid giant heroes, excessive gradients, glassmorphism, decorative blobs, excessive rounded cards, emojis and generic AI copy.

## Architecture and conventions

Use Next.js App Router with TypeScript and Tailwind CSS, Supabase Auth and Storage, PostgreSQL with Prisma and pgvector, Gemini, and Zod. Target Vercel. Keep routes and server rendering in `src/app`, shared visual components in `src/components`, and server/integration helpers in `src/lib`; put database schema and migrations in `prisma`. Prefer server components, small focused modules and accessible semantic HTML. Validate untrusted inputs with Zod. Avoid abstractions without a concrete use and do not mock production integrations.

## Security and privacy

Never commit credentials or expose server secrets to the browser. Only deliberately public Supabase configuration belongs in `NEXT_PUBLIC_` variables. Authorize every mutation on the server and enforce ownership and access rules in the database/storage as well. Default profiles and uploads to private; public queries, metadata, sitemaps, search indexes and profile pages must all respect current consent and field visibility. Validate file type and size, use private storage and scoped access, and treat uploaded content and model output as untrusted. Never let users set their own featured status. Do not publish AI output without student review.

## Checks

Run lint and TypeScript checks for changes; run an appropriate production build and targeted tests when relevant. Read the installed Next.js documentation before writing Next.js code and follow its upgrade reminders.
