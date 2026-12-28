import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { getUserById, type UserAccountRecord } from '@/lib/account-store';

export async function currentUser(): Promise<UserAccountRecord | null> {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return null;
  const rec = await getUserById(uid);
  if (!rec || rec.status !== 'active') return null;
  return rec;
}

export async function pageUser(nextPath: string): Promise<UserAccountRecord> {
  const rec = await currentUser();
  if (!rec) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}&reason=signin`);
  return rec;
}

export async function requireUser(): Promise<UserAccountRecord> {
  const rec = await currentUser();
  if (!rec) throw new Error('UNAUTHORIZED');
  return rec;
}

export function safeNextPath(value: FormDataEntryValue | string | null | undefined, fallback = '/account'): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) return raw.slice(0, 300);
  return fallback;
}

export function facebookEnabled() {
  return Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET);
}
