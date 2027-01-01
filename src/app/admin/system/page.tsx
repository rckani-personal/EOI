import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { PageHead, Badge, Notice, dateTime } from '@/components/admin-ui';

export const metadata = { title: 'System — Admin' };

export default async function AdminSystemPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('system.read', '/admin/system');

  let dbOk = true;
  let dbError = '';
  let counts = { users: 0, articles: 0, events: 0, sources: 0, eventSources: 0, jobs: 0, eventJobs: 0, audit: 0 };
  try {
    const [users, articles, events, sources, eventSources, jobs, eventJobs, audit] = await Promise.all([
      db.user.count(), db.article.count(), db.event.count(), db.contentSource.count(),
      db.eventSource.count(), db.ingestionJob.count(), db.eventIngestionJob.count(), db.adminAuditLog.count(),
    ]);
    counts = { users, articles, events, sources, eventSources, jobs, eventJobs, audit };
  } catch (error) {
    dbOk = false;
    dbError = error instanceof Error ? error.message : String(error);
  }

  const [lastContentJob, lastEventJob, failedContent, failedEvent, latestMigrations] = dbOk ? await Promise.all([
    db.ingestionJob.findFirst({ orderBy: { createdAt: 'desc' } }),
    db.eventIngestionJob.findFirst({ orderBy: { createdAt: 'desc' } }),
    db.ingestionJob.count({ where: { status: 'failed' } }),
    db.eventIngestionJob.count({ where: { status: 'failed' } }),
    db.$queryRawUnsafe<{ migration_name: string; finished_at: Date | null }[]>('SELECT migration_name, finished_at FROM `_prisma_migrations` ORDER BY finished_at DESC LIMIT 5').catch(() => []),
  ]) : [null, null, 0, 0, []];

  let tables: { name: string; rows: number }[] = [];
  if (dbOk) {
    try {
      const raw = await db.$queryRawUnsafe<{ name: string; rows: bigint | number }[]>(
        'SELECT TABLE_NAME AS name, TABLE_ROWS AS `rows` FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_ROWS DESC LIMIT 25',
      );
      tables = raw.map((row) => ({ name: row.name, rows: Number(row.rows || 0) }));
    } catch {
      tables = [];
    }
  }

  const envChecks: { name: string; ok: boolean; note: string }[] = [
    { name: 'Database connection', ok: dbOk, note: dbOk ? 'Query succeeded' : dbError.slice(0, 160) },
    { name: 'Authentication secret', ok: Boolean(process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET), note: 'NEXTAUTH_SECRET / AUTH_SECRET' },
    { name: 'Google sign-in', ok: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), note: 'GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET' },
    { name: 'Facebook sign-in', ok: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET), note: 'FACEBOOK_APP_ID + FACEBOOK_APP_SECRET' },
    { name: 'Eventbrite public search', ok: true, note: 'No key needed' },
    { name: 'Eventbrite commission link', ok: Boolean(process.env.EVENTBRITE_AFFILIATE_TEMPLATE || process.env.EVENTS_AFFILIATE_TEMPLATE), note: 'EVENTBRITE_AFFILIATE_TEMPLATE' },
    { name: 'Newsletter sending webhook', ok: Boolean(process.env.NEWSLETTER_WEBHOOK_URL), note: 'NEWSLETTER_WEBHOOK_URL' },
    { name: 'AI provider', ok: Boolean(process.env.AI_PROVIDER && process.env.AI_API_KEY), note: 'AI_PROVIDER + AI_API_KEY' },
  ];
  const cronSecretSet = Boolean(process.env.EVENTS_CRON_SECRET);

  return (
    <>
      <PageHead
        title="System health and configuration"
        intro="Runtime checks for the database, background jobs, environment secrets and administrative security controls."
        crumbs={[{ label: 'System' }]}
        actions={<Link className="admin-btn ghost small" href="/admin/integrations">Integrations</Link>}
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">Database</div><div className="value" style={{ fontSize: 20 }}>{dbOk ? 'Connected' : 'Error'}</div><div className="note">{dbOk ? 'Prisma query OK' : dbError.slice(0, 80)}</div></div>
        <div className="admin-card admin-stat"><div className="label">Failed jobs</div><div className="value">{failedContent + failedEvent}</div><div className="note">{failedContent} content · {failedEvent} event</div></div>
        <div className="admin-card admin-stat"><div className="label">Last content job</div><div className="value" style={{ fontSize: 16 }}>{lastContentJob ? lastContentJob.status : '—'}</div><div className="note">{lastContentJob ? dateTime(lastContentJob.createdAt) : 'No job yet'}</div></div>
        <div className="admin-card admin-stat"><div className="label">Last event job</div><div className="value" style={{ fontSize: 16 }}>{lastEventJob ? lastEventJob.status : '—'}</div><div className="note">{lastEventJob ? dateTime(lastEventJob.createdAt) : 'No job yet'}</div></div>
      </div>

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Environment and integration checks</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Check</th><th>State</th><th>Secret names</th></tr></thead>
            <tbody>
              {envChecks.map((check) => (
                <tr key={check.name}>
                  <td>{check.name}</td>
                  <td>{check.ok ? <Badge value="ok" /> : <Badge value="not_configured" />}<div className="admin-note">{check.note}</div></td>
                  <td className="admin-mono">Environment secrets are managed in the hosting control panel. Values are never shown.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="admin-note" style={{ marginTop: 8 }}>
          Event sync endpoint: <span className="admin-mono">/api/cron/events</span> ({cronSecretSet ? 'protected by EVENTS_CRON_SECRET' : 'no shared secret set'}). The app also refreshes events hourly in-process.
        </p>
      </section>

      <div className="admin-grid-2" style={{ marginBottom: 16 }}>
        <section className="admin-card">
          <h2>Background jobs and scheduling</h2>
          <dl className="admin-kv">
            <dt>Event synchronization</dt><dd>Hourly in-process refresh plus <span className="admin-mono">/api/cron/events</span>. Each admin run is recorded as an event ingestion job.</dd>
            <dt>Content source synchronization</dt><dd>Runs on demand from the Sources page. Scheduled polling runs when a scheduler calls the sync action; the interval is stored per source.</dd>
            <dt>Scheduled campaign sending</dt><dd>Campaigns store a schedule time. Sending runs from the admin Send now action; an automated scheduler for campaign times is not connected yet.</dd>
            <dt>Scheduled article publishing</dt><dd>Editors publish or schedule through the workflow; a separate timed publish worker is not connected yet.</dd>
            <dt>Idempotency</dt><dd>Article canonical URLs, partner conversion references and delivery (campaign, email) rows have unique constraints to stop duplicates.</dd>
            <dt>Monitoring</dt><dd>Failed jobs and repeated source errors raise alerts on the dashboard, content and event pages.</dd>
          </dl>
        </section>

        <section className="admin-card">
          <h2>Security controls</h2>
          <dl className="admin-kv">
            <dt>Server-side RBAC</dt><dd>Every admin page, server action and admin API re-checks permissions on the server. UI hiding is never the only control.</dd>
            <dt>Audit log</dt><dd>Admin logins, content, event, user, partner, commission, role and configuration changes write to AdminAuditLog with actor, IP and user agent.</dd>
            <dt>Sessions</dt><dd>Auth.js JWT sessions; suspended accounts lose access immediately. Sensitive account changes bump the session version.</dd>
            <dt>CSRF</dt><dd>Admin mutations use Next.js server actions, which enforce same-origin checks. APIs reject non-JSON mutations.</dd>
            <dt>Rate limiting</dt><dd>Sign-in and registration are rate limited in the auth store.</dd>
            <dt>MFA for privileged roles</dt><dd><Badge value="not_configured" /> Multi-factor authentication is not available in this deployment. Privileged roles are flagged as requiring MFA ({access.mfaRequired ? 'your account needs it' : 'your account is not in that group'}). Add an MFA provider before granting privileged roles widely.</dd>
            <dt>Backup and recovery</dt><dd>Managed MySQL backups are handled by the hosting provider. No in-app restore tool exists.</dd>
          </dl>
        </section>
      </div>

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Applied database migrations (latest 5)</h2>
        {latestMigrations.length === 0 ? (
          <p className="admin-note">Migration history is not readable on this connection.</p>
        ) : (
          <ul style={{ fontSize: 13 }}>
            {latestMigrations.map((m) => <li key={m.migration_name}><span className="admin-mono">{m.migration_name}</span> <span className="admin-note">· {m.finished_at ? dateTime(m.finished_at) : 'pending'}</span></li>)}
          </ul>
        )}
      </section>

      <section className="admin-card">
        <h2>Record counts</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Table</th><th className="num">Rows</th></tr></thead>
            <tbody>
              <tr><td>Users</td><td className="num">{counts.users}</td></tr>
              <tr><td>Articles</td><td className="num">{counts.articles}</td></tr>
              <tr><td>Events</td><td className="num">{counts.events}</td></tr>
              <tr><td>Content sources</td><td className="num">{counts.sources}</td></tr>
              <tr><td>Event sources</td><td className="num">{counts.eventSources}</td></tr>
              <tr><td>Content ingestion jobs</td><td className="num">{counts.jobs}</td></tr>
              <tr><td>Event ingestion jobs</td><td className="num">{counts.eventJobs}</td></tr>
              <tr><td>Audit records</td><td className="num">{counts.audit}</td></tr>
            </tbody>
          </table>
        </div>
        {accessHas(access, 'system.write') && <p className="admin-note" style={{ marginTop: 10 }}>System secrets are changed in the hosting control panel, then the app is republished. No secret editing is exposed in the browser.</p>}
        {tables.length > 0 && (
          <p className="admin-note" style={{ marginTop: 8 }}>
            Largest tables (approximate row estimates): {tables.slice(0, 8).map((t) => `${t.name} (${t.rows})`).join(', ')}.
          </p>
        )}
      </section>
    </>
  );
}
