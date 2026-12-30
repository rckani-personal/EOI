import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import AccountNotice from '@/components/AccountNotice';
import { pageUser } from '@/lib/session';
import { profileCompletion } from '@/lib/account-store';
import { libraryBySlug } from '@/lib/library';
import { getEventsBySlugs } from '@/lib/events-server';
import type { WorldEvent } from '@/lib/events';
import { NEWSLETTERS } from '@/lib/account-options';
import { recommendStories } from '@/lib/recommend';

export default async function AccountOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account');
  const completion = profileCompletion(rec);
  const name = rec.profile.displayName || rec.profile.firstName || rec.name || 'reader';

  const savedRecent = rec.savedStories.slice(0, 4).map((s) => ({ ...s, story: libraryBySlug[s.slug] })).filter((s) => s.story);
  const historyRecent = rec.readingHistory.slice(0, 4).map((h) => ({ ...h, story: libraryBySlug[h.slug] })).filter((h) => h.story);
  const eventMap = await getEventsBySlugs([...rec.savedEvents, ...rec.interestedEvents]);
  const savedEvents = rec.savedEvents.map((slug) => eventMap.get(slug)).filter(Boolean) as WorldEvent[];
  const interestedEvents = rec.interestedEvents.map((slug) => eventMap.get(slug)).filter(Boolean) as WorldEvent[];
  const now = Date.now();
  const upcoming = [...savedEvents, ...interestedEvents]
    .filter((e, i, all) => all.findIndex((x) => x.slug === e.slug) === i && new Date(e.start).getTime() >= now)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    .slice(0, 4);
  const followedCats = rec.follows.filter((f) => f.kind === 'category' || f.kind === 'region' || f.kind === 'topic');
  const subscribed = rec.newsletter.subscribed
    ? rec.newsletter.newsletters.map((id) => NEWSLETTERS.find((n) => n.id === id)?.name).filter(Boolean)
    : [];
  const recommended = recommendStories(rec, 4);

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY ACCOUNT</div>
        <h1>Welcome, {name}.</h1>
        <p>Your personal cultural library. Pick up where you left off, or add something new.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <div className="dash-two">
        <div className="account-card">
          <h2>Profile completion</h2>
          <div className="progress" aria-label={`Profile ${completion}% complete`}>
            <span style={{ width: `${completion}%` }} />
          </div>
          <p className="card-note">{completion}% complete. Add interests, a photo and a short bio to improve your recommendations.</p>
          <Link className="btn-small primary" href="/account/profile">
            Edit profile <ArrowRight size={13} />
          </Link>
        </div>
        <div className="account-grid">
          <div className="dash-card"><small>Saved stories</small><strong>{rec.savedStories.length}</strong><span>Across {rec.collections.length} collection(s)</span></div>
          <div className="dash-card"><small>Magazines</small><strong>{rec.magazines.length}</strong><span>{rec.magazines.filter((m) => m.visibility !== 'PRIVATE').length} shared</span></div>
          <div className="dash-card"><small>Following</small><strong>{rec.follows.length}</strong><span>Topics, regions and people</span></div>
          <div className="dash-card"><small>Events saved</small><strong>{savedEvents.length + interestedEvents.length}</strong><span>{upcoming.length} upcoming</span></div>
        </div>
      </div>

      <h2 className="account-section-title">Recommended for you</h2>
      {recommended.length ? (
        <div className="info-grid">
          {recommended.map(({ story, reason }) => (
            <article className="info-card" key={story.slug}>
              <small>{story.category} · {story.region}</small>
              <h3><Link href={`/stories/${story.slug}`}>{story.title}</Link></h3>
              <p>{story.excerpt}</p>
              <span className="muted"><Sparkles size={11} /> {reason}</span>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-note">No recommendations yet. Save stories and choose interests to tune this list.</p>
      )}

      <div className="dash-two" style={{ marginTop: 28 }}>
        <div className="account-card">
          <h2>Recently read</h2>
          {historyRecent.length ? (
            <ul className="list-plain">
              {historyRecent.map((h) => (
                <li key={h.slug}>
                  <Link href={`/stories/${h.slug}`}>{h.story!.title}</Link>
                  <span className="list-meta">{h.story!.category} · {new Date(h.viewedAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">Nothing yet. Open any guide and it will appear here when reading history is on.</p>
          )}
          <Link className="btn-small" href="/account/my-expressions" style={{ marginTop: 12 }}>My Expressions</Link>
        </div>

        <div className="account-card">
          <h2>Recently saved</h2>
          {savedRecent.length ? (
            <ul className="list-plain">
              {savedRecent.map((s) => (
                <li key={s.slug}>
                  <Link href={`/stories/${s.slug}`}>{s.story!.title}</Link>
                  <span className="list-meta">{s.story!.category} · saved {new Date(s.savedAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">No saved stories yet. Use the bookmark button on any story card or guide.</p>
          )}
          <Link className="btn-small" href="/account/saved-stories" style={{ marginTop: 12 }}>My Saved Stories</Link>
        </div>
      </div>

      <div className="dash-two" style={{ marginTop: 18 }}>
        <div className="account-card">
          <h2>Followed categories and regions</h2>
          {followedCats.length ? (
            <div className="tag-row">
              {followedCats.map((f) => (
                <span className="tag on" key={`${f.kind}:${f.slug}`}>{f.label}</span>
              ))}
            </div>
          ) : (
            <p className="empty-note">You are not following anything yet. Follow categories and regions in My Expressions.</p>
          )}
          <Link className="btn-small" href="/account/my-expressions" style={{ marginTop: 12 }}>Manage follows</Link>
        </div>

        <div className="account-card">
          <h2>Upcoming saved events</h2>
          {upcoming.length ? (
            <ul className="list-plain">
              {upcoming.map((e) => (
                <li key={e.slug}>
                  <Link href={`/events/${e.slug}`}>{e.title}</Link>
                  <span className="list-meta">{e.city}, {e.country} · {new Date(e.start).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">No upcoming saved events. Browse Events Around the World to find something near you.</p>
          )}
          <Link className="btn-small" href="/account/events" style={{ marginTop: 12 }}>My Events</Link>
        </div>
      </div>

      <div className="account-card" style={{ marginTop: 18 }}>
        <h2>Newsletter subscriptions</h2>
        {subscribed.length ? (
          <div className="tag-row">
            {subscribed.map((n) => <span className="tag" key={n}>{n}</span>)}
          </div>
        ) : (
          <p className="empty-note">You are not subscribed to any newsletter. You can choose topics, regions and frequency in My Newsletter.</p>
        )}
        <Link className="btn-small" href="/account/newsletter" style={{ marginTop: 12 }}>My Newsletter</Link>
      </div>
    </>
  );
}
