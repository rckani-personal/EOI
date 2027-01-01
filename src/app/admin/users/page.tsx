import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, recordAudit, requireAdminPage } from '@/lib/admin/server';
import { setUserStatusAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, Pager, pageParam, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Users — Admin' };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; role?: string; page?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('users.read', '/admin/users');
  const canWrite = accessHas(access, 'users.write');
  const page = pageParam(params.page);
  const perPage = 20;
  const q = (params.q || '').trim();

  const where = {
    ...(q ? { OR: [{ email: { contains: q } }, { name: { contains: q } }, { id: { contains: q } }] } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.role ? { role: params.role as 'READER' | 'EDITOR' | 'ADMIN' } : {}),
  };

  const [total, users, activeCount, suspendedCount, subscribedCount, segments] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      include: {
        profile: { select: { firstName: true, lastName: true, displayName: true, country: true, state: true, city: true, preferredLanguage: true, createdAt: true } },
        accounts: { select: { provider: true } },
        newsletterSubs: { select: { subscribed: true, frequency: true, email: true } },
        interests: { select: { groupKey: true, value: true }, take: 5 },
        _count: { select: { savedStories: true, registeredEvents: true, magazines: true } },
        adminRoles: { include: { role: { select: { key: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.user.count({ where: { status: 'active', deletedAt: null } }),
    db.user.count({ where: { status: 'suspended' } }),
    db.newsletterSubscription.count({ where: { subscribed: true } }),
    db.userPreferredLocation.groupBy({ by: ['country'], _count: { _all: true }, orderBy: { _count: { country: 'desc' } }, take: 8 }),
  ]);

  // Log administrative access to user records (search and listing).
  await recordAudit({
    actorId: access.userId,
    action: 'users.view',
    entityType: 'UserList',
    metadata: { q: q || null, status: params.status || null, role: params.role || null, page },
  });

  return (
    <>
      <PageHead
        title="User management"
        intro="Find accounts, check status and roles, and suspend or reactivate access. Passwords, tokens and private reading history are never shown."
        crumbs={[{ label: 'Users' }]}
        actions={accessHas(access, 'users.export') ? <Link className="admin-btn ghost small" href={`/api/admin/export?resource=users${q ? `&q=${encodeURIComponent(q)}` : ''}`}>Export users CSV</Link> : undefined}
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Active accounts</div><div className="value">{activeCount}</div></div>
        <div className="admin-card admin-stat"><div className="label">Suspended</div><div className="value">{suspendedCount}</div></div>
        <div className="admin-card admin-stat"><div className="label">Newsletter subscribers</div><div className="value">{subscribedCount}</div></div>
        <div className="admin-card admin-stat"><div className="label">Top location segment</div><div className="value" style={{ fontSize: 18 }}>{segments[0]?.country || '—'}</div><div className="note">{segments[0] ? `${segments[0]._count._all} preferred location record(s)` : 'No preferred locations yet'}</div></div>
      </div>

      <form className="admin-inline" method="get" style={{ marginBottom: 14 }}>
        <label>Search<input name="q" defaultValue={q} placeholder="Name, email or account id" /></label>
        <label>Status
          <select name="status" defaultValue={params.status || ''}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
        <label>Account type
          <select name="role" defaultValue={params.role || ''}>
            <option value="">All</option>
            <option value="READER">Reader</option>
            <option value="EDITOR">Editor</option>
            <option value="ADMIN">Admin</option>
          </select>
        </label>
        <button className="admin-btn small" type="submit">Filter</button>
        <Link className="admin-btn ghost small" href="/admin/users">Reset</Link>
      </form>

      {users.length === 0 ? (
        <Empty>No users match this search.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>User</th><th>Status</th><th>Type / admin roles</th><th>Login methods</th><th>Joined</th><th>Location</th><th>Newsletter</th><th>Activity</th><th>Action</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.profile?.displayName || [u.profile?.firstName, u.profile?.lastName].filter(Boolean).join(' ') || u.name || 'Unnamed'}</strong>
                    <div className="admin-note">{u.email}</div>
                    <div className="admin-note admin-mono">{u.id}</div>
                  </td>
                  <td><Badge value={u.status} />{u.deletedAt && <div className="admin-note">Deleted {shortDate(u.deletedAt)}</div>}</td>
                  <td>{u.role}{u.adminRoles.length > 0 && <div className="admin-note">{u.adminRoles.map((r) => r.role.name).join(', ')}</div>}</td>
                  <td>{u.accounts.map((a) => a.provider).join(', ') || <span className="admin-note">Email only</span>}</td>
                  <td>{shortDate(u.createdAt)}</td>
                  <td>{[u.profile?.city, u.profile?.state, u.profile?.country].filter(Boolean).join(', ') || '—'}</td>
                  <td>{u.newsletterSubs.some((s) => s.subscribed) ? <Badge value="active" /> : <span className="admin-note">Not subscribed</span>}</td>
                  <td className="admin-note">{u._count.savedStories} saved · {u._count.registeredEvents} registered events · {u._count.magazines} magazine(s)</td>
                  <td>
                    {canWrite && u.status !== 'deleted' && u.id !== access.userId && (
                      <form action={setUserStatusAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="status" value={u.status === 'active' ? 'suspended' : 'active'} />
                        <input type="hidden" name="returnTo" value="/admin/users" />
                        <ConfirmSubmit message={`${u.status === 'active' ? 'Suspend' : 'Reactivate'} ${u.email}?`} className={`admin-btn small ${u.status === 'active' ? 'danger' : ''}`}>
                          {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </ConfirmSubmit>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / perPage)} total={total} basePath="/admin/users" params={{ q: params.q, status: params.status, role: params.role }} />
      <p className="admin-note" style={{ marginTop: 12 }}>
        Segments use only permitted preference and engagement signals: preferred location, selected interests, saved items and newsletter status.
        Every visit to this page writes an audit record.
      </p>
    </>
  );
}
