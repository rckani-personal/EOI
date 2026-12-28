import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { registerAccount, signInWithGoogle, signInWithFacebook } from '@/lib/auth-actions';
import { currentUser, facebookEnabled, safeNextPath } from '@/lib/session';

export const metadata = {
  title: 'Create Account — Expressions of India',
  description: 'Create your Expressions of India account to save stories, follow topics and personalize your library.',
};

const errors: Record<string, string> = {
  invalid_email: 'Enter a valid email address.',
  weak_password: 'Use a password of 8 to 128 characters.',
  email_in_use: 'An account already exists for this email. Sign in instead.',
  rate_limited: 'Too many attempts. Please wait a few minutes and try again.',
  failed: 'We could not create the account. Please try again.',
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, '/account');
  if (await currentUser()) redirect(next);
  const fb = facebookEnabled();
  const message = params.error ? errors[params.error] || errors.failed : '';

  return (
    <main className="auth-page">
      <header className="auth-nav">
        <Link href="/" className="brand">
          <LogoMark />
          <span>
            expressions<span className="brand-of"> of </span>india
          </span>
        </Link>
        <Link href="/" className="back-link">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>

      <section className="auth-card">
        <div className="eyebrow">CREATE ACCOUNT</div>
        <h1>Keep what moves you.</h1>
        <p className="auth-note">
          One account for saved stories, personal magazines, events and newsletters. You can also keep
          browsing as a guest at any time.
        </p>
        {message && (
          <p className="auth-error" role="alert">
            {message}
          </p>
        )}

        <form action={registerAccount} className="auth-form">
          <input type="hidden" name="next" value={next} />
          <label>
            Name (optional)
            <input type="text" name="name" autoComplete="name" maxLength={80} />
          </label>
          <label>
            Email address
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input type="password" name="password" required autoComplete="new-password" minLength={8} maxLength={128} />
          </label>
          <button className="btn-primary" type="submit">
            Create account
          </button>
        </form>

        <div className="auth-divider">
          <span>or create an account with</span>
        </div>
        <div className="auth-providers">
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <button className="btn-outline auth-wide" type="submit">
              Continue with Google
            </button>
          </form>
          {fb && (
            <form action={signInWithFacebook}>
              <input type="hidden" name="next" value={next} />
              <button className="btn-outline auth-wide" type="submit">
                Continue with Facebook
              </button>
            </form>
          )}
        </div>

        <p className="auth-switch">
          Already have an account? <Link href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in</Link>
        </p>
      </section>
    </main>
  );
}
