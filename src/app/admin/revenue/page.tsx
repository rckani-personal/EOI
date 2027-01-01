import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { setCommissionStatusAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, Bars, dateTime, money, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Revenue — Admin' };

export default async function AdminRevenuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('revenue.read', '/admin/revenue');
  const canWrite = accessHas(access, 'revenue.write');
  const where = params.status ? { status: params.status } : {};

  const [commissionRows, sums, clicks, conversions, partners, recentClicks] = await Promise.all([
    db.commissionRecord.findMany({
      where,
      include: { partner: { select: { name: true } }, conversion: { select: { externalId: true, occurredAt: true, currency: true, amount: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    db.commissionRecord.groupBy({ by: ['status'], _sum: { amount: true }, _count: { _all: true } }),
    db.eventClick.count(),
    db.affiliateConversion.count(),
    db.affiliatePartner.findMany({ select: { id: true, name: true } }),
    db.eventClick.findMany({ orderBy: { clickedAt: 'desc' }, take: 10, include: { event: { select: { title: true, slug: true } } } }),
  ]);

  const byStatus = new Map(sums.map((row) => [row.status, row]));
  const amountFor = (status: string) => Number(byStatus.get(status)?._sum.amount || 0);
  const countFor = (status: string) => byStatus.get(status)?._count._all || 0;
  const partnerRows = await db.commissionRecord.groupBy({ by: ['partnerId'], _sum: { amount: true }, _count: { _all: true }, where: { status: { in: ['approved', 'paid'] } } });
  const partnerNames = new Map(partners.map((p) => [p.id, p.name]));
  const byPartner = partnerRows.map((row) => ({ label: partnerNames.get(row.partnerId) || row.partnerId, value: Math.round(Number(row._sum.amount || 0)) })).sort((a, b) => b.value - a.value);

  return (
    <>
      <PageHead
        title="Revenue and commissions"
        intro="Affiliate clicks, confirmed conversions and commission settlement. Figures come from recorded conversions and commissions only — no estimated or fabricated revenue."
        crumbs={[{ label: 'Revenue' }]}
        actions={
          <>
            {accessHas(access, 'revenue.export') && (
              <>
                <Link className="admin-btn ghost small" href="/api/admin/export?resource=commissions">Export commissions CSV</Link>
                <Link className="admin-btn ghost small" href="/api/admin/export?resource=conversions">Export conversions CSV</Link>
              </>
            )}
            <Link className="admin-btn small" href="/admin/affiliates">Conversions</Link>
          </>
        }
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Affiliate clicks</div><div className="value">{clicks}</div><div className="note">Tracked registration link clicks</div></div>
        <div className="admin-card admin-stat"><div className="label">Conversions recorded</div><div className="value">{conversions}</div><div className="note">{countFor('approved') + countFor('paid')} confirmed</div></div>
        <div className="admin-card admin-stat"><div className="label">Pending commission</div><div className="value">{money(amountFor('pending'))}</div><div className="note">{countFor('pending')} record(s)</div></div>
        <div className="admin-card admin-stat"><div className="label">Approved commission</div><div className="value">{money(amountFor('approved'))}</div><div className="note">{countFor('approved')} record(s)</div></div>
        <div className="admin-card admin-stat"><div className="label">Paid commission</div><div className="value">{money(amountFor('paid'))}</div><div className="note">{countFor('paid')} settled</div></div>
        <div className="admin-card admin-stat"><div className="label">Rejected</div><div className="value">{countFor('rejected')}</div><div className="note">Not payable</div></div>
      </div>

      <div className="admin-grid-2" style={{ marginBottom: 16 }}>
        <section className="admin-card">
          <h2>Revenue by partner (approved + paid)</h2>
          <Bars items={byPartner} empty="No approved or paid commissions yet." />
          <p className="admin-note" style={{ marginTop: 8 }}>
            Values are shown in whole units of the recorded commission currency. Revenue by campaign and geography is not shown until those fields are captured on conversion records.
          </p>
        </section>
        <section className="admin-card">
          <h2>Recent affiliate clicks</h2>
          {recentClicks.length === 0 ? <Empty>No event link clicks recorded yet.</Empty> : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {recentClicks.map((c) => (
                <li key={c.id}>{c.event ? <Link href={`/events/${c.event.slug}`}>{c.event.title.slice(0, 50)}</Link> : c.eventId} <span className="admin-note">· {dateTime(c.clickedAt)}</span></li>
              ))}
            </ul>
          )}
          <p className="admin-note" style={{ marginTop: 10 }}>
            Commission links need EVENTBRITE_AFFILIATE_TEMPLATE (or EVENTS_AFFILIATE_TEMPLATE) in the hosting secrets. Until it is set, ticket links are direct Eventbrite links without a commission.
          </p>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-actions" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <h2>Commission records</h2>
          <form className="admin-inline" method="get">
            <label>Status
              <select name="status" defaultValue={params.status || ''}>
                <option value="">All</option>
                {['pending', 'approved', 'paid', 'rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <button className="admin-btn small" type="submit">Filter</button>
          </form>
        </div>
        {commissionRows.length === 0 ? <Empty>No commission records yet. Add a partner-reported conversion to create one.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Partner</th><th>Conversion</th><th>Amount</th><th>Status</th><th>Created</th><th>Approved</th><th>Paid</th><th>Payout ref</th><th>Action</th></tr></thead>
              <tbody>
                {commissionRows.map((c) => (
                  <tr key={c.id}>
                    <td>{c.partner.name}</td>
                    <td className="admin-mono">{c.conversion.externalId || c.conversionId.slice(0, 10)}<div className="admin-note">{shortDate(c.conversion.occurredAt)} · {money(Number(c.conversion.amount), c.conversion.currency)}</div></td>
                    <td>{money(Number(c.amount), c.currency)}</td>
                    <td><Badge value={c.status} /></td>
                    <td>{shortDate(c.createdAt)}</td>
                    <td>{c.approvedAt ? shortDate(c.approvedAt) : '—'}</td>
                    <td>{c.paidAt ? shortDate(c.paidAt) : '—'}</td>
                    <td>{c.payoutRef || '—'}</td>
                    <td>
                      {canWrite && (
                        <div className="admin-chip-row">
                          {c.status === 'pending' && (
                            <>
                              <form action={setCommissionStatusAction}>
                                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="approve" /><input type="hidden" name="returnTo" value="/admin/revenue" />
                                <ConfirmSubmit message="Approve this commission?" className="admin-btn small">Approve</ConfirmSubmit>
                              </form>
                              <form action={setCommissionStatusAction}>
                                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="reject" /><input type="hidden" name="returnTo" value="/admin/revenue" />
                                <ConfirmSubmit message="Reject this commission?" className="admin-btn small danger">Reject</ConfirmSubmit>
                              </form>
                            </>
                          )}
                          {c.status === 'approved' && (
                            <form action={setCommissionStatusAction} className="admin-inline">
                              <input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="pay" /><input type="hidden" name="returnTo" value="/admin/revenue" />
                              <label>Payout ref<input name="payoutRef" required placeholder="Bank / invoice ref" style={{ width: 120 }} /></label>
                              <ConfirmSubmit message="Mark this commission paid with this payout reference?" className="admin-btn small accent">Mark paid</ConfirmSubmit>
                            </form>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-note" style={{ marginTop: 10 }}>
          Settlement step: pending → approved → paid. Each step writes an audit record. Paid commissions cannot be rejected.
        </p>
      </section>
    </>
  );
}
