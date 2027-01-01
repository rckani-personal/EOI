import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, recordAudit, requireAdminPage } from '@/lib/admin/server';
import { PageHead, Stat, Badge, Empty, Bars, money, dateTime, shortDate, Notice } from '@/components/admin-ui';

export const metadata = { title: 'Dashboard — Admin' };

function startOfDay(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; category?: string; hide?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('dashboard.view');
  const hidden = new Set((params.hide || '').split(',').filter(Boolean));
  const now = new Date();
  const to = params.to && !Number.isNaN(new Date(params.to).getTime()) ? new Date(`${params.to}T23:59:59.999Z`) : now;
  const from = params.from && !Number.isNaN(new Date(params.from).getTime()) ? new Date(`${params.from}T00:00:00.000Z`) : new Date(to.getTime() - 29 * 86400000);
  const categoryId = params.category || undefined;
  const articleWhere = { ...(categoryId ? { categoryId } : {}), ...(params.from || params.to ? { createdAt: { gte: from, lte: to } } : {}) };

  // Log the first admin sign-in seen for this account in this hour, once.
  const recentLogin = await db.adminAuditLog.findFirst({
    where: { actorId: access.userId, action: 'admin.login', createdAt: { gte: new Date(now.getTime() - 60 * 60 * 1000) } },
    select: { id: true },
  }).catch(() => null);
  if (!recentLogin) {
    await recordAudit({ actorId: access.userId, action: 'admin.login', entityType: 'AdminSession', entityId: access.userId });
  }

  const [
    totalUsers, newUsers, activeUsers, subscribed, totalArticles, publishedArticles, pendingArticles, reviewArticles,
    upcomingEvents, pendingEvents, cancelledEvents, featuredEvents, contentSources, disabledSources, eventSources,
    lastContentSync, lastContentJob, lastEventSync, lastEventJob, failedContentJobs, failedEventJobs,
    integrations, aiRequests, aiFailed, clicks, pendingCommissions, approvedCommissions, paidCommissions, rejectedCommissions,
    categoryRows, countryRows, articleCategoryRows, usersByCountry, recentAudit, publisherCounts,
  ] = await Promise.all([
    db.user.count({ where: { deletedAt: null } }),
    db.user.count({ where: { deletedAt: null, createdAt: { gte: from, lte: to } } }),
    db.user.count({ where: { deletedAt: null, status: 'active' } }),
    db.newsletterSubscription.count({ where: { subscribed: true } }),
    db.article.count(),
    db.article.count({ where: { status: 'PUBLISHED' } }),
    db.article.count({ where: { status: 'PENDING' } }),
    db.article.count({ where: { status: 'REVIEW' } }),
    db.event.count({ where: { startAt: { gte: now }, status: { in: ['scheduled', 'postponed'] } } }),
    db.event.count({ where: { approvalStatus: 'pending' } }),
    db.event.count({ where: { status: 'cancelled' } }),
    db.event.count({ where: { isFeatured: true } }),
    db.contentSource.count(),
    db.contentSource.count({ where: { isEnabled: false } }),
    db.eventSource.count(),
    db.contentSource.aggregate({ _max: { lastFetchedAt: true } }),
    db.ingestionJob.findFirst({ orderBy: { createdAt: 'desc' } }),
    db.eventSource.aggregate({ _max: { lastSyncAt: true } }),
    db.eventIngestionJob.findFirst({ orderBy: { createdAt: 'desc' } }),
    db.ingestionJob.count({ where: { status: 'failed' } }),
    db.eventIngestionJob.count({ where: { status: 'failed' } }),
    db.integrationConfiguration.findMany({ orderBy: { category: 'asc' } }),
    db.aiRequestLog.count({ where: { createdAt: { gte: from, lte: to } } }),
    db.aiRequestLog.count({ where: { createdAt: { gte: from, lte: to }, status: 'failed' } }),
    db.eventClick.count({ where: { clickedAt: { gte: from, lte: to } } }),
    db.commissionRecord.aggregate({ where: { status: 'pending' }, _sum: { amount: true }, _count: true }),
    db.commissionRecord.aggregate({ where: { status: 'approved' }, _sum: { amount: true }, _count: true }),
    db.commissionRecord.aggregate({ where: { status: 'paid' }, _sum: { amount: true }, _count: true }),
    db.commissionRecord.count({ where: { status: 'rejected' } }),
    db.article.groupBy({ by: ['categoryId'], _count: { _all: true }, where: articleWhere }),
    db.eventVenue.groupBy({ by: ['country'], _count: { _all: true }, orderBy: { _count: { country: 'desc' } }, take: 8 }),
    db.category.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.userProfile.groupBy({ by: ['country'], _count: { _all: true }, orderBy: { _count: { country: 'desc' } }, take: 8 }),
    db.adminAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { actor: { select: { email: true } } } }),
    db.article.groupBy({ by: ['publisherId'], _count: { _all: true } }),
  ]);

  const categoryNames = new Map(articleCategoryRows.map((row) => [row.id, row.name]));
  const contentByCategory = categoryRows
    .map((row) => ({ label: (row.categoryId && categoryNames.get(row.categoryId)) || 'Uncategorised', value: row._count._all }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  const eventsByCountry = countryRows.map((row) => ({ label: row.country || 'Unknown', value: row._count._all }));
  const usersByCountryData = usersByCountry.filter((row) => row.country).map((row) => ({ label: row.country as string, value: row._count._all }));

  const integrationOk = integrations.filter((item) => item.status === 'configured').length;
  const integrationMissing = integrations.filter((item) => item.status !== 'configured');
  const pageViews = null; // Page-view tracking is not stored as a platform metric yet.

  const exportQuery = new URLSearchParams();
  if (params.from) exportQuery.set('from', params.from);
  if (params.to) exportQuery.set('to', params.to);
  if (params.category) exportQuery.set('category', params.category);
  const exportHref = (resource: string) => `/api/admin/export?resource=${resource}&${exportQuery.toString()}`;

  const hideLink = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id); else next.add(id);
    const q = new URLSearchParams();
    if (params.from) q.set('from', params.from);
    if (params.to) q.set('to', params.to);
    if (params.category) q.set('category', params.category);
    if (next.size) q.set('hide', [...next].join(','));
    return `/admin/dashboard?${q.toString()}`;
  };
  const visible = (id: string) => !hidden.has(id);

  return (
    <>
      <PageHead
        title="Operations dashboard"
        intro="Live business, editorial, events, monetization and system health figures from the application database."
        actions={
          <>
            <Link className="admin-btn ghost small" href={exportHref('dashboard')}>Export dashboard CSV</Link>
            <Link className="admin-btn ghost small" href="/admin/analytics">Full analytics</Link>
          </>
        }
      />
      <Notice searchParams={params} />

      <form className="admin-inline" method="get" style={{ marginBottom: 16 }}>
        <label>From<input type="date" name="from" defaultValue={params.from || ''} /></label>
        <label>To<input type="date" name="to" defaultValue={params.to || ''} /></label>
        <label>Category
          <select name="category" defaultValue={params.category || ''}>
            <option value="">All categories</option>
            {articleCategoryRows.length === 0 && <option value="">No categories</option>}
            {articleCategoryRows.length > 0 && articleCategoryRows.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </label>
        {params.hide && <input type="hidden" name="hide" value={params.hide} />}
        <button className="admin-btn small" type="submit">Apply filters</button>
        <Link className="admin-btn ghost small" href="/admin/dashboard">Reset</Link>
      </form>
      <p className="admin-note" style={{ marginTop: -6, marginBottom: 14 }}>
        Range: {shortDate(from)} to {shortDate(to)}. Category filter applies to content figures.
      </p>

      {visible('business') && (
        <>
          <div className="admin-actions" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <h2 style={{ fontSize: 15, margin: 0 }}>Business overview</h2>
            <Link className="admin-note" href={hideLink('business')}>Hide this section</Link>
          </div>
          <div className="admin-grid" style={{ marginBottom: 16 }}>
            <Stat label="Total users" value={totalUsers} note={`${activeUsers} active, ${newUsers} joined in range`} />
            <Stat label="Newsletter subscribers" value={subscribed} note="Subscribed records" />
            <Stat label="Published stories" value={publishedArticles} note={`${totalArticles} total articles in database`} />
            <Stat label="Upcoming events" value={upcomingEvents} note={`${featuredEvents} featured`} />
            <Stat label="Affiliate clicks" value={clicks} note="Recorded event link clicks in range" />
            <Stat label="Confirmed conversions" value={paidCommissions._count + approvedCommissions._count} note="Approved or paid commissions" />
            <Stat label="Revenue (paid commissions)" value={money(Number(paidCommissions._sum.amount || 0))} note={`Approved: ${money(Number(approvedCommissions._sum.amount || 0))} · Pending: ${money(Number(pendingCommissions._sum.amount || 0))}`} />
            <Stat label="Guest vs registered page views" value="Not tracked" note="Page-view analytics are not recorded yet" />
          </div>
          <p className="admin-note" style={{ marginBottom: 16 }}>
            Page-view and guest visitor metrics are identified as unavailable. No fabricated numbers are shown.
            {pageViews === null ? '' : ''}
          </p>
        </>
      )}

      <div className="admin-grid-2" style={{ marginBottom: 16 }}>
        {visible('editorial') && (
          <section className="admin-card">
            <div className="admin-actions" style={{ justifyContent: 'space-between' }}>
              <h2>Editorial overview</h2>
              <Link className="admin-note" href={hideLink('editorial')}>Hide</Link>
            </div>
            <div className="admin-grid" style={{ marginBottom: 12 }}>
              <Stat label="Pending" value={pendingArticles} />
              <Stat label="In review" value={reviewArticles} />
              <Stat label="Published" value={publishedArticles} />
              <Stat label="Sources" value={`${contentSources - disabledSources}/${contentSources}`} note="Enabled sources / total" />
            </div>
            <h3>Content by category</h3>
            <Bars items={contentByCategory} empty="No articles match this filter yet." />
            <p className="admin-note" style={{ marginTop: 8 }}>
              Publishers in database: {publisherCounts.length}. Managed stories and guides are served from the editorial library.
            </p>
            <div className="admin-actions" style={{ marginTop: 10 }}>
              <Link className="admin-btn ghost small" href={exportHref('articles')}>Export articles CSV</Link>
              <Link className="admin-btn small" href="/admin/editorial">Open editorial</Link>
            </div>
          </section>
        )}

        {visible('events') && (
          <section className="admin-card">
            <div className="admin-actions" style={{ justifyContent: 'space-between' }}>
              <h2>Events overview</h2>
              <Link className="admin-note" href={hideLink('events')}>Hide</Link>
            </div>
            <div className="admin-grid" style={{ marginBottom: 12 }}>
              <Stat label="Upcoming" value={upcomingEvents} />
              <Stat label="Pending approval" value={pendingEvents} />
              <Stat label="Cancelled" value={cancelledEvents} />
              <Stat label="Failed event jobs" value={failedEventJobs} />
            </div>
            <h3>Events by country</h3>
            <Bars items={eventsByCountry} empty="No venue data yet." />
            <div className="admin-actions" style={{ marginTop: 10 }}>
              <Link className="admin-btn ghost small" href={exportHref('events')}>Export events CSV</Link>
              <Link className="admin-btn small" href="/admin/events">Open events</Link>
            </div>
          </section>
        )}
      </div>

      {visible('audience') && (
        <section className="admin-card" style={{ marginBottom: 16 }}>
          <div className="admin-actions" style={{ justifyContent: 'space-between' }}>
            <h2>Audience geography</h2>
            <Link className="admin-note" href={hideLink('audience')}>Hide</Link>
          </div>
          <Bars items={usersByCountryData} empty="No profile country data yet." />
        </section>
      )}

      {visible('health') && (
        <section className="admin-card" style={{ marginBottom: 16 }}>
          <div className="admin-actions" style={{ justifyContent: 'space-between' }}>
            <h2>Platform health</h2>
            <Link className="admin-note" href={hideLink('health')}>Hide</Link>
          </div>
          <dl className="admin-kv">
            <dt>Last content synchronization</dt>
            <dd>{dateTime(lastContentSync._max.lastFetchedAt)} {lastContentJob ? <>· last job <Badge value={lastContentJob.status} /> ({lastContentJob.itemsAdded} added from {lastContentJob.sourceId})</> : '· no ingestion job yet'}</dd>
            <dt>Last event synchronization</dt>
            <dd>{dateTime(lastEventSync._max.lastSyncAt)} {lastEventJob ? <>· last job <Badge value={lastEventJob.status} /> ({lastEventJob.itemsAccepted} accepted / {lastEventJob.itemsRead} read)</> : '· no event job yet'}</dd>
            <dt>Event sources</dt>
            <dd>{eventSources} registered</dd>
            <dt>Integrations</dt>
            <dd>{integrationOk} configured · {integrationMissing.length} not configured {integrationMissing.length > 0 && <span className="admin-note">({integrationMissing.map((i) => i.name).join(', ')})</span>}</dd>
            <dt>Background jobs</dt>
            <dd>Failed content jobs: {failedContentJobs} · Failed event jobs: {failedEventJobs}</dd>
            <dt>AI processing</dt>
            <dd>{aiRequests} request(s) in range · {aiFailed} failed {aiRequests === 0 && <span className="admin-note">(no AI requests logged yet)</span>}</dd>
            <dt>API error rate</dt>
            <dd>Not tracked — request-level error metrics are not collected yet.</dd>
          </dl>
          <p className="admin-note" style={{ marginTop: 8 }}>
            Data window: content, events, taxonomy and account records are counted from the database as it stands now.
          </p>
        </section>
      )}

      {visible('activity') && (
        <section className="admin-card">
          <div className="admin-actions" style={{ justifyContent: 'space-between' }}>
            <h2>Recent administrative activity</h2>
            <Link className="admin-note" href={hideLink('activity')}>Hide</Link>
          </div>
          {recentAudit.length === 0 ? (
            <Empty>No admin actions logged yet.</Empty>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead>
                <tbody>
                  {recentAudit.map((entry) => (
                    <tr key={entry.id}>
                      <td>{dateTime(entry.createdAt)}</td>
                      <td>{entry.actor?.email || 'system'}</td>
                      <td>{entry.action}</td>
                      <td>{entry.entityType}{entry.entityId ? ` · ${entry.entityId.slice(0, 10)}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {accessHas(access, 'audit.read') && <p style={{ marginTop: 10 }}><Link href="/admin/audit-logs">Open audit logs</Link></p>}
        </section>
      )}
    </>
  );
}
