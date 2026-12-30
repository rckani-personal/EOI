import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Facebook from 'next-auth/providers/facebook';
import Credentials from 'next-auth/providers/credentials';
import { authenticateWithPassword, ensureOAuthUser, getUserById } from '@/lib/account-store';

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
  Credentials({
    id: 'credentials',
    name: 'Email and password',
    credentials: {
      email: { label: 'Email', type: 'email' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(credentials) {
      const email = typeof credentials?.email === 'string' ? credentials.email : '';
      const password = typeof credentials?.password === 'string' ? credentials.password : '';
      const rec = await authenticateWithPassword(email, password);
      if (!rec) return null;
      return {
        id: rec.id,
        email: rec.email,
        name: rec.profile.displayName || rec.name || rec.email,
        image: rec.profile.photoUrl || rec.image || null,
      };
    },
  }),
];

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  providers,
  // JWT sessions. Account records live in the server-side account store.
  secret:
    process.env.NEXTAUTH_SECRET ??
    process.env.AUTH_SECRET ??
    (process.env.NODE_ENV === 'development'
      ? 'dev-only-secret-change-in-production'
      : undefined),
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'credentials') {
        return Boolean(user?.id);
      }
      if (!account || !account.provider) return false;
      const emailVerified =
        account.provider === 'google'
          ? (profile as { email_verified?: boolean } | undefined)?.email_verified === true
          : false;
      try {
        const rec = await ensureOAuthUser({
          provider: account.provider,
          providerAccountId: account.providerAccountId,
          email: user.email ?? null,
          name: user.name ?? null,
          image: user.image ?? null,
          emailVerified,
        });
        // Pass the internal account id through to the jwt callback.
        (user as { id?: string }).id = rec.id;
        return true;
      } catch (error) {
        console.error('[auth] OAuth sign-in failed:', error);
        return false;
      }
    },
    async jwt({ token, user, trigger }) {
      const uid = typeof token.uid === 'string' ? token.uid : user?.id;
      if (uid) token.uid = uid;
      if (!uid) return token;
      const rec = await getUserById(uid);
      if (!rec || rec.status !== 'active') {
        // Returning null invalidates the session (suspended or deleted account).
        return null as unknown as typeof token;
      }
      const tv = typeof token.tv === 'number' ? token.tv : undefined;
      if (tv === undefined || trigger === 'update') {
        token.tv = rec.tokenVersion;
      } else if (rec.tokenVersion > tv) {
        // A sensitive change revoked older sessions.
        return null as unknown as typeof token;
      }
      token.name = rec.profile.displayName || rec.name || rec.email;
      token.email = rec.email;
      token.picture = rec.profile.photoUrl || rec.image || null;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (typeof token.uid === 'string') session.user.id = token.uid;
        if (typeof token.name === 'string') session.user.name = token.name;
        if (typeof token.email === 'string') session.user.email = token.email;
        if (typeof token.picture === 'string') session.user.image = token.picture;
      }
      return session;
    },
  },
});
