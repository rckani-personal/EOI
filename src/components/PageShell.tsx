import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import ProfileMenu from '@/components/ProfileMenu';

const tabs = [
  { href: '/support', label: 'Support' },
  { href: '/store', label: 'Store' },
  { href: '/partner', label: 'Partner' },
  { href: '/events', label: 'Events' },
  { href: '/directory', label: 'Directory' },
];

export default function PageShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <main className="info-page">
      <header className="article-nav">
        <Link href="/" className="brand">
          <LogoMark />
          <span>expressions<span className="brand-of"> of </span>india</span>
        </Link>
        <div className="page-nav-right">
          <Link href="/" className="back-link">
            <ArrowLeft size={15} /> Back to home
          </Link>
          <ProfileMenu />
        </div>
      </header>

      <section className="info-hero">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </section>

      <nav className="info-tabs" aria-label="Ways to support EOI">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href}>{t.label}</Link>
        ))}
      </nav>

      <div className="info-body">{children}</div>

      <footer className="info-footer">
        <span>© 2026 EXPRESSIONS OF INDIA</span>
        <nav aria-label="Footer">
          <Link href="/">Home</Link>
          <Link href="/support">Support</Link>
          <Link href="/store">Store</Link>
          <Link href="/partner">Partner</Link>
          <Link href="/events">Events</Link>
          <Link href="/directory">Directory</Link>
          <Link href="/my-expressions">My Expressions</Link>
        </nav>
      </footer>
    </main>
  );
}
