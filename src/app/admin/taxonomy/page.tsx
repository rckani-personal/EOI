import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import {
  saveCategoryAction, deleteCategoryAction, saveTopicAction, saveRegionAction, saveLanguageAction,
} from '@/app/admin/actions';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { PageHead, Empty, Notice } from '@/components/admin-ui';

export const metadata = { title: 'Taxonomy — Admin' };

export default async function AdminTaxonomyPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('taxonomy.read', '/admin/taxonomy');
  const canWrite = accessHas(access, 'taxonomy.write');
  const canDelete = accessHas(access, 'taxonomy.delete');

  const [categories, topics, regions, languages, articleCounts, topicCounts, regionCounts, languageCounts] = await Promise.all([
    db.category.findMany({ include: { parent: { select: { name: true } }, _count: { select: { children: true, articles: true } } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    db.topic.findMany({ include: { category: { select: { name: true } }, _count: { select: { articles: true } } }, orderBy: { name: 'asc' }, take: 200 }),
    db.region.findMany({ include: { parent: { select: { name: true } } }, orderBy: { name: 'asc' } }),
    db.language.findMany({ orderBy: { name: 'asc' } }),
    db.article.groupBy({ by: ['categoryId'], _count: { _all: true } }),
    db.articleTag.groupBy({ by: ['topicId'], _count: { _all: true } }),
    db.article.groupBy({ by: ['regionId'], _count: { _all: true } }),
    db.article.groupBy({ by: ['languageId'], _count: { _all: true } }),
  ]);

  const catUsage = new Map(articleCounts.map((row) => [row.categoryId, row._count._all]));
  const topicUsage = new Map(topicCounts.map((row) => [row.topicId, row._count._all]));
  const regionUsage = new Map(regionCounts.map((row) => [row.regionId, row._count._all]));
  const langUsage = new Map(languageCounts.map((row) => [row.languageId, row._count._all]));

  return (
    <>
      <PageHead
        title="Taxonomy and geography"
        intro="One shared taxonomy for stories, events, search and personalization: categories, subcategories, topics, regions and languages. Removing taxonomy that is still in use is blocked."
        crumbs={[{ label: 'Taxonomy' }]}
      />
      <Notice searchParams={params} />

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Categories</h2>
        {canWrite && (
          <form action={saveCategoryAction} className="admin-form" style={{ marginBottom: 12 }}>
            <input type="hidden" name="returnTo" value="/admin/taxonomy" />
            <div className="admin-form-row">
              <label>Name *<input name="name" required /></label>
              <label>Slug<input name="slug" placeholder="auto from name" /></label>
              <label>Parent
                <select name="parentId">
                  <option value="">Top level</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Sort order<input type="number" name="sortOrder" defaultValue={0} /></label>
              <label>Description<input name="description" /></label>
            </div>
            <div><button className="admin-btn small" type="submit">Add category</button></div>
          </form>
        )}
        {categories.length === 0 ? <Empty>No categories yet. Run the seed script or add one above.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Slug</th><th>Parent</th><th>Order</th><th className="num">Articles</th><th className="num">Children</th><th>Usage</th><th>Action</th></tr></thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong>{c.description && <div className="admin-note">{c.description}</div>}</td>
                    <td className="admin-mono">{c.slug}</td>
                    <td>{c.parent?.name || '—'}</td>
                    <td>{c.sortOrder}</td>
                    <td className="num">{catUsage.get(c.id) || 0}</td>
                    <td className="num">{c._count.children}</td>
                    <td>{(catUsage.get(c.id) || 0) > 0 ? <span className="admin-badge warn">In use</span> : <span className="admin-badge ok">Unused</span>}</td>
                    <td>
                      {canDelete && (catUsage.get(c.id) || 0) === 0 && c._count.children === 0 && (
                        <form action={deleteCategoryAction}>
                          <input type="hidden" name="id" value={c.id} /><input type="hidden" name="returnTo" value="/admin/taxonomy" />
                          <ConfirmSubmit message={`Delete category ${c.name}?`} className="admin-btn small danger">Delete</ConfirmSubmit>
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

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>Topics, art forms and cultural subjects</h2>
          {canWrite && (
            <form action={saveTopicAction} className="admin-form" style={{ marginBottom: 12 }}>
              <input type="hidden" name="returnTo" value="/admin/taxonomy" />
              <div className="admin-form-row">
                <label>Name *<input name="name" required /></label>
                <label>Slug<input name="slug" /></label>
                <label>Kind
                  <select name="kind" defaultValue="topic">
                    {['topic', 'art_form', 'festival', 'artist', 'institution', 'tradition'].map((k) => <option key={k} value={k}>{k.replace('_', ' ')}</option>)}
                  </select>
                </label>
                <label>Category
                  <select name="categoryId">
                    <option value="">None</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
              </div>
              <div><button className="admin-btn small" type="submit">Add topic</button></div>
            </form>
          )}
          {topics.length === 0 ? <Empty>No topics yet.</Empty> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Kind</th><th>Category</th><th className="num">Tagged</th></tr></thead>
                <tbody>
                  {topics.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.name}</strong><div className="admin-note admin-mono">{t.slug}</div></td>
                      <td>{t.kind.replace('_', ' ')}</td>
                      <td>{t.category?.name || '—'}</td>
                      <td className="num">{topicUsage.get(t.id) || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div>
          <section className="admin-card" style={{ marginBottom: 14 }}>
            <h2>Regions and countries</h2>
            {canWrite && (
              <form action={saveRegionAction} className="admin-form" style={{ marginBottom: 12 }}>
                <input type="hidden" name="returnTo" value="/admin/taxonomy" />
                <div className="admin-form-row">
                  <label>Name *<input name="name" required /></label>
                  <label>Slug<input name="slug" /></label>
                  <label>Parent
                    <select name="parentId">
                      <option value="">Top level</option>
                      {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </label>
                </div>
                <div><button className="admin-btn small" type="submit">Add region</button></div>
              </form>
            )}
            {regions.length === 0 ? <Empty>No regions yet.</Empty> : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Parent</th><th>Slug</th><th className="num">Stories</th></tr></thead>
                  <tbody>
                    {regions.slice(0, 60).map((r) => (
                      <tr key={r.id}>
                        <td>{r.name}</td>
                        <td>{r.parent?.name || '—'}</td>
                        <td className="admin-mono">{r.slug}</td>
                        <td className="num">{regionUsage.get(r.id) || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {regions.length > 60 && <p className="admin-note">Showing first 60 of {regions.length} regions.</p>}
          </section>

          <section className="admin-card">
            <h2>Languages</h2>
            {canWrite && (
              <form action={saveLanguageAction} className="admin-form" style={{ marginBottom: 12 }}>
                <input type="hidden" name="returnTo" value="/admin/taxonomy" />
                <div className="admin-form-row">
                  <label>Name *<input name="name" required /></label>
                  <label>Code *<input name="code" required maxLength={10} placeholder="ta" /></label>
                </div>
                <div><button className="admin-btn small" type="submit">Add language</button></div>
              </form>
            )}
            {languages.length === 0 ? <Empty>No languages yet.</Empty> : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Language</th><th>Code</th><th className="num">Stories</th></tr></thead>
                  <tbody>
                    {languages.map((l) => (
                      <tr key={l.id}>
                        <td>{l.name}</td>
                        <td className="admin-mono">{l.code}</td>
                        <td className="num">{langUsage.get(l.id) || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
      <p className="admin-note" style={{ marginTop: 12 }}><Link href="/admin/editorial">Go to editorial</Link> to assign this taxonomy to articles.</p>
    </>
  );
}
