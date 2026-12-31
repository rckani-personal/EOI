import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { PageHead, Empty, Notice, Pager, pageParam, dateTime } from '@/components/admin-ui';

export const metadata = { title: 'Audit logs — Admin' };

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; action?: string; entity?: string; from?: string; to?: string; page?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('audit.read', '/admin/audit-logs');
  const page = pageParam(params.page);
  const perPage = 30;
  const q = (params.q || '').trim();
  const from = params.from && !Number.isNaN(new Date(params.from).getTime()) ? new Date(`${params.from}T00:00:00.000Z`) : null;
  const to = params.to && !Number.isNaN(new Date(params.to).getTime()) ? new Date(`${params.to}T23:59:59.999Z`) : null;

  const where = {
    ...(params.action ? { action: { contains: params.action } } : {}),
    ...(params.entity ? { entityType: { contains: params.entity } } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    ...(q ? { OR: [{ entityId: { contains: q } }, { action: { contains: q } }, { actor: { email: { contains: q } } }] } : {}),
  };
  const [total, rows, actionList] = await Promise.all([
    db.adminAuditLog.count({ where }),
    db.adminAuditLog.findMany({
      where,
      include: { actor: { select: { email: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.adminAuditLog.groupBy({ by: ['action'], _count: { _all: true }, orderBy: { _count: { action: 'desc' } }, take: 25 }),
  ]);
  const exportQuery = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && k !== 'page' && k !== 'done' && k !== 'error' && k !== 'denied') as [string, string][]).toString();

  return (
    <>
      <PageHead
        title="Audit logs"
        intro="Append-only record of administrative sign-ins, content and event changes, user account changes, partner and commission changes, role changes and configuration changes."
        crumbs={[{ label: 'Audit logs' }]}
        actions={accessHas(access, 'audit.export') ? <Link className="admin-btn ghost small" href={`/api/admin/export?resource=audit&${exportQuery}`}>Export audit CSV</Link> : undefined}
      />
      <Notice searchParams={params} />

      <form className="admin-inline" method="get" style={{ marginBottom: 14 }}>
        <label>Search<input name="q" defaultValue={q} placeholder="Actor email, entity id or action" /></label>
        <label>Action<input name="action" defaultValue={params.action || ''} placeholder="e.g. user.suspended" /></label>
        <label>Entity<input name="entity" defaultValue={params.entity || ''} placeholder="e.g. Event" /></label>
        <label>From<input type="date" name="from" defaultValue={params.from || ''} /></label>
        <label>To<input type="date" name="to" defaultValue={params.to || ''} /></label>
        <button className="admin-btn small" type="submit">Filter</button>
        <Link className="admin-btn ghost small" href="/admin/audit-logs">Reset</Link>
      </form>

      <p className="admin-note" style={{ marginBottom: 10 }}>Most frequent actions: {actionList.map((a) => `${a.action} (${a._count._all})`).join(' · ') || 'none yet'}.</p>

      {rows.length === 0 ? <Empty>No audit records match this view.</Empty> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th><th>Request</th></tr></thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{dateTime(entry.createdAt)}</td>
                  <td>{entry.actor?.email || <span className="admin-note">system</span>}</td>
                  <td><span className="admin-mono">{entry.action}</span></td>
                  <td>{entry.entityType}<div className="admin-note admin-mono">{entry.entityId || '—'}</div></td>
                  <td className="admin-note admin-mono" style={{ maxWidth: 300, overflowWrap: 'anywhere' }}>{entry.metadata ? JSON.stringify(entry.metadata).slice(0, 220) : '—'}</td>
                  <td className="admin-note">{entry.ipAddress || '—'}<div style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>{entry.userAgent || ''}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / perPage)} total={total} basePath="/admin/audit-logs" params={{ q: params.q, action: params.action, entity: params.entity, from: params.from, to: params.to }} />
      <p className="admin-note" style={{ marginTop: 10 }}>
        Audit rows are written by the server only. No admin screen edits or deletes them, and the console exposes no delete action.
      </p>
    </>
  );
}
