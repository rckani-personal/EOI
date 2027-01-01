import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { savePartnerAction } from '@/app/admin/actions';
import { PageHead, Badge, Empty, Notice, dateTime, money } from '@/components/admin-ui';

export const metadata = { title: 'Partners — Admin' };

export default async function AdminPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('partners.read', '/admin/partners');
  const canWrite = accessHas(access, 'partners.write');
  const [partners, editing] = await Promise.all([
    db.affiliatePartner.findMany({
      include: {
        _count: { select: { links: true, conversions: true } },
        commissions: { select: { amount: true, status: true, currency: true } },
      },
      orderBy: { name: 'asc' },
    }),
    params.edit ? db.affiliatePartner.findUnique({ where: { id: params.edit } }) : Promise.resolve(null),
  ]);

  return (
    <>
      <PageHead
        title="Partners"
        intro="Partner profiles, affiliate networks, referral links, sponsored content and commission models. Sponsored content must stay clearly disclosed."
        crumbs={[{ label: 'Partners' }]}
        actions={
          <>
            {accessHas(access, 'affiliates.read') && <Link className="admin-btn ghost small" href="/admin/affiliates">Affiliate links</Link>}
            {accessHas(access, 'revenue.read') && <Link className="admin-btn small" href="/admin/revenue">Revenue</Link>}
          </>
        }
      />
      <Notice searchParams={params} />

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }} open={Boolean(editing)}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{editing ? `Edit partner: ${editing.name}` : 'Register a partner'}</summary>
          <form action={savePartnerAction} className="admin-form" style={{ marginTop: 12 }}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input type="hidden" name="returnTo" value="/admin/partners" />
            <div className="admin-form-row">
              <label>Name *<input name="name" required defaultValue={editing?.name || ''} /></label>
              <label>Programme / network<input name="programName" defaultValue={editing?.programName || ''} /></label>
              <label>Partner reference id<input name="partnerId" defaultValue={editing?.partnerId || ''} /></label>
              <label>Commission model<input name="commissionModel" defaultValue={editing?.commissionModel || ''} placeholder="e.g. 8% of ticket value" /></label>
              <label>Website<input name="website" defaultValue={editing?.website || ''} /></label>
              <label>Contact email<input name="contactEmail" type="email" defaultValue={editing?.contactEmail || ''} /></label>
              <label>Country<input name="country" defaultValue={editing?.country || ''} /></label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="isActive" defaultChecked={editing ? editing.isActive : true} style={{ width: 'auto' }} /> Active partner</label>
            </div>
            <label>Notes<textarea name="notes" defaultValue={editing?.notes || ''} placeholder="Contract terms, payout cycle, attribution rules" /></label>
            <div className="admin-actions">
              <button className="admin-btn" type="submit">Save partner</button>
              {editing && <Link className="admin-btn ghost" href="/admin/partners">Cancel edit</Link>}
            </div>
          </form>
        </details>
      )}

      {partners.length === 0 ? (
        <Empty>No partners registered yet.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Partner</th><th>Model</th><th>Status</th><th className="num">Links</th><th className="num">Conversions</th><th>Commissions</th><th>Updated</th><th>Action</th></tr></thead>
            <tbody>
              {partners.map((p) => {
                const paid = p.commissions.filter((c) => c.status === 'paid');
                const pending = p.commissions.filter((c) => c.status === 'pending' || c.status === 'approved');
                const currency = p.commissions[0]?.currency || 'INR';
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div className="admin-note">{p.programName || '—'}{p.partnerId ? ` · ref ${p.partnerId}` : ''}</div>
                      {p.website && <div className="admin-note"><a href={p.website} target="_blank" rel="noopener noreferrer">{p.website.slice(0, 44)}</a></div>}
                      <div className="admin-note">{[p.contactEmail, p.country].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td>{p.commissionModel || '—'}</td>
                    <td><Badge value={p.isActive ? 'active' : 'paused'} /></td>
                    <td className="num">{p._count.links}</td>
                    <td className="num">{p._count.conversions}</td>
                    <td>Paid {money(paid.reduce((s, c) => s + Number(c.amount), 0), currency)}<div className="admin-note">Pending/approved {money(pending.reduce((s, c) => s + Number(c.amount), 0), currency)}</div></td>
                    <td>{dateTime(p.updatedAt)}</td>
                    <td>{canWrite && <Link className="admin-btn ghost small" href={`/admin/partners?edit=${p.id}`}>Edit</Link>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-note" style={{ marginTop: 12 }}>
        Mark sponsored stories and events on their content records. The public event page shows a disclosure when an event carries a commission link.
      </p>
    </>
  );
}
