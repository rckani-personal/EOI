import AccountNotice from '@/components/AccountNotice';
import ConfirmSubmit from '@/components/ConfirmSubmit';
import ExportDataButton from '@/components/ExportDataButton';
import { pageUser, facebookEnabled } from '@/lib/session';
import { signInWithProvider } from '@/lib/auth-actions';
import { profileCompletion } from '@/lib/account-store';
import {
  changePasswordAction,
  deleteAccountAction,
  disconnectProviderAction,
  resetPersonalizationAction,
  saveSettingsAction,
  signOutOtherSessionsAction,
} from '@/app/account/actions';

export const metadata = { title: 'Account Settings — Expressions of India' };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/settings');
  const pref = rec.preferences;
  const google = rec.accounts.find((a) => a.provider === 'google');
  const facebook = rec.accounts.find((a) => a.provider === 'facebook');
  const analyticsConsent = rec.consents.find((c) => c.kind === 'analytics')?.granted ?? false;
  const connectGoogle = signInWithProvider.bind(null, 'google');
  const connectFacebook = signInWithProvider.bind(null, 'facebook');
  const fb = facebookEnabled();

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">ACCOUNT SETTINGS</div>
        <h1>Security, privacy and display.</h1>
        <p>Manage how you sign in, what we store and how the site looks. Profile completion is {profileCompletion(rec)}%.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Login and security</h2>
        <p className="card-note">Account created on {new Date(rec.createdAt).toLocaleDateString()}.</p>

        <h3>Connected accounts</h3>
        <div className="story-row">
          <div className="story-row-main">
            <strong>Google</strong>
            <span className="list-meta">{google ? `Connected${google.email ? ` as ${google.email}` : ''}` : 'Not connected'}</span>
          </div>
          <div className="story-row-actions">
            {google ? (
              <form action={disconnectProviderAction}>
                <input type="hidden" name="provider" value="google" />
                <ConfirmSubmit message="Disconnect Google sign-in from this account?">
                  Disconnect
                </ConfirmSubmit>
              </form>
            ) : (
              <form action={connectGoogle}>
                <input type="hidden" name="next" value="/account/settings" />
                <button className="btn-small primary" type="submit">Connect Google</button>
              </form>
            )}
          </div>
        </div>
        <div className="story-row">
          <div className="story-row-main">
            <strong>Facebook</strong>
            <span className="list-meta">
              {facebook ? 'Connected' : fb ? 'Not connected' : 'Not available yet. Facebook sign-in needs app credentials.'}
            </span>
          </div>
          <div className="story-row-actions">
            {facebook ? (
              <form action={disconnectProviderAction}>
                <input type="hidden" name="provider" value="facebook" />
                <ConfirmSubmit message="Disconnect Facebook sign-in from this account?">Disconnect</ConfirmSubmit>
              </form>
            ) : fb ? (
              <form action={connectFacebook}>
                <input type="hidden" name="next" value="/account/settings" />
                <button className="btn-small primary" type="submit">Connect Facebook</button>
              </form>
            ) : (
              <span className="muted">Setup pending</span>
            )}
          </div>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          Connecting Google asks Google to share your name, email address and profile photo. We use them only for sign-in and your profile.
        </p>

        <h3 style={{ marginTop: 22 }}>{rec.passwordHash ? 'Change password' : 'Set a password'}</h3>
        <p className="card-note">
          Email and password is a second way to sign in. We store only a salted scrypt hash, never the password itself.
        </p>
        <form action={changePasswordAction} className="inline-form">
          {rec.passwordHash && (
            <label>Current password<input type="password" name="currentPassword" required autoComplete="current-password" /></label>
          )}
          <label>New password<input type="password" name="newPassword" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
          <button className="btn-small primary" type="submit">{rec.passwordHash ? 'Change password' : 'Set password'}</button>
        </form>

        <h3 style={{ marginTop: 22 }}>Sessions</h3>
        <form action={signOutOtherSessionsAction}>
          <ConfirmSubmit message="Sign out of all other devices and sessions?" className="btn-small">
            Sign out from other sessions
          </ConfirmSubmit>
        </form>
      </section>

      <section className="account-card">
        <h2>Privacy</h2>
        <form action={saveSettingsAction} className="account-form">
          <input type="hidden" name="privacyForm" value="1" />
          <div className="form-grid">
            <label>
              Profile visibility
              <select name="profileVisibility" defaultValue={pref.profileVisibility}>
                <option value="private">Private — only you</option>
                <option value="public">Public — display name and shared magazines</option>
              </select>
            </label>
          </div>
          <label className="check">
            <input type="checkbox" name="personalizationEnabled" defaultChecked={pref.personalizationEnabled} />
            <span><strong>Personalization</strong><br /><span className="muted">Use my interests, follows, saved stories and preferred locations to tune recommendations.</span></span>
          </label>
          <label className="check">
            <input type="checkbox" name="readingHistoryEnabled" defaultChecked={pref.readingHistoryEnabled} />
            <span><strong>Reading history</strong><br /><span className="muted">Remember recently viewed stories and show Continue reading.</span></span>
          </label>
          <label className="check">
            <input type="checkbox" name="publicMagazinesDefault" defaultChecked={pref.publicMagazinesDefault} />
            <span><strong>New magazines public by default</strong><br /><span className="muted">New magazines start as public instead of private.</span></span>
          </label>
          <label className="check">
            <input type="checkbox" name="consentAnalytics" defaultChecked={analyticsConsent} />
            <span><strong>Analytics consent</strong><br /><span className="muted">Allow aggregate usage measurement. Off by default.</span></span>
          </label>
          <div className="form-actions">
            <button className="btn-primary" type="submit">Save privacy settings</button>
          </div>
        </form>
        <form action={resetPersonalizationAction} style={{ marginTop: 14 }}>
          <ConfirmSubmit message="Reset personalization? This clears saved stories and reading history signals, and turns personalization back on.">
            Reset personalization
          </ConfirmSubmit>
        </form>
      </section>

      <section className="account-card">
        <h2>Data export</h2>
        <p className="card-note">Download a JSON copy of your profile, saved stories, magazines, events, newsletter settings and audit log.</p>
        <ExportDataButton />
      </section>

      <section className="account-card">
        <h2>Language and display</h2>
        <form action={saveSettingsAction} className="account-form">
          <div className="form-grid three">
            <label>
              Preferred language
              <select name="language" defaultValue={pref.language}>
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
              Date format
              <select name="dateFormat" defaultValue={pref.dateFormat}>
                <option value="DMY">Day / Month / Year</option>
                <option value="MDY">Month / Day / Year</option>
                <option value="YMD">Year / Month / Day</option>
              </select>
            </label>
            <label>
              Time format
              <select name="timeFormat" defaultValue={pref.timeFormat}>
                <option value="12h">12-hour</option>
                <option value="24h">24-hour</option>
              </select>
            </label>
            <label>
              Theme
              <select name="theme" defaultValue={pref.theme}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </select>
            </label>
            <label>
              Content display
              <select name="contentDisplay" defaultValue={pref.contentDisplay}>
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="btn-primary" type="submit">Save display settings</button>
          </div>
        </form>
      </section>

      <section className="account-card" style={{ borderColor: '#e5c4b9' }}>
        <h2>Delete account</h2>
        <p className="card-note">
          This permanently deletes your profile, saved stories, magazines, event lists, newsletter preferences and history.
          Magazines shared with others stop working. This cannot be undone.
        </p>
        <form action={deleteAccountAction} className="inline-form">
          <label>Type your email ({rec.email}) to confirm<input name="confirmation" required autoComplete="off" /></label>
          {rec.passwordHash && (
            <label>Password<input type="password" name="password" required autoComplete="current-password" /></label>
          )}
          <ConfirmSubmit message="Delete your account and all its data permanently?">Delete my account</ConfirmSubmit>
        </form>
      </section>
    </>
  );
}
