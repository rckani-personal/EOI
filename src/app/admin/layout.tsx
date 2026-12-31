import './admin.css';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminNav, { type AdminNavItem } from '@/components/AdminNav';
import { currentUser } from '@/lib/session';
import { ADMIN_NAV, hasPermission } from '@/lib/admin/rbac';
import { resolveAdminAccess, ensureAdminSeed } from '@/lib/admin/server';

export const metadata = {
  title: 'Administration — Expressions of India',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const rec = await currentUser();
  if (!rec) redirect('/sign-in?next=%2Fadmin%2Fdashboard&reason=signin');
  const access = await resolveAdminAccess(rec);
  if (!access) {
    return (
      <div className="admin-shell" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <main className="admin-access-denied">
          <div className="admin-login-card">
            <h1>Access denied</h1>
            <p>
              The administration console is limited to authorised administrators. Your account
              (<strong>{rec.email}</strong>) has no admin role.
            </p>
            <p className="admin-note">Ask a Super Admin to assign a role on the Roles page.</p>
            <div className="admin-actions" style={{ justifyContent: 'center' }}>
              <Link className="admin-btn ghost" href="/">Back to the site</Link>
              <Link className="admin-btn ghost" href="/account">My account</Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  await ensureAdminSeed();
  const items: AdminNavItem[] = ADMIN_NAV
    .filter((item) => hasPermission(access.roleKeys, item.permission))
    .map((item) => ({ href: item.href, label: item.label, group: item.group }));

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="admin-brand">
          <div className="admin-brand-mark">EOI</div>
          <div>
            <strong>Expressions of India</strong>
            <span>Administration console</span>
          </div>
        </div>
        <AdminNav items={items} />
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <form action="/admin/search" method="get" role="search">
            <input name="q" type="search" placeholder="Search stories, events, users, partners…" aria-label="Search administration" />
            <button className="admin-btn small" type="submit">Search</button>
          </form>
          <div className="admin-who">
            <span>
              <strong>{access.name}</strong><br />
              {access.roleKeys.join(', ')}
            </span>
            <Link href="/admin/dashboard">Dashboard</Link>
            <Link href="/">View site</Link>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
