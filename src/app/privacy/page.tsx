import PageShell from '@/components/PageShell';
import { mailto, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'Privacy Policy — Expressions of India',
  description: 'How Expressions of India handles your data and your privacy choices.',
};

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="PRIVACY"
      title="Privacy policy."
      intro="This page explains what data Expressions of India collects, why we collect it, and the choices you have."
    >
      <section className="info-section">
        <h2>What we collect</h2>
        <p>
          You can read the site without an account. If you create an account, we store your name, email
          address, saved stories, interests and notification settings. If you subscribe to the newsletter,
          we store your email address.
        </p>
      </section>

      <section className="info-section">
        <h2>How we use it</h2>
        <p>
          We use your data to run your account, save your collection and send the messages you ask for.
          We do not sell your personal data.
        </p>
      </section>

      <section className="info-section">
        <h2>Cookies and ads</h2>
        <p>
          The site uses cookies for sign-in and display preferences such as dark mode. Where advertising
          is enabled, third-party ad partners such as Google AdSense may use cookies to show ads. You can
          control cookies in your browser settings.
        </p>
      </section>

      <section className="info-section">
        <h2>Your choices</h2>
        <p>
          You can edit your details, saved stories and notification settings in your account pages. To
          delete your account or your data, write to{' '}
          <a href={mailto(revenue.contactEmail, 'Privacy request')}>{revenue.contactEmail}</a>.
        </p>
      </section>
    </PageShell>
  );
}
