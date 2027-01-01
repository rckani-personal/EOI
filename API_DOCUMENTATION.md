# API Documentation

All JSON APIs validate input server-side, return stable IDs, and never return secrets, password hashes or another user's data.

## Public content APIs (`/api/v1`)
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/v1/stories` | Search and filter published cultural stories; cursor pagination |
| GET | `/api/v1/stories/:slug` | Published story metadata, sources, tags, summaries |
| GET | `/api/v1/taxonomy` | Categories, regions, languages, topics |
| GET | `/api/v1/events` | Global sample events with filters (category, country, q, virtual) |
| GET | `/api/v1/events/:slug` | Event detail with editorial summary |
| POST | `/api/newsletter` | Newsletter signup (Buttondown or webhook when configured) |

## Account APIs (`/api/account/*`)
Implemented in `src/app/api/account/[...path]/route.ts`. All routes except admin require a signed-in session. A missing session returns `401 {"ok":false,"error":"unauthorized"}`. Invalid input returns `400` with `error` code and message. Account errors use `400/401/403/404/409/429`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/account/profile` | Account, profile, preferences, completion |
| PUT | `/api/account/profile` | Update profile fields and interests |
| POST | `/api/account/profile/avatar` | Upload avatar (multipart `avatar`) or base64 data URL (JPEG/PNG/WebP, ≤512 KB, magic-byte checked) |
| GET/PUT | `/api/account/interests` | Read or update interests, regions, preferred languages |
| POST/DELETE | `/api/account/follow` | Follow or unfollow (`kind`, `slug`, optional `label`) |
| GET/POST | `/api/account/saved-stories` | List or save a story (`slug`, optional `collectionId`) |
| DELETE | `/api/account/saved-stories/:slug` | Remove a saved story |
| GET/POST | `/api/account/collections` | List or create collections |
| PUT/DELETE | `/api/account/collections/:id` | Rename or delete a collection |
| GET/POST | `/api/account/magazines` | List or create magazines |
| PUT/DELETE | `/api/account/magazines/:id` | Edit or delete a magazine (visibility PRIVATE/UNLISTED/PUBLIC) |
| POST | `/api/account/magazines/:id/items` | Add, remove (`remove: true`) or reorder (`reorder: "up"\|"down"`) stories |
| GET | `/api/account/events` | Saved, interested, registered events, followed organizers/venues, preferred locations |
| POST | `/api/account/events/saved` | Toggle saved event |
| POST | `/api/account/events/interested` | Toggle interested event |
| POST | `/api/account/events/registered` | Record self-entered registration with optional note |
| PUT | `/api/account/events/locations` | Replace preferred locations (`locations: [{city, country}]`) |
| DELETE | `/api/account/events/:slug` | Remove event from saved/interested/registered |
| GET/PUT | `/api/account/newsletter` | Read or update newsletter preferences (audited; sets consent) |
| GET | `/api/account/notifications` | Preferences and in-app notifications |
| PUT | `/api/account/notifications/preferences` | Update notification toggles |
| POST | `/api/account/notifications/:id/read` | Mark one notification read |
| POST | `/api/account/notifications/read-all` | Mark all read |
| GET/PUT | `/api/account/settings` | Account, preferences, consents; update privacy/display settings |
| POST | `/api/account/data-export` | Return JSON export (excludes password hash) |
| DELETE | `/api/account` (also `/api/account/delete`) | Delete account (`confirmation` must match email) |
| GET | `/api/account/admin/users?q=` | Admin: user lookup (ADMIN role only) |
| PUT | `/api/account/admin/users/status` | Admin: suspend or reactivate |
| GET | `/api/account/admin/magazines` | Admin: list public/unlisted magazines |
| POST | `/api/account/admin/magazines/moderate` | Admin: unpublish a shared magazine |
| GET | `/api/account/admin/newsletter` | Admin: newsletter overview |

Mutating dashboard forms use Next.js server actions in `src/app/account/actions.ts`. Server actions re-check the session and role server-side. The public magazine page `/magazines/:slug` serves PUBLIC and UNLISTED magazines only; PRIVATE magazines return 404. Auth.js routes (`/api/auth/*`) provide CSRF and OAuth state protection.


## Administration APIs (`/api/admin/*`)
All admin routes require a signed-in session with an admin role. Missing session returns `401`; missing permission returns `403`. Sensitive operations append an audit record. Responses never include password hashes, authentication tokens or environment secrets.

| Method | Route | Permission | Purpose |
|---|---|---|---|
| GET | `/api/admin/me` | dashboard.view | Current admin identity, roles, permissions and visible modules |
| GET | `/api/admin/dashboard` | dashboard.view | Business, editorial and event metrics; names unavailable metrics explicitly |
| GET | `/api/admin/editorial` · `/api/admin/editorial/:id` | editorial.read | Article list or detail |
| PATCH | `/api/admin/editorial/:id` | editorial.review / editorial.publish | Change article status with a workflow record |
| GET | `/api/admin/content` | content.read | Content ingestion job history |
| GET | `/api/admin/sources` | content.read | Content sources with health |
| GET | `/api/admin/events` · `/api/admin/events/:id` | events.read | Event list or detail |
| PATCH | `/api/admin/events/:id` | events.approve | Change status, approvalStatus or isFeatured |
| GET | `/api/admin/users` | users.read | User list (safe fields only; logs an audit record) |
| PATCH | `/api/admin/users/:id` | users.write | Suspend or reactivate an account |
| GET | `/api/admin/taxonomy` | taxonomy.read | Categories, regions, languages, topics |
| GET | `/api/admin/newsletters` | newsletters.read | Newsletter subscribers |
| GET | `/api/admin/campaigns` | campaigns.read | Campaigns with delivery counts |
| GET | `/api/admin/partners` | partners.read | Partners with link/conversion counts |
| GET | `/api/admin/affiliates` | affiliates.read | Links and conversion list |
| GET | `/api/admin/revenue` | revenue.read | Click count, commission totals by status and partner |
| GET | `/api/admin/ai` | ai.read | Prompt versions and request log |
| GET | `/api/admin/moderation` | moderation.read | Moderation cases |
| PATCH | `/api/admin/moderation/:id` | moderation.write | Update case status and resolution |
| GET | `/api/admin/analytics` | analytics.read | Audience, editorial, event and monetization measures for a date range |
| GET | `/api/admin/integrations` | integrations.read | Integration status records (no secrets) |
| GET | `/api/admin/system` | system.read | Database check, failed jobs, environment presence checks |
| GET | `/api/admin/roles` | roles.read | Roles and assignments |
| POST | `/api/admin/roles/assign` | roles.write | Assign an admin role to a user |
| GET | `/api/admin/audit-logs` | audit.read | Audit records with filters and pagination |
| PATCH | `/api/admin/commissions/:id/status` | revenue.write | Approve, pay (with payoutRef) or reject a commission |
| GET | `/api/admin/export?resource=…` | resource-specific | CSV export: dashboard, articles, workflow, events, ingestion_jobs, users, conversions, commissions, audit |

Admin UI mutations use Next.js server actions in `src/app/admin/actions.ts`. Each action re-checks the session and permission on the server.
