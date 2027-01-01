# Expressions of India

A cultural discovery platform for stories about Indian art, heritage, traditions, and contemporary cultural life.

## Run locally

```bash
npm install
npm run dev:local
```

Open `http://localhost:3000`. Current homepage stories are editorial sample content and are not live feed results.

## Accounts and personalization

Users can sign in with Google, Facebook (when app credentials are set), or email and password, or keep browsing as a guest.

- Header profile menu (top-right): profile photo or initials, dropdown, mobile bottom sheet.
- Account dashboard at `/account` with Profile, My Expressions, Saved Stories, Magazines, Events, Newsletter, Notifications and Settings.
- Account APIs under `/api/account/*` (authenticated, per-user).
- Data store: `src/lib/account-store.ts` stores all account data (profile, preferences, saved stories, collections, magazines, events, newsletter, notifications, consents, reading history, audit log) in MySQL through Prisma. The schema and migrations in `prisma/` define the tables.
- Set `ADMIN_EMAILS` (comma-separated) to grant the admin role at first sign-up/sign-in.

## Administration console

A dedicated administration console lives at `/admin` (for example `/admin/dashboard`). It gives the owner operational control over editorial, content sources, global events, users, newsletters, campaigns, partners, affiliates, revenue, AI prompts, moderation, taxonomy, analytics, integrations, system health, roles and audit logs.

- Access requires a signed-in account with an admin role. An account with the `ADMIN` role, or an email listed in `ADMIN_EMAILS`, gets Super Admin. Other roles (11 in total) are assigned on `/admin/roles`.
- Permissions are enforced on the server for pages, server actions and `/api/admin/*` APIs.
- Sensitive actions are written to the audit log.
- CSV exports are available from the relevant admin pages and `/api/admin/export`.
- `/account/admin` remains as the account-focused overview.

## Database

```bash
cp .env.example .env
docker compose up -d mysql
npm run db:generate
npm run db:migrate
npm run db:seed
```

GoDaddy Node.js Hosting provisions a managed MySQL database for published apps and exposes its connection fields as `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. The app applies pending Prisma migrations at startup when those settings exist. Local development can use the `mysql:8.4` service in `compose.yaml` (host 127.0.0.1, port 3306, user root, password root, database expressions_india). To move old JSON account files into MySQL, run `npm run db:import-accounts -- <users-folder>`. Use `npm run dev:local` for the local Next.js development server; the `dev` and `start` scripts both launch the production server for GoDaddy preview compatibility.

## Configuration
Copy `.env.example` to `.env` for local work. Never place secrets in client components or commit `.env`.

## Tests

```bash
npm run typecheck
npm test
```

RBAC and feed-parser tests run without a database (`src/lib/admin/rbac.test.ts`, `src/lib/admin/content-ingest.test.ts`). The account tests use the MySQL database configured by `DB_*` (or `DATABASE_URL`). Start it with `docker compose up -d mysql` and apply migrations first.

## Project documents
- [Product specification](PROJECT_SPEC.md)
- [Architecture](ARCHITECTURE.md)
- [Implementation plan](IMPLEMENTATION_PLAN.md)
- [Database schema](DATABASE_SCHEMA.md)
- [API documentation](API_DOCUMENTATION.md)
- [Development status](DEVELOPMENT_STATUS.md)
- [Profile dashboard prompt](docs/prompts/profile-dashboard-prompt.md)
- [Admin console prompt](docs/prompts/admin-console-prompt.md)
