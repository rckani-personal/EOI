# Database Schema

The Prisma 7 schema is in `prisma/schema.prisma`. Migrations:
- `20261218000000_init`: core entities (users/preferences and OAuth sessions, taxonomy, publishers/sources, articles, summaries, magazines, follows/bookmarks/history, editorial features, ingestion jobs/health, admin audit).
- `20261228000000_account_profile`: product-expansion and account-dashboard entities: `UserProfile` (extended with first/last name, gender, phone, TEXT photo), `UserDisplayPreference`, `UserInterest`, `UserFollow`, `UserSavedStory`, `UserCollection`, `UserRegisteredEvent`, `UserNotificationPreference`, `UserNotification`, `UserPreferredLocation`, plus the earlier addendum tables (`UserSocialAccount`, `UserConsent`, `UserLocationPreference`, events, `EventBookmark`, `EventFollow`, `EventClick`, `AffiliatePartner`, `NewsletterSubscription`).
- `20261229000000_account_store_mysql`: fields the account store needs beyond the first two migrations: `User.emailVerified`, `User.status`, `User.deletedAt` (email index replaces the unique index because an unverified provider sign-in can create a separate account with the same email), `UserProfile.email`, `preferredLanguages`, `regions`, LONGTEXT `photoUrl`, `Magazine.storySlugs`, newsletter state and audit columns on `NewsletterSubscription`, and the `UserEventActivity` and `UserStoryView` tables.

The generated client uses the MariaDB JavaScript driver adapter, which Prisma recommends for MySQL. GoDaddy injects `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` for its managed database.

## Account dashboard entities (stored in MySQL)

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
| NewsletterSubscription | Newsletter status, categories, regions, language, frequency, newsletter list, email preference | Audit trail stored in the `audit` column |
| UserSocialAccount / AuthAccount | Connected OAuth identities | Unique (provider, providerAccountId) |
| Magazine / MagazineItem (existing) | Personal/public magazines; reader magazines store ordered story slugs in `Magazine.storySlugs` | Unique (ownerId, slug) |
| ReadingHistory / UserStoryView | Recently viewed stories with timestamp. `UserStoryView` stores story slugs; `ReadingHistory` links to Article rows | Honours reading-history preference |
| UserEventActivity | Saved events, interested events and followed organizers or venues, stored by slug | Unique (userId, kind, value) |

Design rules: canonical article URLs are unique; external provider IDs are scoped to their source; taxonomy slugs are unique; user-owned records cascade on user deletion; editorial audit records preserve actor and action metadata. Use UTC timestamps. Never store raw passwords; store salted scrypt hashes only. Avoid storing unlicensed full article bodies. Admin views never expose private reading history.

Prisma Client generation, schema validation and all migrations were applied on a local MySQL-compatible database (MariaDB 13.1). GoDaddy Node.js Hosting supplies `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD` for the managed database; the app runs `prisma migrate deploy` at startup when they exist.
