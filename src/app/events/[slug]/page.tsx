import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import EventActions from '@/components/EventActions';
import AccountNotice from '@/components/AccountNotice';
import { getEventBySlug } from '@/lib/events-server';

export const dynamic = 'force-dynamic';

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { slug } = await params;
  const notice = await searchParams;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const registerUrl = event.affiliateUrl || event.registrationUrl;

  return (
    <PageShell
      eyebrow={event.category.toUpperCase()}
      title={event.title}
      intro={event.summary}
    >
      <AccountNotice status={notice.status} error={notice.error} />

      <section className="info-section">
        <h2>Save or follow this event</h2>
        <p>Sign in to save this event, mark interest or record your registration. Registration itself happens on the official event website.</p>
        <EventActions slug={event.slug} />
      </section>

      <section className="info-section">
        <h2>Event details</h2>
        <ul className="info-list">
          <li>
            <strong>Category</strong>
            <span>{event.category}</span>
          </li>
          <li>
            <strong>Venue</strong>
            <span>
              {event.venue} · {event.city}
              {event.state ? `, ${event.state}` : ''} · {event.country}
            </span>
          </li>
          <li>
            <strong>Start</strong>
            <span>{new Date(event.start).toLocaleString()}</span>
          </li>
          {event.end && (
            <li>
              <strong>End</strong>
              <span>{new Date(event.end).toLocaleString()}</span>
            </li>
          )}
          {event.timezone && (
            <li>
              <strong>Time zone</strong>
              <span>{event.timezone}</span>
            </li>
          )}
          {event.organizer && (
            <li>
              <strong>Organizer</strong>
              <span>{event.organizer}</span>
            </li>
          )}
          {event.artists && event.artists.length > 0 && (
            <li>
              <strong>Artists / performers</strong>
              <span>{event.artists.join(', ')}</span>
            </li>
          )}
          <li>
            <strong>Status</strong>
            <span>{event.status}</span>
          </li>
          {event.isVirtual && (
            <li>
              <strong>Format</strong>
              <span>Online / virtual event</span>
            </li>
          )}
        </ul>
      </section>

      {event.culturalSignificance && (
        <section className="info-section">
          <h2>Cultural significance</h2>
          <p>{event.culturalSignificance}</p>
        </section>
      )}

      <section className="info-section">
        <h2>Editorial summary by Expressions of India</h2>
        <p>{event.summary}</p>
        <p className="info-note">
          Facts are based on the source listing. Missing details are not invented.
          {event.sourceName ? ` Source: ${event.sourceName}.` : ' Editorial sample listing.'}
        </p>
      </section>

      <section className="info-section">
        <h2>Registration</h2>
        <p>
          Expressions of India is a discovery platform. Ticketing and registration happen on the
          official event website.
        </p>
        <div className="info-actions">
          {registerUrl && (
            <a
              className="btn-primary"
              href={registerUrl}
              target="_blank"
              rel={`noopener noreferrer${event.affiliateUrl ? ' sponsored' : ''}`}
            >
              Register for event <ExternalLink size={14} />
            </a>
          )}
          {event.sourceUrl && (
            <a
              className="btn-outline"
              href={event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View original source
            </a>
          )}
          <Link className="btn-outline" href="/events">
            <ArrowLeft size={14} /> Back to events
          </Link>
        </div>
        {(event.isSponsored || event.affiliateUrl) && (
          <p className="info-note">
            {event.isSponsored ? 'Sponsored listing. ' : 'Paid registration. '}
            Expressions of India may earn a commission when you register through certain partner
            links, at no additional cost to you.
          </p>
        )}
      </section>

      <section className="info-section">
        <h2>Related cultural guides</h2>
        <p>Explore guides on Indian art, craft and heritage that connect to this event.</p>
        <Link className="btn-outline" href="/">
          Browse the library
        </Link>
      </section>
    </PageShell>
  );
}
