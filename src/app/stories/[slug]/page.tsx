import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import StoryActions from './story-actions';
import { libraryBySlug } from '@/lib/library';
import { guideImage, guideCreditPage } from '@/lib/guide-images';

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

  // Related articles (up to 3)
  const related = entry.relatedIds
    .map((id) => libraryBySlug[id])
    .filter(Boolean)
    .slice(0, 3);

  return (
    <main className="article-page">
      <header className="article-nav">
        <Link href="/" className="brand">
          <span className="brand-mark">e</span>
          <span>expressions<span className="brand-of"> of </span>india</span>
        </Link>
        <Link href="/" className="back-link">
          <ArrowLeft size={15} /> Back to stories
        </Link>
      </header>

      <div className="article-hero">
        {guideImage(entry.slug) && (
          <img src={guideImage(entry.slug)} alt={entry.title} referrerPolicy="no-referrer" />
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
          <StoryActions slug={slug} />
        </div>

        <div className="article-body">
          <p className="article-label">AN EVERGREEN CULTURE GUIDE</p>
          {entry.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}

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

          {guideCreditPage(slug) && (
            <p style={{ font: '11px/1.6 var(--sans)', color: '#77766e', margin: '28px 0 0' }}>
              Cover image via{' '}
              <a href={guideCreditPage(slug)} target="_blank" rel="noreferrer">Wikimedia Commons</a>
            </p>
          )}

          <Link className="back-link bottom-back" href="/">
            <ArrowLeft size={15} /> Discover more guides
          </Link>
        </div>
      </div>
    </main>
  );
}
