export type StoryQuery = { q: string; category?: string; region?: string; topic?: string; cursor?: string; limit: number };
export type StoryQueryResult = { ok: true; value: StoryQuery } | { ok: false; error: string };

export function parseStoryQuery(params: URLSearchParams): StoryQueryResult {
  const q = (params.get('q') || '').trim();
  const category = params.get('category')?.trim() || undefined;
  const region = params.get('region')?.trim() || undefined;
  const topic = params.get('topic')?.trim() || undefined;
  const cursor = params.get('cursor')?.trim() || undefined;
  const rawLimit = params.get('limit') || '20';
  const limit = Number(rawLimit);
  if (q.length > 100 || !/^\d+$/.test(rawLimit) || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return { ok: false, error: 'Invalid search parameters. Limit must be between 1 and 50; query is limited to 100 characters.' };
  }
  return { ok: true, value: { q, category, region, topic, cursor, limit } };
}
