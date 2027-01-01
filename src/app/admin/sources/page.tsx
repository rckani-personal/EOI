import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { saveSourceAction, toggleSourceAction, validateSourceAction, runSourceAction } from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, dateTime } from '@/components/admin-ui';

export const metadata = { title: 'Sources — Admin' };

const KINDS = ['RSS', 'ATOM', 'API', 'INSTITUTION', 'MANUAL'];

export default async function AdminSourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('content.read', '/admin/sources');
  const canWrite = accessHas(access, 'content.write');
  const canManage = accessHas(access, 'sources.manage');
  const canSync = accessHas(access, 'content.sync');

  const [sources, categories, languages, regions, editing] = await Promise.all([
    db.contentSource.findMany({ include: { health: true, jobs: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { name: 'asc' } }),
    db.category.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    db.language.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, code: true } }),
    db.region.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    params.edit ? db.contentSource.findUnique({ where: { id: params.edit } }) : Promise.resolve(null),
  ]);

  return (
    <>
      <PageHead
        title="Content sources"
        intro="Register approved feeds, map them to taxonomy, validate them and control synchronization. The ingester stores metadata and a short excerpt only, links to the publisher and keeps items as PENDING for review."
        crumbs={[{ label: 'Content', href: '/admin/content' }, { label: 'Sources' }]}
      />
      <Notice searchParams={params} />

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }} open={Boolean(editing)}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{editing ? `Edit source: ${editing.name}` : 'Register a source'}</summary>
          <form action={saveSourceAction} className="admin-form" style={{ marginTop: 12 }}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input type="hidden" name="returnTo" value="/admin/sources" />
            <div className="admin-form-row">
              <label>Name *<input name="name" required defaultValue={editing?.name || ''} /></label>
              <label>Website URL *<input name="url" required defaultValue={editing?.url || ''} placeholder="https://publisher.example" /></label>
              <label>Feed URL (RSS/Atom)<input name="feedUrl" defaultValue={editing?.feedUrl || ''} placeholder="https://publisher.example/feed" /></label>
            </div>
            <div className="admin-form-row">
              <label>Kind
                <select name="kind" defaultValue={editing?.kind || 'RSS'}>
                  {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </label>
              <label>Poll interval (minutes)<input type="number" name="pollIntervalMins" min={15} defaultValue={editing?.pollIntervalMins || 360} /></label>
              <label>Terms / permissions URL<input name="termsUrl" defaultValue={editing?.termsUrl || ''} /></label>
            </div>
            <div className="admin-form-row">
              <label>Category mapping
                <select name="categoryId" defaultValue={editing?.categoryId || ''}>
                  <option value="">None</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Language mapping
                <select name="languageId" defaultValue={editing?.languageId || ''}>
                  <option value="">None</option>
                  {languages.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.code})</option>)}
                </select>
              </label>
              <label>Region mapping
                <select name="regionId" defaultValue={editing?.regionId || ''}>
                  <option value="">None</option>
                  {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </label>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" name="isEnabled" defaultChecked={editing ? editing.isEnabled : true} style={{ width: 'auto' }} /> Source enabled for synchronization
            </label>
            <div className="admin-actions">
              <button className="admin-btn" type="submit">Save source</button>
              {editing && <Link className="admin-btn ghost" href="/admin/sources">Cancel edit</Link>}
            </div>
          </form>
        </details>
      )}

      {sources.length === 0 ? (
        <Empty>No content sources registered yet.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Source</th><th>Kind</th><th>Mapping</th><th>Status</th><th>Last run</th><th>Health</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {sources.map((s) => {
                const cat = categories.find((c) => c.id === s.categoryId)?.name;
                const lang = languages.find((l) => l.id === s.languageId)?.name;
                const region = regions.find((r) => r.id === s.regionId)?.name;
                const lastJob = s.jobs[0];
                return (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      <div className="admin-note">{s.feedUrl || s.url}</div>
                      {s.termsUrl && <div className="admin-note">Terms: <a href={s.termsUrl} target="_blank" rel="noopener noreferrer">{s.termsUrl.slice(0, 48)}</a></div>}
                    </td>
                    <td>{s.kind}<div className="admin-note">every {s.pollIntervalMins} min</div></td>
                    <td className="admin-note">{[cat, lang, region].filter(Boolean).join(' · ') || 'No mapping'}</td>
                    <td><Badge value={s.isEnabled ? 'active' : 'paused'} /></td>
                    <td>
                      {lastJob ? <><Badge value={lastJob.status} /><div className="admin-note">{dateTime(lastJob.createdAt)}</div><div className="admin-note">{lastJob.itemsAdded} added / {lastJob.itemsRead} read</div></> : <span className="admin-note">Never run</span>}
                    </td>
                    <td>
                      {s.health?.consecutiveErrors ? <span className="admin-badge bad">{s.health.consecutiveErrors} errors</span> : <span className="admin-badge ok">healthy</span>}
                      {(s.lastError || s.health?.lastError) && <div className="admin-note">{s.lastError || s.health?.lastError}</div>}
                    </td>
                    <td>
                      <div className="admin-chip-row">
                        {canWrite && <Link className="admin-btn ghost small" href={`/admin/sources?edit=${s.id}`}>Edit</Link>}
                        {canManage && (
                          <>
                            <form action={validateSourceAction}>
                              <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value="/admin/sources" />
                              <button className="admin-btn ghost small" type="submit">Validate</button>
                            </form>
                            <form action={toggleSourceAction}>
                              <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value="/admin/sources" />
                              <button className="admin-btn ghost small" type="submit">{s.isEnabled ? 'Disable' : 'Enable'}</button>
                            </form>
                          </>
                        )}
                        {canSync && s.isEnabled && (
                          <form action={runSourceAction}>
                            <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value="/admin/sources" />
                            <ConfirmSubmit message={`Fetch and import new items from ${s.name}?`} className="admin-btn small">Sync now</ConfirmSubmit>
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
        Ingestion respects the feed publisher&apos;s terms. Do not add feeds from sites that forbid syndication. New items stay pending until an editor publishes them.
      </p>
    </>
  );
}
