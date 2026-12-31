import Link from 'next/link';
import type { ReactNode } from 'react';

export function PageHead({ title, intro, crumbs, actions }: { title: string; intro?: string; crumbs?: { label: string; href?: string }[]; actions?: ReactNode }) {
  return (
    <>
      <div className="admin-crumbs">
        <Link href="/admin/dashboard">Admin</Link>
        {crumbs?.map((crumb) => (
          <span key={crumb.label}> / {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : crumb.label}</span>
        ))}
      </div>
      <div className="admin-pagehead">
        <div>
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </div>
        {actions && <div className="admin-actions">{actions}</div>}
      </div>
    </>
  );
}

export function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="admin-card admin-stat">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {note && <div className="note">{note}</div>}
    </div>
  );
}

const GOOD = ['active', 'published', 'ok', 'approved', 'sent', 'connected', 'configured', 'paid', 'resolved', 'scheduled', 'completed', 'success'];
const WARN = ['pending', 'review', 'draft', 'queued', 'in_review', 'paused', 'postponed', 'submitted', 'not_configured', 'partially_paid'];
const BAD = ['suspended', 'rejected', 'failed', 'error', 'cancelled', 'bounced', 'deleted', 'open', 'unsubscribed', 'archived'];

export function Badge({ value }: { value: string | null | undefined }) {
  const text = value || 'unknown';
  const lower = text.toLowerCase();
  const tone = GOOD.includes(lower) ? 'ok' : BAD.includes(lower) ? 'bad' : WARN.includes(lower) ? 'warn' : '';
  return <span className={`admin-badge ${tone}`}>{text.replace(/_/g, ' ')}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="admin-empty">{children}</div>;
}

export function Notice({ searchParams }: { searchParams?: { done?: string; error?: string; denied?: string } }) {
  if (!searchParams) return null;
  return (
    <>
      {searchParams.denied && <div className="admin-alert bad">You do not have permission for that section or action.</div>}
      {searchParams.done && <div className="admin-alert ok">Action completed: {searchParams.done}</div>}
      {searchParams.error && <div className="admin-alert bad">Action failed: {searchParams.error}</div>}
    </>
  );
}

export function Bars({ items, empty }: { items: { label: string; value: number }[]; empty?: string }) {
  if (!items.length || items.every((item) => item.value === 0)) return <Empty>{empty || 'No data yet.'}</Empty>;
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <div className="admin-bars">
      {items.map((item) => (
        <div className="admin-bar-row" key={item.label}>
          <span>{item.label}</span>
          <span className="admin-bar-track"><span className="admin-bar-fill" style={{ width: `${Math.max(2, Math.round((item.value / max) * 100))}%` }} /></span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function Pager({ page, pages, total, basePath, params }: { page: number; pages: number; total: number; basePath: string; params?: Record<string, string | undefined> }) {
  const href = (next: number) => {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) if (value) q.set(key, value);
    q.set('page', String(next));
    return `${basePath}?${q.toString()}`;
  };
  return (
    <div className="admin-pager">
      <span>{total} record(s) · page {page} of {Math.max(1, pages)}</span>
      {page > 1 && <Link href={href(page - 1)}>Previous</Link>}
      {page < pages && <Link href={href(page + 1)}>Next</Link>}
    </div>
  );
}

export function money(amount: number | string, currency = 'INR') {
  const value = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function shortDate(date: Date | string | null | undefined) {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function dateTime(date: Date | string | null | undefined) {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function pageParam(value: string | undefined) {
  const n = Number(value || 1);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

export function dateRange(searchParams: { from?: string; to?: string }) {
  const to = searchParams.to ? new Date(`${searchParams.to}T23:59:59.999Z`) : new Date();
  const from = searchParams.from ? new Date(`${searchParams.from}T00:00:00.000Z`) : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  const validFrom = Number.isNaN(from.getTime()) ? new Date(Date.now() - 29 * 86400000) : from;
  const validTo = Number.isNaN(to.getTime()) ? new Date() : to;
  return { from: validFrom, to: validTo };
}
