import Link from 'next/link';
import { ArrowRight, Mail } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { mailto, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'Partner with Expressions of India',
  description: 'Sponsored guides, display ads, business listings, events and content licensing with EOI.',
};

const offerings = [
  {
    name: 'Sponsored guide',
    tag: 'CONTENT PARTNERSHIP',
    text: 'A clearly marked guide on a topic that fits your brand, researched and written by our editors. You approve the brief. We keep editorial control.',
    subject: 'Sponsorship enquiry: sponsored guide',
  },
  {
    name: 'Newsletter sponsorship',
    tag: 'THE EOI LETTER',
    text: 'One sponsor slot in the monthly EOI letter, read by people who follow Indian art, craft and culture.',
    subject: 'Sponsorship enquiry: newsletter',
  },
  {
    name: 'Display advertising',
    tag: 'SITE ADS',
    text: 'Banner space on the home page, guide pages and store. Ad slots are marked as sponsored space.',
    subject: 'Advertising enquiry',
  },
  {
    name: 'Business listing',
    tag: 'DIRECTORY',
    text: 'A paid listing in the EOI directory for craft studios, textile sellers, museums, tour guides and cultural schools.',
    subject: 'Directory listing enquiry',
  },
  {
    name: 'Events and workshops',
    tag: 'EVENTS',
    text: 'Host a guided walk, craft workshop, school talk or online lecture with EOI.',
    subject: 'Event partnership enquiry',
  },
  {
    name: 'Content licensing',
    tag: 'LICENSING',
    text: 'License EOI text or photo sets for classrooms, publishers, museums and media.',
    subject: 'Content licensing enquiry',
  },
];

export default function PartnerPage() {
  const email = revenue.sponsorEmail;

  return (
    <PageShell
      eyebrow="PARTNER WITH EOI"
      title="Work with Expressions of India."
      intro="Reach readers who care about Indian art, craft and culture. Every paid partnership is clearly marked."
    >
      <section className="info-section">
        <h2>Ways to partner</h2>
        <p>
          Our readers spend time on 110 evergreen guides across craft, music, festivals, food,
          architecture and literature. Ask for the 2027 rate card.
        </p>
        <div className="info-grid">
          {offerings.map((item) => (
            <div className="info-card" key={item.name}>
              <small>{item.tag}</small>
              <h3>{item.name}</h3>
              <p>{item.text}</p>
              <a
                className="btn-outline"
                href={mailto(
                  email,
                  item.subject,
                  'Hello, I would like to know more about this partnership option.',
                )}
              >
                <Mail size={14} /> Enquire
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="info-section">
        <h2>Our promise to readers</h2>
        <p>
          Sponsored content carries a clear label. Sponsors do not see or approve editorial guides
          outside a paid partnership. Gifts and affiliate links are disclosed on the page.
        </p>
        <div className="info-actions">
          <a className="btn-primary" href={mailto(email, 'EOI partnership enquiry')}>
            Email {email} <ArrowRight size={14} />
          </a>
          <Link className="btn-outline" href="/directory">See the directory</Link>
        </div>
      </section>
    </PageShell>
  );
}
