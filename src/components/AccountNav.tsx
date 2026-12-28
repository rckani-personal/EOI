'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Bookmark,
  CalendarDays,
  Heart,
  LayoutDashboard,
  Library,
  Mail,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';

const items = [
  { href: '/account', label: 'Overview', icon: LayoutDashboard },
  { href: '/account/profile', label: 'My Profile', icon: User },
  { href: '/account/my-expressions', label: 'My Expressions', icon: Library },
  { href: '/account/saved-stories', label: 'My Saved Stories', icon: Bookmark },
  { href: '/account/magazines', label: 'My Magazines', icon: LayoutDashboard },
  { href: '/account/events', label: 'My Events', icon: CalendarDays },
  { href: '/account/newsletter', label: 'My Newsletter', icon: Mail },
  { href: '/account/notifications', label: 'Notifications', icon: Bell },
  { href: '/account/settings', label: 'Account Settings', icon: Settings },
];

export default function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const list = isAdmin
    ? [...items, { href: '/account/admin', label: 'Admin', icon: ShieldCheck }]
    : items;
  return (
    <nav aria-label="Account navigation">
      <span className="account-nav-label">My Account</span>
      {list.map((item) => {
        const Icon = item.icon;
        const base = item.href.split('#')[0];
        const active = pathname === base;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? 'active' : undefined}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={15} aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
