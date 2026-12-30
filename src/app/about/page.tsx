import PageShell from '@/components/PageShell';
import NewsletterBand from '@/components/NewsletterBand';
import { mailto, revenue } from '@/lib/revenue';

export const metadata = {
  title: 'About Expressions of India',
  description: 'Expressions of India is a living archive of the art, craft and traditions shaping India.',
};

export default function AboutPage() {
  return (
    <>
      <PageShell
        eyebrow="ABOUT EOI"
        title="A living archive of Indian culture."
        intro="Expressions of India publishes evergreen guides to the art, people and traditions shaping India — past, present and becoming."
      >
        <section className="info-section">
          <h2>What we do</h2>
          <p>
            We research and write long-form guides across music, dance, craft, food, language and
            architecture. Each guide is written to stay useful over time. It explains where a tradition
            lives, how it is practised, and who keeps it alive.
          </p>
          <p>
            The library is free to read. Readers can save guides to a personal collection and follow
            topics that interest them.
          </p>
        </section>

        <section className="info-section">
          <h2>How we work</h2>
          <p>
            We check facts before publishing. We credit artists, artisans and image sources. Sponsored
            listings and advertisements are always labelled, and they never change what editors recommend.
          </p>
        </section>

        <section className="info-section">
          <h2>Contact</h2>
          <p>
            For corrections, story ideas or partnerships, write to us at{' '}
            <a href={mailto(revenue.contactEmail, 'Hello Expressions of India')}>
              {revenue.contactEmail}
            </a>
            .
          </p>
        </section>
      </PageShell>
      <NewsletterBand />
    </>
  );
}
