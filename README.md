# Expressions of India

A cultural discovery platform for stories about Indian art, heritage, traditions, and contemporary cultural life.

## Run locally

```bash
npm install
npm run dev:local
```

Open `http://localhost:3000`. Current homepage stories are editorial sample content and are not live feed results. The present slice does not require credentials.

## Database

```bash
cp .env.example .env
docker compose up -d mysql
npm run db:generate
npm run db:migrate
npm run db:seed
```

GoDaddy Node.js Hosting provisions a managed MySQL database for published apps and exposes its connection fields as `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. The app applies pending Prisma migrations at startup when those settings exist. Local development can use the `mysql:8.4` service in `compose.yaml`. Use `npm run dev:local` for the local Next.js development server; the `dev` and `start` scripts both launch the production server for GoDaddy preview compatibility. The homepage's four sample reading pages remain explicitly labeled demo content until licensed/approved content ingestion is implemented.

## Configuration
Copy `.env.example` to `.env` for local database work. Never place secrets in client components or commit `.env`.

## Project documents
- [Product specification](PROJECT_SPEC.md)
- [Architecture](ARCHITECTURE.md)
- [Implementation plan](IMPLEMENTATION_PLAN.md)
- [Database schema](DATABASE_SCHEMA.md)
- [API documentation](API_DOCUMENTATION.md)
- [Development status](DEVELOPMENT_STATUS.md)

## Current scope
The UI, initial data model/migration, taxonomy seed, and read-only story/taxonomy APIs are implemented. Persistent user accounts, source ingestion, AI, admin, and completed GoDaddy production deployment remain pending. See `DEVELOPMENT_STATUS.md` for the checkpoint.
