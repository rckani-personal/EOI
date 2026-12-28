import AccountNotice from '@/components/AccountNotice';
import { pageUser } from '@/lib/session';
import { saveNewsletterAction } from '@/app/account/actions';
import { NEWSLETTERS, NEWSLETTER_FREQUENCIES, ALL_CATEGORY_OPTIONS } from '@/lib/account-options';
import { regions as libraryRegions } from '@/lib/library';

export const metadata = { title: 'My Newsletter — Expressions of India' };

export default async function NewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/newsletter');
  const nl = rec.newsletter;
  const regionsList = [...new Set([...libraryRegions, ...nl.regions])].sort();

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY NEWSLETTER</div>
        <h1>Letters worth opening.</h1>
        <p>Choose the newsletters you want, the regions and subjects you care about, and how often you hear from us. You can unsubscribe at any time.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Subscription status</h2>
        <p className="card-note">
          {nl.subscribed
            ? `Subscribed${nl.consentedAt ? ` since ${new Date(nl.consentedAt).toLocaleDateString()}` : ''}. Delivery uses the email ${rec.email}.`
            : 'Not subscribed. Tick the box below and save to subscribe.'}
        </p>
        <form action={saveNewsletterAction} className="account-form">
          <label className="check">
            <input type="checkbox" name="subscribed" defaultChecked={nl.subscribed} />
            Subscribe to Expressions of India newsletters (email consent)
          </label>

          <fieldset>
            <legend>Newsletters</legend>
            <div className="check-grid">
              {NEWSLETTERS.map((n) => (
                <label className="check" key={n.id} title={n.description}>
                  <input type="checkbox" name="newsletters" value={n.id} defaultChecked={nl.newsletters.includes(n.id)} />
                  <span><strong>{n.name}</strong><br /><span className="muted">{n.description}</span></span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Preferred regions</legend>
            <div className="check-grid">
              {regionsList.map((r) => (
                <label className="check" key={r}>
                  <input type="checkbox" name="regions" value={r} defaultChecked={nl.regions.includes(r)} />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Newsletter categories</legend>
            <div className="check-grid">
              {ALL_CATEGORY_OPTIONS.map((c) => (
                <label className="check" key={c}>
                  <input type="checkbox" name="categories" value={c} defaultChecked={nl.categories.includes(c)} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-grid three">
            <label>
              Language
              <select name="language" defaultValue={nl.language}>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="ta">Tamil</option>
                <option value="bn">Bengali</option>
                <option value="kn">Kannada</option>
                <option value="ml">Malayalam</option>
                <option value="te">Telugu</option>
                <option value="mr">Marathi</option>
                <option value="gu">Gujarati</option>
              </select>
            </label>
            <label>
              Delivery frequency
              <select name="frequency" defaultValue={nl.frequency}>
                {NEWSLETTER_FREQUENCIES.map((f) => (
                  <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>
                ))}
              </select>
            </label>
            <label className="check" style={{ alignSelf: 'end' }}>
              <input type="checkbox" name="emailPreferences" defaultChecked={nl.emailPreferences} />
              Email delivery preferences are allowed
            </label>
          </div>

          <div className="form-actions">
            <button className="btn-primary" type="submit">Save newsletter preferences</button>
          </div>
        </form>
      </section>

      <section className="account-card">
        <h2>Delivery note</h2>
        <p className="card-note">
          Newsletter delivery depends on the configured email provider. Your preferences are stored now and are sent to that provider
          when the newsletter service is connected. Unsubscribing here withdraws your email consent and is recorded in the audit log below.
        </p>
        <h3>Subscription audit log</h3>
        {nl.audit.length ? (
          <ul className="list-plain">
            {[...nl.audit].reverse().map((entry, i) => (
              <li key={i}>
                {entry.action.replace(/_/g, ' ')} — {entry.detail}
                <span className="list-meta">{new Date(entry.at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-note">No subscription changes yet.</p>
        )}
      </section>
    </>
  );
}
