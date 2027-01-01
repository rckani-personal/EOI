# Expressions of India — Project Specification

## Product
An editorial cultural discovery platform focused on Indian arts, heritage, traditions, people, places, and contemporary cultural work. The experience should feel like a considered cultural journal, not a general news feed.

## Audiences and core journeys
- Curious readers browse without an account, explore a region or art form, and read attributed stories.
- Readers save stories and later organize them into personal or public magazines.
- Signed-in readers get a personal cultural library: profile, interests, saved stories, collections, magazines, events, newsletters, notifications and privacy controls.
- Editors review approved sources and curate culturally relevant stories.

## Product requirements
- Editorial home with daily highlights, discovery routes, latest stories, and curated collections.
- Discovery by category, region, language, period, artist, tradition, festival, and place.
- Search, source attribution, story summaries, cultural context, bookmarks, magazines, and topic follows.
- Profile entry point in the top-right of the main header: avatar and account dropdown for signed-in users; Sign In and Create Account for guests; guest browsing always allowed.
- Account dashboard at `/account` with Overview, My Profile, My Expressions, My Saved Stories, My Magazines, My Events, My Newsletter, Notifications and Account Settings.
- Personalization uses only explicit user choices and activity the user allows (interests, follows, saved stories, reading history when enabled, preferred event locations, newsletter preferences). No sensitive traits are inferred.
- Privacy by design: explicit consent, data minimisation, server-side authorization on every private route, data export, account deletion, unsubscribe and audit records.
- Editorial administration, source ingestion, moderation, personalization, and AI assistance.
- Respect copyright: aggregate metadata and permitted excerpts; link to publisher originals. Clearly label generated content.

## Stack decisions
- Next.js App Router, React, TypeScript, Tailwind CSS; modular monolith.
- Auth.js with Google, Facebook (enabled only with credentials) and email/password.
- Account store: Prisma repositories on GoDaddy managed MySQL for all account data.
- Optional Redis/BullMQ, S3-compatible storage, and external semantic search.
- Deploy to Vercel or a Docker-capable host. External integrations remain optional until configured.

## Central Administration Console
A dedicated administration area at `/admin` is the operational control centre for the platform.
- Dashboard with real business, editorial, events, monetization and system health metrics.
- Editorial CMS with workflow states, source attribution and homepage placements.
- Content source management with real RSS/Atom ingestion into the review queue.
- Global events administration with approval, feature and status controls, event sources, job history and a coordinate plot.
- User administration with audit logging and no exposure of secrets or private reading history.
- Newsletter subscriber management and campaign management with suppression and delivery tracking.
- Partner, affiliate link, conversion and commission administration with settlement states.
- AI prompt versioning and request/cost monitoring.
- Moderation queue, shared taxonomy, analytics, integration status, system health, RBAC (11 roles), audit logs and CSV exports.

## Current boundary
The current runnable slice is a responsive editorial home with explicitly editorial sample stories, working Auth.js sign-in, header profile menu, full account dashboard with persistent private data, account APIs, personalization settings and admin overview. Story and event data are editorial sample sets. Live ingestion, maps, newsletter delivery provider and the live GoDaddy managed MySQL configuration remain pending.
