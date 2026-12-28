import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { signInWithCredentials, signInWithGoogle, signInWithFacebook } from '@/lib/auth-actions';
import { currentUser, facebookEnabled, safeNextPath } from '@/lib/session';

export const metadata = {
  title: 'Sign In — Expressions of India',
  description: 'Sign in to your Expressions of India account.',
};

const errors: Record<string, string> = {
  invalid: 'The email or password is not correct.',
  failed: 'Sign-in did not complete. Please try again.',
  rate_limited: 'Too many attempts. Please wait a few minutes and try again.',
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; reason?: string }>;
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
        <div className="eyebrow">WELCOME BACK</div>
        <h1>Sign in to continue your cultural journey.</h1>
        {params.reason && <p className="auth-note">Sign in to continue. We will take you back to the page you were viewing.</p>}
        {message && (
          <p className="auth-error" role="alert">
            {message}
          </p>
        )}

        <div className="auth-providers">
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <button className="btn-primary auth-wide" type="submit">
              Sign in with Google
            </button>
          </form>
          {fb && (
            <form action={signInWithFacebook}>
              <input type="hidden" name="next" value={next} />
              <button className="btn-outline auth-wide" type="submit">
                Sign in with Facebook
              </button>
            </form>
          )}
        </div>

        <div className="auth-divider">
          <span>or use email and password</span>
        </div>

        <form action={signInWithCredentials} className="auth-form">
          <input type="hidden" name="next" value={next} />
          <label>
            Email address
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input type="password" name="password" required autoComplete="current-password" minLength={8} />
          </label>
          <button className="btn-primary" type="submit">
            Sign in
          </button>
        </form>

        <p className="auth-switch">
          New here? <Link href={`/sign-up?next=${encodeURIComponent(next)}`}>Create an account</Link>
        </p>
        <p className="auth-switch">
          <Link href="/">Continue browsing as a guest</Link>
        </p>
      </section>
    </main>
  );
}
