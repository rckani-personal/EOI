import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Facebook from 'next-auth/providers/facebook';

const providers = [
  Google({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  }),
  // Only enable Facebook when both credentials exist.
  ...(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET
    ? [
        Facebook({
          clientId: process.env.FACEBOOK_APP_ID,
          clientSecret: process.env.FACEBOOK_APP_SECRET,
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  // JWT sessions (default when no database adapter is configured).
  // Switch to a DB adapter later if we want server-side sessions.
  secret:
    process.env.NEXTAUTH_SECRET ??
    process.env.AUTH_SECRET ??
    (process.env.NODE_ENV === 'development'
      ? 'dev-only-secret-change-in-production'
      : undefined),
  trustHost: true,
});
