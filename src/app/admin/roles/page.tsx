import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { ADMIN_ROLES, ALL_PERMISSION_KEYS, rolePermissions } from '@/lib/admin/rbac';
import { assignRoleAction, removeRoleAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Empty, Notice, dateTime } from '@/components/admin-ui';

export const metadata = { title: 'Roles — Admin' };

export default async function AdminRolesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('roles.read', '/admin/roles');
  const canWrite = accessHas(access, 'roles.write');
  const q = (params.q || '').trim();
  const [roles, assignments, admins, lookup] = await Promise.all([
    db.adminRole.findMany({ include: { _count: { select: { users: true, permissions: true } } }, orderBy: { name: 'asc' } }),
    db.adminUserRole.findMany({ include: { role: true, user: { select: { id: true, email: true, name: true, status: true } } }, orderBy: { createdAt: 'desc' }, take: 200 }),
    db.user.findMany({ where: { role: 'ADMIN', deletedAt: null }, select: { id: true, email: true, name: true, status: true, createdAt: true }, orderBy: { createdAt: 'asc' } }),
    canWrite && q ? db.user.findMany({ where: { OR: [{ email: { contains: q } }, { name: { contains: q } }], deletedAt: null }, select: { id: true, email: true, name: true, role: true, status: true }, take: 10 }) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHead
        title="Roles and access control"
        intro="Eleven admin roles with module-level and action-level permissions. Super Admin comes from the account role ADMIN or ADMIN_EMAILS; other admin roles are assigned below. All checks run on the server."
        crumbs={[{ label: 'Roles' }]}
      />
      <Notice searchParams={params} />

      <div className="admin-alert warn">
        Least privilege is the default. Grant only the role a person needs. Privileged roles (Super Admin, Platform Admin) are flagged for MFA,
        but MFA is not yet available in this deployment (see <Link href="/admin/system">System</Link>).
      </div>

      {canWrite && (
        <section className="admin-card" style={{ marginBottom: 16 }}>
          <h2>Assign a role</h2>
          <form className="admin-inline" method="get" style={{ marginBottom: 10 }}>
            <label>Find account by email or name<input name="q" defaultValue={q} placeholder="user@example.com" /></label>
            <button className="admin-btn small" type="submit">Search accounts</button>
          </form>
          {q && lookup.length === 0 && <Empty>No active account matches “{q}”.</Empty>}
          {lookup.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Account</th><th>Account role</th><th>Status</th><th>Assign admin role</th></tr></thead>
                <tbody>
                  {lookup.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name || 'Unnamed'}</strong><div className="admin-note">{u.email}</div></td>
                      <td>{u.role}</td>
                      <td>{u.status}</td>
                      <td>
                        <form action={assignRoleAction} className="admin-inline">
                          <input type="hidden" name="userId" value={u.id} /><input type="hidden" name="returnTo" value={`/admin/roles?q=${encodeURIComponent(q)}`} />
                          <select name="roleKey" required>
                            {ADMIN_ROLES.filter((r) => access.isSuper || r.key !== 'super_admin').map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
                          </select>
                          <button className="admin-btn small" type="submit">Assign</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Role catalog and permissions</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Role</th><th>Description</th><th className="num">Permissions</th><th className="num">Assigned</th><th>Privileges</th></tr></thead>
            <tbody>
              {ADMIN_ROLES.map((role) => {
                const dbRole = roles.find((r) => r.key === role.key);
                const perms = rolePermissions(role.key);
                return (
                  <tr key={role.key}>
                    <td><strong>{role.name}</strong><div className="admin-note admin-mono">{role.key}</div></td>
                    <td>{role.description}</td>
                    <td className="num">{perms.length} / {ALL_PERMISSION_KEYS.length}{dbRole && <div className="admin-note">{dbRole._count.permissions} stored</div>}</td>
                    <td className="num">{dbRole?._count.users ?? 0}</td>
                    <td>
                      <details>
                        <summary style={{ cursor: 'pointer', fontSize: 12 }}>View permissions</summary>
                        <div className="admin-chip-row" style={{ marginTop: 6, maxWidth: 420 }}>
                          {perms.map((p) => <span className="admin-badge" key={p}>{p}</span>)}
                        </div>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="admin-note" style={{ marginTop: 10 }}>
          The role catalog is managed in code (<span className="admin-mono">src/lib/admin/rbac.ts</span>) and mirrored into the database for reference and assignments.
        </p>
      </section>

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Super Admin accounts</h2>
        <p className="admin-note">Accounts with the ADMIN account role or an email in ADMIN_EMAILS get Super Admin access automatically.</p>
        {admins.length === 0 ? <Empty>No accounts carry the ADMIN role. ADMIN_EMAILS accounts are also treated as Super Admin after sign-in.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>
                {admins.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name || 'Unnamed'}</strong><div className="admin-note">{u.email}</div></td>
                    <td>{u.status}</td>
                    <td>{dateTime(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-card">
        <h2>Assigned admin roles</h2>
        {assignments.length === 0 ? <Empty>No explicit admin role assignments yet. Use the search above to assign one.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Role</th><th>Status</th><th>Assigned</th><th>Assigned by</th><th>Action</th></tr></thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.user.name || 'Unnamed'}</strong><div className="admin-note">{a.user.email}</div></td>
                    <td>{a.role.name}<div className="admin-note admin-mono">{a.role.key}</div></td>
                    <td>{a.user.status}</td>
                    <td>{dateTime(a.createdAt)}</td>
                    <td className="admin-mono">{a.assignedBy ? a.assignedBy.slice(0, 12) : '—'}</td>
                    <td>
                      {canWrite && (
                        <form action={removeRoleAction}>
                          <input type="hidden" name="id" value={a.id} /><input type="hidden" name="returnTo" value="/admin/roles" />
                          <ConfirmSubmit message={`Remove ${a.role.name} from ${a.user.email}?`} className="admin-btn small danger">Remove</ConfirmSubmit>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-note" style={{ marginTop: 10 }}>The last Super Admin assignment cannot be removed, and you cannot remove your own Super Admin role.</p>
      </section>
    </>
  );
}
