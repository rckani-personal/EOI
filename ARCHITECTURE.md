# Architecture

## Shape
Start as a modular monolith in Next.js. Keep domain logic in server-side modules and expose it through route handlers/server actions. The UI consumes normalized article, taxonomy, and collection contracts rather than feed-specific data.

```text
Next.js UI (app, components)
        ↓
Domain modules (account, discovery, articles, magazines, identity, editorial, intelligence)
        ↓
Repositories / adapters (Prisma, account store, RSS/API providers, AI provider, object storage)
        ↓
GoDaddy managed MySQL · account JSON store · optional Redis/BullMQ · S3-compatible storage
```

## Boundaries
- `src/app`: routes, layouts, route handlers, server actions.
- `src/components`: reusable editorial and interaction components (`ProfileMenu`, `AccountNav`, `EventActions`, `HomeClient`).
- `src/lib`: server-only integrations, validation, shared utilities.
  - `account-store.ts`: single authority for account, profile, interests, follows, saved stories, collections, magazines, events, newsletter, notifications, privacy, export and deletion. Every function takes the authenticated user id from the session; there is no client-supplied owner id.
  - `auth-actions.ts`: server actions for provider sign-in, credentials sign-in, registration and sign-out.
  - `session.ts`: `currentUser`, `pageUser` guard, safe redirect path helper.
  - `recommend.ts`: recommendation scoring from explicit signals only.
  - `account-options.ts`: option lists and consent/notification constants.
- `prisma`: schema, migrations, deterministic seed data.
- Ingestion adapters normalize untrusted external feeds before persistence. Canonical URL is the deduplication key.
- AI summaries/context are stored with provider/model, source article, generation time, and an explicit generated label.
- Admin actions require server-side role checks and audit records.

## Identity and sessions
- Auth.js JWT sessions. Google, Facebook (when `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` exist) and Credentials providers.
- `signIn` callback upserts the local account record and links providers. Automatic linking uses only a provider-verified email (Google `email_verified`); unverified provider emails create separate accounts.
- `jwt` callback reloads the account on each request. A suspended, deleted or revoked (`tokenVersion`) account yields an invalid session.
- Passwords use salted scrypt hashes (`node:crypto`). Sign-in and registration are rate limited per email.
- Server actions revalidate `/account` after mutations; every page guard redirects guests to `/sign-in?next=…&reason=signin`.

## Persistence decision
The live GoDaddy deployment has no managed MySQL connection configured (`/api/v1/taxonomy` returns 503). The account module therefore persists private data in one JSON document per user under `EOI_ACCOUNT_DATA_DIR` (default `.data/accounts`), with serialized writes and atomic rename. The Prisma schema and migration `20261228000000_account_profile` mirror the same entities for the managed-MySQL cutover.

## Operational decisions
Use scheduled jobs to enqueue ingestion; jobs are idempotent, retryable, and rate limited by source. Keep API credentials server-only. Use MySQL metadata search first; evaluate an external vector-search provider only after a useful corpus exists. Do not store full publisher article text absent a license.
