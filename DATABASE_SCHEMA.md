# Database Schema

The Prisma 7 schema is in `prisma/schema.prisma`. Migrations:
- `20261218000000_init`: core entities (users/preferences and OAuth sessions, taxonomy, publishers/sources, articles, summaries, magazines, follows/bookmarks/history, editorial features, ingestion jobs/health, admin audit).
- `20261228000000_account_profile`: product-expansion and account-dashboard entities: `UserProfile` (extended with first/last name, gender, phone, TEXT photo), `UserDisplayPreference`, `UserInterest`, `UserFollow`, `UserSavedStory`, `UserCollection`, `UserRegisteredEvent`, `UserNotificationPreference`, `UserNotification`, `UserPreferredLocation`, plus the earlier addendum tables (`UserSocialAccount`, `UserConsent`, `UserLocationPreference`, events, `EventBookmark`, `EventFollow`, `EventClick`, `AffiliatePartner`, `NewsletterSubscription`).

The generated client uses the MariaDB JavaScript driver adapter, which Prisma recommends for MySQL. GoDaddy injects `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` for its managed database.

## Account dashboard entities (active file store / Prisma mirror)

| Entity | Purpose | Key rules |
|---|---|---|
| UserProfile | Name, photo, bio, DOB, gender, phone, location, time zone | One per user; all fields optional; interests stored as UserInterest |
| UserDisplayPreference | Language, date/time format, theme, display density, privacy and personalization toggles, tokenVersion | One per user |
| UserInterest | Explicit cultural interest selections grouped by category | Unique (userId, groupKey, value) |
| UserFollow | Followed topics, categories, regions, artists, institutions, organizers, venues | Unique (userId, kind, slug) |
| UserSavedStory | Saved guides | Unique (userId, storySlug); optional collection |
| UserCollection | User-defined groups of saved stories | Unique (userId, name) |
| UserPreferredLocation | Cities/countries for event discovery | Multiple rows per user |
| UserRegisteredEvent | Self-recorded event registration with note | Unique (userId, eventSlug); never auto-claimed as verified |
| UserNotificationPreference | Independent notification toggles | Marketing/product announcements off by default |
| UserNotification | In-app notifications | Read flag, index on (userId, read, createdAt) |
| UserConsent | Consent per kind with granted/withdrawn timestamps | Unique (userId, kind) |
| NewsletterSubscription | Newsletter status, categories, regions, language, frequency | Audit trail stored in account document |
| UserSocialAccount / AuthAccount | Connected OAuth identities | Unique (provider, providerAccountId) |
| Magazine / MagazineItem (existing) | Personal/public magazines; account store record mirrors title, slug, description, cover, visibility, ordered items | Unique (ownerId, slug) |
| ReadingHistory | Recently viewed stories with timestamp | Honours reading-history preference |

Design rules: canonical article URLs are unique; external provider IDs are scoped to their source; taxonomy slugs are unique; user-owned records cascade on user deletion; editorial audit records preserve actor and action metadata. Use UTC timestamps. Never store raw passwords; store salted scrypt hashes only. Avoid storing unlicensed full article bodies. Admin views never expose private reading history.

Prisma Client generation and schema validation succeed. Applying migrations and exercising Prisma queries require a reachable MySQL instance, which is not configured on the current GoDaddy deployment; the running app uses the server-side account store documented in `ARCHITECTURE.md`.
