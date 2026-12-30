'use client';

import { useMemo, useState } from 'react';
import { MapPin, Video } from 'lucide-react';
import Link from 'next/link';
import { eventCategories, worldEvents, type WorldEvent } from '@/lib/events';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function EventsExplorer({ events = worldEvents }: { events?: WorldEvent[] }) {
  const [category, setCategory] = useState('');
  const [country, setCountry] = useState('');
  const [virtualOnly, setVirtualOnly] = useState(false);
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const countries = useMemo(
    () => Array.from(new Set(events.map((e) => e.country))).filter(Boolean).sort(),
    [events],
  );

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (category && e.category !== category) return false;
      if (country && e.country !== country) return false;
      if (virtualOnly && !e.isVirtual) return false;
      return true;
    });
  }, [events, category, country, virtualOnly]);

  return (
    <div>
      <div className="filter-section">
        <div className="filter-group">
          <span className="filter-label">Category</span>
          <div className="filter-row">
            <button
              className={category === '' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setCategory('')}
            >
              All
            </button>
            {eventCategories.slice(0, 8).map((c) => (
              <button
                key={c}
                className={category === c ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setCategory(category === c ? '' : c)}
              >
                {c}
              </button>
            ))}
          </div>
          <select
            className="filter-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="All categories"
          >
            <option value="">All categories</option>
            {eventCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Country</span>
          <div className="filter-row">
            <button
              className={country === '' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setCountry('')}
            >
              Worldwide
            </button>
            {countries.map((c) => (
              <button
                key={c}
                className={country === c ? 'filter-chip active' : 'filter-chip'}
                onClick={() => setCountry(country === c ? '' : c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <span className="filter-label">Format</span>
          <div className="filter-row">
            <button
              className={!virtualOnly ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setVirtualOnly(false)}
            >
              All
            </button>
            <button
              className={virtualOnly ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setVirtualOnly(true)}
            >
              Online only
            </button>
          </div>
        </div>
        <div className="filter-group">
          <span className="filter-label">View</span>
          <div className="filter-row">
            <button
              className={view === 'list' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setView('list')}
            >
              List
            </button>
            <button
              className={view === 'calendar' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setView('calendar')}
            >
              Calendar
            </button>
          </div>
        </div>
      </div>

      <div className="results-bar">
        <span>
          {filtered.length} {filtered.length === 1 ? 'event' : 'events'} found
        </span>
        {(category || country || virtualOnly) && (
          <button
            className="clear-filters"
            onClick={() => {
              setCategory('');
              setCountry('');
              setVirtualOnly(false);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {view === 'calendar' ? (
        <ul className="info-list">
          {filtered.map((e) => (
            <li key={e.slug}>
              <strong>{formatDate(e.start)}</strong>
              <span>{e.title}</span>
              <p>
                {e.venue} · {e.city}, {e.country}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="info-grid">
          {filtered.map((e) => {
            const registerUrl = e.affiliateUrl || e.registrationUrl;
            return (
            <article className="info-card" key={e.slug}>
              <small>{e.category.toUpperCase()}</small>
              <h3>{e.title}</h3>
              <span className="card-price">
                {formatDate(e.start)}
              </span>
              <p>
                <MapPin size={13} /> {e.venue} · {e.city}, {e.country}
                {e.isVirtual && (
                  <>
                    {' '}
                    <Video size={13} /> Online
                  </>
                )}
              </p>
              <p>{e.summary}</p>
              {e.isSponsored && (
                <span className="info-note">Sponsored listing</span>
              )}
              <div className="info-actions">
                <Link className="btn-outline" href={`/events/${e.slug}`}>
                  View details
                </Link>
                {registerUrl && (
                  <a
                    className="btn-outline"
                    href={registerUrl}
                    target="_blank"
                    rel={`noopener noreferrer${e.affiliateUrl ? ' sponsored' : ''}`}
                  >
                    Register for event
                  </a>
                )}
              </div>
              {e.affiliateUrl && (
                <span className="info-note">Paid event. We may earn a commission at no extra cost to you.</span>
              )}
            </article>
            );
          })}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="empty-state">
          No events found.{' '}
          <button
            onClick={() => {
              setCategory('');
              setCountry('');
              setVirtualOnly(false);
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
