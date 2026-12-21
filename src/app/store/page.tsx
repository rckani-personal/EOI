import { ArrowRight, ShoppingBag } from 'lucide-react';
import PageShell from '@/components/PageShell';
import AdSlot from '@/components/AdSlot';
import { digitalProducts, mailto, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'Store — Expressions of India',
  description: 'Digital editions and downloads from the Expressions of India archive.',
};

export default function StorePage() {
  const storeLive = Boolean(revenue.storeUrl);

  return (
    <PageShell
      eyebrow="THE EOI STORE"
      title="Take the archive with you."
      intro="Digital editions made from our guides. Buy once, keep forever."
    >
      <section className="info-section">
        <h2>Digital downloads</h2>
        {!storeLive && (
          <p>
            Checkout is not connected yet. Use “Register interest” to reserve a copy, and we will write
            when payments open.
          </p>
        )}
        <div className="info-grid">
          {digitalProducts.map((product) => (
            <div className="info-card" key={product.title}>
              <small>{product.format.toUpperCase()}</small>
              <h3>{product.title}</h3>
              <span className="card-price">{product.price}</span>
              <p>{product.description}</p>
              {storeLive ? (
                <a className="btn-primary" href={revenue.storeUrl} target="_blank" rel="noopener noreferrer">
                  <ShoppingBag size={15} /> Buy now
                </a>
              ) : (
                <a
                  className="btn-outline"
                  href={mailto(
                    revenue.contactEmail,
                    `Reserve: ${product.title}`,
                    `Please tell me when "${product.title}" is ready to buy.`,
                  )}
                >
                  Register interest <ArrowRight size={14} />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      <AdSlot />
    </PageShell>
  );
}
