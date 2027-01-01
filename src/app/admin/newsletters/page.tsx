import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { toggleSubscriptionAction, deleteSubscriptionAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, Pager, pageParam, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Newsletters — Admin' };

export default async function AdminNewslettersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; state?: string; page?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('newsletters.read', '/admin/newsletters');
  const canWrite = accessHas(access, 'newsletters.write');
  const page = pageParam(params.page);
  const perPage = 25;
  const q = (params.q || '').trim();
  const where = {
    ...(q ? { email: { contains: q } } : {}),
    ...(params.state === 'subscribed' ? { subscribed: true } : params.state === 'unsubscribed' ? { subscribed: false } : {}),
  };
  const [total, subs, subscribed, verified, unsubscribed, frequencies, totalUsers] = await Promise.all([
    db.newsletterSubscription.count({ where }),
    db.newsletterSubscription.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * perPage, take: perPage }),
    db.newsletterSubscription.count({ where: { subscribed: true } }),
    db.newsletterSubscription.count({ where: { subscribed: true, verified: true } }),
    db.newsletterSubscription.count({ where: { subscribed: false } }),
    db.newsletterSubscription.groupBy({ by: ['frequency'], _count: { _all: true }, where: { subscribed: true } }),
    db.user.count({ where: { deletedAt: null } }),
  ]);
  const deliveryConfigured = Boolean(process.env.BUTTONDOWN_API_KEY || process.env.NEWSLETTER_WEBHOOK_URL);
  const returnTo = `/admin/newsletters?${new URLSearchParams({ ...(q ? { q } : {}), ...(params.state ? { state: params.state } : {}) }).toString()}`;

  return (
    <>
      <PageHead
        title="Newsletter subscribers"
        intro="Consent, subscription state and frequency for newsletter sign-ups. Every change is audited."
        crumbs={[{ label: 'Newsletters' }]}
        actions={<Link className="admin-btn small" href="/admin/campaigns">Campaigns</Link>}
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Subscribed</div><div className="value">{subscribed}</div><div className="note">{verified} verified</div></div>
        <div className="admin-card admin-stat"><div className="label">Unsubscribed</div><div className="value">{unsubscribed}</div><div className="note">Suppressed from campaigns</div></div>
        <div className="admin-card admin-stat"><div className="label">Subscriber growth</div><div className="value">{totalUsers > 0 ? `${Math.round((subscribed / totalUsers) * 100)}%` : '—'}</div><div className="note">{subscribed} of {totalUsers} accounts</div></div>
        <div className="admin-card admin-stat"><div className="label">Email delivery provider</div><div className="value" style={{ fontSize: 18 }}>{deliveryConfigured ? 'Configured' : 'Not configured'}</div><div className="note">{deliveryConfigured ? 'Campaign sends can use the provider' : 'Set BUTTONDOWN_API_KEY or NEWSLETTER_WEBHOOK_URL'}</div></div>
      </div>

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Segments by frequency</h2>
        {frequencies.length === 0 ? <Empty>No subscribed records yet.</Empty> : (
          <div className="admin-chip-row">
            {frequencies.map((f) => <span className="admin-badge info" key={f.frequency}>{f.frequency}: {f._count._all}</span>)}
          </div>
        )}
        <p className="admin-note" style={{ marginTop: 10 }}>Suppression: unsubscribed addresses receive no campaign deliveries. Consent records live in the account store.</p>
      </section>

      <form className="admin-inline" method="get" style={{ marginBottom: 14 }}>
        <label>Search email<input name="q" defaultValue={q} /></label>
        <label>State
          <select name="state" defaultValue={params.state || ''}>
            <option value="">All</option>
            <option value="subscribed">Subscribed</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
        </label>
        <button className="admin-btn small" type="submit">Filter</button>
        <Link className="admin-btn ghost small" href="/admin/newsletters">Reset</Link>
      </form>

      {subs.length === 0 ? <Empty>No subscribers match this view.</Empty> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Email</th><th>State</th><th>Frequency</th><th>Verified</th><th>Consent</th><th>Created</th><th>Action</th></tr></thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.id}>
                  <td>{s.email}</td>
                  <td><Badge value={s.subscribed ? 'active' : 'unsubscribed'} /></td>
                  <td>{s.frequency}</td>
                  <td>{s.verified ? 'Yes' : 'No'}</td>
                  <td>{shortDate(s.consentedAt || s.createdAt)}</td>
                  <td>{shortDate(s.createdAt)}</td>
                  <td>
                    {canWrite && (
                      <div className="admin-chip-row">
                        <form action={toggleSubscriptionAction}>
                          <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value={returnTo} />
                          <button className="admin-btn ghost small" type="submit">{s.subscribed ? 'Unsubscribe' : 'Reactivate'}</button>
                        </form>
                        <form action={deleteSubscriptionAction}>
                          <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit message={`Remove ${s.email} from the newsletter list?`} className="admin-btn small danger">Remove</ConfirmSubmit>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / perPage)} total={total} basePath="/admin/newsletters" params={{ q: params.q, state: params.state }} />
    </>
  );
}
