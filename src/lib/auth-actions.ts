'use server';

import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { signIn, signOut } from '@/auth';
import { AccountError, registerUser } from '@/lib/account-store';
import { safeNextPath } from '@/lib/session';

export async function signInWithProvider(provider: 'google' | 'facebook', formData?: FormData) {
  const next = safeNextPath(formData?.get('next'), '/account');
  await signIn(provider, { redirectTo: next });
}

export async function signInWithGoogle(formData: FormData) {
  await signInWithProvider('google', formData);
}

export async function signInWithFacebook(formData: FormData) {
  await signInWithProvider('facebook', formData);
}

export async function signInWithCredentials(formData: FormData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const next = safeNextPath(formData.get('next'), '/account');
  try {
    await signIn('credentials', { email, password, redirectTo: next });
  } catch (error) {
    if (error instanceof AuthError) {
      const code = error.type === 'CredentialsSignin' ? 'invalid' : 'failed';
      redirect(`/sign-in?error=${code}&next=${encodeURIComponent(next)}`);
    }
    throw error;
  }
}

export async function registerAccount(formData: FormData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');
  const name = String(formData.get('name') || '').trim();
  const next = safeNextPath(formData.get('next'), '/account');
  try {
    await registerUser({ email, password, name });
  } catch (error) {
    const code = error instanceof AccountError ? error.code : 'failed';
    redirect(`/sign-up?error=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`);
  }
  try {
    await signIn('credentials', { email, password, redirectTo: next });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(`/sign-in?error=failed&next=${encodeURIComponent(next)}`);
    }
    throw error;
  }
}

export async function signOutUser() {
  await signOut({ redirectTo: '/' });
}
