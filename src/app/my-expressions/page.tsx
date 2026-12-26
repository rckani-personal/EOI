import { auth } from '@/auth';
import PageShell from '@/components/PageShell';
import AuthButtons from '@/components/AuthButtons';
import {
  ArrowRight,
  User,
  Heart,
  CalendarDays,
  Mail,
  Settings,
  Shield,
} from 'lucide-react';

export const metadata = {
  title: 'My Expressions — Expressions of India',
  description: 'Your personal space on Expressions of India.',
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

export default async function MyExpressionsPage() {
  const session = await auth();
  const user = session?.user;
  const facebookEnabled = Boolean(
    process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET,
  );

  return (
    <PageShell
      eyebrow="MY EXPRESSIONS"
      title="Your personal space on Expressions of India."
      intro="Sign in to save guides, follow topics and get personalized recommendations."
    >
      <section className="info-section">
        <h2>Account</h2>
        {user ? (
          <div className="info-card">
            <p>
              Signed in as <strong>{user.name ?? user.email}</strong>
              {user.email ? ` (${user.email})` : ''}
            </p>
            <AuthButtons isSignedIn />
          </div>
        ) : (
          <div>
            <p>
              Sign in with Google{facebookEnabled ? ' or Facebook' : ''} to start your
              personal space.
            </p>
            <AuthButtons isSignedIn={false} facebookEnabled={facebookEnabled} />
          </div>
        )}
      </section>

      <section className="info-section">
        <h2>Your sections</h2>
        <div className="info-grid">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <div className="info-card" key={s.title}>
                <h3>
                  <Icon size={16} /> {s.title}
                </h3>
                <p>{s.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="info-section">
        <h2>Privacy</h2>
        <p>
          You control your data. Export or delete your account at any time from Privacy
          Settings. We never sell personal data.
        </p>
      </section>
    </PageShell>
  );
}
