import { ArrowRight, Check, Heart } from 'lucide-react';
import PageShell from '@/components/PageShell';
import NewsletterBand from '@/components/NewsletterBand';
import { mailto, membershipTiers, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'Support Expressions of India',
  description: 'Donate or become a member to help the EOI archive of Indian culture grow.',
};

export default function SupportPage() {
  const donateHref =
    revenue.donationUrl ||
    mailto(
      revenue.contactEmail,
      'Donation to Expressions of India',
      'I would like to support EOI. Please send payment details.',
    );
  const membershipHref =
    revenue.membershipUrl ||
    revenue.donationUrl ||
    mailto(
      revenue.contactEmail,
      'EOI membership',
      'I would like to become an EOI member. Please send payment details.',
    );
  const paymentsLive = Boolean(revenue.donationUrl || revenue.membershipUrl);

  return (
    <>
      <PageShell
        eyebrow="SUPPORT EOI"
        title="Help the archive grow."
        intro="Expressions of India is free to read. Reader support pays for research, image rights and new guides."
      >
        <section className="info-section">
          <h2>Give once</h2>
          <p>
            Every guide takes time to research, write and check. A one-time gift helps us add new topics
            and keep the library free for students, teachers and curious readers.
          </p>
          <div className="info-actions">
            <a className="btn-primary" href={donateHref} target={paymentsLive ? '_blank' : undefined} rel="noopener noreferrer">
              <Heart size={15} /> Donate
            </a>
            {!paymentsLive && (
              <span className="info-note">
                Online payments are not set up yet. The button opens an email to arrange a transfer.
              </span>
            )}
          </div>
        </section>

        <section className="info-section">
          <h2>Become a member</h2>
          <p>Members get a quieter reading experience and a closer link to the editors.</p>
          <div className="info-grid">
            {membershipTiers.map((tier) => (
              <div className="info-card" key={tier.name}>
                <small>MEMBERSHIP</small>
                <h3>{tier.name}</h3>
                <span className="card-price">{tier.price} · {tier.period}</span>
                <ul>
                  {tier.perks.map((perk) => (
                    <li key={perk}><Check size={14} /> {perk}</li>
                  ))}
                </ul>
                <a
                  className="btn-primary"
                  href={membershipHref}
                  target={paymentsLive ? '_blank' : undefined}
                  rel="noopener noreferrer"
                >
                  Join as {tier.name} <ArrowRight size={14} />
                </a>
              </div>
            ))}
          </div>
          {!paymentsLive && (
            <p className="info-note" style={{ marginTop: 14 }}>
              Membership payments are not connected yet. Use the button to register interest by email.
            </p>
          )}
        </section>
      </PageShell>
      <NewsletterBand />
    </>
  );
}
