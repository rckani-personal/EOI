'use client';

import { signIn, signOut } from 'next-auth/react';

export default function AuthButtons({
  isSignedIn,
}: {
  isSignedIn: boolean;
}) {
  if (isSignedIn) {
    return (
      <button className="btn-outline" onClick={() => signOut({ callbackUrl: '/my-expressions' })}>
        Sign out
      </button>
    );
  }
  return (
    <div className="info-actions">
      <button
        className="btn-primary"
        onClick={() => signIn('google', { callbackUrl: '/my-expressions' })}
      >
        Sign in with Google
      </button>
      <button
        className="btn-outline"
        onClick={() => signIn('facebook', { callbackUrl: '/my-expressions' })}
      >
        Sign in with Facebook
      </button>
    </div>
  );
}
