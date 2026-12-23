# CHIZ AI — CM Studio project map

This document is the source-controlled architecture reference for the CHIZ AI assistant. Update it whenever routes, data models, permissions, or major features change.

## Product overview
CM Studio is the Chiz Montana artist platform: a public-facing artist website plus a private authenticated management dashboard.

- Public website: https://chiz-montana.netlify.app
- Repository: chizmontana4-cell/chiz-montana (main)
- Frontend: React, TypeScript, TanStack Router, TanStack Query, Tailwind and shadcn-style components.
- Backend/data: Supabase project `kjglxbzujtqgdkydhjfj`, Postgres 17, Auth, RLS and Storage.
- AI: Cloudflare Worker `chiz-ai` at https://chiz-ai.chiz-montana.workers.dev; Workers AI models Llama 3.3 70B Instruct FP8 Fast and FLUX Schnell.
- Media storage: Supabase Storage bucket `media`.

## Public routes
| Route | Purpose |
|---|---|
| `/` | Artist homepage, hero, latest releases, featured video, photo previews and next event |
| `/music` | Music catalogue and playback |
| `/videos` | Music videos and video catalogue |
| `/gallery` | Photo gallery |
| `/events` | Upcoming and past events |
| `/about` | Artist biography and journey |
| `/contact` | Booking/contact form |
| `/release/$id` | Individual release detail |

The homepage reads artist settings and content from Supabase. It also queries the Apple Music catalogue for Chiz Montana releases and merges those results with database release links. Do not remove the catalogue lookup or replace genuine release artwork with placeholders.

## Private route and dashboard
- `/studio` is authenticated and must remain private/noindex.
- Dashboard sections: Dashboard, Release Center, Video Manager, Release Manager, Gallery Manager, Events Manager, News & Posts, Fan Messages, Social Hub, AI Assistant, Settings, Security.
- Authentication is Supabase Auth plus `public.user_roles` with the `admin` role.
- Security features include admin security settings, failed-login tracking and inactivity logout.

## Database tables
- `site_settings`: singleton artist settings, tagline, biography, journey, genres, hero image/video, profile image, booking email and social profile links.
- `tracks`: audio releases, cover art, descriptions, credits, lyrics, genre, streaming links, publication/feature flags, play count, preview range, release date, optional video and album relation.
- `albums`: album metadata, cover, release date, streaming links and publication/feature flags.
- `videos`: video URL, thumbnail, category, external URL, feature flag, ordering and preview range.
- `photos`: image URL, caption, category, ordering and publication flag.
- `events`: event description, venue, city/country, start time, ticket URL, poster and publication flag.
- `news`: title, body, cover, publication flag and publication time.
- `messages`: fan/booking/contact submissions; contains personal information.
- `user_roles`, `admin_security`, `admin_login_events`: security-sensitive tables.

RLS is enabled on the public schema tables. Never disable RLS to make a feature work. Never expose admin security tables or fan message personal information in general chat context.

## Existing behaviours and invariants
- Homepage hero uses `hero_image_url` and has an existing `hero-smoke-layer` with three animated smoke spans. Enhance this layer instead of adding a duplicate.
- Profile image is styled as a circular image with a gold treatment over the hero.
- Homepage shows live releases, videos, photos and next event.
- Music uses Supabase content plus Apple Music catalogue lookup.
- Music/video preview editor limits the public preview to 50 seconds and keeps the original media private.
- Social Hub does not publish automatically until each platform's official API credentials and approval are configured.
- Existing uploaded media must be preserved; do not replace/delete originals without explicit confirmation.
- AI artwork generation is authenticated and uses FLUX Schnell.

## CHIZ AI operating rules
1. Use this map plus fresh live Supabase content snapshots to understand the website.
2. When the owner shares an idea, identify the relevant route, component, data and dependencies before suggesting implementation.
3. Inspect source before code changes; preserve working functionality, real content, responsive layout, branding and security.
4. Run build/tests and verify affected flows after code changes.
5. Be precise about capabilities: project knowledge and read-only live content context do not equal repository write access or universal dashboard write access.
6. Never claim a change was made unless the actual authorized operation succeeded and was verified.
7. Ask for explicit confirmation before deleting/replacing media, changing security/auth, bulk publishing, bulk edits or destructive schema changes.
8. Never ask for or expose passwords, access tokens, service-role keys, secret hashes or private environment variables.
