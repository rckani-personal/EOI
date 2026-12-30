import PageShell from '@/components/PageShell';
import EventsExplorer from '@/components/EventsExplorer';
import { eventCategories } from '@/lib/events';
import { getUpcomingEvents } from '@/lib/events-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Events Around the World — Expressions of India',
  description:
    'Discover Indian and global cultural events: music, dance, exhibitions, festivals, heritage walks and more.',
};

export default async function EventsPage() {
  const events = await getUpcomingEvents();
  return (
    <PageShell
      eyebrow="EVENTS AROUND THE WORLD"
      title="Find culture happening near you and across the world."
      intro="A global discovery platform for Indian and cultural events. Editorial summaries by Expressions of India. Registration happens on the official event website."
    >
      <section className="info-section">
        <h2>Discover events</h2>
        <p>
          Browse by category, country or format. Use the map below to explore event pins in other
          cities. Events refresh hourly from verified sources.
        </p>
        <div
          className="ad-slot ad-slot-house"
          aria-label="Event map placeholder"
          style={{ minHeight: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <span>
            Interactive event map (location pins) — available once geolocation and map tiles are
            configured.
          </span>
        </div>
      </section>

      <section className="info-section">
        <h2>Events near you</h2>
        <p>
          Allow location access to see events nearby. You can also pick a city or country manually.
          Anonymous visitors can browse worldwide.
        </p>
      </section>

      <section className="info-section">
        <h2>All events</h2>
        <p>
          Paid events open the official ticket page. Expressions of India may earn a commission from
          partner links, at no extra cost to you.
        </p>
        <EventsExplorer events={events} />
      </section>

      <section className="info-section">
        <h2>Categories</h2>
        <div className="info-grid">
          {eventCategories.slice(0, 12).map((c) => (
            <div className="info-card" key={c}>
              <h3>{c}</h3>
            </div>
          ))}
        </div>
      </section>

      <section className="info-section">
        <h2>For event organizers</h2>
        <p>
          List your cultural event with Expressions of India. Sponsored placements are clearly
          labeled and never affect organic recommendations.
        </p>
      </section>
    </PageShell>
  );
}
