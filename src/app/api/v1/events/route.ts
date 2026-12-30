import { getUpcomingEvents } from '@/lib/events-server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const category = params.get('category') || '';
  const country = params.get('country') || '';
  const q = (params.get('q') || '').toLowerCase();
  const virtual = params.get('virtual') === '1';

  const worldEvents = await getUpcomingEvents();
  const filtered = worldEvents.filter((e) => {
    if (category && e.category !== category) return false;
    if (country && e.country !== country) return false;
    if (virtual && !e.isVirtual) return false;
    if (q && !`${e.title} ${e.category} ${e.city} ${e.country} ${e.summary}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return Response.json({ events: filtered, total: filtered.length, lastUpdated: new Date().toISOString() });
}
