import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const [categories, regions, languages, topics] = await Promise.all([
      db.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], select: { id: true, name: true, slug: true, parentId: true } }),
      db.region.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, slug: true, parentId: true } }),
      db.language.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, code: true } }),
      db.topic.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, slug: true, kind: true } }),
    ]);
    return Response.json({ categories, regions, languages, topics });
  } catch {
    return Response.json({ error: 'Taxonomy is temporarily unavailable.' }, { status: 503 });
  }
}
