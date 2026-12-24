# Expressions of India — Project Specification

## Product
An editorial cultural discovery platform focused on Indian arts, heritage, traditions, people, places, and contemporary cultural work. The experience should feel like a considered cultural journal, not a general news feed.

## Audiences and core journeys
- Curious readers browse without an account, explore a region or art form, and read attributed stories.
- Readers save stories and later organize them into personal or public magazines.
- Editors review approved sources and curate culturally relevant stories.

## Product requirements
- Editorial home with daily highlights, discovery routes, latest stories, and curated collections.
- Discovery by category, region, language, period, artist, tradition, festival, and place.
- Search, source attribution, story summaries, cultural context, bookmarks, magazines, and topic follows.
- Editorial administration, source ingestion, moderation, personalization, and AI assistance.
- Respect copyright: aggregate metadata and permitted excerpts; link to publisher originals. Clearly label generated content.

## Stack decisions
- Next.js App Router, React, TypeScript, Tailwind CSS; modular monolith.
- Prisma + GoDaddy managed MySQL for the hosting target; optional Redis/BullMQ, S3-compatible storage, and external semantic search.
- Auth.js-compatible auth boundary; OpenAI behind a server-side provider abstraction.
- Deploy to Vercel or a Docker-capable host. External integrations remain optional until configured.

## Current boundary
The current runnable slice is a responsive editorial home with explicitly editorial sample stories. It does not claim to ingest live feeds or provide persistent accounts. Production content, auth, database, APIs, and editorial moderation are planned phases.

## Product expansion (addendum)
Adds unified authentication (Google, Facebook, email/password, guest), personal profiles and "My Expressions" dashboard, newsletter personalization, global events discovery ("Events Around the World") with location-based search, hourly ingestion, AI editorial summaries, external registration redirection, affiliate/referral revenue, My Events, notifications, privacy/compliance, and admin/commercial consoles. Implemented as an extension. Current slice delivers schema, sample data, and UI/API scaffolding; live ingestion, auth flows, and persistence remain pending configuration.
