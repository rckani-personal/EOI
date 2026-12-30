import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import StoryActions from './story-actions';
import AdSlot from '@/components/AdSlot';
import NewsletterBand from '@/components/NewsletterBand';
import ProfileMenu from '@/components/ProfileMenu';
import { libraryBySlug } from '@/lib/library';
import { currentUser } from '@/lib/session';
import { recordStoryView } from '@/lib/account-store';
import { guideImage, guideCreditPage } from '@/lib/guide-images';
import { dayIndex, dailyOrder } from '@/lib/daily';
import { dailyEditorialNote } from '@/lib/daily-editorial';
import { bookSearchUrl, tourSearchUrl } from '@/lib/revenue';

export const dynamic = 'force-dynamic';

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // Check library first, then fall back to legacy hardcoded stories
  const entry = libraryBySlug[slug];

  if (!entry) {
    return (
      <main className="not-found">
        <p>STORY NOT FOUND</p>
        <h1>This page is still being gathered.</h1>
        <Link href="/">Return to the home page <ArrowLeft size={15} /></Link>
      </main>
    );
  }

  // Cover image and related stories rotate every day.
  const day = dayIndex();
  const cover = guideImage(entry.slug, day);
  const credit = guideCreditPage(entry.slug, day);
  const editorNote = dailyEditorialNote(entry.category, day);

  // Related articles (up to 3)
  const related = dailyOrder(
    entry.relatedIds.map((id) => libraryBySlug[id]).filter(Boolean),
    day,
  ).slice(0, 3);

  const rec = await currentUser();
  if (rec) await recordStoryView(rec.id, slug);
  const signedIn = Boolean(rec);
  const initialSaved = Boolean(rec?.savedStories.some((s) => s.slug === slug));

  return (
    <main className="article-page">
      <header className="article-nav">
        <Link href="/" className="brand">
          <span className="brand-mark">e</span>
          <span>expressions<span className="brand-of"> of </span>india</span>
        </Link>
        <div className="page-nav-right">
          <Link href="/" className="back-link">
            <ArrowLeft size={15} /> Back to stories
          </Link>
          <ProfileMenu />
        </div>
      </header>

      <div className="article-hero">
        {cover && (
          <img src={cover} alt={entry.title} referrerPolicy="no-referrer" />
        )}
        <div className="article-overlay" />
        <div className="article-heading">
          <div className="eyebrow light">
            {entry.category} <span>·</span> {entry.region}
          </div>
          <h1>{entry.title}</h1>
          <p>{entry.excerpt}</p>
        </div>
      </div>

      <div className="article-content">
        <div className="article-byline">
          <span>EXPRESSIONS OF INDIA</span>
          <span>{entry.readTime}</span>
          <StoryActions slug={slug} signedIn={signedIn} initialSaved={initialSaved} />
        </div>

        <div className="article-body">
          <p className="article-label">AN EVERGREEN CULTURE GUIDE</p>
          <div style={{ borderLeft: '2px solid #b08a4a', padding: '2px 0 2px 18px', margin: '0 0 30px' }}>
            <p className="article-label" style={{ marginBottom: '8px' }}>TODAY&apos;S EDITOR&apos;S NOTE</p>
            <p style={{ fontStyle: 'italic' }}>{editorNote}</p>
          </div>
          {entry.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}

          <aside className="affiliate-box">
            <strong>EXPLORE FURTHER</strong>
            <p>Go deeper on this topic through books and local experiences.</p>
            <div className="affiliate-links">
              <a href={bookSearchUrl(entry.slug)} target="_blank" rel="noopener noreferrer sponsored">
                Find books on this topic <ArrowRight size={14} />
              </a>
              <a href={tourSearchUrl(entry.slug)} target="_blank" rel="noopener noreferrer sponsored">
                Tours and experiences <ArrowRight size={14} />
              </a>
            </div>
            <small>
              These are outbound links. EOI may earn a small fee if you buy through them. This does not change what we write.
            </small>
          </aside>

          <p className="support-line">
            Enjoyed this guide? <Link href="/support">Support EOI</Link> so the archive can keep growing.
          </p>

          {related.length > 0 && (
            <aside className="related-stories">
              <strong>Keep exploring</strong>
              <ul>
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/stories/${r.slug}`}>
                      <span className="related-cat">{r.category}</span>
                      <span className="related-title">{r.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          {credit && (
            <p style={{ font: '11px/1.6 var(--sans)', color: '#77766e', margin: '28px 0 0' }}>
              Cover image via{' '}
              <a href={credit} target="_blank" rel="noreferrer">Wikimedia Commons</a>
            </p>
          )}

          <Link className="back-link bottom-back" href="/">
            <ArrowLeft size={15} /> Discover more guides
          </Link>
        </div>
        <AdSlot />
      </div>
      <NewsletterBand />
    </main>
  );
}
