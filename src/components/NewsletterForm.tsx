'use client';
import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { mailto, revenue } from '@/lib/revenue';

type FormState = 'idle' | 'sending' | 'done' | 'manual' | 'error';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<FormState>('idle');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setState('done');
      } else if (data.error === 'not_configured') {
        setState('manual');
      } else if (data.error === 'invalid_email') {
        setState('error');
      } else {
        setState('error');
      }
    } catch {
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <p className="newsletter-msg">
        <Check size={15} /> You are on the list. The next EOI letter will reach you soon.
      </p>
    );
  }

  if (state === 'manual') {
    const href = mailto(
      revenue.contactEmail,
      'Subscribe to the EOI newsletter',
      `Please add ${email || 'this address'} to the Expressions of India newsletter.`,
    );
    return (
      <p className="newsletter-msg">
        The newsletter service is not connected yet.{' '}
        <a href={href}>Email {revenue.contactEmail} to subscribe</a>.
      </p>
    );
  }

  return (
    <form className="newsletter-form" onSubmit={submit}>
      <div className="newsletter-row">
        <input
          type="email"
          required
          aria-label="Email address"
          placeholder="Your email address"
          value={email}
          onChange={(e) => { setEmail(e.target.value); if (state === 'error') setState('idle'); }}
        />
        <button type="submit" disabled={state === 'sending'}>
          {state === 'sending' ? 'Joining…' : 'Subscribe'} <ArrowRight size={14} />
        </button>
      </div>
      {state === 'error' && (
        <p className="newsletter-msg newsletter-err">
          That did not work. Check the email address and try again.
        </p>
      )}
    </form>
  );
}
