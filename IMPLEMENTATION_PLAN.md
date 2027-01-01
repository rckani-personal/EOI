# Implementation Plan

1. Product specification and modular architecture — established.
2. Repository setup and design system — initial Next.js/Tailwind foundation and visual tokens.
3. Homepage and navigation — editorial homepage, mobile nav, search, region/category filters (implemented) with header profile menu for guests and signed-in readers.
4. Discovery and category routes — filters on the home page; dedicated taxonomy pages pending.
5. Article pages and search — reading routes, related stories, server-backed save for signed-in readers and guest local save (implemented); backed search pending.
6. Database schema and APIs — MySQL schema, init and account migrations (including the account-store MySQL migration), generated client, seed and read APIs implemented; account store now uses Prisma; live GoDaddy managed MySQL connection pending GoDaddy configuration.
7. Authentication and profiles — Google, Facebook (credential-gated), email/password and guest browsing implemented with Auth.js; profile, interests, dashboard, privacy, export and deletion implemented in the Prisma-backed MySQL account store.
8. Magazines and bookmarks — saved stories, collections and personal/public magazines implemented; public share page at `/magazines/:slug`.
9. RSS/API ingestion — RSS and Atom source ingestion implemented in the admin console (fetch, parse, deduplicate, PENDING queue with attribution). Additional API adapters remain pending.
10. AI summaries and cultural intelligence — prompt versioning and request monitoring implemented; live AI provider generation remains pending an AI provider key.
11. Personalization — implemented from explicit interests, follows, saved stories, allowed reading history and preferred event locations; can be turned off or reset.
12. Admin console — dedicated `/admin` console implemented in phases: foundation (session guard, RBAC with 11 roles, audit logging, layout), editorial operations (CMS, workflow, sources with real RSS/Atom ingestion, homepage placements), event operations (approval, feature, status, event sources, job history, sync, coordinate plot), users and moderation, newsletters and campaigns, partners/affiliates/revenue, AI operations and analytics, integrations, system health, roles and audit logs, admin APIs and CSV export. Legacy `/account/admin` account overview remains for account operations.
13. Analytics and SEO — basic metadata set; remaining pending.
14. Security and performance — server-side authorization, scrypt hashes, rate limiting, CSRF via Auth.js/server actions, avatar validation, audit logs implemented; ongoing.
15. Tests and deployment — account store unit tests plus story query tests; pending live publish checks.

Work in runnable vertical slices. Each phase includes implementation, configuration and verification before dependent work.
