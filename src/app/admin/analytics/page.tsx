import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { PageHead, Stat, Bars, Empty, Notice, dateRange, money, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Analytics — Admin' };

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('analytics.read', '/admin/analytics');
  const { from, to } = dateRange(params);
  const range = { gte: from, lte: to };
  const canExport = accessHas(access, 'analytics.export');

  const [
    newUsers, activeNewsletter, bookmarks, registeredEvents, storyViews, savedStories, newSubs,
    publishedInRange, articlesTotal, clicks, conversions, commissions, commissionSum,
    byCategory, byCountry, topSavedStories, topEvents, savedStoriesTags, eventStates,
  ] = await Promise.all([
    db.user.count({ where: { deletedAt: null, createdAt: range } }),
    db.newsletterSubscription.count({ where: { subscribed: true } }),
    db.eventBookmark.count({ where: { createdAt: range } }),
    db.userRegisteredEvent.count({ where: { registeredAt: range } }),
    db.userStoryView.count({ where: { viewedAt: range } }).catch(() => 0),
    db.userSavedStory.count({ where: { savedAt: range } }),
    db.newsletterSubscription.count({ where: { createdAt: range } }),
    db.article.count({ where: { status: 'PUBLISHED', publishedAt: range } }),
    db.article.count(),
    db.eventClick.count({ where: { clickedAt: range } }),
    db.affiliateConversion.count({ where: { occurredAt: range } }),
    db.commissionRecord.count({ where: { createdAt: range } }),
    db.commissionRecord.aggregate({ where: { createdAt: range, status: { in: ['approved', 'paid'] } }, _sum: { amount: true } }),
    db.article.groupBy({ by: ['categoryId'], _count: { _all: true } }),
    db.eventVenue.groupBy({ by: ['country'], _count: { _all: true }, orderBy: { _count: { country: 'desc' } }, take: 8 }),
    db.userSavedStory.groupBy({ by: ['storySlug'], _count: { _all: true }, orderBy: { _count: { storySlug: 'desc' } }, take: 8 }),
    db.eventClick.groupBy({ by: ['eventId'], _count: { _all: true }, where: { clickedAt: range }, orderBy: { _count: { eventId: 'desc' } }, take: 8 }),
    db.articleTag.groupBy({ by: ['topicId'], _count: { _all: true }, orderBy: { _count: { topicId: 'desc' } }, take: 8 }),
    db.event.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);

  const [categories, eventNames] = await Promise.all([
    db.category.findMany({ select: { id: true, name: true } }),
    db.event.findMany({ where: { id: { in: topEvents.map((row) => row.eventId) } }, select: { id: true, title: true, slug: true } }),
  ]);
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const eventTitle = new Map(eventNames.map((e) => [e.id, e]));
  const categoryBars = byCategory.map((row) => ({ label: (row.categoryId && categoryNames.get(row.categoryId)) || 'Uncategorised', value: row._count._all })).sort((a, b) => b.value - a.value).slice(0, 8);
  const countryBars = byCountry.map((row) => ({ label: row.country || 'Unknown', value: row._count._all }));
  const savedBars = topSavedStories.map((row) => ({ label: row.storySlug, value: row._count._all }));
  const clickBars = topEvents.map((row) => ({ label: eventTitle.get(row.eventId)?.title.slice(0, 28) || 'Event', value: row._count._all }));
  const statusBars = eventStates.map((row) => ({ label: row.status, value: row._count._all }));
  const q = `from=${from.toISOString().slice(0, 10)}&to=${to.toISOString().slice(0, 10)}`;
  const exp = (resource: string) => `/api/admin/export?resource=${resource}&${q}`;

  return (
    <>
      <PageHead
        title="Analytics and reports"
        intro="Audience, editorial, event and monetization measures from stored records. Guest and registered page views are not tracked yet; those boxes say so instead of guessing."
        crumbs={[{ label: 'Analytics' }]}
        actions={canExport ? (
          <>
            <Link className="admin-btn ghost small" href={exp('articles')}>Articles CSV</Link>
            <Link className="admin-btn ghost small" href={exp('events')}>Events CSV</Link>
            <Link className="admin-btn ghost small" href={exp('conversions')}>Conversions CSV</Link>
            <Link className="admin-btn ghost small" href={exp('commissions')}>Commissions CSV</Link>
          </>
        ) : undefined}
      />
      <Notice searchParams={params} />

      <form className="admin-inline" method="get" style={{ marginBottom: 16 }}>
        <label>From<input type="date" name="from" defaultValue={from.toISOString().slice(0, 10)} /></label>
        <label>To<input type="date" name="to" defaultValue={to.toISOString().slice(0, 10)} /></label>
        <button className="admin-btn small" type="submit">Apply range</button>
        <Link className="admin-btn ghost small" href="/admin/analytics">Last 30 days</Link>
      </form>
      <p className="admin-note" style={{ marginTop: -8, marginBottom: 14 }}>Range: {shortDate(from)} to {shortDate(to)}. Lifetime totals are marked as such.</p>

      <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>Audience</h2>
      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <Stat label="New registrations" value={newUsers} note="In selected range" />
        <Stat label="Newsletter subscribers" value={activeNewsletter} note={`${newSubs} new subscription records in range`} />
        <Stat label="Saved stories" value={savedStories} note="Account saves in range" />
        <Stat label="Story views" value={storyViews} note="Signed-in story views in range" />
        <Stat label="Guest vs registered page views" value="Not tracked" note="No page-view counter is collected yet" />
        <Stat label="Retention" value="Not tracked" note="Cohort retention needs page-view history" />
      </div>

      <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>Editorial</h2>
      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <Stat label="Published in range" value={publishedInRange} note={`${articlesTotal} articles in database`} />
        <Stat label="Saved stories in range" value={savedStories} />
        <Stat label="Tagged story links" value={savedStoriesTags.reduce((s, row) => s + row._count._all, 0)} note="Article-tag links (lifetime)" />
        <Stat label="Story page views" value="Not tracked" note="Public story pages do not report views to the database yet" />
      </div>

      <div className="admin-grid-2" style={{ marginBottom: 16 }}>
        <section className="admin-card"><h2>Content by category (lifetime)</h2><Bars items={categoryBars} empty="No articles yet." /></section>
        <section className="admin-card"><h2>Most saved story slugs (lifetime)</h2><Bars items={savedBars} empty="No saved stories yet." /></section>
      </div>

      <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>Events</h2>
      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <Stat label="Event views" value="Not tracked" note="Event page views are not collected yet" />
        <Stat label="Saved events" value={bookmarks} note="In range" />
        <Stat label="Self-recorded registrations" value={registeredEvents} note="In range; never claims official confirmation" />
        <Stat label="Registration-link clicks" value={clicks} note="Tracked outbound clicks in range" />
      </div>
      <div className="admin-grid-2" style={{ marginBottom: 16 }}>
        <section className="admin-card"><h2>Events by country</h2><Bars items={countryBars} empty="No venues yet." /></section>
        <section className="admin-card"><h2>Event status (lifetime)</h2><Bars items={statusBars} empty="No events yet." /></section>
      </div>
      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Most clicked events in range</h2>
        <Bars items={clickBars} empty="No registration-link clicks in this range." />
        {topEvents.length > 0 && (
          <ul style={{ fontSize: 12, marginTop: 10 }}>
            {topEvents.map((row) => {
              const ev = eventTitle.get(row.eventId);
              return ev ? <li key={row.eventId}><Link href={`/events/${ev.slug}`}>{ev.title}</Link> — {row._count._all} click(s)</li> : null;
            })}
          </ul>
        )}
      </section>

      <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>Monetization</h2>
      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <Stat label="Affiliate clicks" value={clicks} note="In range" />
        <Stat label="Conversions recorded" value={conversions} note="In range; partner-reported" />
        <Stat label="Commission records" value={commissions} note="Created in range" />
        <Stat label="Approved + paid commission value" value={money(Number(commissionSum._sum.amount || 0))} note="Created in range" />
      </div>
      <p className="admin-note">
        Analytics use aggregate, privacy-conscious counts. No private reading history or personal identifiers are shown here.
      </p>
    </>
  );
}
