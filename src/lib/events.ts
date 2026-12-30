// Global cultural events for Expressions of India.
// This is editorial sample data. Live ingestion (Phase E/F) will replace it.

export type EventStatus = 'scheduled' | 'cancelled' | 'postponed' | 'completed';

export interface WorldEvent {
  slug: string;
  title: string;
  category: string;
  summary: string;
  culturalSignificance?: string;
  artists?: string[];
  organizer?: string;
  venue: string;
  city: string;
  state?: string;
  country: string;
  lat?: number;
  lng?: number;
  timezone?: string;
  start: string;
  end?: string;
  registrationUrl?: string;
  affiliateUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  imageUrl?: string;
  status: EventStatus;
  isSponsored?: boolean;
  isVirtual?: boolean;
}

export const eventCategories: string[] = [
  'Indian Classical Music Concerts',
  'Folk Music Festivals',
  'Classical Dance Performances',
  'Dance Festivals',
  'Theatre and Performing Arts',
  'Art Exhibitions',
  'Museum Exhibitions',
  'Cultural Festivals',
  'Indian Heritage Festivals',
  'Temple and Heritage Events',
  'Literature Festivals',
  'Book Fairs',
  'Poetry Events',
  'Film Festivals',
  'Cultural Conferences',
  'Art Workshops',
  'Craft Exhibitions',
  'Textile and Handloom Exhibitions',
  'Heritage Walks',
  'Cultural Tourism Experiences',
  'Indigenous Cultural Events',
  'International Indian Diaspora Events',
  'Academic and Research Conferences',
];

export const worldEvents: WorldEvent[] = [
  {
    slug: 'carnatic-evening-london-2027',
    title: 'Carnatic Evening: Voices of the South',
    category: 'Indian Classical Music Concerts',
    summary:
      'Editorial summary by Expressions of India: An evening of Carnatic vocal and violin, presented by the South Asian Music Trust in London. The programme pairs a senior vocalist with a young accompanist, tracing the raga tradition from the concert stage to the diaspora living room.',
    culturalSignificance:
      'Carnatic music carries a living oral tradition. Concerts abroad keep the repertoire in circulation for students and listeners far from its home region.',
    artists: ['Vidushi Ananya Rao', 'Sri Karthik Iyer (violin)'],
    organizer: 'South Asian Music Trust',
    venue: 'Kings Place, Hall One',
    city: 'London',
    country: 'United Kingdom',
    lat: 51.5324,
    lng: -0.1244,
    timezone: 'Europe/London',
    start: '2027-03-14T19:00:00+00:00',
    end: '2027-03-14T21:30:00+00:00',
    sourceName: 'South Asian Music Trust',
    status: 'scheduled',
  },
  {
    slug: 'handloom-weavers-delhi-2027',
    title: 'Threads of India: Handloom Weavers Meet',
    category: 'Textile and Handloom Exhibitions',
    summary:
      'Editorial summary by Expressions of India: A three-day exhibition of handloom textiles from weaver collectives across Assam, Gujarat and Tamil Nadu, with live demonstrations and direct purchase from makers.',
    artists: [],
    organizer: 'Crafts Council of India',
    venue: 'India Habitat Centre',
    city: 'New Delhi',
    country: 'India',
    lat: 28.5896,
    lng: 77.2249,
    timezone: 'Asia/Kolkata',
    start: '2027-02-20T10:00:00+05:30',
    end: '2027-02-22T18:00:00+05:30',
    sourceName: 'Crafts Council of India',
    status: 'scheduled',
  },
  {
    slug: 'bharatanatyam-toronto-2027',
    title: 'Margam: A Bharatanatyam Recital',
    category: 'Classical Dance Performances',
    summary:
      'Editorial summary by Expressions of India: A solo Bharatanatyam margam by a Toronto-based dancer, with a live orchestra, exploring the temple repertoire and its modern reading.',
    artists: ['Priya Venkataraman'],
    organizer: 'Kalakshetra Alumni North America',
    venue: 'Agnes Macphail Community Centre',
    city: 'Toronto',
    state: 'Ontario',
    country: 'Canada',
    lat: 43.773,
    lng: -79.336,
    timezone: 'America/Toronto',
    start: '2027-04-05T18:30:00-04:00',
    sourceName: 'Kalakshetra Alumni North America',
    status: 'scheduled',
  },
  {
    slug: 'jaipur-lit-fest-2027',
    title: 'Jaipur Literature Festival',
    category: 'Literature Festivals',
    summary:
      'Editorial summary by Expressions of India: The annual gathering of writers, readers and publishers in Jaipur, with sessions across fiction, poetry, history and translation.',
    organizer: 'Teamwork Arts',
    venue: 'Diggi Palace',
    city: 'Jaipur',
    state: 'Rajasthan',
    country: 'India',
    lat: 26.9124,
    lng: 75.7873,
    timezone: 'Asia/Kolkata',
    start: '2027-01-29T10:00:00+05:30',
    end: '2027-02-02T18:00:00+05:30',
    sourceName: 'Teamwork Arts',
    status: 'scheduled',
  },
  {
    slug: 'odissi-singapore-2027',
    title: 'Odissi by the Bay',
    category: 'Classical Dance Performances',
    summary:
      'Editorial summary by Expressions of India: An Odissi evening in Singapore, featuring a visiting ensemble and a talk on the temple sculpture that shaped the form.',
    artists: ['Guru Madhumita Raut Ensemble'],
    organizer: 'Singapore Indian Fine Arts Society',
    venue: 'Esplanade Recital Studio',
    city: 'Singapore',
    country: 'Singapore',
    lat: 1.2897,
    lng: 103.8564,
    timezone: 'Asia/Singapore',
    start: '2027-05-16T19:30:00+08:00',
    sourceName: 'Singapore Indian Fine Arts Society',
    status: 'scheduled',
  },
  {
    slug: 'textile-heritage-walk-ahmedabad',
    title: 'Heritage Walk: Textile Lanes of Ahmedabad',
    category: 'Heritage Walks',
    summary:
      'Editorial summary by Expressions of India: A guided walk through the old city, visiting living textile workshops and the calico museum, with notes on trade routes and craft lineages.',
    organizer: 'Ahmedabad Heritage Centre',
    venue: 'Teen Darwaza',
    city: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    lat: 23.0225,
    lng: 72.5714,
    timezone: 'Asia/Kolkata',
    start: '2027-03-01T07:30:00+05:30',
    sourceName: 'Ahmedabad Heritage Centre',
    status: 'scheduled',
  },
  {
    slug: 'indian-art-museum-berlin-2027',
    title: 'Indian Art: From Miniature to Modern',
    category: 'Museum Exhibitions',
    summary:
      'Editorial summary by Expressions of India: A curated exhibition tracing Indian painting from Mughal miniatures to modern masters, with loans from three collections.',
    organizer: 'Museum of Asian Art, Berlin',
    venue: 'Museum of Asian Art',
    city: 'Berlin',
    country: 'Germany',
    lat: 52.4589,
    lng: 13.2911,
    timezone: 'Europe/Berlin',
    start: '2027-06-10T10:00:00+02:00',
    end: '2027-09-30T18:00:00+02:00',
    sourceName: 'Museum of Asian Art, Berlin',
    status: 'scheduled',
  },
  {
    slug: 'diaspora-festival-dubai-2027',
    title: 'Global Indian Cultural Festival',
    category: 'International Indian Diaspora Events',
    summary:
      'Editorial summary by Expressions of India: A weekend festival in Dubai bringing together music, dance, food and craft from Indian communities across the Gulf and South Asia.',
    organizer: 'EOI Cultural Trust (sample)',
    venue: 'Dubai World Trade Centre',
    city: 'Dubai',
    country: 'United Arab Emirates',
    lat: 25.2285,
    lng: 55.2867,
    timezone: 'Asia/Dubai',
    start: '2027-11-12T17:00:00+04:00',
    end: '2027-11-14T23:00:00+04:00',
    sourceName: 'EOI Cultural Trust',
    status: 'scheduled',
    isSponsored: true,
  },
  {
    slug: 'online-kathak-workshop-2027',
    title: 'Kathak Fundamentals: Online Workshop',
    category: 'Art Workshops',
    summary:
      'Editorial summary by Expressions of India: A four-session online Kathak workshop for beginners, covering footwork, hand gestures and rhythm, led by a Jaipur gharana teacher.',
    artists: ['Guru Shovana Narayan (guest)'],
    organizer: 'Kathak Kendra (sample)',
    venue: 'Online',
    city: 'Online',
    country: 'Worldwide',
    timezone: 'Asia/Kolkata',
    start: '2027-02-01T18:00:00+05:30',
    sourceName: 'Kathak Kendra',
    status: 'scheduled',
    isVirtual: true,
  },
];

export const sampleEventBySlug = (slug: string) =>
  worldEvents.find((e) => e.slug === slug);

// Live events are read from the database. A small shared registry lets the
// account store validate saved live event slugs without a schema or async change.
const liveSlugStore = globalThis as unknown as { __eoiLiveEventSlugs?: Set<string> };

export function registerLiveEventSlugs(slugs: string[]) {
  const set = liveSlugStore.__eoiLiveEventSlugs ?? (liveSlugStore.__eoiLiveEventSlugs = new Set<string>());
  for (const slug of slugs) if (slug) set.add(slug);
}

export const worldEventBySlug = (slug: string) => {
  const sample = sampleEventBySlug(slug);
  if (sample) return sample;
  if (liveSlugStore.__eoiLiveEventSlugs?.has(slug)) {
    return {
      slug,
      title: slug,
      category: '',
      summary: '',
      venue: '',
      city: '',
      country: '',
      start: new Date(0).toISOString(),
      status: 'scheduled' as const,
    } satisfies WorldEvent;
  }
  return undefined;
};
