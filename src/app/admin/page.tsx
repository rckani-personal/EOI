import { redirect } from 'next/navigation';
import { getAdminAccess } from '@/lib/admin/server';

export default async function AdminIndexPage() {
  const access = await getAdminAccess();
  if (access) redirect('/admin/dashboard');
  redirect('/');
}
