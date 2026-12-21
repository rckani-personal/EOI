import { ArrowRight, CalendarDays } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { mailto, revenue, upcomingEvents } from '@/lib/revenue';

export const metadata = {
  title: 'Events — Expressions of India',
  description: 'Walks, workshops and talks from Expressions of India.',
};

export default function EventsPage() {
  return (
    <PageShell
      eyebrow="EVENTS AND WORKSHOPS"
      title="Meet the culture up close."
      intro="Guided walks, craft workshops and talks with the people behind our guides."
    >
      <section className="info-section">
        <h2>Upcoming events</h2>
        {upcomingEvents.length > 0 ? (
          <ul className="info-list">
            {upcomingEvents.map((event) => (
              <li key={event.title}>
                <strong>{event.title}</strong>
                <span>{event.date} · {event.place} · {event.format}</span>
                <p>{event.details}</p>
                {event.link && (
                  <a className="btn-outline" href={event.link} target="_blank" rel="noopener noreferrer">
                    Details <ArrowRight size={14} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="info-card">
            <CalendarDays size={20} />
            <h3>No events are scheduled right now.</h3>
            <p>
              We run small events through the year. Ticketed walks and workshops help pay for
              research and new guides. Want to hear about the next one?
            </p>
            <a
              className="btn-primary"
              href={mailto(
                revenue.contactEmail,
                'Tell me about EOI events',
                'Please let me know about the next Expressions of India walk, workshop or talk.',
              )}
            >
              Get event updates <ArrowRight size={14} />
            </a>
          </div>
        )}
      </section>

      <section className="info-section">
        <h2>Host an event with EOI</h2>
        <p>
          Schools, museums, cultural groups and brands can book an EOI talk or walk. We can plan a
          session around one guide, one craft or one region.
        </p>
        <a
          className="btn-outline"
          href={mailto(
            revenue.sponsorEmail,
            'Host an EOI event',
            'Hello, I would like to plan an event with Expressions of India.',
          )}
        >
          Plan an event <ArrowRight size={14} />
        </a>
      </section>
    </PageShell>
  );
}
