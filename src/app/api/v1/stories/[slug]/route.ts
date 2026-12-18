import { ArticleStatus } from '@/generated/prisma/client';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const story = await db.article.findFirst({ where: { slug, status: ArticleStatus.PUBLISHED }, select: { id: true, slug: true, title: true, subtitle: true, excerpt: true, imageUrl: true, imageCredit: true, author: true, publishedAt: true, category: { select: { name: true, slug: true } }, region: { select: { name: true, slug: true } }, language: { select: { name: true, code: true } }, publisher: { select: { name: true, slug: true, website: true } }, sources: { select: { sourceUrl: true, source: { select: { name: true, url: true } } } }, tags: { select: { topic: { select: { name: true, slug: true, kind: true } } } }, summaries: { select: { kind: true, text: true, provider: true, generatedAt: true } } } });
    if (!story) return Response.json({ error: 'Story not found.' }, { status: 404 });
    return Response.json({ story });
  } catch {
    return Response.json({ error: 'Story is temporarily unavailable.' }, { status: 503 });
  }
}
