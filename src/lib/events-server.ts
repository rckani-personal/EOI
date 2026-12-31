// Server-side event reads. Uses the Event table (filled hourly by
// event-ingest.ts) and falls back to the editorial sample list.

import { db } from '@/lib/db';
import { refreshEventbriteEvents, EVENT_SOURCE_NAME, type RefreshResult } from '@/lib/event-ingest';
import {
  registerLiveEventSlugs,
  sampleEventBySlug,
  worldEvents,
  type EventStatus,
  type WorldEvent,
} from '@/lib/events';

const intervalMinutes = () => {
  const value = Number(process.env.EVENTS_REFRESH_INTERVAL_MINUTES || 60);
  return Number.isFinite(value) && value >= 5 ? value : 60;
};

const globalState = globalThis as unknown as {
  __eoiEventsTimer?: NodeJS.Timeout;
  __eoiEventsStartupTimer?: NodeJS.Timeout;
  __eoiEventsLastCheck?: number;
  __eoiEventsRefreshing?: boolean;
  __eoiRefreshPromise?: Promise<RefreshResult> | null;
  __eoiEventsCache?: { events: WorldEvent[]; at: number };
};

// Keep the event list in memory for a short time so page views and API calls
// do not wait on the database each time. The hourly refresh clears it.
const EVENTS_CACHE_MS = 60 * 1000;

const withRelations = {
  category: true,
  venue: true,
  organizer: true,
} as const;

type EventRow = {
  slug: string;
  title: string;
  description: string | null;
  editorialSummary: string | null;
  culturalSignificance: string | null;
  imageUrl: string | null;
  startAt: Date;
  endAt: Date | null;
  timeZone: string | null;
  registrationUrl: string | null;
  externalInfoUrl: string | null;
  affiliateUrl: string | null;
  sourceName: string | null;
  status: string;
  isVirtual: boolean;
  isSponsored: boolean;
  category: { name: string } | null;
  venue: {
    name: string;
    city: string;
    state: string | null;
    country: string;
    lat: number | null;
    lng: number | null;
  } | null;
  organizer: { name: string } | null;
};

function mapEvent(row: EventRow): WorldEvent {
  const status = (['scheduled', 'cancelled', 'postponed', 'completed'].includes(row.status)
    ? row.status
    : 'scheduled') as EventStatus;
  return {
    slug: row.slug,
    title: row.title,
    category: row.category?.name || 'Cultural Festivals',
    summary: row.editorialSummary || row.description || '',
    culturalSignificance: row.culturalSignificance || undefined,
    artists: [],
    organizer: row.organizer?.name || undefined,
    venue: row.venue?.name || (row.isVirtual ? 'Online' : 'Venue to be announced'),
    city: row.venue?.city || (row.isVirtual ? 'Online' : ''),
    state: row.venue?.state || undefined,
    country: row.venue?.country || (row.isVirtual ? 'Worldwide' : ''),
    lat: row.venue?.lat ?? undefined,
    lng: row.venue?.lng ?? undefined,
    timezone: row.timeZone || undefined,
    start: row.startAt.toISOString(),
    end: row.endAt ? row.endAt.toISOString() : undefined,
    registrationUrl: row.registrationUrl || row.externalInfoUrl || undefined,
    affiliateUrl: row.affiliateUrl || undefined,
    sourceName: row.sourceName || undefined,
    sourceUrl: row.externalInfoUrl || undefined,
    imageUrl: row.imageUrl || undefined,
    status,
    isSponsored: row.isSponsored,
    isVirtual: row.isVirtual,
  };
}

export async function getUpcomingEvents(): Promise<WorldEvent[]> {
  const cache = globalState.__eoiEventsCache;
  if (cache && Date.now() - cache.at < EVENTS_CACHE_MS) return cache.events;
  maybeRefreshIfStale();
  try {
    // When an Eventbrite affiliate template is set, list only events that
    // carry a commission link. Without the template, show all events.
    const affiliateOnly = Boolean(
      process.env.EVENTBRITE_AFFILIATE_TEMPLATE || process.env.EVENTS_AFFILIATE_TEMPLATE,
    );
    const rows = await db.event.findMany({
      where: {
        status: { in: ['scheduled', 'postponed'] },
        startAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) },
        ...(affiliateOnly ? { affiliateUrl: { not: null } } : {}),
      },
      include: withRelations,
      orderBy: { startAt: 'asc' },
      take: 300,
    });
    if (rows.length > 0 || affiliateOnly) {
      registerLiveEventSlugs(rows.map((row) => row.slug));
      const events = rows.map((row) => mapEvent(row as EventRow));
      globalState.__eoiEventsCache = { events, at: Date.now() };
      return events;
    }
  } catch (error) {
    console.error('[events] could not read events from the database:', error);
  }
  if (cache) return cache.events;
  return worldEvents;
}

export async function getEventBySlug(slug: string): Promise<WorldEvent | undefined> {
  const cached = globalState.__eoiEventsCache?.events.find((event) => event.slug === slug);
  if (cached) return cached;
  try {
    const row = await db.event.findUnique({
      where: { slug },
      include: withRelations,
    });
    if (row) {
      registerLiveEventSlugs([row.slug]);
      return mapEvent(row as EventRow);
    }
  } catch (error) {
    console.error('[events] could not read the event from the database:', error);
  }
  return sampleEventBySlug(slug);
}

export async function getEventsBySlugs(slugs: string[]): Promise<Map<string, WorldEvent>> {
  const map = new Map<string, WorldEvent>();
  const unique = [...new Set(slugs.filter(Boolean))];
  if (unique.length > 0) {
    try {
      const rows = await db.event.findMany({
        where: { slug: { in: unique } },
        include: withRelations,
      });
      registerLiveEventSlugs(rows.map((row) => row.slug));
      for (const row of rows) map.set(row.slug, mapEvent(row as EventRow));
    } catch (error) {
      console.error('[events] could not read events from the database:', error);
    }
  }
  for (const slug of unique) {
    if (!map.has(slug)) {
      const sample = sampleEventBySlug(slug);
      if (sample) map.set(slug, sample);
    }
  }
  return map;
}

export async function refreshEventsNow(): Promise<RefreshResult> {
  if (globalState.__eoiRefreshPromise) return globalState.__eoiRefreshPromise;
  const promise = refreshEventbriteEvents()
    .then(async (result) => {
      try {
        const rows = await db.event.findMany({
          where: { status: { in: ['scheduled', 'postponed'] }, startAt: { gte: new Date() } },
          select: { slug: true },
        });
        registerLiveEventSlugs(rows.map((row) => row.slug));
      } catch (error) {
        console.error('[events] could not register live event slugs:', error);
      }
      return result;
    })
    .finally(() => {
      globalState.__eoiRefreshPromise = null;
      globalState.__eoiEventsCache = undefined;
    });
  globalState.__eoiRefreshPromise = promise;
  return promise;
}

async function isStale() {
  try {
    const source = await db.contentSource.findFirst({
      where: { name: EVENT_SOURCE_NAME },
      select: { lastFetchedAt: true },
    });
    if (!source?.lastFetchedAt) return true;
    return Date.now() - source.lastFetchedAt.getTime() > intervalMinutes() * 60 * 1000;
  } catch {
    return false;
  }
}

function maybeRefreshIfStale() {
  const now = Date.now();
  if (globalState.__eoiEventsLastCheck && now - globalState.__eoiEventsLastCheck < 60 * 1000) return;
  globalState.__eoiEventsLastCheck = now;
  if (globalState.__eoiEventsRefreshing) return;
  void (async () => {
    if (globalState.__eoiRefreshPromise || !(await isStale())) return;
    globalState.__eoiEventsRefreshing = true;
    refreshEventsNow()
      .then((result) => console.log('[events] hourly refresh finished:', JSON.stringify(result)))
      .catch((error) => console.error('[events] hourly refresh failed:', error))
      .finally(() => {
        globalState.__eoiEventsRefreshing = false;
      });
  })();
}

export function startEventsRefreshLoop() {
  if (globalState.__eoiEventsTimer) return;
  const run = () => {
    if (globalState.__eoiEventsRefreshing || globalState.__eoiRefreshPromise) return;
    globalState.__eoiEventsRefreshing = true;
    refreshEventsNow()
      .then((result) => console.log('[events] hourly refresh finished:', JSON.stringify(result)))
      .catch((error) => console.error('[events] hourly refresh failed:', error))
      .finally(() => {
        globalState.__eoiEventsRefreshing = false;
      });
  };
  globalState.__eoiEventsStartupTimer = setTimeout(run, 3000);
  globalState.__eoiEventsTimer = setInterval(run, intervalMinutes() * 60 * 1000);
}
