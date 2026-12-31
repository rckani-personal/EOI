import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { toggleIntegrationAction } from '@/app/admin/actions';
import { PageHead, Badge, Empty, Notice, dateTime } from '@/components/admin-ui';

export const metadata = { title: 'Integrations — Admin' };

const ENV_HINTS: Record<string, string> = {
  google_auth: 'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET',
  facebook_auth: 'FACEBOOK_APP_ID, FACEBOOK_APP_SECRET',
  email_provider: 'BUTTONDOWN_API_KEY or NEWSLETTER_WEBHOOK_URL',
  storage_provider: 'S3_BUCKET (S3 compatible storage)',
  ai_provider: 'AI_PROVIDER, AI_API_KEY, AI_MODEL',
  eventbrite_api: 'No key needed (Eventbrite public search)',
  ticketmaster_api: 'TICKETMASTER_API_KEY',
  affiliate_impact: 'EVENTBRITE_AFFILIATE_TEMPLATE or EVENTS_AFFILIATE_TEMPLATE',
  razorpay: 'RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET',
  newsletter_webhook: 'NEWSLETTER_WEBHOOK_URL',
  analytics: 'First-party database counters (always on)',
};

export default async function AdminIntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('integrations.read', '/admin/integrations');
  const canWrite = accessHas(access, 'integrations.write');
  const integrations = await db.integrationConfiguration.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] });
  const categories = [...new Set(integrations.map((i) => i.category))];

  return (
    <>
      <PageHead
        title="Integrations"
        intro="Status of authentication, email, storage, AI, events, affiliate, payment and analytics connections. Secrets stay in hosting environment secrets and are never shown here."
        crumbs={[{ label: 'Integrations' }]}
      />
      <Notice searchParams={params} />

      <div className="admin-alert warn">
        Connection status is based on which environment secrets exist in the running app. Change secrets in the hosting control panel
        (Airo builder secrets), then republish the app. This page never displays secret values.
      </div>

      {integrations.length === 0 ? <Empty>No integration records yet. They are created automatically when an admin loads the console.</Empty> : (
        categories.map((category) => (
          <section className="admin-card" key={category} style={{ marginBottom: 14 }}>
            <h2>{category}</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Integration</th><th>Provider</th><th>Status</th><th>Desired state</th><th>Environment secrets</th><th>Last checked</th><th>Action</th></tr></thead>
                <tbody>
                  {integrations.filter((i) => i.category === category).map((i) => (
                    <tr key={i.key}>
                      <td><strong>{i.name}</strong><div className="admin-note admin-mono">{i.key}</div></td>
                      <td>{i.provider || '—'}</td>
                      <td><Badge value={i.status} /></td>
                      <td><Badge value={i.isEnabled ? 'active' : 'paused'} /></td>
                      <td className="admin-mono">{ENV_HINTS[i.key] || '—'}</td>
                      <td>{dateTime(i.lastCheckedAt || i.updatedAt)}</td>
                      <td>
                        {canWrite && (
                          <form action={toggleIntegrationAction}>
                            <input type="hidden" name="key" value={i.key} /><input type="hidden" name="returnTo" value="/admin/integrations" />
                            <button className="admin-btn ghost small" type="submit">{i.isEnabled ? 'Disable' : 'Enable'}</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}
      <p className="admin-note">
        Rate limits, API usage and last successful connection are displayed where the provider reports them (see the event sources table on the
        <a href="/admin/events"> Events</a> page). For most connections no live usage counter exists yet, so none is invented here.
      </p>
    </>
  );
}
