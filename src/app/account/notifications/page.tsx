import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import { pageUser } from '@/lib/session';
import { NOTIFICATION_TYPES } from '@/lib/account-options';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  saveNotificationPrefsAction,
} from '@/app/account/actions';

export const metadata = { title: 'Notifications — Expressions of India' };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/notifications');
  const prefs = rec.notificationPrefs;

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">NOTIFICATIONS</div>
        <h1>Choose what reaches you.</h1>
        <p>Every notification type is a separate choice. Marketing or product announcements are off until you turn them on.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Notification preferences</h2>
        <form action={saveNotificationPrefsAction} className="account-form">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {NOTIFICATION_TYPES.map((type) => (
              <label className="check" key={type.key}>
                <input type="checkbox" name={type.key} defaultChecked={prefs[type.key]} />
                <span>
                  <strong>{type.label}</strong>
                  <br />
                  <span className="muted">{type.description}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="form-actions">
            <button className="btn-primary" type="submit">Save preferences</button>
            <span className="muted">Email and in-app notifications are supported now.</span>
          </div>
        </form>
      </section>

      <section className="account-card">
        <h2>In-app notifications ({rec.notifications.filter((n) => !n.read).length} unread)</h2>
        {rec.notifications.length ? (
          <>
            {rec.notifications.map((n) => (
              <div className="story-row" key={n.id}>
                <div className="story-row-main">
                  <strong style={{ font: '500 15px var(--serif)' }}>{n.title}</strong>
                  {!n.read && <span className="vis-badge" style={{ marginLeft: 8 }}>New</span>}
                  <span className="list-meta">{n.body} · {new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <div className="story-row-actions">
                  <Link className="btn-small" href={n.href}>Open</Link>
                  {!n.read && (
                    <form action={markNotificationReadAction}>
                      <input type="hidden" name="id" value={n.id} />
                      <button className="btn-small" type="submit">Mark read</button>
                    </form>
                  )}
                </div>
              </div>
            ))}
            <form action={markAllNotificationsReadAction} style={{ marginTop: 12 }}>
              <button className="btn-small" type="submit">Mark all as read</button>
            </form>
          </>
        ) : (
          <p className="empty-note">
            No notifications yet. You will see new stories, events and newsletter notices here when those preferences are on.
          </p>
        )}
      </section>
    </>
  );
}
