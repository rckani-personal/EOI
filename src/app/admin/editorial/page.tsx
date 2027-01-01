import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import {
  saveArticleAction, setArticleStatusAction, deleteArticleAction,
  savePlacementAction, togglePlacementAction, deletePlacementAction,
} from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Badge, Empty, Notice, Pager, pageParam, dateTime, shortDate } from '@/components/admin-ui';

export const metadata = { title: 'Editorial — Admin' };

const SLOTS = ['hero', 'featured', 'trending', 'regional', 'festival', 'editors_pick', 'recommended'];

function inputDate(d: Date | null | undefined) {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

export default async function AdminEditorialPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; edit?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('editorial.read', '/admin/editorial');
  const canWrite = accessHas(access, 'editorial.write');
  const canPublish = accessHas(access, 'editorial.publish');
  const canReview = accessHas(access, 'editorial.review');
  const canDelete = accessHas(access, 'editorial.delete');
  const page = pageParam(params.page);
  const perPage = 12;
  const q = (params.q || '').trim();
  const status = params.status || '';

  const where = {
    ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }, { author: { contains: q } }] } : {}),
    ...(status ? { status: status as 'PENDING' | 'REVIEW' | 'PUBLISHED' | 'REJECTED' } : {}),
  };
  const [total, articles, categories, regions, languages, editing, placements, latestFeatured] = await Promise.all([
    db.article.count({ where }),
    db.article.findMany({
      where,
      include: { category: true, workflow: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.category.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    db.region.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    db.language.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, code: true } }),
    params.edit ? db.article.findUnique({ where: { id: params.edit } }) : Promise.resolve(null),
    db.homepagePlacement.findMany({ orderBy: [{ slot: 'asc' }, { priority: 'desc' }], take: 40 }),
    db.article.findMany({ where: { status: 'PUBLISHED' }, select: { id: true, title: true }, orderBy: { updatedAt: 'desc' }, take: 100 }),
  ]);
  const returnTo = `/admin/editorial?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}) }).toString()}`;

  return (
    <>
      <PageHead
        title="Editorial CMS"
        intro="Create, review, schedule and publish stories. Aggregated items stay labelled as third-party content with source attribution."
        crumbs={[{ label: 'Editorial' }]}
        actions={accessHas(access, 'editorial.publish') ? (
          <>
            <Link className="admin-btn ghost small" href="/api/admin/export?resource=articles">Export articles CSV</Link>
            <Link className="admin-btn ghost small" href="/api/admin/export?resource=workflow">Export workflow CSV</Link>
          </>
        ) : undefined}
      />
      <Notice searchParams={params} />

      <form className="admin-inline" method="get" style={{ marginBottom: 14 }}>
        <label>Search<input name="q" defaultValue={q} placeholder="Title, slug or author" /></label>
        <label>Status
          <select name="status" defaultValue={status}>
            <option value="">All</option>
            <option value="PENDING">Pending</option>
            <option value="REVIEW">In review</option>
            <option value="PUBLISHED">Published</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </label>
        <button className="admin-btn small" type="submit">Filter</button>
        <Link className="admin-btn ghost small" href="/admin/editorial">Reset</Link>
      </form>

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }} open={Boolean(editing)}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{editing ? `Edit: ${editing.title}` : 'New article'}</summary>
          <form action={saveArticleAction} className="admin-form" style={{ marginTop: 12 }}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input type="hidden" name="returnTo" value={returnTo} />
            <div className="admin-form-row">
              <label>Title *<input name="title" required defaultValue={editing?.title || ''} /></label>
              <label>Slug<input name="slug" defaultValue={editing?.slug || ''} placeholder="auto from title" /></label>
              <label>Author<input name="author" defaultValue={editing?.author || ''} /></label>
            </div>
            <div className="admin-form-row">
              <label>Category
                <select name="categoryId" defaultValue={editing?.categoryId || ''}>
                  <option value="">None</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Region
                <select name="regionId" defaultValue={editing?.regionId || ''}>
                  <option value="">None</option>
                  {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </label>
              <label>Language
                <select name="languageId" defaultValue={editing?.languageId || ''}>
                  <option value="">None</option>
                  {languages.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.code})</option>)}
                </select>
              </label>
            </div>
            <label>Subtitle<input name="subtitle" defaultValue={editing?.subtitle || ''} /></label>
            <label>Excerpt / standfirst<textarea name="excerpt" defaultValue={editing?.excerpt || ''} /></label>
            <div className="admin-form-row">
              <label>Body / editor notes<textarea name="bodyNote" defaultValue="" placeholder="Editorial note for the workflow record" /></label>
              <label>Image URL<input name="imageUrl" defaultValue={editing?.imageUrl || ''} /></label>
              <label>Image credit<input name="imageCredit" defaultValue={editing?.imageCredit || ''} /></label>
            </div>
            <div className="admin-form-row">
              <label>SEO title<input name="seoTitle" defaultValue={editing?.seoTitle || ''} /></label>
              <label>SEO description<input name="seoDescription" defaultValue={editing?.seoDescription || ''} /></label>
            </div>
            <div className="admin-form-row">
              <label>Canonical URL<input name="canonicalUrl" defaultValue={editing?.canonicalUrl || ''} placeholder="https://expressionsofindia.com/stories/…" /></label>
              <label>Source URL<input name="sourceUrl" defaultValue={editing?.sourceUrl || ''} /></label>
              <label>Attribution<input name="attribution" defaultValue={editing?.attribution || ''} /></label>
            </div>
            <div className="admin-form-row">
              <label>Publish date<input type="date" name="publishedAt" defaultValue={inputDate(editing?.publishedAt)} /></label>
              <label>Original publication date<input type="date" name="originalPublishedAt" defaultValue={inputDate(editing?.originalPublishedAt)} /></label>
              <label style={{ alignContent: 'end' }}>
                <span><input type="checkbox" name="isOriginal" defaultChecked={editing ? editing.isOriginal : true} style={{ width: 'auto' }} /> Original editorial content (not aggregated)</span>
              </label>
            </div>
            <p className="admin-note">Aggregated third-party content needs a source URL and attribution text. Original editorial content stays labelled as original.</p>
            <div className="admin-actions">
              <button className="admin-btn" type="submit">Save article</button>
              {editing && <Link className="admin-btn ghost" href="/admin/editorial">Cancel edit</Link>}
            </div>
          </form>
        </details>
      )}

      {articles.length === 0 ? (
        <Empty>No articles in the database match this view. Imported source items and admin-created drafts appear here.</Empty>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Article</th><th>Status</th><th>Category</th><th>Origin</th><th>Updated</th><th>Workflow</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.title}</strong>
                    <div className="admin-note admin-mono">{a.slug}</div>
                    <div className="admin-note">{a.author || 'No author'}{a.sourceUrl ? <> · <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer">source</a></> : null}</div>
                  </td>
                  <td><Badge value={a.status} /></td>
                  <td>{a.category?.name || '—'}</td>
                  <td>{a.isOriginal ? <span className="admin-badge ok">Original</span> : <span className="admin-badge info">Aggregated</span>}</td>
                  <td>{shortDate(a.updatedAt)}</td>
                  <td>
                    {a.workflow[0] ? <><Badge value={a.workflow[0].status} /><div className="admin-note">{dateTime(a.workflow[0].createdAt)}</div></> : <span className="admin-note">—</span>}
                  </td>
                  <td>
                    <div className="admin-chip-row">
                      {canWrite && <Link className="admin-btn ghost small" href={`/admin/editorial?edit=${a.id}`}>Edit</Link>}
                      {canReview && a.status === 'PENDING' && (
                        <form action={setArticleStatusAction}>
                          <input type="hidden" name="id" value={a.id} /><input type="hidden" name="action" value="submit" /><input type="hidden" name="returnTo" value={returnTo} />
                          <button className="admin-btn small" type="submit">Submit for review</button>
                        </form>
                      )}
                      {canReview && a.status === 'REVIEW' && (
                        <>
                          <form action={setArticleStatusAction}>
                            <input type="hidden" name="id" value={a.id} /><input type="hidden" name="action" value="approve" /><input type="hidden" name="returnTo" value={returnTo} />
                            <button className="admin-btn small" type="submit">Approve</button>
                          </form>
                          <form action={setArticleStatusAction}>
                            <input type="hidden" name="id" value={a.id} /><input type="hidden" name="action" value="reject" /><input type="hidden" name="returnTo" value={returnTo} />
                            <ConfirmSubmit message="Reject this article?" className="admin-btn small danger">Reject</ConfirmSubmit>
                          </form>
                        </>
                      )}
                      {canPublish && a.status !== 'PUBLISHED' && a.status !== 'REJECTED' && (
                        <form action={setArticleStatusAction}>
                          <input type="hidden" name="id" value={a.id} /><input type="hidden" name="action" value="publish" /><input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit message="Publish this article now?" className="admin-btn small accent">Publish</ConfirmSubmit>
                        </form>
                      )}
                      {canPublish && a.status === 'PUBLISHED' && (
                        <form action={setArticleStatusAction}>
                          <input type="hidden" name="id" value={a.id} /><input type="hidden" name="action" value="archive" /><input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit message="Archive this article?" className="admin-btn small ghost">Archive</ConfirmSubmit>
                        </form>
                      )}
                      {canDelete && a.status !== 'PUBLISHED' && (
                        <form action={deleteArticleAction}>
                          <input type="hidden" name="id" value={a.id} /><input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit message="Delete this article permanently?" className="admin-btn small danger">Delete</ConfirmSubmit>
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
      <Pager page={page} pages={Math.ceil(total / perPage)} total={total} basePath="/admin/editorial" params={{ ...(q ? { q } : {}), ...(status ? { status } : {}) }} />

      <section className="admin-card" style={{ marginTop: 20 }}>
        <h2>Homepage placements</h2>
        <p className="admin-note">
          Configure slots for hero, featured, trending, regional, festival, editor&apos;s pick and recommended stories.
          Placements are stored here for the editorial team. The public homepage currently renders its own curated hero,
          and featured placements are linked from this console.
        </p>
        {canPublish && (
          <form action={savePlacementAction} className="admin-form" style={{ margin: '12px 0' }}>
            <input type="hidden" name="returnTo" value="/admin/editorial#placements" />
            <div className="admin-form-row">
              <label>Slot
                <select name="slot" required>
                  {SLOTS.map((slot) => <option key={slot} value={slot}>{slot.replace('_', ' ')}</option>)}
                </select>
              </label>
              <label>Title override<input name="title" placeholder="Optional title" /></label>
              <label>Article
                <select name="articleId">
                  <option value="">None</option>
                  {latestFeatured.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                </select>
              </label>
              <label>Link URL<input name="linkUrl" placeholder="https://…" /></label>
              <label>Priority<input type="number" name="priority" defaultValue={0} /></label>
              <label>Ends<input type="date" name="endsAt" /></label>
            </div>
            <div><button className="admin-btn small" type="submit">Add placement</button></div>
          </form>
        )}
        <div id="placements" />
        {placements.length === 0 ? (
          <Empty>No homepage placements configured yet.</Empty>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Slot</th><th>Title / article</th><th>Link</th><th>Priority</th><th>Active</th><th>Ends</th><th>Action</th></tr></thead>
              <tbody>
                {placements.map((p) => (
                  <tr key={p.id}>
                    <td><Badge value={p.slot} /></td>
                    <td>{p.title || latestFeatured.find((a) => a.id === p.articleId)?.title || p.articleId || '—'}</td>
                    <td>{p.linkUrl ? <a href={p.linkUrl} target="_blank" rel="noopener noreferrer">{p.linkUrl.slice(0, 40)}</a> : '—'}</td>
                    <td>{p.priority}</td>
                    <td><Badge value={p.isActive ? 'active' : 'paused'} /></td>
                    <td>{shortDate(p.endsAt)}</td>
                    <td>
                      {canPublish && (
                        <div className="admin-chip-row">
                          <form action={togglePlacementAction}>
                            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="returnTo" value="/admin/editorial" />
                            <button className="admin-btn ghost small" type="submit">{p.isActive ? 'Pause' : 'Activate'}</button>
                          </form>
                          <form action={deletePlacementAction}>
                            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="returnTo" value="/admin/editorial" />
                            <ConfirmSubmit message="Remove this placement?" className="admin-btn small danger">Remove</ConfirmSubmit>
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
      </section>
    </>
  );
}
