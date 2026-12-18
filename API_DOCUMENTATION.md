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

Stories accept `q`, `category`, `region`, `topic`, `cursor`, and `limit` (1–50). Invalid input returns 400. Only `PUBLISHED` content is returned. Search currently uses case-insensitive metadata matching. Admin endpoints require role authorization and audit logging. User and admin APIs remain pending.
