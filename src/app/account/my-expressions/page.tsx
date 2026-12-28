import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import { pageUser } from '@/lib/session';
import { categories, regions as libraryRegions, library, libraryBySlug } from '@/lib/library';
import { recommendStories, categorySlug, regionSlug } from '@/lib/recommend';
import { clearHistoryAction, toggleFollowAction } from '@/app/account/actions';

export const metadata = { title: 'My Expressions — Expressions of India' };

export default async function MyExpressionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/my-expressions');
  const recommended = recommendStories(rec, 8);
  const following = new Set(rec.follows.map((f) => `${f.kind}:${f.slug}`));
  const history = rec.readingHistory.slice(0, 10).map((h) => ({ ...h, story: libraryBySlug[h.slug] })).filter((h) => h.story);
  const continueReading = history.find((h, i) => i === 0);
  const followedRegions = rec.follows.filter((f) => f.kind === 'region');
  const followedTopics = rec.follows.filter((f) => !['category', 'region'].includes(f.kind));
  const interestLabels = Object.values(rec.profile.interests).flat();

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY EXPRESSIONS</div>
        <h1>Your cultural discovery space.</h1>
        <p>Stories tuned to the topics, regions and traditions you follow. Change or reset personalization in Account Settings.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      {continueReading && (
        <section className="account-card">
          <h2>Continue reading</h2>
          <p className="card-note">You last opened {continueReading.story!.title}.</p>
          <Link className="btn-primary" href={`/stories/${continueReading.story!.slug}`}>
            Continue reading
          </Link>
        </section>
      )}

      <h2 className="account-section-title">Recommended stories</h2>
      {recommended.length ? (
        <div className="info-grid">
          {recommended.map(({ story, reason }) => (
            <article className="info-card" key={story.slug}>
              <small>{story.category} · {story.region}</small>
              <h3><Link href={`/stories/${story.slug}`}>{story.title}</Link></h3>
              <p>{story.excerpt}</p>
              <span className="muted">{reason}</span>
              <form action={toggleFollowAction} style={{ marginTop: 8 }}>
                <input type="hidden" name="returnTo" value="/account/my-expressions" />
                <input type="hidden" name="kind" value="category" />
                <input type="hidden" name="slug" value={categorySlug(story.category)} />
                <input type="hidden" name="label" value={story.category} />
                <button className="btn-small" type="submit">
                  {following.has(`category:${categorySlug(story.category)}`) ? 'Unfollow' : 'Follow'} {story.category}
                </button>
              </form>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-note">Nothing to recommend yet. Follow a category or region below.</p>
      )}

      <h2 className="account-section-title">Followed categories and regions</h2>
      <div className="account-card">
        {(followedRegions.length > 0 || followedTopics.length > 0) ? (
          <div className="tag-row" style={{ marginBottom: 16 }}>
            {[...followedRegions, ...followedTopics].map((f) => (
              <form action={toggleFollowAction} key={`${f.kind}:${f.slug}`}>
                <input type="hidden" name="returnTo" value="/account/my-expressions" />
                <input type="hidden" name="kind" value={f.kind} />
                <input type="hidden" name="slug" value={f.slug} />
                <span className="tag on">
                  {f.label}
                  <button type="submit" aria-label={`Unfollow ${f.label}`} title={`Unfollow ${f.label}`}>×</button>
                </span>
              </form>
            ))}
          </div>
        ) : (
          <p className="empty-note" style={{ marginBottom: 16 }}>You are not following any regions or topics yet.</p>
        )}

        <h3>Categories</h3>
        <div className="tag-row" style={{ marginBottom: 16 }}>
          {categories.map((cat) => {
            const slug = categorySlug(cat);
            const on = following.has(`category:${slug}`);
            return (
              <form action={toggleFollowAction} key={cat}>
                <input type="hidden" name="returnTo" value="/account/my-expressions" />
                <input type="hidden" name="kind" value="category" />
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="label" value={cat} />
                <button className={on ? 'tag on' : 'tag'} type="submit" aria-pressed={on}>
                  {on ? '✓ ' : '+ '}{cat}
                </button>
              </form>
            );
          })}
        </div>

        <h3>Regions</h3>
        <div className="tag-row">
          {libraryRegions.map((region) => {
            const slug = regionSlug(region);
            const on = following.has(`region:${slug}`);
            return (
              <form action={toggleFollowAction} key={region}>
                <input type="hidden" name="returnTo" value="/account/my-expressions" />
                <input type="hidden" name="kind" value="region" />
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="label" value={region} />
                <button className={on ? 'tag on' : 'tag'} type="submit" aria-pressed={on}>
                  {on ? '✓ ' : '+ '}{region}
                </button>
              </form>
            );
          })}
        </div>
      </div>

      {rec.follows.some((f) => ['artist', 'institution'].includes(f.kind)) && (
        <div className="account-card">
          <h2>Followed artists and institutions</h2>
          <div className="tag-row">
            {rec.follows.filter((f) => ['artist', 'institution'].includes(f.kind)).map((f) => (
              <span className="tag" key={`${f.kind}:${f.slug}`}>{f.label}</span>
            ))}
          </div>
        </div>
      )}

      <h2 className="account-section-title">Stories for your chosen interests</h2>
      <p className="card-note muted" style={{ marginBottom: 12 }}>
        {interestLabels.length
          ? `You chose: ${interestLabels.slice(0, 12).join(', ')}${interestLabels.length > 12 ? '…' : ''}`
          : 'You have not chosen cultural interests yet. Add them in your profile.'}
      </p>
      <div className="account-card">
        <ul className="list-plain">
          {library
            .filter((s) => interestLabels.includes(s.category) || rec.profile.regions.includes(s.region))
            .slice(0, 6)
            .map((story) => (
              <li key={story.slug}>
                <Link href={`/stories/${story.slug}`}>{story.title}</Link>
                <span className="list-meta">{story.category} · {story.region}</span>
              </li>
            ))}
          {!library.some((s) => interestLabels.includes(s.category) || rec.profile.regions.includes(s.region)) && (
            <li className="muted">No matching stories yet.</li>
          )}
        </ul>
      </div>

      <h2 className="account-section-title">Recently viewed</h2>
      <div className="account-card">
        {history.length ? (
          <ul className="list-plain">
            {history.map((h) => (
              <li key={h.slug}>
                <Link href={`/stories/${h.slug}`}>{h.story!.title}</Link>
                <span className="list-meta">{h.story!.category} · viewed {new Date(h.viewedAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-note">No reading history yet. Reading history only records stories while this setting is on.</p>
        )}
        {rec.readingHistory.length > 0 && (
          <form action={clearHistoryAction} style={{ marginTop: 14 }}>
            <button className="btn-small danger" type="submit">Clear reading history</button>
          </form>
        )}
      </div>
    </>
  );
}
