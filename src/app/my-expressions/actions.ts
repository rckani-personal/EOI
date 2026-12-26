'use server';

import { signIn, signOut } from '@/auth';

export async function signInWithGoogle() {
  await signIn('google', { redirectTo: '/my-expressions' });
}

export async function signInWithFacebook() {
  await signIn('facebook', { redirectTo: '/my-expressions' });
}

export async function signOutAction() {
  await signOut({ redirectTo: '/my-expressions' });
}
