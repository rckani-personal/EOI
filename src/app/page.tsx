import HomeClient from '@/components/HomeClient';
import ProfileMenu from '@/components/ProfileMenu';
import ForYou from '@/components/ForYou';
import { currentUser } from '@/lib/session';

export default async function Home() {
  const rec = await currentUser();
  return (
    <HomeClient
      profileMenu={<ProfileMenu />}
      signedIn={Boolean(rec)}
      initialSaved={rec ? rec.savedStories.map((s) => s.slug) : []}
      forYou={rec ? <ForYou rec={rec} /> : null}
    />
  );
}
