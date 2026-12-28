import Link from 'next/link';
import AccountNotice from '@/components/AccountNotice';
import { pageUser } from '@/lib/session';
import { saveProfileAction, uploadAvatarAction, removeAvatarAction } from '@/app/account/actions';
import {
  COUNTRIES,
  INDIAN_STATES_AND_REGIONS,
  INTEREST_GROUPS,
  PREFERRED_LANGUAGES,
  TIME_ZONES,
} from '@/lib/account-options';

export const metadata = { title: 'My Profile — Expressions of India' };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rec = await pageUser('/account/profile');
  const p = rec.profile;
  const avatar = p.photoUrl || rec.image || '';

  return (
    <>
      <div className="account-head">
        <div className="eyebrow">MY PROFILE</div>
        <h1>Your profile and cultural interests.</h1>
        <p>Everything here is optional and chosen by you. We never assume language, region or identity from your name.</p>
      </div>
      <AccountNotice status={params.status} error={params.error} />

      <section className="account-card">
        <h2>Profile photograph</h2>
        <p className="card-note">JPEG, PNG or WebP. Maximum 512 KB.</p>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="profile-avatar large" style={{ width: 72, height: 72, fontSize: 20 }}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="Current profile photo" referrerPolicy="no-referrer" />
            ) : (
              (p.displayName || rec.email).slice(0, 2).toUpperCase()
            )}
          </span>
          <form action={uploadAvatarAction} className="inline-form">
            <input type="hidden" name="returnTo" value="/account/profile" />
            <label>
              Upload photo
              <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required />
            </label>
            <button className="btn-small primary" type="submit">Upload</button>
          </form>
          {p.photoUrl && (
            <form action={removeAvatarAction}>
              <input type="hidden" name="returnTo" value="/account/profile" />
              <button className="btn-small" type="submit">Remove photo</button>
            </form>
          )}
        </div>
      </section>

      <form action={saveProfileAction} className="account-form">
        <input type="hidden" name="returnTo" value="/account/profile" />

        <fieldset>
          <legend>Personal information</legend>
          <div className="form-grid">
            <label>First name<input name="firstName" defaultValue={p.firstName} maxLength={60} /></label>
            <label>Last name<input name="lastName" defaultValue={p.lastName} maxLength={60} /></label>
            <label>Display name<input name="displayName" defaultValue={p.displayName} maxLength={80} /></label>
            <label>Email address<input type="email" name="email" defaultValue={p.email || rec.email} maxLength={254} /></label>
            <label>Phone number (optional)<input name="phone" defaultValue={p.phone} maxLength={30} /></label>
            <label>Date of birth (optional)<input type="date" name="dateOfBirth" defaultValue={p.dateOfBirth} /></label>
            <label>
              Gender (optional)
              <select name="gender" defaultValue={p.gender}>
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Other">Other</option>
              </select>
            </label>
          </div>
          <label style={{ marginTop: 14 }}>
            Short biography
            <textarea name="bio" defaultValue={p.bio} maxLength={600} placeholder="A few words about your interest in culture." />
          </label>
        </fieldset>

        <fieldset>
          <legend>Location</legend>
          <div className="form-grid">
            <label>
              Country
              <select name="country" defaultValue={p.country}>
                <option value="">Not specified</option>
                {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label>
              State or province
              <select name="state" defaultValue={p.state}>
                <option value="">Not specified</option>
                {INDIAN_STATES_AND_REGIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                {p.state && !INDIAN_STATES_AND_REGIONS.includes(p.state) && <option value={p.state}>{p.state}</option>}
              </select>
            </label>
            <label>City<input name="city" defaultValue={p.city} maxLength={80} /></label>
            <label>
              Preferred time zone
              <select name="timeZone" defaultValue={p.timeZone}>
                <option value="">Not specified</option>
                {TIME_ZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset id="interests">
          <legend>Cultural identity and interests</legend>
          <label style={{ marginBottom: 12 }}>
            Preferred languages
            <span className="check-grid" style={{ marginTop: 8 }}>
              {PREFERRED_LANGUAGES.map((lang) => (
                <label className="check" key={lang}>
                  <input type="checkbox" name="preferredLanguages" value={lang} defaultChecked={p.preferredLanguages.includes(lang)} />
                  {lang}
                </label>
              ))}
            </span>
          </label>
          <div style={{ marginTop: 12 }}>
            <span className="muted" style={{ display: 'block', marginBottom: 8 }}>Indian states and regions of interest</span>
            <div className="check-grid">
              {INDIAN_STATES_AND_REGIONS.map((r) => (
                <label className="check" key={r}>
                  <input type="checkbox" name="regions" value={r} defaultChecked={p.regions.includes(r)} />
                  {r}
                </label>
              ))}
            </div>
          </div>
          {INTEREST_GROUPS.map((group) => (
            <div key={group.key} style={{ marginTop: 18 }}>
              <span className="muted" style={{ display: 'block', marginBottom: 8 }}>{group.label}</span>
              <div className="check-grid">
                {group.options.map((opt) => (
                  <label className="check" key={opt}>
                    <input
                      type="checkbox"
                      name={`interest:${group.key}`}
                      value={opt}
                      defaultChecked={(p.interests[group.key] || []).includes(opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>

        <div className="form-actions">
          <button className="btn-primary" type="submit">Save profile</button>
          <Link className="btn-outline" href="/account">Cancel</Link>
          <button type="reset" className="btn-small">Reset form</button>
        </div>
      </form>
    </>
  );
}
