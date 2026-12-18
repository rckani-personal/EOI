# Architecture

## Shape
Start as a modular monolith in Next.js. Keep domain logic in server-side modules and expose it through route handlers/server actions. The UI consumes normalized article, taxonomy, and collection contracts rather than feed-specific data.

```text
Next.js UI (app, components)
        ↓
Domain modules (discovery, articles, magazines, identity, editorial, intelligence)
        ↓
Repositories / adapters (Prisma, RSS/API providers, AI provider, object storage)
        ↓
GoDaddy managed MySQL · optional Redis/BullMQ · S3-compatible storage
```

## Boundaries
- `src/app`: routes, layouts, route handlers.
- `src/components`: reusable editorial and interaction components.
- `src/lib`: server-only integrations, validation, shared utilities.
- `prisma`: schema, migrations, deterministic seed data.
- Ingestion adapters normalize untrusted external feeds before persistence. Canonical URL is the deduplication key.
- AI summaries/context are stored with provider/model, source article, generation time, and an explicit generated label.
- Admin actions require server-side role checks and audit records.

## Operational decisions
Use scheduled jobs to enqueue ingestion; jobs are idempotent, retryable, and rate limited by source. Keep API credentials server-only. Use MySQL metadata search first; evaluate an external vector-search provider only after a useful corpus exists. Do not store full publisher article text absent a license.
