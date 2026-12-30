import { refreshEventsNow } from '@/lib/events-server';

export const dynamic = 'force-dynamic';

function allowed(request: Request) {
  const secret = process.env.EVENTS_CRON_SECRET || '';
  if (!secret) return true;
  const header = request.headers.get('authorization') || '';
  const query = new URL(request.url).searchParams.get('secret') || '';
  return header === `Bearer ${secret}` || query === secret;
}

async function run(request: Request) {
  if (!allowed(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await refreshEventsNow();
    return Response.json({ ok: true, ...result, lastUpdated: new Date().toISOString() });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}
