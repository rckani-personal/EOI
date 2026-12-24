import { worldEventBySlug } from '@/lib/events';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = worldEventBySlug(slug);
  if (!event) return Response.json({ error: 'Event not found.' }, { status: 404 });
  return Response.json({ event, lastUpdated: new Date().toISOString() });
}
