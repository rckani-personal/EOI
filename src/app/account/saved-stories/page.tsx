import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { pageUser } from '@/lib/session';
import { libraryBySlug } from '@/lib/library';
import {
  assignCollectionAction,
  createCollectionAction,
  deleteCollectionAction,
  removeStoryAction,
  updateCollectionAction,
} from '@/app/account/actions';

export const metadata = { title: 'My Saved Stories — Expressions of India' };

export default async function SavedStoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string; q?: string; category?: string; region?: string; collection?: string; sort?: string; type?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/saved-stories');
  const q = (params.q || '').trim().toLowerCase();
  const category = params.category || '';
  const region = params.region || '';
  const collection = params.collection || '';
  const sort = params.sort === 'oldest' ? 'oldest' : 'newest';
  const rows = rec.savedStories
    .map((s) => ({ ...s, story: libraryBySlug[s.slug] }))
    .filter((s) => s.story)
    .filter((s) => {
      const st = s.story!;
      if (q && !`${st.title} ${st.excerpt} ${st.category} ${st.region}`.toLowerCase().includes(q)) return false;
      if (category && st.category !== category) return false;
      if (region && st.region !== region) return false;
      if (collection === 'none' && s.collectionId !== null) return false;
      if (collection && collection !== 'none' && s.collectionId !== collection) return false;
      return true;
    })
    .sort((a, b) => (sort === 'oldest' ? a.savedAt.localeCompare(b.savedAt) : b.savedAt.localeCompare(a.savedAt)));
  const categoriesList = [...new Set(rows.map((r) => r.story!.category))].sort();
  const regionsList = [...new Set(rows.map((r) => r.story!.region))].sort();
  const collectionName = (id: string | null) => rec.collections.find((c) => c.id === id)?.name || 'Unfiled';

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY SAVED STORIES</div>
        <h1>Keep what moves you.</h1>
        <p>Save guides, group them into collections and find them again. Your saved stories stay private to your account.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Collections</h2>
        <p className="card-note">Example collections: Indian Classical Music, Indian Heritage, Temple Architecture, Global Art and Exhibitions.</p>
        <form action={createCollectionAction} className="inline-form" style={{ marginBottom: 16 }}>
          <input type="hidden" name="returnTo" value="/account/saved-stories" />
          <label>New collection name<input name="name" required maxLength={80} placeholder="e.g. Karnataka Culture" /></label>
          <label>Description<input name="description" maxLength={200} /></label>
          <button className="btn-small primary" type="submit">Create collection</button>
        </form>
        {rec.collections.length ? (
          rec.collections.map((c) => (
            <div className="story-row" key={c.id}>
              <form action={updateCollectionAction} className="inline-form" style={{ flex: 1 }}>
                <input type="hidden" name="returnTo" value="/account/saved-stories" />
                <input type="hidden" name="id" value={c.id} />
                <label>Name<input name="name" defaultValue={c.name} required maxLength={80} /></label>
                <label>Description<input name="description" defaultValue={c.description} maxLength={200} /></label>
                <button className="btn-small" type="submit">Rename</button>
              </form>
              <form action={deleteCollectionAction}>
                <input type="hidden" name="returnTo" value="/account/saved-stories" />
                <input type="hidden" name="id" value={c.id} />
                <ConfirmSubmit message={`Delete the collection "${c.name}"? Saved stories stay saved, without a collection.`}>
                  Delete
                </ConfirmSubmit>
              </form>
            </div>
          ))
        ) : (
          <p className="empty-note">No collections yet.</p>
        )}
      </section>

      <section className="account-card">
        <h2>Saved stories ({rows.length})</h2>
        <form method="get" className="inline-form" style={{ marginBottom: 18 }}>
          <label>Search<input name="q" defaultValue={params.q || ''} placeholder="Title or topic" /></label>
          <label>
            Category
            <select name="category" defaultValue={category}>
              <option value="">All categories</option>
              {categoriesList.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Region
            <select name="region" defaultValue={region}>
              <option value="">All regions</option>
              {regionsList.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label>
            Collection
            <select name="collection" defaultValue={collection}>
              <option value="">All collections</option>
              <option value="none">Unfiled</option>
              {rec.collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>
            Content type
            <select name="type" defaultValue={params.type || ''}>
              <option value="">Culture guides</option>
            </select>
          </label>
          <label>
            Date
            <select name="sort" defaultValue={sort}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
          <button className="btn-small" type="submit">Filter</button>
          <Link className="btn-small" href="/account/saved-stories">Reset</Link>
        </form>

        {rows.length ? (
          rows.map((s) => (
            <div className="story-row" key={s.slug}>
              <div className="story-row-main">
                <Link href={`/stories/${s.slug}`}>{s.story!.title}</Link>
                <span className="list-meta">{s.story!.category} · {s.story!.region} · saved {new Date(s.savedAt).toLocaleDateString()} · {collectionName(s.collectionId)}</span>
              </div>
              <div className="story-row-actions">
                <form action={assignCollectionAction} className="inline-form">
                  <input type="hidden" name="returnTo" value="/account/saved-stories" />
                  <input type="hidden" name="slug" value={s.slug} />
                  <select name="collectionId" defaultValue={s.collectionId || ''} aria-label={`Collection for ${s.story!.title}`}>
                    <option value="">Unfiled</option>
                    {rec.collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button className="btn-small" type="submit">Move</button>
                </form>
                <form action={removeStoryAction}>
                  <input type="hidden" name="returnTo" value="/account/saved-stories" />
                  <input type="hidden" name="slug" value={s.slug} />
                  <ConfirmSubmit message={`Remove "${s.story!.title}" from saved stories?`}>Remove</ConfirmSubmit>
                </form>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-note">
            {rec.savedStories.length ? 'No saved stories match these filters.' : 'No saved stories yet. Open the library and use the bookmark button to save a guide.'}
          </p>
        )}
      </section>
    </>
  );
}
