# Chiz Montana — Portability & Ownership Audit

Goal: Lovable stays the build tool; GitHub holds the code; your Supabase is the
backend; your hosting serves the app; third-party services use your accounts.

## Dependency map

| Feature | Depends on | Portable? |
|---|---|---|
| Database (tracks, albums, videos, photos, events, news, messages, site_settings, admin_security, admin_login_events, user_roles) | Your Supabase Postgres + RLS | Yes |
| Admin auth / sessions | Supabase Auth (`user_roles` + `has_role()`) | Yes |
| Ghost Mode entrance | Frontend UI only; real auth is Supabase magic-link session issued server-side (`src/lib/ghost.server.ts` uses scrypt hashes stored in `admin_security`, service-role key server-side) | Yes |
| Media (songs, previews, videos, artwork, gallery) | Supabase Storage private `media` bucket + signed URLs | Yes |
| Server functions | TanStack Start `createServerFn` (runs on any Node/edge host) | Yes |
| SEO sitemap, routes, UI, animations | Standard React/TanStack/Tailwind code | Yes |
| AI Assistant | **was** Lovable AI Gateway → now env-configurable (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`) | Yes (after you set your key) |
| MCP / agent integration (`/mcp`) | npm package `@lovable.dev/mcp-js`; OAuth issuer is **your Supabase** (`/auth/v1`) | Yes — public npm package, no Lovable runtime call |
| Error reporting (`src/lib/lovable-error-reporting.ts`) | Optional `window.__lovableEvents` hook injected by the editor | Yes — silently no-ops outside Lovable |
| Build config `@lovable.dev/vite-tanstack-config` | npm package, build-time only | Yes |
| Social media hub | Not yet connected — shows real "Configuration Required" status; will use your own OAuth apps | N/A |
| Email | Not implemented; use your own provider when needed | N/A |

## Changes made in this audit

1. `src/lib/ai.functions.ts` — the AI assistant now reads `AI_API_KEY` /
   `AI_BASE_URL` / `AI_MODEL` first and only falls back to the Lovable gateway
   when you have not set your own key. The key is read inside the server
   handler and never reaches the browser.
2. `.env.example` — documents every variable needed to run the app elsewhere.

Nothing else was changed: no redesign, no removed pages, no removed features.

## Remaining Lovable touchpoints (harmless)

- `@lovable.dev/vite-tanstack-config` and `@lovable.dev/mcp-js` are ordinary
  npm packages. They install from npm anywhere. Replace the vite config with a
  hand-written TanStack Start config only if you want zero Lovable packages.
- `lovable-error-reporting.ts` calls an optional `window` hook that simply does
  not exist outside the editor. No runtime failure.
- OG image URLs in `src/routes/__root.tsx` point at a Lovable-hosted screenshot.
  Swap for your own asset URL when you move domains (cosmetic only).

## Deploying outside Lovable

1. Clone the GitHub repo.
2. `bun install` (or `npm install`).
3. Copy `.env.example` to `.env` and fill in your Supabase + AI values.
4. `bun run build`, then deploy the Nitro output to Cloudflare Workers, Vercel,
   Netlify or any Node host.
5. Add the same variables as server-side secrets in that host. Never commit
   `SUPABASE_SERVICE_ROLE_KEY` or `AI_API_KEY`.

## Not migrated (report, not action)

- Existing rows and uploaded media already live in **your** Supabase project, so
  there is no data migration to perform and no risk to existing content.
