import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import type { UserAccountRecord } from '@/lib/account-store';
import { recommendStories } from '@/lib/recommend';

export default function ForYou({ rec }: { rec: UserAccountRecord }) {
  const recommended = recommendStories(rec, 4);
  if (!recommended.length) return null;
  const name = rec.profile.displayName || rec.profile.firstName || 'you';
  return (
    <section className="for-you-band" aria-label="Recommended for you">
      <div className="for-you-band-inner">
        <div className="eyebrow"><Sparkles size={12} /> FOR YOU</div>
        <h2>Picked for {name}.</h2>
        <div className="for-you-grid">
          {recommended.map(({ story, reason }) => (
            <Link key={story.slug} href={`/stories/${story.slug}`}>
              <small>{reason}</small>
              <strong>{story.title}</strong>
              <span>{story.category} · {story.region}</span>
            </Link>
          ))}
        </div>
        <p className="support-line">
          <Link href="/account/my-expressions">See all my recommendations</Link> ·{' '}
          <Link href="/account/settings">Personalization settings</Link>
        </p>
      </div>
    </section>
  );
}
