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
  'photo-1590736969955-71cc94901144',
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
  const topThemes = useMemo(() => {
    const counts = new Map<string, number>();
    savedEntries.forEach((e) => counts.set(e.category, (counts.get(e.category) || 0) + 1));
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([c]) => c);
  }, [savedEntries]);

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
          <p>Evergreen guides to the art, craft and traditions<br className="desktop-only" /> shaping India â€” past, present and becoming.</p>
          <a className="hero-cta" href="#library">Explore the library <ArrowDown size={16} /></a>
        </div>
        <div className="hero-vertical">A LIVING ARCHIVE OF INDIAN CULTURE</div>
      </section>

      <section className="intro-strip">
        <p><span className="intro-star">âœ³</span> A more thoughtful way to discover India.</p>
        <p>Curated with care <span className="intro-divider">Â·</span> Rooted in place <span className="intro-divider">Â·</span> Always evolving</p>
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
            <div className="story-meta"><span>PERFORMING ARTS</span><span>Â·</span><span>TAMIL NADU</span></div>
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
              <div className="story-meta"><span>HANDLOOM &amp; TEXTILES</span><span>Â·</span><span>ASSAM</span></div>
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
              <span className="quote-flower">âœ³</span>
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
            <img src={img('photo-1518005020951-eccb494adad72', 700)} alt="North-East India landscape" />
            <span>01 â€” NORTH EAST</span><strong>Assam</strong>
          </a>
          <a href="#library" className="region-card region-two" onClick={() => { setActiveRegion('Tamil Nadu'); setActiveCategory(''); setVisible(PAGE_SIZE); }}>
            <img src={img('photo-1606293926075-69a00dbfde81', 700);} alt="South Indian temple architecture" />
            <span>02 â€” SOUTH</span><strong>Tamil Nadu</strong>
          </a>
          <a href="#library" className="region-card region-three" onClick={() => { setActiveRegion('Gujarat'); setActiveCategory(''); setVisible(PAGE_SIZE); }}>
            <img src={img('photo-1609766418204-94cef1c67ed', 700);} alt="Carved stone architecture in India" />
            <span>03 â€” WETSğ½ÍÁ…¸øñÍÑÉ½¹œùÕ©…É…Ğğ½ÍÑÉ½¹œø(€€€€€€€€€€ğ½„ø(€€€€€€€€ğ½‘¥Øø(€€€€€€ğ½Í•Ñ¥½¸ø((€€€€€€ñÍ•Ñ¥½¸±…ÍÍ9…µ”ô‰½¹Ñ•¹ĞµÍ•Ñ¥½¸±…Ñ•ÍĞµÍ•Ñ¥½¸ˆ¥ô‰±¥‰É…Éäˆø(€€€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰Í•Ñ¥½¸µ¡•…‘¥¹œ±…Ñ•ÍĞµ¡•…‘¥¹œˆø(€€€€€€€€€€ñ‘¥Øø(€€€€€€€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰•å•‰É½ÜˆùYII8U1QUIU%L€ñÍÁ…¸±…ÍÍ9…µ”ô‰¡•…‘¥¹œµÉÕ±”ˆ€¼øğ½‘¥Øø(€€€€€€€€€€€€ñ ÈùQ¡”™Õ±°±¥‰É…Éäğ½ Èø(€€€€€€€€€€€€ñÀ±…ÍÍ9…µ”ô‰Í•Ñ¥½¸µÍÕ‰Ñ¥Ñ±”ˆùí±¥‰É…Éä¹±•¹Ñ¡ôÕ¥‘•Ì…É½ÍÌµÕÍ¥Œ°É…™Ğ°™½½°±…¹Õ…”°…É¡¥Ñ•ÑÕÉ”…¹µ½É”¸ğ½Àø(€€€€€€€€€€ğ½‘¥Øø(€€€€€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰Í•…É µ‰½àˆø(€€€€€€€€€€€€ñM•…É Í¥é”õìÄİô€¼ø(€€€€€€€€€€€€ñ¥¹ÁÕĞ(€€€€€€€€€€€€€¥ô‰Í•…É ˆ(€€€€€€€€€€€€€Ù…±Õ”õíÅÕ•Éåô(€€€€€€€€€€€€€½¹¡…¹”õì¡”¤€ôøìÍ•ÑEÕ•Éä¡”¹Ñ…É•Ğ¹Ù…±Õ”¤ìÍ•ÑY¥Í¥‰±”¡A}M%i¤ìõô(€€€€€€€€€€€€€Á±…•¡½±‘•Èô‰M•…É Õ¥‘•Ì°Á±…•Ì°…ÉĞ™½ÉµÏŠ˜