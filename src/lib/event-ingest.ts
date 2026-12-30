// Hourly event ingestion from Eventbrite's public event search.
// Keeps only future events with paid tickets that are relevant to Indian culture.
// The list of paid events is refreshed every hour by events-server.ts.

import { db } from '@/lib/db';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
const EB_BASE = 'https://www.eventbrite.com';
export const EVENT_SOURCE_NAME = 'Eventbrite events';

const WORLD_QUERIES = [
  'indian classical music',
  'carnatic music',
  'hindustani music',
  'bharatanatyam',
  'kathak dance',
  'odissi dance',
  'bollywood',
  'diwali',
  'indian festival',
  'indian dance',
  'indian art',
  'sitar tabla',
  'indian literature',
  'south asian culture',
];

const INDIA_QUERIES = [
  'indian classical music',
  'carnatic music',
  'bharatanatyam',
  'kathak',
  'odissi',
  'folk music',
  'indian dance',
  'art exhibition',
  'heritage walk',
  'theatre',
  'literature festival',
  'handloom craft',
  'diwali',
  'festival',
];

const INDIA_PLACE_ID = '85632469';

const INDIA_RE = /\b(india|indian|south asian|desi)\b/i;

const SPECIFIC_RE =
  /\b(bharatanatyam|kathak|odissi|kuchipudi|manipuri|mohiniyattam|sattriya|kathakali|yakshagana|carnatic|hindustani|bollywood|diwali|holi|durga|puja|navratri|garba|dandiya|bhangra|mehndi|sitar|tabla|sarod|veena|raga|sanskrit|vedic|bhajan|kirtan|qawwali|ghazal|sufi|handloom|rangoli|kolam|puppetry)\b/i;

const GENERIC_CULTURE_RE =
  /\b(theatre|theater|dance|music|concert|art|craft|literature|poetry|festival|exhibition|heritage|history|museum|walk|storytelling|film|cinema|workshop|retreat|classical)\b/i;

const EXCLUDE_RE =
  /\b(business|startup|start-up|venture|entrepreneur|networking|immigration|visa|jobs?|career|hiring|real estate|marketing|sales|finance|tax|legal|gcc|summit|expo|trade fair|it training|software|data science|cyber|stock market|crypto|property|loan|insurance|recruit|coaching|mentor|taster session|singles?|dating|matrimon\w*|matchmaking|speed dating|astrolog\w*|horoscope|numerolog\w*|adoption|lgbtq|therap\w*|counsel\w*|clinical|patriarchy|abuse|information session|info session|certification|certified|diploma|mingle|mixer|night party|dj|nightclub|bar crawl|pub crawl|halloween|biologics|biopharma|pharma|social impact|investment|wealth|prosperity|teachers? training|new year party|new years eve party|successful school|opening a successful|construction|constro)\b/i;

const MAX_DETAIL_FETCHES = 90;
const REQUEST_GAP_MS = 120;

interface EbSession {
  cookie: string;
  csrf: string;
}

interface EbSearchResult {
  id: string;
  name?: string;
  summary?: string | null;
  start_date?: string;
  start_time?: string;
  timezone?: string;
  url?: string;
  is_online_event?: boolean;
  is_cancelled?: boolean | null;
  tags?: { display_name?: string; prefix?: string }[];
}

interface EbDetail {
  id?: string;
  name?: { text?: string };
  description?: { text?: string | null };
  url?: string;
  status?: string;
  is_free?: boolean;
  online_event?: boolean;
  start?: { utc?: string; timezone?: string };
  end?: { utc?: string };
  venue?: {
    name?: string;
    address?: {
      city?: string;
      region?: string;
      country?: string;
      latitude?: string;
      longitude?: string;
    };
  };
  organizer?: { name?: string };
  ticket_classes?: { free?: boolean }[];
  ticket_availability?: { is_sold_out?: boolean; has_available_tickets?: boolean };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'event';

function countryName(code?: string, fallback?: string) {
  if (!code) return fallback || 'Worldwide';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || fallback || code;
  } catch {
    return fallback || code;
  }
}

function categorize(title: string, tags: string[], country: string, isVirtual: boolean) {
  const text = `${title} ${tags.join(' ')}`.toLowerCase();
  if (/carnatic|hindustani|raga|sitar|tabla|sarod|veena|indian classical|kirtan|bhajan|qawwali|ghazal|sufi|mantra/.test(text))
    return 'Indian Classical Music Concerts';
  if (/bharatanatyam|kathak|odissi|kuchipudi|manipuri|mohiniyattam|classical dance/.test(text))
    return 'Classical Dance Performances';
  if (/cooking|cuisine|culinary|food/.test(text)) return 'Cultural Tourism Experiences';
  if (/yoga|retreat|ayurveda/.test(text)) return 'Cultural Tourism Experiences';
  if (/folk|bhangra|garba|dandiya/.test(text)) return 'Folk Music Festivals';
  if (/diwali|holi|navratri|puja|durga|festival|mela/.test(text)) return 'Indian Heritage Festivals';
  if (/film|cinema|movie/.test(text)) return 'Film Festivals';
  if (/poetry|poet/.test(text)) return 'Poetry Events';
  if (/book|literature|author/.test(text)) return 'Literature Festivals';
  if (/storytelling|theatre|theater|drama|play/.test(text)) return 'Theatre and Performing Arts';
  if (/handloom|textile|craft|weaver/.test(text)) return 'Textile and Handloom Exhibitions';
  if (/bollywood|dance/.test(text)) return 'Dance Festivals';
  if (/walk|guided tour|heritage tour/.test(text)) return 'Heritage Walks';
  if (/workshop|class|paint along|demonstration/.test(text)) return 'Art Workshops';
  if (/art|painting|exhibition/.test(text)) return 'Art Exhibitions';
  if (/conference|talk|lecture|seminar|symposium|discussion/.test(text))
    return 'Cultural Conferences';
  if (isVirtual) return 'Cultural Conferences';
  if (country !== 'India') return 'International Indian Diaspora Events';
  return 'Cultural Festivals';
}

function affiliateUrlFor(officialUrl: string): string | null {
  const template =
    process.env.EVENTBRITE_AFFILIATE_TEMPLATE || process.env.EVENTS_AFFILIATE_TEMPLATE || '';
  if (!template) return null;
  const encoded = encodeURIComponent(officialUrl);
  if (template.includes('{url}')) return template.replaceAll('{url}', encoded);
  return `${template}${template.includes('?') ? '&' : '?'}u=${encoded}`;
}

function isRelevant(result: EbSearchResult, description: string, india: boolean) {
  const clean = (value: string) =>
    value.replace(/\bindian ocean\b/gi, '').replace(/\bindian prophet\b/gi, '');
  const title = clean(result.name || '');
  const summary = clean(result.summary || '');
  if (EXCLUDE_RE.test(`${title} ${summary} ${description}`)) return false;
  if (INDIA_RE.test(title)) return true;
  if (SPECIFIC_RE.test(title)) return true;
  if (india && GENERIC_CULTURE_RE.test(title)) return true;
  return false;
}

async function openSession(): Promise<EbSession> {
  const res = await fetch(`${EB_BASE}/`, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Eventbrite home status ${res.status}`);
  const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const jar: Record<string, string> = {};
  for (const raw of cookies) {
    const pair = raw.split(';')[0];
    const at = pair.indexOf('=');
    if (at > 0) jar[pair.slice(0, at)] = pair.slice(at + 1);
  }
  const csrf = jar.csrftoken;
  if (!csrf) throw new Error('Eventbrite csrftoken cookie missing');
  const cookie = Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
  return { cookie, csrf };
}

async function searchPaid(
  session: EbSession,
  q: string,
  page: number,
  india = false,
): Promise<EbSearchResult[]> {
  const res = await fetch(`${EB_BASE}/api/v3/destination/search/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': UA,
      Cookie: session.cookie,
      'X-CSRFToken': session.csrf,
      Referer: `${EB_BASE}/d/india--events/`,
      Origin: EB_BASE,
    },
    body: JSON.stringify({
      event_search: {
        q,
        page_size: 50,
        price: 'paid',
        dates: 'current_future',
        page,
        ...(india ? { places: [INDIA_PLACE_ID] } : {}),
      },
    }),
    cache: 'no-store',
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { events?: { results?: EbSearchResult[] } };
  return json.events?.results || [];
}

async function fetchDetail(session: EbSession, id: string): Promise<EbDetail | null> {
  const res = await fetch(
    `${EB_BASE}/api/v3/events/${id}/?expand=venue,organizer,ticket_classes,ticket_availability`,
    {
      headers: {
        Accept: 'application/json',
        'User-Agent': UA,
        Cookie: session.cookie,
        'X-CSRFToken': session.csrf,
        Referer: `${EB_BASE}/`,
      },
      cache: 'no-store',
    },
  );
  if (!res.ok) return null;
  return (await res.json()) as EbDetail;
}

async function upsertEvent(session: EbSession, result: EbSearchResult, india: boolean) {
  const detail = await fetchDetail(session, result.id);
  if (!detail) return false;
  if (detail.status && detail.status !== 'live') return false;
  if (detail.is_free !== false) return false;
  const tickets = detail.ticket_classes || [];
  if (tickets.length > 0 && !tickets.some((t) => t.free === false)) return false;
  if (detail.ticket_availability?.is_sold_out === true) return false;

  const startIso = detail.start?.utc;
  if (!startIso) return false;
  const startAt = new Date(startIso);
  if (Number.isNaN(startAt.getTime())) return false;
  if (startAt.getTime() < Date.now() - 60 * 60 * 1000) return false;
  const endAt = detail.end?.utc ? new Date(detail.end.utc) : null;

  const title = (detail.name?.text || result.name || '').slice(0, 180);
  const description = (detail.description?.text || result.summary || '').trim().slice(0, 700);
  // The short /e/<id> URL redirects to the full event page and fits the DB column.
  const url = `${EB_BASE}/e/${result.id}`;
  if (!title) return false;
  if (!isRelevant(result, description, india)) return false;

  const isVirtual = Boolean(detail.online_event || result.is_online_event);
  const address = detail.venue?.address;
  const country = isVirtual ? 'Worldwide' : countryName(address?.country);
  const city = (isVirtual ? 'Online' : address?.city || 'City to be announced').slice(0, 120);
  const venueName = (isVirtual ? 'Online' : detail.venue?.name || 'Venue to be announced').slice(0, 180);
  const tags = (result.tags || []).map((t) => t.display_name || '');
  const categoryName = categorize(title, tags, country, isVirtual);
  const slug = `${slugify(title)}-${result.id}`;
  const rawAffiliateUrl = affiliateUrlFor(url);
  const affiliateUrl = rawAffiliateUrl && rawAffiliateUrl.length <= 191 ? rawAffiliateUrl : null;

  const category = await db.eventCategory.upsert({
    where: { slug: slugify(categoryName) },
    create: { name: categoryName, slug: slugify(categoryName) },
    update: { name: categoryName },
  });

  let venue = await db.eventVenue.findFirst({
    where: { name: venueName, city, country },
    select: { id: true },
  });
  if (!venue) {
    venue = await db.eventVenue.create({
      data: {
        name: venueName,
        city,
        state: address?.region || null,
        country,
        lat: address?.latitude ? Number(address.latitude) : null,
        lng: address?.longitude ? Number(address.longitude) : null,
        timeZone: detail.start?.timezone || result.timezone || null,
      },
      select: { id: true },
    });
  }

  const organizerName = (detail.organizer?.name || '').slice(0, 180);
  let organizerId: string | null = null;
  if (organizerName) {
    const existing = await db.eventOrganizer.findFirst({
      where: { name: organizerName },
      select: { id: true },
    });
    organizerId =
      existing?.id ||
      (
        await db.eventOrganizer.create({
          data: { name: organizerName },
          select: { id: true },
        })
      ).id;
  }

  const shared = {
    title,
    categoryId: category.id,
    venueId: venue.id,
    organizerId,
    description: description || null,
    editorialSummary: description || null,
    imageUrl: null,
    startAt,
    endAt,
    timeZone: detail.start?.timezone || result.timezone || null,
    registrationUrl: url,
    externalInfoUrl: url,
    affiliateUrl,
    sourceName: 'Eventbrite',
    lastVerifiedAt: new Date(),
    status: 'scheduled',
    isVirtual,
  };

  await db.event.upsert({
    where: { canonicalId: `eventbrite:${result.id}` },
    create: { canonicalId: `eventbrite:${result.id}`, slug, ...shared },
    update: shared,
  });
  return true;
}

export interface RefreshResult {
  candidates: number;
  processed: number;
  saved: number;
  errors: number;
}

export async function refreshEventbriteEvents(): Promise<RefreshResult> {
  const session = await openSession();
  const candidates = new Map<string, { result: EbSearchResult; india: boolean }>();

  const searches: { q: string; india: boolean }[] = [
    ...WORLD_QUERIES.map((q) => ({ q, india: false })),
    ...INDIA_QUERIES.map((q) => ({ q, india: true })),
  ];
  for (const { q, india } of searches) {
    try {
      const results = await searchPaid(session, q, 1, india);
      for (const r of results) {
        if (!r.id || candidates.has(r.id)) continue;
        if (r.is_cancelled) continue;
        if (!isRelevant(r, '', india)) continue;
        candidates.set(r.id, { result: r, india });
      }
    } catch (error) {
      console.error(`[events] search failed for "${q}" (india=${india}):`, error);
    }
    await sleep(REQUEST_GAP_MS);
  }

  const list = [...candidates.values()].slice(0, MAX_DETAIL_FETCHES);
  let processed = 0;
  let saved = 0;
  let errors = 0;
  for (const { result: r, india } of list) {
    processed += 1;
    try {
      const ok = await upsertEvent(session, r, india);
      if (ok) saved += 1;
    } catch (error) {
      errors += 1;
      console.error(`[events] failed for event ${r.id}:`, error);
    }
    await sleep(REQUEST_GAP_MS);
  }

  // Close past events so they leave the upcoming list.
  await db.event
    .updateMany({
      where: { sourceName: 'Eventbrite', startAt: { lt: new Date() }, status: 'scheduled' },
      data: { status: 'completed' },
    })
    .catch((error) => console.error('[events] could not close past events:', error));

  // Record the refresh time for freshness checks and the affiliate partner.
  const source = await db.contentSource.findFirst({ where: { name: EVENT_SOURCE_NAME } });
  if (source) {
    await db.contentSource.update({
      where: { id: source.id },
      data: { lastFetchedAt: new Date(), pollIntervalMins: 60 },
    });
  } else {
    await db.contentSource.create({
      data: {
        name: EVENT_SOURCE_NAME,
        url: EB_BASE,
        kind: 'API',
        isEnabled: true,
        pollIntervalMins: 60,
        lastFetchedAt: new Date(),
      },
    });
  }

  const partner = await db.affiliatePartner.findFirst({ where: { name: 'Eventbrite' } });
  const hasTemplate = Boolean(
    process.env.EVENTBRITE_AFFILIATE_TEMPLATE || process.env.EVENTS_AFFILIATE_TEMPLATE,
  );
  if (partner) {
    await db.affiliatePartner.update({
      where: { id: partner.id },
      data: { isActive: hasTemplate, commissionModel: 'affiliate_link' },
    });
  } else if (hasTemplate) {
    await db.affiliatePartner.create({
      data: {
        name: 'Eventbrite',
        programName: 'Eventbrite affiliate',
        commissionModel: 'affiliate_link',
        isActive: true,
      },
    });
  }

  return { candidates: candidates.size, processed, saved, errors };
}
