import NewsletterForm from './NewsletterForm';

export default function NewsletterBand() {
  return (
    <section className="newsletter-band" aria-labelledby="newsletter-title">
      <div className="newsletter-copy">
        <div className="eyebrow light">THE EOI LETTER</div>
        <h2 id="newsletter-title">One thoughtful email.<br /><em>No noise.</em></h2>
        <p>New guides, festivals and craft stories from across India. Sent once a month. Free.</p>
      </div>
      <NewsletterForm />
    </section>
  );
}
