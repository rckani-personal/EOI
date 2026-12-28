import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { getPublicMagazine } from '@/lib/account-store';
import { libraryBySlug } from '@/lib/library';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Magazine — Expressions of India' };

export default async function PublicMagazinePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublicMagazine(slug);
  if (!result) notFound();
  const { magazine, ownerName } = result;
  const stories = magazine.items.map((s) => libraryBySlug[s]).filter(Boolean);

  return (
    <main className="info-page">
      <header className="article-nav">
        <Link href="/" className="brand">
          <LogoMark />
          <span>expressions<span className="brand-of"> of </span>india</span>
        </Link>
        <Link href="/" className="back-link">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <section className="public-magazine">
        <div className="eyebrow" style={{ color: 'var(--terra)' }}>A READER MAGAZINE</div>
        <h1>{magazine.title}</h1>
        {magazine.description && <p className="card-note">{magazine.description}</p>}
        <span className="muted">Curated by {ownerName}</span>
        {magazine.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="cover-preview" style={{ maxWidth: '100%', height: 260, marginTop: 18 }} src={magazine.coverUrl} alt={`Cover for ${magazine.title}`} referrerPolicy="no-referrer" />
        )}
        {stories.length ? (
          <div className="magazine-stories">
            {stories.map((story) => (
              <article className="dash-card" key={story.slug}>
                <small>{story.category} · {story.region}</small>
                <Link href={`/stories/${story.slug}`}>{story.title}</Link>
                <p className="muted">{story.excerpt}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty-note" style={{ marginTop: 24 }}>This magazine has no stories yet.</p>
        )}
      </section>
    </main>
  );
}
