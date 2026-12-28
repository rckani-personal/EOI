# Development Status

## Current checkpoint — 28 Dec 2026
**Phase:** Profile, account menu and personalization dashboard.

### Implemented
- Next.js App Router + TypeScript + Tailwind project configuration.
- Responsive editorial homepage with warm paper palette, serif display type, image-led features, regions, story cards, and magazine entry point.
- Search and category/region filtering for the included editorial sample set; guest save uses local storage.
- Readable sample story pages with save and copy-link actions. Signed-in saves go to the account store; guests are prompted to sign in and returned to the story.
- Header profile entry point on home, content pages and story pages: avatar/initials with dropdown (My Profile, My Expressions, My Interests, My Saved Stories, My Magazines, My Events, My Newsletter, Notifications, Account Settings, Help & Support, Sign Out); guests see Sign In and Create Account. Keyboard and Escape/outside-click support; mobile bottom sheet.
- Auth.js Google, Facebook (only when credentials exist) and email/password credentials, guest browsing, safe `next` redirects, scrypt password hashing, rate limiting, verified-email-only account linking, session versioning.
- Account dashboard `/account` (Overview), `/account/profile`, `/account/my-expressions`, `/account/saved-stories`, `/account/magazines`, `/account/events`, `/account/newsletter`, `/account/notifications`, `/account/settings`, `/account/admin`.
- Persistent private data in the server-side account store (`EOI_ACCOUNT_DATA_DIR`, default `.data/accounts`), one JSON document per user with atomic writes and per-user isolation.
- Account APIs under `/api/account/*` with server-side auth and validation; admin APIs role-gated.
- Personalization recommendations on home ("For You"), overview and My Expressions; personalized events in My Events.
- Public magazine share page `/magazines/:slug` for PUBLIC/UNLISTED magazines.
- Privacy controls: visibility, personalization and reading-history toggles, consent records, newsletter audit, JSON data export, account deletion with typed confirmation and tombstones, admin deletion log.
- Prisma schema extended with account dashboard models and migration `20261228000000_account_profile`; schema validates and client generates.
- Tests: story query tests (3) and account store tests (12) covering validation, linking, isolation, saved stories, collections, magazines, events, newsletter consent, notifications, privacy, export, deletion and admin lookup. All 15 pass; typecheck and production build pass.
- Product, architecture, implementation, data and API documents updated.

### Limitations
- Story and event content are editorial sample content, not live aggregated data.
- Managed MySQL is not configured on the live deployment; account data is stored in the app data folder. Migrations are ready for the cutover.
- Newsletter delivery provider is not connected; preferences and consent are stored and shown as pending delivery setup.
- Facebook sign-in and connection stay hidden until `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` are set.
- Event map, live event ingestion and AI summaries remain pending.
- Images load from Unsplash/Wikimedia URLs; production needs reviewed asset hosting.

### Next
- Configure GoDaddy managed MySQL and move the account store to Prisma repositories.
- Connect newsletter delivery provider and event reminders.
- Event ingestion adapters and hourly sync; interactive map.
- Editorial admin console and AI summaries.
