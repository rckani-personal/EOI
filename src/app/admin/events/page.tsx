import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import {
  saveEventAction, setEventApprovalAction, updateEventStatusAction, toggleEventFeaturedAction,
  deleteEventAction, syncEventsAction, retryEventJobAction, saveEventSourceAction, toggleEventSourceAction,
} from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, Pager, pageParam, dateTime, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Events — Admin' };

function localInput(d: Date | null | undefined) {
  if (!d) return '';
  const date = new Date(d);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; country?: string; category?: string; status?: string; approval?: string; source?: string; page?: string; edit?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('events.read', '/admin/events');
  const canWrite = accessHas(access, 'events.write');
  const canApprove = accessHas(access, 'events.approve');
  const canDelete = accessHas(access, 'events.delete');
  const canSync = accessHas(access, 'events.sync');
  const page = pageParam(params.page);
  const perPage = 15;

  const where = {
    ...(params.q ? { OR: [{ title: { contains: params.q } }, { slug: { contains: params.q } }, { sourceName: { contains: params.q } }] } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.approval ? { approvalStatus: params.approval } : {}),
    ...(params.category ? { categoryId: params.category } : {}),
    ...(params.source ? { sourceName: params.source } : {}),
    ...(params.country ? { venue: { country: params.country } } : {}),
  };

  const [total, events, categories, countryRows, sourceNames, editing, pendingCount, failedJobs, sources, jobs, mapEvents] = await Promise.all([
    db.event.count({ where }),
    db.event.findMany({
      where,
      include: { category: true, venue: true, organizer: true },
      orderBy: { startAt: 'asc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.eventCategory.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    db.eventVenue.findMany({ distinct: ['country'], select: { country: true }, orderBy: { country: 'asc' } }),
    db.event.findMany({ distinct: ['sourceName'], select: { sourceName: true } }),
    params.edit ? db.event.findUnique({ where: { id: params.edit }, include: { venue: true, organizer: true } }) : Promise.resolve(null),
    db.event.count({ where: { approvalStatus: 'pending' } }),
    db.eventIngestionJob.count({ where: { status: 'failed' } }),
    db.eventSource.findMany({ orderBy: { name: 'asc' } }),
    db.eventIngestionJob.findMany({ include: { source: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 12 }),
    db.event.findMany({
      where: { venue: { isNot: null }, startAt: { gte: new Date(Date.now() - 86400000) } },
      select: { slug: true, title: true, venue: { select: { lat: true, lng: true, city: true, country: true } } },
      take: 400,
    }),
  ]);

  const coords = mapEvents.filter((e) => e.venue && e.venue.lat !== null && e.venue.lng !== null) as { slug: string; title: string; venue: { lat: number; lng: number; city: string; country: string } }[];
  const returnTo = `/admin/events?${new URLSearchParams(Object.entries(params).filter(([k, v]) => v && k !== 'edit' && k !== 'done' && k !== 'error') as [string, string][]).toString()}`;

  return (
    <>
      <PageHead
        title="Global events administration"
        intro="Review, edit, approve and feature events. Hourly synchronization runs from the Eventbrite public search; manual events enter the approval queue first."
        crumbs={[{ label: 'Events' }]}
        actions={
          <>
            {canSync && (
              <form action={syncEventsAction}>
                <input type="hidden" name="returnTo" value="/admin/events" />
                <ConfirmSubmit message="Run event synchronization now? This calls Eventbrite public search and updates the catalog." className="admin-btn accent small">Sync events now</ConfirmSubmit>
              </form>
            )}
            <Link className="admin-btn ghost small" href="/api/admin/export?resource=events">Export events CSV</Link>
          </>
        }
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 14 }}>
        <div className="admin-card admin-stat"><div className="label">Events in view</div><div className="value">{total}</div><div className="note">Filtered total</div></div>
        <div className="admin-card admin-stat"><div className="label">Pending approval</div><div className="value">{pendingCount}</div><div className="note">Manual and reviewed items</div></div>
        <div className="admin-card admin-stat"><div className="label">Event sources</div><div className="value">{sources.length}</div><div className="note">{sources.filter((s) => s.isEnabled).length} enabled</div></div>
        <div className="admin-card admin-stat"><div className="label">Failed jobs</div><div className="value">{failedJobs}</div><div className="note">Retry from job history below</div></div>
      </div>

      <form className="admin-inline" method="get" style={{ marginBottom: 16 }}>
        <label>Search<input name="q" defaultValue={params.q || ''} placeholder="Title, slug or source" /></label>
        <label>Country
          <select name="country" defaultValue={params.country || ''}>
            <option value="">All</option>
            {countryRows.map((c) => <option key={c.country} value={c.country}>{c.country}</option>)}
          </select>
        </label>
        <label>Category
          <select name="category" defaultValue={params.category || ''}>
            <option value="">All</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Status
          <select name="status" defaultValue={params.status || ''}>
            <option value="">All</option>
            {['scheduled', 'postponed', 'cancelled', 'completed'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>Approval
          <select name="approval" defaultValue={params.approval || ''}>
            <option value="">All</option>
            {['pending', 'approved', 'rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>Source
          <select name="source" defaultValue={params.source || ''}>
            <option value="">All</option>
            {sourceNames.filter((s) => s.sourceName).map((s) => <option key={s.sourceName} value={s.sourceName as string}>{s.sourceName}</option>)}
          </select>
        </label>
        <button className="admin-btn small" type="submit">Filter</button>
        <Link className="admin-btn ghost small" href="/admin/events">Reset</Link>
      </form>

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Geographical distribution</h2>
        <p className="admin-note">Coordinate plot of {coords.length} upcoming event(s) with latitude and longitude. This is a schematic plot, not a tile map.</p>
        {coords.length === 0 ? (
          <Empty>No upcoming events have coordinates yet.</Empty>
        ) : (
          <svg viewBox="0 0 720 300" role="img" aria-label="Event coordinate plot" style={{ width: '100%', maxWidth: 900, height: 'auto', background: '#fbf7ef', border: '1px solid var(--ad-line)', borderRadius: 10 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <line key={`h${i}`} x1="0" x2="720" y1={i * 60} y2={i * 60} stroke="#ece3d3" strokeWidth="1" />
            ))}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
              <line key={`v${i}`} x1={i * 65.45} x2={i * 65.45} y1="0" y2="300" stroke="#ece3d3" strokeWidth="1" />
            ))}
            <text x="8" y="14" fontSize="10" fill="#8b7d68">90°N</text>
            <text x="8" y="294" fontSize="10" fill="#8b7d68">90°S</text>
            {coords.map((e) => {
              const x = ((e.venue.lng + 180) / 360) * 720;
              const y = ((90 - e.venue.lat) / 180) * 300;
              return (
                <g key={e.slug}>
                  <circle cx={x} cy={y} r="4.5" fill="#b8612e" fillOpacity="0.75">
                    <title>{e.title} — {e.venue.city}, {e.venue.country}</title>
                  </circle>
                </g>
              );
            })}
          </svg>
        )}
      </section>

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }} open={Boolean(editing)}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{editing ? `Edit event: ${editing.title}` : 'Add event manually'}</summary>
          <form action={saveEventAction} className="admin-form" style={{ marginTop: 12 }}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input type="hidden" name="returnTo" value={returnTo} />
            <div className="admin-form-row">
              <label>Title *<input name="title" required defaultValue={editing?.title || ''} /></label>
              <label>Slug<input name="slug" defaultValue={editing?.slug || ''} placeholder="auto from title" /></label>
              <label>Category
                <select name="categoryId" defaultValue={editing?.categoryId || ''}>
                  <option value="">None</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Or new category<input name="categoryName" placeholder="e.g. Classical Dance" /></label>
            </div>
            <div className="admin-form-row">
              <label>Start (UTC) *<input type="datetime-local" name="startAt" required defaultValue={localInput(editing?.startAt)} /></label>
              <label>End (UTC)<input type="datetime-local" name="endAt" defaultValue={localInput(editing?.endAt)} /></label>
              <label>Local time zone<input name="timeZone" defaultValue={editing?.timeZone || ''} placeholder="Asia/Kolkata" /></label>
              <label>Status
                <select name="status" defaultValue={editing?.status || 'scheduled'}>
                  {['scheduled', 'postponed', 'cancelled', 'completed'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <div className="admin-form-row">
              <label>Venue<input name="venueName" defaultValue={editing?.venue?.name || ''} /></label>
              <label>Address<input name="address" defaultValue={editing?.venue?.address || ''} /></label>
              <label>City<input name="city" defaultValue={editing?.venue?.city || ''} /></label>
              <label>State / region<input name="state" defaultValue={editing?.venue?.state || ''} /></label>
              <label>Country<input name="country" defaultValue={editing?.venue?.country || ''} /></label>
              <label>Latitude<input name="lat" type="number" step="any" defaultValue={editing?.venue?.lat ?? ''} /></label>
              <label>Longitude<input name="lng" type="number" step="any" defaultValue={editing?.venue?.lng ?? ''} /></label>
            </div>
            <div className="admin-form-row">
              <label>Organizer<input name="organizerName" defaultValue={editing?.organizer?.name || ''} /></label>
              <label>Organizer website<input name="organizerWebsite" defaultValue={editing?.organizer?.website || ''} /></label>
              <label>Image URL<input name="imageUrl" defaultValue={editing?.imageUrl || ''} /></label>
              <label>Price (verified)<input name="price" defaultValue={editing?.price || ''} placeholder="Free / ₹500" /></label>
              <label>Currency<input name="currency" defaultValue={editing?.currency || 'INR'} maxLength={3} /></label>
            </div>
            <label>Description<textarea name="description" defaultValue={editing?.description || ''} /></label>
            <label>Editorial summary (AI or editor)<textarea name="editorialSummary" defaultValue={editing?.editorialSummary || ''} /></label>
            <div className="admin-form-row">
              <label>Registration URL<input name="registrationUrl" defaultValue={editing?.registrationUrl || ''} /></label>
              <label>Official source URL<input name="officialSourceUrl" defaultValue={editing?.officialSourceUrl || editing?.externalInfoUrl || ''} /></label>
              <label>Affiliate / commission URL<input name="affiliateUrl" defaultValue={editing?.affiliateUrl || ''} /></label>
            </div>
            <div className="admin-form-row">
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="isVirtual" defaultChecked={editing?.isVirtual || false} style={{ width: 'auto' }} /> Virtual event</label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="isSponsored" defaultChecked={editing?.isSponsored || false} style={{ width: 'auto' }} /> Sponsored (disclosed on the public page)</label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="isFeatured" defaultChecked={editing?.isFeatured || false} style={{ width: 'auto' }} /> Featured</label>
            </div>
            <div className="admin-actions">
              <button className="admin-btn" type="submit">Save event</button>
              {editing && <Link className="admin-btn ghost" href="/admin/events">Cancel edit</Link>}
            </div>
          </form>
        </details>
      )}

      {events.length === 0 ? (
        <Empty>No events match these filters. Run event synchronization or add an event manually.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Event</th><th>When</th><th>Where</th><th>Category</th><th>Approval</th><th>Status</th><th>Source</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <strong>{ev.isFeatured ? '★ ' : ''}{ev.title}</strong>
                    <div className="admin-note"><Link href={`/events/${ev.slug}`}>/events/{ev.slug}</Link></div>
                    {ev.registrationUrl && <div className="admin-note"><a href={ev.registrationUrl} target="_blank" rel="noopener noreferrer">Registration link</a>{ev.affiliateUrl ? ' · commission link set' : ''}</div>}
                  </td>
                  <td>{shortDate(ev.startAt)}<div className="admin-note">{ev.timeZone || 'UTC'}</div></td>
                  <td>{ev.venue ? <>{ev.venue.city}, {ev.venue.country}</> : ev.isVirtual ? 'Online' : '—'}<div className="admin-note">{ev.venue?.name}</div></td>
                  <td>{ev.category?.name || '—'}</td>
                  <td><Badge value={ev.approvalStatus} /></td>
                  <td><Badge value={ev.status} /></td>
                  <td>{ev.sourceName || '—'}<div className="admin-note">Verified {shortDate(ev.lastVerifiedAt)}</div></td>
                  <td>
                    <div className="admin-chip-row">
                      {canWrite && <Link className="admin-btn ghost small" href={`/admin/events?edit=${ev.id}`}>Edit</Link>}
                      {canApprove && ev.approvalStatus !== 'approved' && (
                        <form action={setEventApprovalAction}>
                          <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="decision" value="approve" /><input type="hidden" name="returnTo" value={returnTo} />
                          <button className="admin-btn small" type="submit">Approve</button>
                        </form>
                      )}
                      {canApprove && ev.approvalStatus === 'approved' && ev.status === 'scheduled' && (
                        <>
                          <form action={toggleEventFeaturedAction}>
                            <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="returnTo" value={returnTo} />
                            <button className="admin-btn ghost small" type="submit">{ev.isFeatured ? 'Unfeature' : 'Feature'}</button>
                          </form>
                          <form action={updateEventStatusAction}>
                            <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="status" value="cancelled" /><input type="hidden" name="returnTo" value={returnTo} />
                            <ConfirmSubmit message="Mark this event as cancelled?" className="admin-btn small ghost">Cancel</ConfirmSubmit>
                          </form>
                        </>
                      )}
                      {canApprove && ev.status === 'cancelled' && (
                        <form action={updateEventStatusAction}>
                          <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="status" value="postponed" /><input type="hidden" name="returnTo" value={returnTo} />
                          <button className="admin-btn ghost small" type="submit">Postpone</button>
                        </form>
                      )}
                      {canApprove && ev.approvalStatus === 'pending' && (
                        <form action={setEventApprovalAction}>
                          <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="decision" value="reject" /><input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit message="Reject this event?" className="admin-btn small danger">Reject</ConfirmSubmit>
                        </form>
                      )}
                      {canDelete && (
                        <form action={deleteEventAction}>
                          <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit message="Delete this event? Events with a commission link are archived instead." className="admin-btn small danger">Delete</ConfirmSubmit>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={Math.ceil(total / perPage)} total={total} basePath="/admin/events" params={{ q: params.q, country: params.country, category: params.category, status: params.status, approval: params.approval, source: params.source }} />

      <section className="admin-card" style={{ marginTop: 20 }}>
        <h2>Event sources and synchronization</h2>
        {sources.length === 0 ? (
          <Empty>No event sources registered.</Empty>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Source</th><th>Kind</th><th>Interval</th><th>Status</th><th>Last sync</th><th>Last error</th><th>Quota</th><th>Action</th></tr></thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.name}</strong><div className="admin-note">{s.feedUrl}</div></td>
                    <td>{s.kind}</td>
                    <td>{s.pollIntervalMins} min</td>
                    <td><Badge value={s.isEnabled ? 'active' : 'paused'} />{s.consecutiveErrors >= 3 && <div className="admin-note" style={{ color: 'var(--ad-bad)' }}>Alert: {s.consecutiveErrors} failures</div>}</td>
                    <td>{dateTime(s.lastSyncAt)}</td>
                    <td>{s.lastError || '—'}</td>
                    <td>{s.quotaLimit ? <>{s.quotaUsed ?? 0} / {s.quotaLimit}</> : <span className="admin-note">Not reported</span>}</td>
                    <td>
                      {canSync && (
                        <form action={toggleEventSourceAction}>
                          <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value="/admin/events" />
                          <button className="admin-btn ghost small" type="submit">{s.isEnabled ? 'Disable' : 'Enable'}</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {canSync && (
          <details style={{ marginTop: 10 }}>
            <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Register or edit an event source</summary>
            <form action={saveEventSourceAction} className="admin-form" style={{ marginTop: 10 }}>
              <input type="hidden" name="returnTo" value="/admin/events" />
              <div className="admin-form-row">
                <label>Name *<input name="name" required /></label>
                <label>Kind<input name="kind" defaultValue="eventbrite" /></label>
                <label>Feed / API URL<input name="feedUrl" /></label>
                <label>Poll interval (minutes)<input type="number" name="pollIntervalMins" min={15} defaultValue={60} /></label>
                <label>Quota limit<input type="number" name="quotaLimit" min={0} /></label>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="isEnabled" defaultChecked style={{ width: 'auto' }} /> Enabled</label>
              </div>
              <div><button className="admin-btn small" type="submit">Save event source</button></div>
            </form>
          </details>
        )}

        <h3 style={{ marginTop: 16 }}>Event job history</h3>
        {jobs.length === 0 ? (
          <Empty>No event ingestion jobs yet. Use Sync events now to record the first job.</Empty>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Started</th><th>Source</th><th>Status</th><th className="num">Attempts</th><th className="num">Read</th><th className="num">Accepted</th><th className="num">Rejected</th><th className="num">Duplicates</th><th>Error</th><th>Action</th></tr></thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>{dateTime(job.createdAt)}</td>
                    <td>{job.source.name}</td>
                    <td><Badge value={job.status} /></td>
                    <td className="num">{job.attempts}</td>
                    <td className="num">{job.itemsRead}</td>
                    <td className="num">{job.itemsAccepted}</td>
                    <td className="num">{job.itemsRejected}</td>
                    <td className="num">{job.itemsDuplicate}</td>
                    <td>{job.error || '—'}</td>
                    <td>
                      {canSync && job.status === 'failed' && (
                        <form action={retryEventJobAction}>
                          <input type="hidden" name="id" value={job.id} /><input type="hidden" name="returnTo" value="/admin/events" />
                          <ConfirmSubmit message="Retry this event sync job now?" className="admin-btn small">Retry</ConfirmSubmit>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-note" style={{ marginTop: 10 }}>
          Hourly synchronization is controlled by the app scheduler. Eventbrite terms and request gaps are respected by the ingester.
        </p>
      </section>
    </>
  );
}
