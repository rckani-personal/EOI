'use client';
import { useState } from 'react';
import { Bookmark, Check, Share2 } from 'lucide-react';

export default function StoryActions({
  slug,
  signedIn = false,
  initialSaved = false,
}: {
  slug: string;
  signedIn?: boolean;
  initialSaved?: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [copied, setCopied] = useState(false);

  async function toggle() {
    if (!signedIn) {
      location.href = `/sign-in?next=${encodeURIComponent(`/stories/${slug}`)}&reason=signin`;
      return;
    }
    try {
      const res = await fetch('/api/account/saved-stories', {
        method: saved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      if (res.status === 401) {
        location.href = `/sign-in?next=${encodeURIComponent(`/stories/${slug}`)}&reason=signin`;
        return;
      }
      if (res.ok) setSaved(!saved);
    } catch {}
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="article-actions">
      <button aria-label={saved ? 'Remove saved story' : 'Save story'} title={saved ? 'Saved' : 'Save story'} onClick={toggle}>
        {saved ? <Check size={17} /> : <Bookmark size={17} />}
      </button>
      <button aria-label="Copy story link" title={copied ? 'Link copied' : 'Copy story link'} onClick={share}>
        {copied ? <Check size={17} /> : <Share2 size={17} />}
      </button>
    </div>
  );
}