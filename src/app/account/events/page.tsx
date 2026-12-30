import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import { pageUser } from '@/lib/session';
import { type WorldEvent } from '@/lib/events';
import { getEventsBySlugs, getUpcomingEvents } from '@/lib/events-server';
import { COUNTRIES } from '@/lib/account-options';
import {
  registerEventAction,
  removeEventLinkAction,
  savePreferredLocationsAction,
  toggleInterestedEventAction,
  toggleOrganizerAction,
  toggleSavedEventAction,
  toggleVenueAction,
} from '@/app/account/actions';

export const metadata = { title: 'My Events — Expressions of India' };

export default async function AccountEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/events');
  const now = Date.now();
  const eventMap = await getEventsBySlugs([
    ...rec.savedEvents,
    ...rec.interestedEvents,
    ...rec.registeredEvents.map((r) => r.slug),
  ]);
  const worldEvents = await getUpcomingEvents();
  const saved = rec.savedEvents.map((s) => eventMap.get(s)).filter(Boolean) as WorldEvent[];
  const interested = rec.interestedEvents.map((s) => eventMap.get(s)).filter(Boolean) as WorldEvent[];
  const registered = rec.registeredEvents.map((r) => ({ ...r, event: eventMap.get(r.slug) }));
  const liked = [...saved, ...interested, ...registered.map((r) => r.event).filter(Boolean) as WorldEvent[]].filter(
    (e, i, all) => all.findIndex((x) => x.slug === e.slug) === i,
  );
  const past = liked.filter((e) => new Date(e.start).getTime() < now);
  const organizers = [...new Set(worldEvents.map((e) => e.organizer).filter(Boolean) as string[])];
  const venues = [...new Set(worldEvents.map((e) => `${e.venue} · ${e.city}, ${e.country}`))];
  const savedSet = new Set(rec.savedEvents);
  const interestedSet = new Set(rec.interestedEvents);
  const registeredSet = new Set(rec.registeredEvents.map((r) => r.slug));
  const citySet = new Set(rec.preferredLocations.map((l) => l.city.toLowerCase()));
  const countrySet = new Set(rec.preferredLocations.map((l) => l.country.toLowerCase()));
  const matchingEvents = worldEvents
    .filter((e) => new Date(e.start).getTime() >= now)
    .filter((e) => rec.preferredLocations.length === 0 || citySet.has(e.city.toLowerCase()) || countrySet.has(e.country.toLowerCase()))
    .slice(0, 6);

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY EVENTS</div>
        <h1>Culture near you and across the world.</h1>
        <p>Save events, mark interest and follow organizers and venues. Registration always happens on the official event website.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Saved events ({saved.length})</h2>
        {saved.length ? (
          saved.map((e) => (
            <div className="story-row" key={e.slug}>
              <div className="story-row-main">
                <Link href={`/events/${e.slug}`}>{e.title}</Link>
                <span className="list-meta">{e.category} · {e.venue}, {e.city}, {e.country} · {new Date(e.start).toLocaleString()}</span>
              </div>
              <div className="story-row-actions">
                <form action={toggleInterestedEventAction}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="slug" value={e.slug} />
                  <button className="btn-small" type="submit">{interestedSet.has(e.slug) ? 'Interested ✓' : 'Mark interested'}</button>
                </form>
                <form action={toggleSavedEventAction}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="slug" value={e.slug} />
                  <button className="btn-small" type="submit">Remove</button>
                </form>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-note">No saved events yet. Browse Events Around the World to discover events.</p>
        )}
        <Link className="btn-small" href="/events" style={{ marginTop: 12 }}>Discover events</Link>
      </section>

      <section className="account-card">
        <h2>Interested events ({interested.length})</h2>
        {interested.length ? (
          interested.map((e) => (
            <div className="story-row" key={e.slug}>
              <div className="story-row-main">
                <Link href={`/events/${e.slug}`}>{e.title}</Link>
                <span className="list-meta">{e.city}, {e.country} · {new Date(e.start).toLocaleDateString()}</span>
              </div>
              <div className="story-row-actions">
                <form action={toggleInterestedEventAction}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="slug" value={e.slug} />
                  <button className="btn-small" type="submit">Not interested</button>
                </form>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-note">No interested events yet. Mark interest on a saved event or an event page.</p>
        )}
      </section>

      <section className="account-card">
        <h2>Registered events</h2>
        <p className="card-note">
          Expressions of India does not verify registrations with other websites. Add a note here to track your own registration.
        </p>
        {registered.map((r) => (
          <div className="story-row" key={r.slug}>
            <div className="story-row-main">
              {r.event ? <Link href={`/events/${r.slug}`}>{r.event.title}</Link> : <span>{r.slug}</span>}
              <span className="list-meta">Recorded by you on {new Date(r.registeredAt).toLocaleDateString()}{r.note ? ` · ${r.note}` : ''}</span>
            </div>
            <form action={removeEventLinkAction}>
              <input type="hidden" name="slug" value={r.slug} />
              <button className="btn-small" type="submit">Remove</button>
            </form>
          </div>
        ))}
        <form action={registerEventAction} className="inline-form" style={{ marginTop: 12 }}>
          <label>
            Event
            <select name="slug" required defaultValue="">
              <option value="" disabled>Choose an event…</option>
              {worldEvents.map((e) => <option key={e.slug} value={e.slug}>{e.title}</option>)}
            </select>
          </label>
          <label>Note (optional)<input name="note" maxLength={200} placeholder="e.g. Confirmation email received" /></label>
          <button className="btn-small primary" type="submit">Record registration</button>
        </form>
      </section>

      {past.length > 0 && (
        <section className="account-card">
          <h2>Past events</h2>
          {past.map((e) => (
            <div className="story-row" key={e.slug}>
              <div className="story-row-main">
                <Link href={`/events/${e.slug}`}>{e.title}</Link>
                <span className="list-meta">{e.city}, {e.country} · {new Date(e.start).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="dash-two">
        <section className="account-card">
          <h2>Preferred event locations</h2>
          <p className="card-note">Add every city or country you want to discover events in, such as Toronto, Bengaluru, London and New York.</p>
          <form action={savePreferredLocationsAction} className="account-form">
            {[0, 1, 2, 3].map((i) => {
              const loc = rec.preferredLocations[i];
              return (
                <div className="form-grid" key={i}>
                  <label>City<input name="locationCity" defaultValue={loc?.city || ''} maxLength={80} placeholder="City" /></label>
                  <label>
                    Country
                    <select name="locationCountry" defaultValue={loc?.country || ''}>
                      <option value="">Any country</option>
                      {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                </div>
              );
            })}
            <div className="form-actions">
              <button className="btn-small primary" type="submit">Save locations</button>
              <span className="muted">Clear a row and save to remove it.</span>
            </div>
          </form>
        </section>

        <section className="account-card">
          <h2>Followed organizers</h2>
          {rec.followedOrganizers.length ? (
            <div className="tag-row" style={{ marginBottom: 12 }}>
              {rec.followedOrganizers.map((name) => (
                <form action={toggleOrganizerAction} key={name}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="name" value={name} />
                  <span className="tag on">{name}<button type="submit" aria-label={`Unfollow ${name}`}>×</button></span>
                </form>
              ))}
            </div>
          ) : (
            <p className="empty-note" style={{ marginBottom: 12 }}>No organizers followed yet.</p>
          )}
          <form action={toggleOrganizerAction} className="inline-form">
            <input type="hidden" name="returnTo" value="/account/events" />
            <label>
              Follow an organizer
              <select name="name" required defaultValue="">
                <option value="" disabled>Choose…</option>
                {organizers.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </label>
            <button className="btn-small" type="submit">Follow</button>
          </form>

          <h2 style={{ marginTop: 22 }}>Followed venues</h2>
          {rec.followedVenues.length ? (
            <div className="tag-row" style={{ marginBottom: 12 }}>
              {rec.followedVenues.map((name) => (
                <form action={toggleVenueAction} key={name}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="name" value={name} />
                  <span className="tag on">{name}<button type="submit" aria-label={`Unfollow ${name}`}>×</button></span>
                </form>
              ))}
            </div>
          ) : (
            <p className="empty-note" style={{ marginBottom: 12 }}>No venues followed yet.</p>
          )}
          <form action={toggleVenueAction} className="inline-form">
            <input type="hidden" name="returnTo" value="/account/events" />
            <label>
              Follow a venue
              <select name="name" required defaultValue="">
                <option value="" disabled>Choose…</option>
                {venues.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <button className="btn-small" type="submit">Follow</button>
          </form>
          <p className="muted" style={{ marginTop: 10 }}>Event reminders are sent only when you enable them in Notifications.</p>
        </section>
      </div>

      <h2 className="account-section-title">Upcoming events for you</h2>
      {matchingEvents.length ? (
        <div className="info-grid">
          {matchingEvents.map((e) => (
            <article className="info-card" key={e.slug}>
              <small>{e.category.toUpperCase()}</small>
              <h3><Link href={`/events/${e.slug}`}>{e.title}</Link></h3>
              <span className="card-price">{new Date(e.start).toLocaleString()}</span>
              <p>{e.venue} · {e.city}, {e.country}</p>
              <div className="info-actions">
                <form action={toggleSavedEventAction}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="slug" value={e.slug} />
                  <button className="btn-small" type="submit">{savedSet.has(e.slug) ? 'Saved ✓' : 'Save event'}</button>
                </form>
                <form action={toggleInterestedEventAction}>
                  <input type="hidden" name="returnTo" value="/account/events" />
                  <input type="hidden" name="slug" value={e.slug} />
                  <button className="btn-small" type="submit">{interestedSet.has(e.slug) ? 'Interested ✓' : 'Interested'}</button>
                </form>
                {registeredSet.has(e.slug) && <span className="muted">Registration recorded by you</span>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-note">No upcoming events match your preferred locations yet.</p>
      )}
    </>
  );
}
