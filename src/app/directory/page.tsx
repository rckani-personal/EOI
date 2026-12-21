import { ArrowRight, MapPin } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { directoryListings, mailto, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'Directory — Expressions of India',
  description: 'A verified directory of craft studios, textile sellers, museums, tour guides and cultural schools.',
};

const categories = [
  { name: 'Craft workshops and studios', note: 'Potters, weavers, block printers, metal casters and painters who welcome visitors.' },
  { name: 'Textile sellers', note: 'Handloom and natural-dye sellers with direct links to maker communities.' },
  { name: 'Museums and galleries', note: 'Small museums, craft galleries and folk art collections.' },
  { name: 'Tour guides and experiences', note: 'Local guides and small operators with a cultural focus.' },
  { name: 'Cultural schools', note: 'Dance, music, language and craft schools for children and adults.' },
];

export default function DirectoryPage() {
  return (
    <PageShell
      eyebrow="THE EOI DIRECTORY"
      title="Find people who keep culture alive."
      intro="A paid directory of verified craft studios, textile sellers, museums, guides and schools."
    >
      <section className="info-section">
        <h2>{directoryListings.length > 0 ? 'Listed businesses' : 'Listings are open'}</h2>
        {directoryListings.length > 0 ? (
          <ul className="info-list">
            {directoryListings.map((listing) => (
              <li key={listing.name}>
                <strong>{listing.name}</strong>
                <span>{listing.category} · {listing.place}</span>
                <p>{listing.note}</p>
                {listing.url && (
                  <a className="btn-outline" href={listing.url} target="_blank" rel="noopener noreferrer">
                    Visit <ArrowRight size={14} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>
            No businesses are listed yet. We are accepting applications from makers, museums, guides
            and schools across India. We check each listing before it goes live.
          </p>
        )}
        <div className="info-actions">
          <a
            className="btn-primary"
            href={mailto(
              revenue.sponsorEmail,
              'Directory listing application',
              'Hello, I would like to apply for an EOI directory listing. Name, place, category and website:',
            )}
          >
            <MapPin size={15} /> Apply to be listed <ArrowRight size={14} />
          </a>
          <span className="info-note">
            Listings are paid. Tell us about your work and we will send the rate card.
          </span>
        </div>
      </section>

      <section className="info-section">
        <h2>Who can be listed</h2>
        <div className="info-grid">
          {categories.map((cat) => (
            <div className="info-card" key={cat.name}>
              <h3>{cat.name}</h3>
              <p>{cat.note}</p>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
