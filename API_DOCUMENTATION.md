# API Contract (planned)

All JSON APIs use `/api/v1`, validate inputs server-side, return stable IDs, and never return secret credentials.

| Method | Route | Purpose |
|---|---|---|
| GET | `/stories` | Search and filter published cultural stories; cursor pagination (implemented) |
| GET | `/stories/:slug` | Published story metadata, sources, tags, generated summaries (implemented) |
| GET | `/taxonomy` | Categories, regions, languages, topics (implemented) |
| GET/POST | `/me/bookmarks` | List or save a story (authenticated) |
| GET/POST | `/me/magazines` | List or create a magazine (authenticated) |
| POST | `/me/magazines/:id/items` | Add/reorder/remove story references |
| POST | `/me/topics/:id/follow` | Follow or unfollow topic |
| GET | `/search` | Ranked search with filters and cursor |
| POST | `/admin/sources/:id/ingest` | Enqueue an authorized ingestion job |
| GET | `/events` | List global cultural events with filters (category, country, q, virtual) |
| GET | `/events/:slug` | Event detail with editorial summary |
| GET | `/me/profile` | Authenticated user profile (pending) |
| PUT | `/me/profile` | Update profile (pending) |
| GET | `/me/events` | Saved/followed events (pending) |
