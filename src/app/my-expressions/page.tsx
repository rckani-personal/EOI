import Link from 'next/link';
import { ArrowRight, User, Heart, CalendarDays, Mail, Settings, Shield } from 'lucide-react';
import PageShell from '@/components/PageShell';

export const metadata = {
  title: 'My Expressions — Expressions of India',
  description: 'Your personal dashboard: profile, interests, reading list, events, newsletters and settings.',
};

const sections = [
  { title: 'My Profile', text: 'Name, photo, location and biography.', icon: User },
  { title: 'My Interests', text: 'Cultural categories, regions, art forms and traditions.', icon: Heart },
  { title: 'My Reading List', text: 'Saved guides and reading history.', icon: ArrowRight },
  { title: 'My Magazines', text: 'Personal and followed magazines.', icon: ArrowRight },
  { title: 'My Followed Topics', text: 'Topics, regions, artists and traditions you follow.', icon: ArrowRight },
  { title: 'My Events', text: 'Saved events and recommendations.', icon: CalendarDays },
  { title: 'My Newsletters', text: 'Subscriptions and delivery preferences.', icon: Mail },
  { title: 'My Recommendations', text: 'Personalized guides and events.', icon: ArrowRight },
  { title: 'Account Settings', text: 'Security, sessions and connected accounts.', icon: Settings },
  { title: 'Privacy Settings', text: 'Consent, data export and deletion.', icon: Shield },
];

export default function MyExpressionsPage() {
  return (
    <PageShell
      eyebrow="MY EXPRESSIONS"
      title="Your personal corner of India."
      intro="A dashboard for your profile, interests, reading list, events, newsletters and settings. Sign in to sync across devices."
    >
      <section className="info-section">
        <h2>Sign in</h2>
        <p>
          Sign in with Google or Facebook, or use email and password, to unlock your personal
          dashboard. Guest browsing remains free without an account.
        </p>
        <div className="info-actions">
          <button className="btn-primary" type="button">
            Sign in with Google
          </button>
          <button className="btn-outline" type="button">
            Sign in with Facebook
          </button>
          <Link className="btn-outline" href="/support">
            Email sign-in (coming soon)
          </Link>
        </div>
        <p className="info-note">
          Authentication is being connected. Social login will use official provider SDKs and
          server-side credentials.
        </p>
      </section>

      <section className="info-section">
        <h2>Dashboard</h2>
        <div className="info-grid">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <div className="info-card" key={s.title}>
                <Icon size={18} />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="info-section">
        <h2>Privacy</h2>
        <p>
          Your data is confidential. You can view, edit, export and delete your information at any
          time. Social login does not automatically subscribe you to marketing newsletters.
        </p>
      </section>
    </PageShell>
  );
}
