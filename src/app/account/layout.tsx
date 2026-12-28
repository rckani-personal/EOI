import type { Metadata } from 'next';
import Link from 'next/link';
import LogoMark from '@/components/LogoMark';
import ProfileMenu from '@/components/ProfileMenu';
import AccountNav from '@/components/AccountNav';
import { currentUser } from '@/lib/session';

export const metadata: Metadata = {
  title: 'My Account — Expressions of India',
  description: 'Your profile, interests, saved stories, magazines, events and preferences on Expressions of India.',
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const rec = await currentUser();
  // Each page guards its own route and preserves the destination in the sign-in link.
  if (!rec) return <>{children}</>;

  return (
    <main className="account-shell">
      <header className="account-topbar">
        <Link href="/" className="brand">
          <LogoMark />
          <span>
            expressions<span className="brand-of"> of </span>india
          </span>
        </Link>
        <div className="account-topnav">
          <Link href="/">Home</Link>
          <Link href="/events">Events</Link>
          <Link href="/">Library</Link>
          <ProfileMenu />
        </div>
      </header>

      <div className="account-layout">
        <aside className="account-side">
          <AccountNav isAdmin={rec.role === 'ADMIN'} />
        </aside>
        <section className="account-main">{children}</section>
      </div>

      <footer className="info-footer">
        <span>© 2026 EXPRESSIONS OF INDIA</span>
        <nav aria-label="Footer">
          <Link href="/">Home</Link>
          <Link href="/events">Events</Link>
          <Link href="/support">Support</Link>
          <Link href="/account/settings">Privacy and data</Link>
        </nav>
      </footer>
    </main>
  );
}
