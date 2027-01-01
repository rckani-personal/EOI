import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { saveAffiliateLinkAction, toggleAffiliateLinkAction, saveConversionAction, setConversionStatusAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, dateTime, money, pageParam, Pager, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Affiliates — Admin' };

export default async function AdminAffiliatesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; settled?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('affiliates.read', '/admin/affiliates');
  const canWrite = accessHas(access, 'affiliates.write');
  const page = pageParam(params.page);
  const perPage = 15;

  const [partners, links, totalConversions, conversions, events, clickCount] = await Promise.all([
    db.affiliatePartner.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, isActive: true } }),
    db.affiliateLink.findMany({ include: { partner: { select: { name: true } }, event: { select: { title: true, slug: true } } }, orderBy: { createdAt: 'desc' }, take: 60 }),
    db.affiliateConversion.count(),
    db.affiliateConversion.findMany({
      include: { partner: { select: { name: true } }, event: { select: { title: true } }, commission: true },
      orderBy: { occurredAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.event.findMany({ where: { startAt: { gte: new Date(Date.now() - 86400000) } }, select: { id: true, title: true }, orderBy: { startAt: 'asc' }, take: 100 }),
    db.eventClick.count(),
  ]);

  return (
    <>
      <PageHead
        title="Affiliates and conversions"
        intro="Referral links, campaign links and conversion records. A conversion is never marked confirmed without partner confirmation; enter partner-reported transactions only."
        crumbs={[{ label: 'Affiliates' }]}
        actions={
          <>
            {accessHas(access, 'partners.read') && <Link className="admin-btn ghost small" href="/admin/partners">Partners</Link>}
            <Link className="admin-btn ghost small" href="/api/admin/export?resource=conversions">Export conversions CSV</Link>
          </>
        }
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Tracked clicks</div><div className="value">{clickCount}</div><div className="note">Event registration link clicks</div></div>
        <div className="admin-card admin-stat"><div className="label">Conversions</div><div className="value">{totalConversions}</div><div className="note">All statuses</div></div>
        <div className="admin-card admin-stat"><div className="label">Active links</div><div className="value">{links.filter((l) => l.isActive).length}</div><div className="note">{links.length} recorded</div></div>
        <div className="admin-card admin-stat"><div className="label">Partners</div><div className="value">{partners.length}</div><div className="note">{partners.filter((p) => p.isActive).length} active</div></div>
      </div>

      {partners.length === 0 && (
        <div className="admin-alert warn">No partners exist yet. Add Eventbrite or another partner on the <Link href="/admin/partners">Partners</Link> page before adding links or conversions.</div>
      )}

      {canWrite && partners.length > 0 && (
        <div className="admin-grid-2" style={{ marginBottom: 16 }}>
          <details className="admin-card">
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Add referral or campaign link</summary>
            <form action={saveAffiliateLinkAction} className="admin-form" style={{ marginTop: 12 }}>
              <input type="hidden" name="returnTo" value="/admin/affiliates" />
              <div className="admin-form-row">
                <label>Partner *
                  <select name="partnerId" required>
                    {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label>Label *<input name="label" required placeholder="e.g. Eventbrite tickets" /></label>
                <label>Campaign<input name="campaign" placeholder="Optional campaign name" /></label>
                <label>Event
                  <select name="eventId">
                    <option value="">None</option>
                    {events.map((e) => <option key={e.id} value={e.id}>{e.title.slice(0, 60)}</option>)}
                  </select>
                </label>
              </div>
              <label>Target URL *<input name="targetUrl" required placeholder="https://www.eventbrite.com/e/…" /></label>
              <label>Tracking URL *<input name="trackingUrl" required placeholder="https://eventbrite.evyy.net/c/…?u=…" /></label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="isActive" defaultChecked style={{ width: 'auto' }} /> Active</label>
              <div><button className="admin-btn small" type="submit">Save link</button></div>
            </form>
          </details>

          <details className="admin-card">
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Record a partner-reported conversion</summary>
            <form action={saveConversionAction} className="admin-form" style={{ marginTop: 12 }}>
              <input type="hidden" name="returnTo" value="/admin/affiliates" />
              <div className="admin-form-row">
                <label>Partner *
                  <select name="partnerId" required>
                    {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label>Partner transaction id<input name="externalId" placeholder="Unique id from partner report" /></label>
                <label>Event
                  <select name="eventId">
                    <option value="">None</option>
                    {events.map((e) => <option key={e.id} value={e.id}>{e.title.slice(0, 60)}</option>)}
                  </select>
                </label>
                <label>Amount *<input name="amount" type="number" step="0.01" min="0" required /></label>
                <label>Currency<input name="currency" defaultValue="INR" maxLength={3} /></label>
                <label>Status
                  <select name="status" defaultValue="pending">
                    {['pending', 'approved', 'rejected', 'paid'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              </div>
              <div className="admin-form-row">
                <label>Exchange rate to INR<input name="exchangeRate" type="number" step="0.00000001" placeholder="Only for non-INR" /></label>
                <label>Base amount (INR)<input name="baseAmount" type="number" step="0.01" placeholder="Optional converted amount" /></label>
                <label>Exchange rate source<input name="exchangeRateSource" placeholder="e.g. RBI reference rate" /></label>
                <label>Occurred on<input type="date" name="occurredAt" /></label>
              </div>
              <label>Note<textarea name="note" style={{ minHeight: 46 }} /></label>
              <p className="admin-note">When a rate is entered, this form records the source and timestamp with the conversion. Amounts without conversion stay in their own currency.</p>
              <div><button className="admin-btn small" type="submit">Record conversion</button></div>
            </form>
          </details>
        </div>
      )}

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Referral links</h2>
        {links.length === 0 ? <Empty>No affiliate links yet.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Label</th><th>Partner</th><th>Event</th><th>Campaign</th><th>Tooling URL</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {links.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.label}</strong><div className="admin-note"><a href={l.targetUrl} target="_blank" rel="noopener noreferrer">target</a></div></td>
                    <td>{l.partner.name}</td>
                    <td>{l.event ? <Link href={`/events/${l.event.slug}`}>{l.event.title.slice(0, 40)}</Link> : '—'}</td>
                    <td>{l.campaign || '—'}</td>
                    <td className="admin-mono" style={{ maxWidth: 260, overflowWrap: 'anywhere' }}>{l.trackingUrl}</td>
                    <td><Badge value={l.isActive ? 'active' : 'paused'} /></td>
                    <td>
                      {canWrite && (
                        <form action={toggleAffiliateLinkAction}>
                          <input type="hidden" name="id" value={l.id} /><input type="hidden" name="returnTo" value="/admin/affiliates" />
                          <button className="admin-btn ghost small" type="submit">{l.isActive ? 'Pause' : 'Activate'}</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-card">
        <h2>Conversion records</h2>
        {conversions.length === 0 ? <Empty>No conversions recorded yet. Conversions only appear here after partner reports are entered.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Partner</th><th>Transaction</th><th>Amount</th><th>Commission</th><th>Status</th><th>Occurred</th><th>Verified</th><th>Action</th></tr></thead>
              <tbody>
                {conversions.map((c) => (
                  <tr key={c.id}>
                    <td>{c.partner.name}{c.event && <div className="admin-note">{c.event.title.slice(0, 40)}</div>}</td>
                    <td className="admin-mono">{c.externalId || '—'}</td>
                    <td>{money(Number(c.amount), c.currency)}{c.baseAmount !== null && <div className="admin-note">Base {money(Number(c.baseAmount), 'INR')}{c.exchangeRate ? ` @ ${Number(c.exchangeRate)}` : ''}</div>}{c.exchangeRateSource && <div className="admin-note">{c.exchangeRateSource}</div>}</td>
                    <td>{c.commission ? <>{money(Number(c.commission.amount), c.commission.currency)} <Badge value={c.commission.status} /></> : '—'}</td>
                    <td><Badge value={c.status} /></td>
                    <td>{shortDate(c.occurredAt)}</td>
                    <td>{c.verifiedAt ? dateTime(c.verifiedAt) : '—'}</td>
                    <td>
                      {canWrite && c.status !== 'paid' && (
                        <div className="admin-chip-row">
                          {c.status === 'pending' && (
                            <>
                              <form action={setConversionStatusAction}>
                                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value="approved" /><input type="hidden" name="returnTo" value={`/admin/affiliates?page=${page}`} />
                                <ConfirmSubmit message="Confirm this conversion as approved using the partner report?" className="admin-btn small">Approve</ConfirmSubmit>
                              </form>
                              <form action={setConversionStatusAction}>
                                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value="rejected" /><input type="hidden" name="returnTo" value={`/admin/affiliates?page=${page}`} />
                                <ConfirmSubmit message="Reject this conversion?" className="admin-btn small danger">Reject</ConfirmSubmit>
                              </form>
                            </>
                          )}
                          {c.status === 'approved' && (
                            <form action={setConversionStatusAction}>
                              <input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value="paid" /><input type="hidden" name="returnTo" value={`/admin/affiliates?page=${page}`} />
                              <ConfirmSubmit message="Mark this conversion paid?" className="admin-btn small accent">Mark paid</ConfirmSubmit>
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
        <Pager page={page} pages={Math.ceil(totalConversions / perPage)} total={totalConversions} basePath="/admin/affiliates" />
      </section>
    </>
  );
}
