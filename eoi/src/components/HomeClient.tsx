'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Bookmark, Check, ChevronDown, Menu, Search, X } from 'lucide-react';
import { library, libraryBySlug, categories, regions } from '@/lib/library';
import { guideImage } from '@/lib/guide-images';
import AdSlot from '@/components/AdSlot';
import NewsletterBand from '@/components/NewsletterBand';
import LogoMark from '@/components/LogoMark';

const PAGE_SIZE = 24;

const img = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;

// Hero images for the static sections
const heroImages = [
  'photo-1508700115892-45ecd05ae2ad',
  'photo-1518005020951-eccb494ad742',
  'photo-1516280440614-37939bbacd81',
  'photo-1606293926075-69a00dbfde81',
];

export default function Home({
  profileMenu,
  signedIn = false,
  initialSaved = [],
  forYou = null,
}: {
  profileMenu?: ReactNode;
  signedIn?: boolean;
  initialSaved?: string[];
  forYou?: ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [activeRegion, setActiveRegion] = useState('');
  const [saved, setSaved] = useState<string[]>(() => {
    if (signedIn) return initialSaved;
    try { return JSON.parse(localStorage.getItem('ei-saved') || '[]'); } catch { return []; }
  });
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [showCatMore, setShowCatMore] = useState(false);
  const [showRegMore, setShowRegMore] = useState(false);

  const savedEntries = useMemo(
    () => saved.map((s) => libraryBySlug[s]).filter(Boolean),
    [saved]
  );
  const topThemes = useMemo(
    () => [...new Set(savedEntries.map((e) => e.category))].slice(0, 4),
    [savedEntries]
  );

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  };

  const toggleSave = (id: string) => {
    const isSaved = saved.includes(id);
    if (signedIn) {
      setSaved((old) => (isSaved ? old.filter((x) => x !== id) : [...old, id]));
      fetch('/api/account/saved-stories', {
        method: isSaved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: id }),
      }).catch(() => undefined);
      flash(isSaved ? 'Removed from your saved stories' : 'Saved to My Saved Stories');
      return;
    }
    setSaved((old) => {
      const next = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
      localStorage.setItem('ei-saved', JSON.stringify(next));
      return next;
    });
    flash(isSaved ? 'Removed from your collection' : 'Saved to your collection');
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return library.filter((s) => {
      const matchesQuery = !q || `${s.title} ${s.category} ${s.region} ${s.excerpt}`.toLowerCase().includes(q);
      const matchesCat = !activeCategory || s.category === activeCategory;
      const matchesRegion = !activeRegion || s.region === activeRegion;
      return matchesQuery && matchesCat && matchesRegion;
    });
  }, [query, activeCategory, activeRegion]);

  const shown = filtered.slice(0, visible);
  const hasMore = visible < filtered.length;

  const clearFilters = () => {
    setQuery('');
    setActiveCategory('');
    setActiveRegion('');
    setVisible(PAGE_SIZE);
  };

  const visibleCats = showCatMore ? categories : categories.slice(0, 6);
  const visibleRegs = showRegMore ? regions : regions.slice(0, 6);

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top">
          <LogoMark />
          <span>expressions<span className="brand-of"> of </span>india</span>
        </a>
        <nav className={menu ? 'nav-links open' : 'nav-links'}>
          <a className="nav-active" href="#top">Home</a>
          <a href="#library">Library</a>
          <a href="#regions">Regions</a>
          <a href="/support">Support</a>
          <a href="/events">Events</a>
          <a href="/my-expressions">My Expressions</a>
          <a href="#magazine">My collection <span className="saved-count">{saved.length || ''}</span></a>
        </nav>
        <div className="header-actions">
          <button className="icon-button search-open" aria-label="Focus search" onClick={() => document.getElementById('search')?.focus()}>
            <Search size={19} />
          </button>
          <button className="menu-button" aria-label="Toggle navigation" onClick={() => setMenu(!menu)}>
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>
          {profileMenu}
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-image" />
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow light"><span className="eyebrow-dot" /> A WINDOW INTO INDIA</div>
          <h1>Culture is not<br />a thing of the past.<br /><em>It is how we live.</em></h1>
          <p>Evergreen guides to the art, craft and traditions<br className="desktop-only" /> shaping India — past, present and becoming.</p>
          <a className="hero-cta" href="#library">Explore the library <ArrowDown size={16} /></a>
        </div>
        <div className="hero-vertical">A LIVING ARCHIVE OF INDIAN CULTURE</div>
      </section>

      <section className="intro-strip">
        <p><span className="intro-star">✳</span> A more thoughtful way to discover India.</p>
        <p>Curated with care <span className="intro-divider">·</span> Rooted in place <span className="intro-divider">·</span> Always evolving</p>
      </section>

      {forYou}

      <section className="content-section" id="highlights">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THE EDITORS' SELECTION <span className="heading-rule" /></div>
            <h2>Featured guides</h2>
            <p className="section-subtitle">A few threads worth following.</p>
          </div>
          <a className="text-link" href="#library">View all guides <ArrowRight size={15} /></a>
        </div>
        <div className="feature-grid">
          <article className="feature-main">
            <a href="/stories/dance" className="feature-photo">
              <img src={guideImage('dance')} alt="Classical Indian dancer performing on stage" />
            </a>
            <div className="story-meta"><span>PERFORMING ARTS</span><span>·</span><span>TAMIL NADU</span></div>
            <a href="/stories/dance" className="story-title-link">
              <h3>The stories a dancer tells with her hands</h3>
            </a>
            <p className="story-excerpt">In Bharatanatyam, a single gesture can hold an entire world. Meet the artists keeping that language alive.</p>
            <div className="story-footer">
              <span>8 min read</span>
              <button className="save-button" onClick={() => toggleSave('dance')} aria-label="Save story">
                {saved.includes('dance') ? <Check size={17} /> : <Bookmark size={17} />}
              </button>
            </div>
          </article>
          <div className="feature-side">
            <article className="side-story">
              <a className="side-photo" href="/stories/weave">
                <img src={guideImage('weave')} alt="Colorful handwoven Indian textile" />
              </a>
              <div className="story-meta"><span>HANDLOOM &amp; TEXTILES</span><span>·</span><span>ASSAM</span></div>
              <a href="/stories/weave"><h3>A living river of silk in the hills of Assam</h3></a>
              <div className="story-footer">
                <span>6 min read</span>
                <button className="save-button" onClick={() => toggleSave('weave')} aria-label="Save story">
                  {saved.includes('weave') ? <Check size={17} /> : <Bookmark size={17} />}
                </button>
              </div>
            </article>
            <article className="quote-card">
              <span className="quote-mark">"</span>
              <blockquote>Tradition is not the worship of ashes, but the preservation of fire.</blockquote>
              <div className="quote-byline"><span className="quote-line" /> A thought to carry with you</div>
              <span className="quote-flower">✳</span>
            </article>
          </div>
        </div>
      </section>

      <section className="discover-band" id="discover">
        <div className="discover-left">
          <div className="eyebrow light">A COUNTRY, MANY WORLDS</div>
          <h2>Where would you<br />like to <em>wander?</em></h2>
          <p>Follow a thread. Find a world.</p>
          <a href="#library" className="light-link">Explore by region <ArrowRight size={15} /></a>
        </div>
        <div className="region-cards" id="regions">
          <a href="#library" className="region-card region-one" onClick={() => { setActiveRegion('Assam'); setActiveCategory(''); setVisible(PAGE_SIZE); }}>
            <img src={img('photo-1518005020951-eccb494ad742', 700)} alt="North-East India landscape" />
            <span>01 — NORTH EAST</span><strong>Assam</strong>
          </a>
          <a href="#library" className="region-card region-two" onClick={() => { setActiveRegion('Tamil Nadu'); setActiveCategory(''); setVisible(PAGE_SIZE); }}>
            <img src={img('photo-1606293926075-69a00dbfde81', 700)} alt="South Indian temple architecture" />
            <span>02 — SOUTH</span><strong>Tamil Nadu</strong>
          </a>
          <a href="#library" className="region-card region-three" onClick={() => { setActiveRegion('Gujarat'); setActiveCategory(''); setVisible(PAGE_SIZE); }}>
            <img src="https://commons.wikimedia.org/wiki/Special:FilePath/Sun%20Temple,%20Modhera%20-%20Sabha%20Mandap%2001.jpg?width=700" alt="Gujarat temple architecture" />
            <span>03 — WEST</span><strong>Gujarat</strong>
          </a>
        </div>
      </section>

      <section className="content-section latest-section" id="library">
        <div className="section-heading latest-heading">
          <div>
            <div className="eyebrow">EVERGREEN CULTURE GUIDES <span className="heading-rule" /></div>
            <h2>The full library</h2>
            <p className="section-subtitle">{library.length} guides across music, craft, food, language, architecture and more.</p>
          </div>
          <div className="search-box">
            <Search size={17} />
            <input
              id="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setVisible(PAGE_SIZE); }}
              placeholder="Search guides, places, art forms…"
            />
          </div>
        </div>

        <div className="filter-section">
          <div className="filter-group">
            <span className="filter-label">Category</span>
            <div className="filter-row">
              {visibleCats.map((cat) => (
                <button
                  key={cat}
                  className={activeCategory === cat ? 'filter-chip active' : 'filter-chip'}
                  onClick={() => { setActiveCategory(activeCategory === cat ? '' : cat); setVisible(PAGE_SIZE); }}
                >
                  {cat}
                </button>
              ))}
              {categories.length > 6 && (
                <button className="filter-more" onClick={() => setShowCatMore(!showCatMore)}>
                  {showCatMore ? 'Less' : `+${categories.length - 6} more`} <ChevronDown size={13} />
                </button>
              )}
            </div>
          </div>
          <div className="filter-group">
            <span className="filter-label">Region</span>
            <div className="filter-row">
              {visibleRegs.map((reg) => (
                <button
                  key={reg}
                  className={activeRegion === reg ? 'filter-chip active' : 'filter-chip'}
                  onClick={() => { setActiveRegion(activeRegion === reg ? '' : reg); setVisible(PAGE_SIZE); }}
                >
                  {reg}
                </button>
              ))}
              {regions.length > 6 && (
                <button className="filter-more" onClick={() => setShowRegMore(!showRegMore)}>
                  {showRegMore ? 'Less' : `+${regions.length - 6} more`} <ChevronDown size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="results-bar">
          <span>{filtered.length} {filtered.length === 1 ? 'guide' : 'guides'}{query || activeCategory || activeRegion ? ' found' : ' in the library'}</span>
          {(query || activeCategory || activeRegion) && (
            <button className="clear-filters" onClick={clearFilters}>Clear filters <X size={13} /></button>
          )}
        </div>

        {shown.length > 0 ? (
          <div className="story-grid">
            {shown.map((story) => (
              <article className="story-card" key={story.id}>
                <a href={`/stories/${story.slug}`} className="story-card-image">
                  {guideImage(story.slug) && (
                    <img src={guideImage(story.slug)} alt={story.title} loading="lazy" referrerPolicy="no-referrer" />
                  )}
                  <button
                    className="floating-save"
                    onClick={(e) => { e.preventDefault(); toggleSave(story.id); }}
                    aria-label="Save guide"
                  >
                    {saved.includes(story.id) ? <Check size={17} /> : <Bookmark size={17} />}
                  </button>
                </a>
                <div className="story-meta">
                  <span>{story.category}</span><span>·</span><span>{story.region}</span>
                </div>
                <a href={`/stories/${story.slug}`}>
                  <h3>{story.title}</h3>
                </a>
                <p className="card-excerpt">{story.excerpt}</p>
                <div className="story-footer">
                  <span>{story.readTime}</span>
                  <span className="read-mark">↗</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            No guides found for "{query || activeCategory || activeRegion}".{' '}
            <button onClick={clearFilters}>Clear filters</button>
          </div>
        )}

        {hasMore && (
          <div className="more-stories">
            <button className="outline-button" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Load more guides ({filtered.length - visible} remaining)
            </button>
          </div>
        )}
        {!hasMore && shown.length > 0 && (
          <div className="more-stories">
            <p>You have reached the end of the library.</p>
          </div>
        )}
      </section>

      <section className="home-ad"><AdSlot /></section>

      <section className="magazine-band" id="magazine">
        <div className="magazine-art">
          <div className="magazine-cover">
            <span>EXPRESSIONS<br />OF INDIA</span>
            <div className="cover-art">✳</div>
            <small>A FIELD GUIDE<br />TO THE EVERYDAY</small>
          </div>
        </div>
        <div className="magazine-copy">
          <div className="eyebrow">YOUR PERSONAL COLLECTION</div>
          <h2>Keep what<br />moves <em>you.</em></h2>
          <p>Save guides you want to return to. Your own corner of India.</p>
          {signedIn ? (
            <a className="dark-button" href="/account/saved-stories">
              Open my collection <ArrowRight size={16} />
            </a>
          ) : (
            <button
              className="dark-button"
              onClick={() => flash(saved.length ? `${saved.length} ${saved.length === 1 ? 'guide' : 'guides'} in your collection` : 'Save a guide to start your collection')}
            >
              Open my collection <ArrowRight size={16} />
            </button>
          )}
          <span className="magazine-saved">{saved.length} {saved.length === 1 ? 'guide' : 'guides'} saved so far</span>

          {savedEntries.length > 0 && (
            <div className="collection-preview">
              {savedEntries.slice(0, 4).map((e) => (
                <a key={e.slug} href={`/stories/${e.slug}`} className="collection-preview-item">
                  {guideImage(e.slug) ? (
                    <img src={guideImage(e.slug)} alt={e.title} />
                  ) : (
                    <span className="collection-preview-fallback">✳</span>
                  )}
                  <span className="collection-preview-title">{e.title}</span>
                </a>
              ))}
            </div>
          )}

          {topThemes.length > 0 && (
            <div className="collection-themes">
              <span className="collection-themes-label">Your themes</span>
              {topThemes.map((t) => (
                <span key={t} className="collection-theme">{t}</span>
              ))}
            </div>
          )}

          {savedEntries.length === 0 && (
            <div className="collection-starter">
              <span className="collection-starter-label">Start with these</span>
              <div className="collection-starter-links">
                {library.slice(0, 3).map((e) => (
                  <a key={e.slug} href={`/stories/${e.slug}`}>{e.title}</a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <NewsletterBand />

      <footer className="footer">
        <a className="brand footer-brand" href="#top">
          <LogoMark />
          <span>expressions<span className="brand-of"> of </span>india</span>
        </a>
        <p>A living archive of Indian culture.</p>
        <div className="footer-links">
          <a href="#library">Library</a>
          <a href="#regions">Regions</a>
          <a href="#magazine">My collection</a>
          <a href="/support">Support</a>
          <a href="/store">Store</a>
          <a href="/partner">Partner</a>
          <a href="/events">Events</a>
          <a href="/directory">Directory</a>
          <a href="/my-expressions">My Expressions</a>
        </div>
        <div className="footer-legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
        <small>MADE WITH CARE, IN INDIA <span>© 2026 EXPRESSIONS OF INDIA</span></small>
      </footer>

      {toast && <div className="toast"><Check size={16} />{toast}</div>}
    </main>
  );
}
