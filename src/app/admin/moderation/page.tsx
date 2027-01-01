import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { saveCaseAction, updateCaseAction } from '@/app/admin/actions';
import { PageHead, Badge, Empty, Notice, pageParam, Pager, dateTime } from '@/components/admin-ui';

export const metadata = { title: 'Moderation — Admin' };

const KINDS = ['reported_content', 'public_magazine', 'incorrect_event', 'broken_registration_link', 'copyright_complaint', 'spam', 'inappropriate_content', 'suspicious_activity', 'partner_complaint'];
const TARGETS = ['article', 'event', 'magazine', 'user', 'partner', 'other'];

export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; kind?: string; page?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('moderation.read', '/admin/moderation');
  const canWrite = accessHas(access, 'moderation.write');
  const page = pageParam(params.page);
  const perPage = 20;
  const where = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.kind ? { kind: params.kind } : {}),
  };
  const [total, cases, open, inReview, resolved, byKind] = await Promise.all([
    db.moderationCase.count({ where }),
    db.moderationCase.findMany({ where, orderBy: [{ createdAt: 'desc' }], skip: (page - 1) * perPage, take: perPage }),
    db.moderationCase.count({ where: { status: 'open' } }),
    db.moderationCase.count({ where: { status: 'in_review' } }),
    db.moderationCase.count({ where: { status: { in: ['resolved', 'rejected'] } } }),
    db.moderationCase.groupBy({ by: ['kind'], _count: { _all: true } }),
  ]);
  const kindCounts = new Map(byKind.map((row) => [row.kind, row._count._all]));

  return (
    <>
      <PageHead
        title="Moderation and governance"
        intro="Queue for reported content, public magazines, incorrect events, broken registration links, copyright complaints, spam and partner complaints. Every case keeps its resolution record."
        crumbs={[{ label: 'Moderation' }]}
        actions={accessHas(access, 'audit.read') ? <Link className="admin-btn ghost small" href="/admin/audit-logs">Audit trail</Link> : undefined}
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Open</div><div className="value">{open}</div></div>
        <div className="admin-card admin-stat"><div className="label">In review</div><div className="value">{inReview}</div></div>
        <div className="admin-card admin-stat"><div className="label">Closed</div><div className="value">{resolved}</div></div>
        <div className="admin-card admin-stat"><div className="label">Total cases</div><div className="value">{byKind.reduce((sum, row) => sum + row._count._all, 0)}</div></div>
      </div>

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Open a moderation case</summary>
          <form action={saveCaseAction} className="admin-form" style={{ marginTop: 12 }}>
            <input type="hidden" name="returnTo" value="/admin/moderation" />
            <div className="admin-form-row">
              <label>Case type *
                <select name="kind" required>
                  {KINDS.map((k) => <option key={k} value={k}>{k.replace(/_/g, ' ')}</option>)}
                </select>
              </label>
              <label>Target type *
                <select name="targetType" required>
                  {TARGETS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label>Target id / slug<input name="targetId" /></label>
              <label>Target label<input name="targetLabel" placeholder="Short title for the queue" /></label>
              <label>Priority
                <select name="priority" defaultValue="normal">
                  {['low', 'normal', 'high', 'urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label>Reporter email<input name="reporterEmail" type="email" /></label>
            </div>
            <label>Summary *<textarea name="summary" required /></label>
            <div><button className="admin-btn small" type="submit">Open case</button></div>
          </form>
        </details>
      )}

      <form className="admin-inline" method="get" style={{ marginBottom: 14 }}>
        <label>Status
          <select name="status" defaultValue={params.status || ''}>
            <option value="">All</option>
            {['open', 'in_review', 'resolved', 'rejected'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </label>
        <label>Type
          <select name="kind" defaultValue={params.kind || ''}>
            <option value="">All</option>
            {KINDS.map((k) => <option key={k} value={k}>{k.replace(/_/g, ' ')} ({kindCounts.get(k) || 0})</option>)}
          </select>
        </label>
        <button className="admin-btn small" type="submit">Filter</button>
        <Link className="admin-btn ghost small" href="/admin/moderation">Reset</Link>
      </form>

      {cases.length === 0 ? (
        <Empty>No moderation cases match this view. Public magazine reports are also visible on the account admin overview.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Case</th><th>Target</th><th>Priority</th><th>Status</th><th>Created</th><th>Resolution</th></tr></thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.kind.replace(/_/g, ' ')}</strong>
                    <div className="admin-note">{c.summary}</div>
                    {c.reporterEmail && <div className="admin-note">Reporter: {c.reporterEmail}</div>}
                  </td>
                  <td>{c.targetType === 'article' && c.targetId ? <Link href={`/admin/editorial?q=${encodeURIComponent(c.targetId)}`}>{c.targetLabel || c.targetId}</Link> : c.targetType === 'event' && c.targetId ? <Link href={`/admin/events?q=${encodeURIComponent(c.targetId)}`}>{c.targetLabel || c.targetId}</Link> : <>{c.targetLabel || c.targetId || '—'}<div className="admin-note">{c.targetType}</div></>}</td>
                  <td><Badge value={c.priority} /></td>
                  <td><Badge value={c.status} />{c.assignedToId && <div className="admin-note">Assigned</div>}</td>
                  <td>{dateTime(c.createdAt)}</td>
                  <td>
                    {c.resolution && <p className="admin-note" style={{ marginTop: 0 }}>{c.resolution}</p>}
                    {canWrite && c.status !== 'resolved' && c.status !== 'rejected' && (
                      <form action={updateCaseAction} className="admin-form">
                        <input type="hidden" name="id" value={c.id} /><input type="hidden" name="returnTo" value="/admin/moderation" />
                        <div className="admin-form-row">
                          <label>Set status
                            <select name="status" defaultValue={c.status === 'open' ? 'in_review' : 'resolved'}>
                              <option value="in_review">In review</option>
                              <option value="resolved">Resolved</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </label>
                          <label>Resolution note<textarea name="resolution" defaultValue={c.resolution || ''} style={{ minHeight: 40 }} /></label>
                        </div>
                        <div><button className="admin-btn small" type="submit">Save case update</button></div>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / perPage)} total={total} basePath="/admin/moderation" params={{ status: params.status, kind: params.kind }} />
    </>
  );
}
