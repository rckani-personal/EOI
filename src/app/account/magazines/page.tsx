import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import { pageUser } from '@/lib/session';
import { library, libraryBySlug } from '@/lib/library';
import {
  addMagazineItemAction,
  createMagazineAction,
  deleteMagazineAction,
  removeMagazineItemAction,
  reorderMagazineItemAction,
  updateMagazineAction,
} from '@/app/account/actions';

export const metadata = { title: 'My Magazines — Expressions of India' };

export default async function MagazinesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/magazines');

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY MAGAZINES</div>
        <h1>Build your own magazines.</h1>
        <p>Gather guides into personal magazines. Keep them private, share them with a link, or make them public.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Create a magazine</h2>
        <form action={createMagazineAction} className="account-form">
          <div className="form-grid">
            <label>Title<input name="title" required maxLength={100} placeholder="e.g. Temple Architecture" /></label>
            <label>
              Visibility
              <select name="visibility" defaultValue={rec.preferences.publicMagazinesDefault ? 'PUBLIC' : 'PRIVATE'}>
                <option value="PRIVATE">Private — only you</option>
                <option value="UNLISTED">Unlisted — anyone with the link</option>
                <option value="PUBLIC">Public — shown on your shared link and listed for moderation</option>
              </select>
            </label>
          </div>
          <label>Description<input name="description" maxLength={400} placeholder="What is this collection about?" /></label>
          <div className="form-actions">
            <button className="btn-primary" type="submit">Create magazine</button>
          </div>
        </form>
      </section>

      {rec.magazines.length === 0 && (
        <p className="empty-note">You have no magazines yet. Create your first above.</p>
      )}

      {rec.magazines.map((mag) => {
        const items = mag.items.map((slug) => libraryBySlug[slug]).filter(Boolean);
        return (
          <article className="magazine-card" key={mag.id}>
            <div className="magazine-head">
              <h3>{mag.title}</h3>
              <span className={`vis-badge ${mag.visibility}`}>{mag.visibility.toLowerCase()}</span>
            </div>
            {mag.coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="cover-preview" src={mag.coverUrl} alt={`Cover for ${mag.title}`} referrerPolicy="no-referrer" />
            )}
            {mag.description && <p className="card-note">{mag.description}</p>}
            {mag.visibility !== 'PRIVATE' && (
              <p className="card-note">
                Share link: <Link href={`/magazines/${mag.slug}`}>/magazines/{mag.slug}</Link>
              </p>
            )}

            <form action={updateMagazineAction} className="account-form" style={{ marginBottom: 14 }}>
              <input type="hidden" name="id" value={mag.id} />
              <div className="form-grid">
                <label>Title<input name="title" defaultValue={mag.title} required maxLength={100} /></label>
                <label>Cover image URL<input name="coverUrl" defaultValue={mag.coverUrl} placeholder="https://…" /></label>
                <label>Description<input name="description" defaultValue={mag.description} maxLength={400} /></label>
                <label>
                  Visibility
                  <select name="visibility" defaultValue={mag.visibility}>
                    <option value="PRIVATE">Private</option>
                    <option value="UNLISTED">Unlisted</option>
                    <option value="PUBLIC">Public</option>
                  </select>
                </label>
              </div>
              <div className="form-actions">
                <button className="btn-small primary" type="submit">Save details</button>
                <span className="muted">Last updated {new Date(mag.updatedAt).toLocaleDateString()}</span>
              </div>
            </form>

            <h3 style={{ marginTop: 8 }}>Stories ({items.length})</h3>
            {items.length ? (
              items.map((story, index) => (
                <div className="story-row" key={story.slug}>
                  <div className="story-row-main">
                    <Link href={`/stories/${story.slug}`}>{index + 1}. {story.title}</Link>
                    <span className="list-meta">{story.category} · {story.region}</span>
                  </div>
                  <div className="story-row-actions">
                    <form action={reorderMagazineItemAction}>
                      <input type="hidden" name="id" value={mag.id} />
                      <input type="hidden" name="slug" value={story.slug} />
                      <input type="hidden" name="direction" value="up" />
                      <button className="btn-small" type="submit" aria-label={`Move ${story.title} up`} disabled={index === 0}>↑</button>
                    </form>
                    <form action={reorderMagazineItemAction}>
                      <input type="hidden" name="id" value={mag.id} />
                      <input type="hidden" name="slug" value={story.slug} />
                      <input type="hidden" name="direction" value="down" />
                      <button className="btn-small" type="submit" aria-label={`Move ${story.title} down`} disabled={index === items.length - 1}>↓</button>
                    </form>
                    <form action={removeMagazineItemAction}>
                      <input type="hidden" name="id" value={mag.id} />
                      <input type="hidden" name="slug" value={story.slug} />
                      <button className="btn-small" type="submit">Remove</button>
                    </form>
                  </div>
                </div>
              ))
            ) : (
              <p className="empty-note">No stories yet. Add one below.</p>
            )}

            <form action={addMagazineItemAction} className="inline-form" style={{ marginTop: 14 }}>
              <input type="hidden" name="id" value={mag.id} />
              <label>
                Add a story
                <select name="slug" required defaultValue="">
                  <option value="" disabled>Choose a guide…</option>
                  {library
                    .filter((s) => !mag.items.includes(s.slug))
                    .map((s) => <option key={s.slug} value={s.slug}>{s.category} — {s.title}</option>)}
                </select>
              </label>
              <button className="btn-small primary" type="submit">Add story</button>
            </form>

            <form action={deleteMagazineAction} style={{ marginTop: 14 }}>
              <input type="hidden" name="id" value={mag.id} />
              <ConfirmSubmit message={`Delete the magazine "${mag.title}"? This cannot be undone.`}>
                Delete magazine
              </ConfirmSubmit>
            </form>
          </article>
        );
      })}
    </>
  );
}
