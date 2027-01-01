import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { saveCampaignAction, setCampaignStatusAction, deleteCampaignAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, dateTime, pageParam } from '@/components/admin-ui';

export const metadata = { title: 'Campaigns — Admin' };

const TEMPLATES = ['editorial_digest', 'festival_alert', 'event_roundup', 'plain_text'];
const SEGMENTS = ['all_subscribers', 'verified', 'weekly', 'daily'];

function localInput(d: Date | null | undefined) {
  if (!d) return '';
  const date = new Date(d);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export default async function AdminCampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('campaigns.read', '/admin/campaigns');
  const canWrite = accessHas(access, 'campaigns.write');
  const canSend = accessHas(access, 'campaigns.send');
  const [campaigns, editing, subscriberTotal] = await Promise.all([
    db.newsletterCampaign.findMany({
      include: { deliveries: { select: { status: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    params.edit ? db.newsletterCampaign.findUnique({ where: { id: params.edit } }) : Promise.resolve(null),
    db.newsletterSubscription.count({ where: { subscribed: true } }),
  ]);
  const webhookReady = Boolean(process.env.NEWSLETTER_WEBHOOK_URL);

  return (
    <>
      <PageHead
        title="Newsletter campaigns"
        intro="Create templates, choose a segment, preview, schedule and send. Sending needs NEWSLETTER_WEBHOOK_URL; without it the send action refuses and says why."
        crumbs={[{ label: 'Campaigns' }]}
        actions={<Link className="admin-btn ghost small" href="/admin/newsletters">Subscribers</Link>}
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Subscribed recipients</div><div className="value">{subscriberTotal}</div></div>
        <div className="admin-card admin-stat"><div className="label">Campaigns</div><div className="value">{campaigns.length}</div></div>
        <div className="admin-card admin-stat"><div className="label">Sent</div><div className="value">{campaigns.filter((c) => c.status === 'sent').length}</div></div>
        <div className="admin-card admin-stat"><div className="label">Send transport</div><div className="value" style={{ fontSize: 18 }}>{webhookReady ? 'Webhook ready' : 'Not configured'}</div><div className="note">{webhookReady ? 'Each delivery posts to NEWSLETTER_WEBHOOK_URL' : 'Set NEWSLETTER_WEBHOOK_URL to enable sending'}</div></div>
      </div>

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }} open={Boolean(editing)}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{editing ? `Edit campaign: ${editing.name}` : 'New campaign'}</summary>
          <form action={saveCampaignAction} className="admin-form" style={{ marginTop: 12 }}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input type="hidden" name="returnTo" value="/admin/campaigns" />
            <div className="admin-form-row">
              <label>Name *<input name="name" required defaultValue={editing?.name || ''} /></label>
              <label>Subject *<input name="subject" required defaultValue={editing?.subject || ''} /></label>
              <label>Preheader<input name="preheader" defaultValue={editing?.preheader || ''} /></label>
              <label>Template
                <select name="template" defaultValue={editing?.template || 'editorial_digest'}>
                  {TEMPLATES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </label>
              <label>Segment
                <select name="segment" defaultValue={editing?.segment || 'all_subscribers'}>
                  {SEGMENTS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </label>
              <label>Schedule (UTC)<input type="datetime-local" name="scheduledAt" defaultValue={localInput(editing?.scheduledAt)} /></label>
            </div>
            <label>Body / template content<textarea name="body" defaultValue={editing?.body || ''} placeholder="Newsletter copy or template blocks" /></label>
            <div className="admin-actions">
              <button className="admin-btn" type="submit">Save campaign</button>
              {editing && <Link className="admin-btn ghost" href="/admin/campaigns">Cancel edit</Link>}
            </div>
          </form>
          {editing && (
            <div className="admin-card" style={{ marginTop: 12 }}>
              <h3>Preview</h3>
              <p className="admin-note">Subject: <strong>{editing.subject}</strong></p>
              <p className="admin-note">Preheader: {editing.preheader || '—'}</p>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{editing.body || 'No content yet.'}</div>
            </div>
          )}
        </details>
      )}

      {campaigns.length === 0 ? (
        <Empty>No campaigns yet. Create one above.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Campaign</th><th>Segment</th><th>Status</th><th>Schedule / sent</th><th>Deliveries</th><th>Performance</th><th>Actions</th></tr></thead>
            <tbody>
              {campaigns.map((c) => {
                const counts = { sent: 0, failed: 0, queued: 0, bounced: 0, unsub: 0, opened: 0, clicked: 0 };
                for (const d of c.deliveries) {
                  if (d.status === 'sent') counts.sent += 1;
                  else if (d.status === 'failed') counts.failed += 1;
                  else counts.queued += 1;
                }
                const total = c.deliveries.length;
                return (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong><div className="admin-note">{c.subject}</div></td>
                    <td>{c.segment.replace(/_/g, ' ')}</td>
                    <td><Badge value={c.status} /></td>
                    <td>{c.status === 'sent' ? dateTime(c.sentAt) : c.scheduledAt ? dateTime(c.scheduledAt) : '—'}</td>
                    <td>{total > 0 ? <>{counts.sent} sent · {counts.failed} failed</> : <span className="admin-note">Not sent</span>}</td>
                    <td className="admin-note">
                      {total === 0 ? 'No delivery data' : (
                        <>Delivery {Math.round(((counts.sent + counts.failed) / total) * 100)}% · bounce {total ? Math.round((counts.bounced / total) * 100) : 0}% · click {counts.sent ? Math.round((counts.clicked / counts.sent) * 100) : 0}% · unsubscribe {total ? Math.round((counts.unsub / total) * 100) : 0}%</>
                      )}
                    </td>
                    <td>
                      <div className="admin-chip-row">
                        {canWrite && c.status !== 'sent' && <Link className="admin-btn ghost small" href={`/admin/campaigns?edit=${c.id}`}>Edit</Link>}
                        {canSend && c.status !== 'sent' && (
                          <>
                            <form action={setCampaignStatusAction}>
                              <input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="schedule" /><input type="hidden" name="returnTo" value="/admin/campaigns" />
                              <button className="admin-btn ghost small" type="submit">Schedule</button>
                            </form>
                            <form action={setCampaignStatusAction}>
                              <input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="send" /><input type="hidden" name="returnTo" value="/admin/campaigns" />
                              <ConfirmSubmit message={`Send "${c.subject}" to the ${c.segment.replace(/_/g, ' ')} segment now?`} className="admin-btn small accent">Send now</ConfirmSubmit>
                            </form>
                            {c.status === 'scheduled' && (
                              <form action={setCampaignStatusAction}>
                                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="pause" /><input type="hidden" name="returnTo" value="/admin/campaigns" />
                                <button className="admin-btn ghost small" type="submit">Pause</button>
                              </form>
                            )}
                          </>
                        )}
                        {canWrite && c.status !== 'sent' && (
                          <form action={deleteCampaignAction}>
                            <input type="hidden" name="id" value={c.id} /><input type="hidden" name="returnTo" value="/admin/campaigns" />
                            <ConfirmSubmit message="Delete this campaign?" className="admin-btn small danger">Delete</ConfirmSubmit>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-note" style={{ marginTop: 12 }}>
        Delivery, bounce, click and unsubscribe rates use recorded delivery rows. Opens and clicks need provider event callbacks; until those callbacks exist they show as zero.
        Scheduled campaigns are sent when the scheduled job runs; use Send now to deliver immediately.
      </p>
    </>
  );
}
