# Development Status

## Current checkpoint — 31 Dec 2026
**Phase:** Central Administration Console (`/admin`).

### Implemented
- Dedicated `/admin` area with persistent navigation, top bar search, breadcrumbs, responsive layout for desktop and tablet, empty/error states and status badges.
- Server-side RBAC: 11 roles (Super Admin, Platform Admin, Editorial Admin, Editor, Events Admin, Content Operations Admin, Marketing Admin, Partnerships Admin, Finance Admin, Moderator, Analyst) and module/action permissions in `src/lib/admin/rbac.ts`, mirrored into `AdminRole`/`AdminPermission`/`AdminRolePermission`/`AdminUserRole`. Account `ADMIN` or `ADMIN_EMAILS` gives Super Admin. Every page, server action and admin API checks permissions on the server.
- Audit logging with actor, action, entity, metadata, IP address and user agent; searchable/filterable `/admin/audit-logs`; admin login recorded.
- Dashboard with real counts for users, newsletter, content, events, affiliate clicks, conversions, commissions, source and job health, AI usage and recent admin activity. Date range, category filter and hide/show widget links. Unavailable metrics (page views, retention, API error rate) are labelled as not tracked.
- Editorial CMS: article create/edit with SEO, slug, category, region, language, source attribution, original/aggregated flag; workflow actions submit, approve, reject, publish, schedule, unpublish, archive and restore with `EditorialWorkflow` history; delete guard for published articles; homepage placements for seven slots.
- Content sources: register, edit, map taxonomy, validate feed, enable/disable, run RSS/Atom ingestion with duplicate detection (unique canonical URL), job history, health tracking and repeated-failure alerts. New items enter the PENDING review queue with attribution.
- Events administration: filters, manual add/edit (category, venue, organizer, coordinates, time zone, price/currency, registration and affiliate URLs), approval queue, feature, cancel/postpone, archive/delete, event sources, job history, retry, sync now, and an SVG coordinate plot. Hourly in-process sync continues.
- Users: search, filter, profile summary, status and admin role display, suspend/reactivate, audit record on each admin list view; no passwords, tokens or private reading history shown.
- Taxonomy: categories (with usage-safe delete), topics, regions and languages.
- Newsletters and campaigns: subscriber search and suppression controls; campaign create/edit/preview/schedule/pause/send/delete; delivery rows and delivery/bounce/click/unsubscribe rates; sending refuses honestly when `NEWSLETTER_WEBHOOK_URL` is missing.
- Partners, affiliates and revenue: partner profiles, referral links, partner-reported conversions with optional FX rate plus source and timestamp, commission lifecycle pending → approved → paid (payout reference required) or rejected, revenue by partner, recent clicks.
- AI operations: prompt versioning for eight features, enable/disable per feature, request/cost/latency/error log, honest notice when no AI provider is connected.
- Moderation queue with case creation, assignment state, priority and resolution. Shared taxonomy. Analytics with date range and CSV exports. Integrations page driven by environment secret presence. System health page with database check, migrations, job health, record counts and a clear list of security controls and gaps.
- Roles page for role assignment, last-Super-Admin protection, permission matrix. Admin JSON API under `/api/admin/*` and CSV export at `/api/admin/export`.
- Migration `20261231000000_admin_console` adds admin tables and additive columns. Server actions use transactions for conversion/commission, campaign delivery and prompt activation flows.
- Tests: 7 new tests for RBAC catalog, least privilege, permission merging, MFA flags and RSS/Atom parsing. `npm run typecheck` passes.

### Limitations
- MFA for privileged roles is not available in this deployment; privileged roles are flagged and the gap is shown on `/admin/system`.
- Page views, guest vs registered traffic, retention and request-level API error rates are not collected; they are reported as not tracked.
- Scheduled campaign sending and timed article publishing store schedules, but no separate timed worker is connected; sending and publishing run from admin actions.
- Campaign open/click/unsubscribe rates show zero until the email provider sends event callbacks.
- AI generation does not run without `AI_PROVIDER` and `AI_API_KEY`. AI request logging helpers are ready for a provider adapter.
- Content ingestion covers RSS/Atom feeds. API, institution and manual source kinds are recorded but do not have adapters yet.
- Facebook login app, Razorpay account approval, Eventbrite affiliate template and newsletter provider remain pending from earlier checkpoints.

## Previous checkpoint — 28 Dec 2026
**Phase:** Profile, account menu and personalization dashboard.

### Implemented
- Next.js App Router + TypeScript + Tailwind project configuration.
- Responsive editorial homepage with warm paper palette, serif display type, image-led features, regions, story cards, and magazine entry point.
- Search and category/region filtering for the included editorial sample set; guest save uses local storage.
- Readable sample story pages with save and copy-link actions. Signed-in saves go to the account store; guests are prompted to sign in and returned to the story.
- Header profile entry point on home, content pages and story pages: avatar/initials with dropdown (My Profile, My Expressions, My Interests, My Saved Stories, My Magazines, My Events, My Newsletter, Notifications, Account Settings, Help & Support, Sign Out); guests see Sign In and Create Account. Keyboard and Escape/outside-click support; mobile bottom sheet.
- Auth.js Google, Facebook (only when credentials exist) and email/password credentials, guest browsing, safe `next` redirects, scrypt password hashing, rate limiting, verified-email-only account linking, session versioning.
- Account dashboard `/account` (Overview), `/account/profile`, `/account/my-expressions`, `/account/saved-stories`, `/account/magazines`, `/account/events`, `/account/newsletter`, `/account/notifications`, `/account/settings`, `/account/admin`.
- Persistent private data in MySQL through Prisma: `src/lib/account-store.ts` loads and saves each account across the account tables (`User`, `UserProfile`, `UserDisplayPreference`, `UserInterest`, `UserFollow`, `UserSavedStory`, `UserCollection`, `Magazine`, `UserRegisteredEvent`, `UserEventActivity`, `UserStoryView`, `UserNotification*`, `UserPreferredLocation`, `UserConsent`, `NewsletterSubscription`, `AdminAuditLog`).
- Account APIs under `/api/account/*` with server-side auth and validation; admin APIs role-gated.
- Personalization recommendations on home ("For You"), overview and My Expressions; personalized events in My Events.
- Public magazine share page `/magazines/:slug` for PUBLIC/UNLISTED magazines.
- Privacy controls: visibility, personalization and reading-history toggles, consent records, newsletter audit, JSON data export, account deletion with typed confirmation and tombstones, admin deletion log.
- Prisma schema extended with account dashboard models and migrations `20261228000000_account_profile` and `20261229000000_account_store_mysql`; schema validates, client generates and migrations apply on MySQL/MariaDB. `scripts/import-accounts.ts` imports old JSON account records when needed.
- Tests: story query tests (3) and account store tests (12) covering validation, linking, isolation, saved stories, collections, magazines, events, newsletter consent, notifications, privacy, export, deletion and admin lookup. All 15 pass; typecheck and production build pass.
- Product, architecture, implementation, data and API documents updated.

### Limitations
- Story and event content are editorial sample content, not live aggregated data.
- The live GoDaddy deployment still needs the managed MySQL database enabled, its `DB_*` secrets set in Airo Secrets, and a new publish to switch to database-backed accounts.
- Newsletter delivery provider is not connected; preferences and consent are stored and shown as pending delivery setup.
- Facebook sign-in and connection stay hidden until `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` are set.
- Event map, live event ingestion and AI summaries remain pending.
- Images load from Unsplash/Wikimedia URLs; production needs reviewed asset hosting.

### Next
- Enable GoDaddy managed MySQL on the live site, set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` in Airo Secrets, publish, and check accounts, saved stories and preferences on the live site.
- Connect newsletter delivery provider and event reminders.
- Event ingestion adapters and hourly sync; interactive map.
- Editorial admin console and AI summaries.
