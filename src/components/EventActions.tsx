import Link from 'next/link';
import { Bookmark, Heart } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { toggleSavedEventAction, toggleInterestedEventAction } from '@/app/account/actions';

export default async function EventActions({ slug }: { slug: string }) {
  const rec = await currentUser();
  if (!rec) {
    return (
      <div className="info-actions">
        <Link className="btn-outline" href={`/sign-in?next=${encodeURIComponent(`/events/${slug}`)}&reason=signin`}>
          <Bookmark size={14} /> Sign in to save this event
        </Link>
      </div>
    );
  }
  const saved = rec.savedEvents.includes(slug);
  const interested = rec.interestedEvents.includes(slug);
  return (
    <div className="info-actions">
      <form action={toggleSavedEventAction}>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="returnTo" value={`/events/${slug}`} />
        <button className={saved ? 'btn-primary' : 'btn-outline'} type="submit">
          <Bookmark size={14} /> {saved ? 'Saved' : 'Save event'}
        </button>
      </form>
      <form action={toggleInterestedEventAction}>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="returnTo" value={`/events/${slug}`} />
        <button className={interested ? 'btn-primary' : 'btn-outline'} type="submit">
          <Heart size={14} /> {interested ? 'Interested' : 'Mark interested'}
        </button>
      </form>
      {rec.registeredEvents.some((r) => r.slug === slug) && (
        <span className="info-note">You recorded your registration for this event.</span>
      )}
    </div>
  );
}
