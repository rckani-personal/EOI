import PageShell from '@/components/PageShell';
import { mailto, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'Terms of Use — Expressions of India',
  description: 'The terms that apply when you use Expressions of India.',
};

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="TERMS"
      title="Terms of use."
      intro="These terms apply when you read or use Expressions of India. By using the site, you accept them."
    >
      <section className="info-section">
        <h2>Content and copyright</h2>
        <p>
          Our guides, text and site design belong to Expressions of India. Images belong to their
          credited owners. You may share links to our pages. Do not copy or republish full guides
          without written permission.
        </p>
      </section>

      <section className="info-section">
        <h2>Your account</h2>
        <p>
          Keep your password private. You are responsible for what is saved or posted under your account.
          We may close accounts that break these terms or misuse the site.
        </p>
      </section>

      <section className="info-section">
        <h2>Events, listings and links</h2>
        <p>
          Events, directory listings and external links are shared for information. Registration,
          payment and schedules happen on the official event or venue website. Always check details with
          the organiser before you travel. Sponsored listings are clearly labelled.
        </p>
      </section>

      <section className="info-section">
        <h2>Changes and contact</h2>
        <p>
          We may update these terms as the site changes. Questions about these terms can go to{' '}
          <a href={mailto(revenue.contactEmail, 'Terms question')}>{revenue.contactEmail}</a>.
        </p>
      </section>
    </PageShell>
  );
}
