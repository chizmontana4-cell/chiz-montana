## Chiz Montana — Artist Management System

A premium black/gold platform with a public artist site and a hidden professional dashboard. This is a large build, so it ships in phases — each phase is fully working before the next.

### Design direction
- Black base, gold accents, white text, condensed display type for headings.
- Cinematic full-screen hero, smooth scroll/reveal animations, mobile-first responsive.
- One shared design system (tokens + reusable components) so future features drop in cleanly.

---

### Phase 1 — Public website (this phase)
Real pages, no fake demo content — everything reads from your database and shows tasteful empty states until you upload.

- **Home** — full-screen cinematic hero, large CHIZ MONTANA logo, latest release spotlight, Listen Now + Watch Video buttons.
- **Music** — built-in player, singles/albums/featured tabs, streaming links per release.
- **Videos** — featured music video + gallery with categories.
- **Gallery** — photos grouped into Professional / Studio / Live.
- **About** — biography, journey, genres (Amapiano, Hip-Hop, Drill).
- **Events** — upcoming performances with a live countdown.
- **Contact** — booking form (saved to your inbox) + social links.

No Admin or Login link anywhere in the public UI.

### Phase 2 — Hidden admin + core managers
- Hidden entrance at a secret URL only you know, plus an access-code screen.
- Access code stored **hashed on the backend**, verified server-side, changeable from Security Settings.
- Failed-attempt lockout, inactivity auto-logout, session management.
- Managers: Dashboard, Music, Videos, Gallery, Biography, Events, News, Fan Messages, Website Settings, Security Settings.

### Phase 3 — Release Center + AI Assistant
- Release Center: song upload, cover art, release date, credits, lyrics, instant publish to the site.
- AI assistant (built-in, no API key needed): captions, hashtags, titles, best posting times, announcements, release planning, fan-reply drafts.

### Phase 4 — Analytics + Social Hub
- Analytics: visitors, plays, video views, likes, comments, shares, followers, top songs/videos, audience growth, traffic sources — charts and cards. First-party metrics (plays, views, visitors) are tracked by the platform itself and are real from day one.
- Social Hub: compose once — video + caption + hashtags — schedule, and see per-platform connection status.

---

### Honest note on auto-posting
YouTube, TikTok, Facebook, Instagram, X and Threads each require you to register a developer app and get it approved before anything can post on your behalf. I'll build the full hub (connect, compose, schedule, status, queue) and wire up each platform as you supply its credentials. Until a platform is connected and approved, its posts stay queued with a clear "not connected" status rather than silently failing. Same for follower/engagement stats — those come from each platform's API once connected.

### Technical section
- Data model: releases, tracks, albums, videos, photos, events, news, messages, site_settings, admin_security, social_accounts, scheduled_posts, analytics_events.
- Backend: Lovable Cloud (Postgres + RLS + storage). Access code hashed with bcrypt via a server function; verification and lockout counters never touch the client.
- Auth: admin session issued server-side after code verification, layered on the existing role system; idle timeout enforced client + server.
- Architecture: feature-folder structure (`src/features/<domain>`), shared UI primitives, typed server functions — so merch, memberships, ticketing, newsletter and i18n slot in without rework.

I'll start with Phase 1 and check in with you before moving on.