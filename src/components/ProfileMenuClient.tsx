'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  Bookmark,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Heart,
  LayoutDashboard,
  Library,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { signOutUser } from '@/lib/auth-actions';

interface MenuUser {
  name: string;
  email: string;
  image: string | null;
  status: string;
  isAdmin: boolean;
  unread: number;
}

const groups: { label: string; items: { href: string; label: string; icon: typeof User }[] }[] = [
  {
    label: 'Your space',
    items: [
      { href: '/account', label: 'My Profile', icon: User },
      { href: '/account/my-expressions', label: 'My Expressions', icon: Library },
      { href: '/account/profile', label: 'My Interests', icon: Heart },
      { href: '/account/saved-stories', label: 'My Saved Stories', icon: Bookmark },
      { href: '/account/magazines', label: 'My Magazines', icon: LayoutDashboard },
      { href: '/account/events', label: 'My Events', icon: CalendarDays },
      { href: '/account/newsletter', label: 'My Newsletter', icon: Mail },
      { href: '/account/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/account/settings', label: 'Account Settings', icon: Settings },
      { href: '/support', label: 'Help & Support', icon: CircleHelp },
    ],
  },
];

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'EOI'
  );
}

export default function ProfileMenuClient({ user }: { user?: MenuUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <div className="profile-menu-root" ref={rootRef}>
        <Link href="/sign-in" className="profile-guest-link">
          Sign In
        </Link>
        <Link href="/sign-up" className="profile-guest-cta">
          Create Account
        </Link>
      </div>
    );
  }

  return (
    <div className="profile-menu-root" ref={rootRef}>
      <button
        type="button"
        className="profile-avatar-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="profile-avatar" aria-hidden="true">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="" referrerPolicy="no-referrer" />
          ) : (
            initials(user.name)
          )}
          {user.unread > 0 && <span className="profile-unread-dot" />}
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>

      {open && (
        <div className="profile-dropdown" role="menu" aria-label="Account menu">
          <div className="profile-dropdown-head">
            <span className="profile-avatar large" aria-hidden="true">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.image} alt="" referrerPolicy="no-referrer" />
              ) : (
                initials(user.name)
              )}
            </span>
            <div>
              <strong>{user.name}</strong>
              <span className="profile-email">{user.email}</span>
              <span className="profile-status">{user.status}</span>
            </div>
          </div>

          {groups.map((group) => (
            <div className="profile-dropdown-group" key={group.label} role="group" aria-label={group.label}>
              <span className="profile-dropdown-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} role="menuitem" onClick={() => setOpen(false)}>
                    <Icon size={15} aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.href === '/account/notifications' && user.unread > 0 && (
                      <span className="profile-menu-badge">{user.unread}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}

          {user.isAdmin && (
            <div className="profile-dropdown-group" role="group" aria-label="Administration">
              <span className="profile-dropdown-label">Administration</span>
              <Link href="/account/admin" role="menuitem" onClick={() => setOpen(false)}>
                <ShieldCheck size={15} aria-hidden="true" />
                <span>Admin Overview</span>
              </Link>
            </div>
          )}

          <form action={signOutUser} className="profile-dropdown-signout">
            <button type="submit" role="menuitem">
              <LogOut size={15} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
