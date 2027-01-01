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
GoDaddy managed MySQL · optional Redis/BullMQ · S3-compatible storage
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
The account module persists private data in GoDaddy managed MySQL through Prisma (`src/lib/db.ts`). `account-store.ts` loads a user record from the normalised account tables and writes changes back in one transaction. Migrations `20261228000000_account_profile` and `20261229000000_account_store_mysql` define the account tables. `scripts/import-accounts.ts` moves old JSON account files into MySQL when needed.

## Operational decisions
Use scheduled jobs to enqueue ingestion; jobs are idempotent, retryable, and rate limited by source. Keep API credentials server-only. Use MySQL metadata search first; evaluate an external vector-search provider only after a useful corpus exists. Do not store full publisher article text absent a license.


## Central Administration Console
- Routes live under `src/app/admin/**` with their own layout (`src/app/admin/layout.tsx`) and styles (`admin.css`).
- Authentication uses the existing Auth.js session (`currentUser`). Authorisation is resolved on the server by `resolveAdminAccess` in `src/lib/admin/server.ts`: account role `ADMIN` or an email in `ADMIN_EMAILS` grants Super Admin, and explicit `AdminUserRole` rows grant other roles.
- `src/lib/admin/rbac.ts` is the single role and permission catalog (11 roles, module and action permissions). It is pure data plus pure functions so tests and client navigation can use it safely. The database mirrors roles and permissions for reference and assignments.
- Every admin page calls `requireAdminPage(permission)`; every server action calls an `actor(permission)` check; every admin API and export calls `requireAdminApi(permission)`. UI visibility is never the only control.
- Mutations run through Next.js server actions in `src/app/admin/actions.ts`, validate input, use transactions for multi-row changes (conversion/commission status, campaign deliveries, role assignment guards), revalidate admin paths and append `AdminAuditLog` rows with actor, action, entity, metadata, IP and user agent.
- Admin JSON API: `src/app/api/admin/[...path]/route.ts`. CSV export: `src/app/api/admin/export/route.ts`.
- Content ingestion (`src/lib/admin/content-ingest.ts`) fetches registered RSS/Atom feeds with a timeout and user agent, stores metadata and a short excerpt only, deduplicates on canonical URL and stores new items as PENDING with source attribution.
- Event ingestion reuses `refreshEventsNow()` from `src/lib/events-server.ts`; every manual or scheduled admin sync writes an `EventIngestionJob` and updates source health.
- Secrets are never stored in the database or returned to the browser. Integration status is derived from environment secrets in the running app.
