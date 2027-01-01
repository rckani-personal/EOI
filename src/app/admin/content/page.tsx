import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { PageHead, Badge, Empty, Notice, Pager, pageParam, dateTime, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Content — Admin' };

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('content.read', '/admin/content');
  const page = pageParam(params.page);
  const perPage = 20;
  const where = params.status ? { status: params.status } : {};

  const [totalJobs, jobs, today, totalArticles, pending, published, sources, health] = await Promise.all([
    db.ingestionJob.count({ where }),
    db.ingestionJob.findMany({
      where,
      include: { source: { select: { name: true, url: true, feedUrl: true, kind: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.ingestionJob.count({ where: { createdAt: { gte: new Date(Date.now() - 86400000) } } }),
    db.article.count(),
    db.article.count({ where: { status: 'PENDING' } }),
    db.article.count({ where: { status: 'PUBLISHED' } }),
    db.contentSource.findMany({ include: { health: true }, orderBy: { name: 'asc' } }),
    db.sourceHealth.findMany({ include: { source: true }, orderBy: { updatedAt: 'desc' }, take: 10 }),
  ]);

  return (
    <>
      <PageHead
        title="Content aggregation"
        intro="Monitor source ingestion, review run history and catch duplicate or failed imports. Approved feeds only; no scraping of restricted sites."
        crumbs={[{ label: 'Content' }]}
        actions={
          <>
            {accessHas(access, 'sources.manage') && <Link className="admin-btn small" href="/admin/sources">Manage sources</Link>}
            <Link className="admin-btn ghost small" href="/api/admin/export?resource=ingestion_jobs">Export jobs CSV</Link>
          </>
        }
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Registered sources</div><div className="value">{sources.length}</div><div className="note">{sources.filter((s) => s.isEnabled).length} enabled</div></div>
        <div className="admin-card admin-stat"><div className="label">Jobs (24h)</div><div className="value">{today}</div><div className="note">{totalJobs} total recorded</div></div>
        <div className="admin-card admin-stat"><div className="label">Articles</div><div className="value">{totalArticles}</div><div className="note">{published} published · {pending} pending</div></div>
        <div className="admin-card admin-stat"><div className="label">Source errors</div><div className="value">{health.filter((h) => h.consecutiveErrors >= 3).length}</div><div className="note">Sources with 3+ consecutive errors</div></div>
      </div>

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Source status</h2>
        {sources.length === 0 ? (
          <Empty>No content sources are registered yet. Add an RSS or Atom feed on the Sources page.</Empty>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Source</th><th>Kind</th><th>Status</th><th>Last success</th><th>Next scheduled</th><th>Last run</th><th>Errors</th></tr></thead>
              <tbody>
                {sources.map((s) => {
                  const next = s.lastFetchedAt ? new Date(s.lastFetchedAt.getTime() + s.pollIntervalMins * 60000) : null;
                  return (
                    <tr key={s.id}>
                      <td><strong>{s.name}</strong><div className="admin-note">{s.feedUrl || s.url}</div></td>
                      <td>{s.kind}</td>
                      <td><Badge value={s.isEnabled ? 'active' : 'paused'} /></td>
                      <td>{dateTime(s.health?.lastSuccessAt)}</td>
                      <td>{s.isEnabled ? (next ? dateTime(next) : 'After first sync') : 'Disabled'}</td>
                      <td><Badge value={s.lastStatus || 'never'} />{s.lastError && <div className="admin-note">{s.lastError}</div>}</td>
                      <td>{s.health?.consecutiveErrors ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {health.some((h) => h.consecutiveErrors >= 3) && (
          <div className="admin-alert warn" style={{ marginTop: 12 }}>
            Alert: {health.filter((h) => h.consecutiveErrors >= 3).map((h) => h.source.name).join(', ')} failed three or more times in a row.
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-actions" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <h2>Ingestion job history</h2>
          <form className="admin-inline" method="get">
            <label>Status
              <select name="status" defaultValue={params.status || ''}>
                <option value="">All</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="running">Running</option>
                <option value="queued">Queued</option>
              </select>
            </label>
            <button className="admin-btn small" type="submit">Filter</button>
          </form>
        </div>
        {jobs.length === 0 ? (
          <Empty>No ingestion jobs yet. Run a source sync from the Sources page.</Empty>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Started</th><th>Source</th><th>Status</th><th className="num">Read</th><th className="num">Added</th><th className="num">Duplicates</th><th>Error</th><th>Finished</th></tr></thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>{dateTime(job.createdAt)}</td>
                    <td>{job.source.name}<div className="admin-note">{job.source.kind}</div></td>
                    <td><Badge value={job.status} /></td>
                    <td className="num">{job.itemsRead}</td>
                    <td className="num">{job.itemsAdded}</td>
                    <td className="num">{Math.max(0, job.itemsRead - job.itemsAdded)}</td>
                    <td>{job.error || '—'}</td>
                    <td>{job.finishedAt ? shortDate(job.finishedAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pages={Math.ceil(totalJobs / perPage)} total={totalJobs} basePath="/admin/content" params={params.status ? { status: params.status } : {}} />
      </section>
    </>
  );
}
