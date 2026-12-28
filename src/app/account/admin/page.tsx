import { redirect } from 'next/navigation';
import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { currentUser, pageUser } from '@/lib/session';
import {
  adminListDeletionRequests,
  adminListPublicMagazines,
  adminListUsers,
  adminNewsletterOverview,
} from '@/lib/account-store';
import { adminModerateMagazineAction, adminSetStatusAction } from '@/app/account/actions';
import { NEWSLETTERS } from '@/lib/account-options';

export const metadata = { title: 'Admin Overview — Expressions of India' };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/admin');
  if (rec.role !== 'ADMIN') redirect('/account');

  const [users, magazines, newsletter, deletions] = await Promise.all([
    adminListUsers(params.q || ''),
    adminListPublicMagazines(),
    adminNewsletterOverview(),
    adminListDeletionRequests(),
  ]);

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">ADMINISTRATION</div>
        <h1>Account and content operations.</h1>
        <p>Restricted to administrators. Private reading history is never shown here.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>User lookup</h2>
        <form method="get" className="inline-form" style={{ marginBottom: 14 }}>
          <label>Search by name, email or account id<input name="q" defaultValue={params.q || ''} /></label>
          <button className="btn-small" type="submit">Search</button>
        </form>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr><th>User</th><th>Role</th><th>Status</th><th>Created</th><th>Login methods</th><th>Action</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name || '—'}</strong><br /><span className="muted">{u.email}</span></td>
                  <td>{u.role}</td>
                  <td>{u.status}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>{u.accounts.map((a) => a.provider).join(', ') || 'none'}</td>
                  <td>
                    {u.status !== 'deleted' && u.role !== 'ADMIN' && (
                      <form action={adminSetStatusAction} className="inline-form">
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="status" value={u.status === 'active' ? 'suspended' : 'active'} />
                        <ConfirmSubmit message={`Set ${u.email} to ${u.status === 'active' ? 'suspended' : 'active'}?`} className="btn-small">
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
      </section>

      <section className="account-card">
        <h2>Newsletter overview</h2>
        <p className="card-note">{newsletter.subscribed} of {newsletter.totalUsers} accounts are subscribed.</p>
        <ul className="list-plain">
          {NEWSLETTERS.map((n) => (
            <li key={n.id}>{n.name}<span className="list-meta">{newsletter.counts[n.id] || 0} subscriber(s)</span></li>
          ))}
        </ul>
      </section>

      <section className="account-card">
        <h2>Public and unlisted magazines</h2>
        {magazines.length ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead><tr><th>Magazine</th><th>Owner</th><th>Visibility</th><th>Stories</th><th>Updated</th><th>Action</th></tr></thead>
              <tbody>
                {magazines.map((m) => (
                  <tr key={`${m.ownerId}:${m.id}`}>
                    <td><Link href={`/magazines/${m.slug}`}>{m.title}</Link></td>
                    <td>{m.ownerEmail}</td>
                    <td>{m.visibility}</td>
                    <td>{m.items}</td>
                    <td>{new Date(m.updatedAt).toLocaleDateString()}</td>
                    <td>
                      <form action={adminModerateMagazineAction}>
                        <input type="hidden" name="ownerId" value={m.ownerId} />
                        <input type="hidden" name="magazineId" value={m.id} />
                        <input type="hidden" name="action" value="unpublish" />
                        <ConfirmSubmit message={`Unpublish "${m.title}" and set it to private?`}>Unpublish</ConfirmSubmit>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">No shared magazines yet.</p>
        )}
        <p className="muted" style={{ marginTop: 10 }}>
          To report inappropriate public content, email <a href="mailto:hello@expressionsofindia.com">hello@expressionsofindia.com</a>.
        </p>
      </section>

      <section className="account-card">
        <h2>Completed deletion requests</h2>
        {deletions.length ? (
          <ul className="list-plain">
            {deletions.slice(-20).reverse().map((d) => (
              <li key={d.id}>Account removed<span className="list-meta">{d.id} · completed {new Date(d.completedAt).toLocaleString()}</span></li>
            ))}
          </ul>
        ) : (
          <p className="empty-note">No deletion requests.</p>
        )}
      </section>
    </>
  );
}
