import { currentUser } from '@/lib/session';
import ProfileMenuClient from '@/components/ProfileMenuClient';

export default async function ProfileMenu() {
  const rec = await currentUser();
  if (!rec) return <ProfileMenuClient />;
  return (
    <ProfileMenuClient
      user={{
        name: rec.profile.displayName || rec.name || rec.email,
        email: rec.email,
        image: rec.profile.photoUrl || rec.image || null,
        status: rec.role === 'ADMIN' ? 'Admin account' : rec.role === 'EDITOR' ? 'Editor account' : 'Reader account',
        isAdmin: rec.role === 'ADMIN',
        unread: rec.notifications.filter((n) => !n.read).length,
      }}
    />
  );
}
