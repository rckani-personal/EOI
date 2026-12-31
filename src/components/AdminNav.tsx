'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface AdminNavItem {
  href: string;
  label: string;
  group: string;
}

export default function AdminNav({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();
  const groups: { name: string; items: AdminNavItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.name === item.group) last.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  }
  return (
    <nav className="admin-nav" aria-label="Admin modules">
      {groups.map((group) => (
        <div key={group.name}>
          <div className="admin-nav-group">{group.name}</div>
          {group.items.map((item) => {
            const active = pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(`${item.href}/`));
            return (
              <Link key={item.href} href={item.href} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
