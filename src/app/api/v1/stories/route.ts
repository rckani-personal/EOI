import { ArticleStatus, Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { parseStoryQuery } from '@/lib/story-query';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = parseStoryQuery(params);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const { q, category, region, topic, cursor, limit } = parsed.value;
  const where: Prisma.ArticleWhereInput = {
    status: ArticleStatus.PUBLISHED,
    ...(category ? { category: { slug: category } } : {}),
    ...(region ? { region: { slug: region } } : {}),
    ...(topic ? { tags: { some: { topic: { slug: topic } } } } : {}),
    ...(q ? { OR: [{ title: { contains: q } }, { subtitle: { contains: q } }, { excerpt: { contains: q } }, { author: { contains: q } }, { publisher: { name: { contains: q } } }, { tags: { some: { topic: { name: { contains: q } } } } }] } : {}),
  };
  try {
    const rows = await db.article.findMany({ where, take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], select: { id: true, slug: true, title: true, subtitle: true, excerpt: true, imageUrl: true, imageCredit: true, author: true, publishedAt: true, relevanceScore: true, category: { select: { name: true, slug: true } }, region: { select: { name: true, slug: true } }, language: { select: { name: true, code: true } }, publisher: { select: { name: true, slug: true } }, tags: { select: { topic: { select: { name: true, slug: true, kind: true } } } } } });
    const hasMore = rows.length > limit;
    const stories = rows.slice(0, limit);
    return Response.json({ stories, nextCursor: hasMore ? stories.at(-1)?.id ?? null : null });
  } catch {
    return Response.json({ error: 'Stories are temporarily unavailable.' }, { status: 503 });
  }
}
