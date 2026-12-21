'use client';
import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { revenue } from '@/lib/revenue';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export default function AdSlot({ slot = '' }: { slot?: string }) {
  useEffect(() => {
    if (!revenue.adsenseClient) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad code is not ready yet. The slot stays blank.
    }
  }, []);

  if (revenue.adsenseClient) {
    return (
      <aside className="ad-slot" aria-label="Advertisement">
        <ins
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={revenue.adsenseClient}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  return (
    <aside className="ad-slot ad-slot-house" aria-label="Sponsor slot">
      <span className="ad-tag">SPONSORED SPACE</span>
      <p>Reach readers who love Indian art, craft and culture.</p>
      <a href="/partner">Sponsor EOI <ArrowRight size={14} /></a>
    </aside>
  );
}
