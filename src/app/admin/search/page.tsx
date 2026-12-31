import Link from 'next/link';
import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { PageHead, Empty, Notice } from '@/components/admin-ui';

export const metadata = { title: 'Search — Admin' };

export default async function AdminSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('dashboard.view', '/admin/search');
  const q = (params.q || '').trim();

  const [articles, events, users, partners, sources] = q ? await Promise.all([
    accessHas(access, 'editorial.read')
      ? db.article.findMany({ where: { OR: [{ title: { contains: q } }, { slug: { contains: q } }, { author: { contains: q } }] }, select: { id: true, title: true, slug: true, status: true }, take: 10 })
      : Promise.resolve([]),
    accessHas(access, 'events.read')
      ? db.event.findMany({ where: { OR: [{ title: { contains: q } }, { slug: { contains: q } }, { sourceName: { contains: q } }] }, select: { id: true, title: true, slug: true, status: true, approvalStatus: true }, take: 10 })
      : Promise.resolve([]),
    accessHas(access, 'users.read')
      ? db.user.findMany({ where: { OR: [{ email: { contains: q } }, { name: { contains: q } }] }, select: { id: true, email: true, name: true, status: true }, take: 10 })
      : Promise.resolve([]),
    accessHas(access, 'partners.read')
      ? db.affiliatePartner.findMany({ where: { OR: [{ name: { contains: q } }, { programName: { contains: q } }] }, select: { id: true, name: true, isActive: true }, take: 10 })
      : Promise.resolve([]),
    accessHas(access, 'content.read')
      ? db.contentSource.findMany({ where: { OR: [{ name: { contains: q } }, { url: { contains: q } }] }, select: { id: true, name: true, isEnabled: true }, take: 10 })
      : Promise.resolve([]),
  ]) : [[], [], [], [], []];

  const nothing = q && articles.length + events.length + users.length + partners.length + sources.length === 0;

  return (
    <>
      <PageHead title="Search administration" intro="Search across modules you have permission to view. Results link to the matching admin screen." crumbs={[{ label: 'Search' }]} />
      <Notice searchParams={params} />
      <form className="admin-inline" method="get" style={{ marginBottom: 16 }}>
        <label>Search term<input name="q" defaultValue={q} placeholder="Story, event, user, partner or source" /></label>
        <button className="admin-btn small" type="submit">Search</button>
      </form>

      {!q && <Empty>Enter a search term above.</Empty>}
      {nothing && <Empty>No records match “{q}” in the modules you can view.</Empty>}

      {articles.length > 0 && (
        <section className="admin-card" style={{ marginBottom: 14 }}>
          <h2>Stories</h2>
          <ul>{articles.map((a) => <li key={a.id}><Link href={`/admin/editorial?q=${encodeURIComponent(a.title)}`}>{a.title}</Link> <span className="admin-badge">{a.status}</span></li>)}</ul>
        </section>
      )}
      {events.length > 0 && (
        <section className="admin-card" style={{ marginBottom: 14 }}>
          <h2>Events</h2>
          <ul>{events.map((e) => <li key={e.id}><Link href={`/admin/events?q=${encodeURIComponent(e.title)}`}>{e.title}</Link> <span className="admin-badge">{e.status}</span> <span className="admin-badge">{e.approvalStatus}</span></li>)}</ul>
        </section>
      )}
      {users.length > 0 && (
        <section className="admin-card" style={{ marginBottom: 14 }}>
          <h2>Users</h2>
          <ul>{users.map((u) => <li key={u.id}><Link href={`/admin/users?q=${encodeURIComponent(u.email)}`}>{u.email}</Link> — {u.name || 'Unnamed'} <span className="admin-badge">{u.status}</span></li>)}</ul>
        </section>
      )}
      {partners.length > 0 && (
        <section className="admin-card" style={{ marginBottom: 14 }}>
          <h2>Partners</h2>
          <ul>{partners.map((p) => <li key={p.id}><Link href={`/admin/partners?edit=${p.id}`}>{p.name}</Link> <span className="admin-badge">{p.isActive ? 'active' : 'paused'}</span></li>)}</ul>
        </section>
      )}
      {sources.length > 0 && (
        <section className="admin-card" style={{ marginBottom: 14 }}>
          <h2>Content sources</h2>
          <ul>{sources.map((s) => <li key={s.id}><Link href={`/admin/sources?edit=${s.id}`}>{s.name}</Link> <span className="admin-badge">{s.isEnabled ? 'active' : 'paused'}</span></li>)}</ul>
        </section>
      )}
    </>
  );
}
