// Newsletter signup endpoint.
// Works with Buttondown (set BUTTONDOWN_API_KEY), any webhook
// (set NEWSLETTER_WEBHOOK_URL), or the site database when neither is set.
// The form reports not_configured and offers an email fallback only when all
// three storage options fail.

import { db } from '@/lib/db';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function storeInDatabase(email: string) {
  const now = new Date();
  const existing = await db.newsletterSubscription.findFirst({
    where: { email, userId: null },
    orderBy: { createdAt: 'asc' },
  });
  const audit = JSON.stringify([
    { at: now.toISOString(), action: 'subscribed', detail: 'Website newsletter form' },
  ]);
  if (existing) {
    await db.newsletterSubscription.update({
      where: { id: existing.id },
      data: {
        subscribed: true,
        consentedAt: existing.consentedAt ?? now,
        audit,
      },
    });
    return;
  }
  await db.newsletterSubscription.create({
    data: {
      email,
      frequency: 'weekly',
      language: 'en',
      verified: false,
      subscribed: true,
      newsletters: JSON.stringify(['weekly']),
      emailPreferences: true,
      audit,
      consentedAt: now,
      updatedAt: now,
    },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return Response.json({ ok: false, error: 'invalid_email' }, { status: 400 });
  }

  const buttondownKey = process.env.BUTTONDOWN_API_KEY;
  const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL;

  try {
    if (buttondownKey) {
      const res = await fetch('https://api.buttondown.com/v1/subscribers', {
        method: 'POST',
        headers: { Authorization: `Token ${buttondownKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email_address: email, tags: ['eoi-site'] }),
      });
      if (res.ok || res.status === 409) return Response.json({ ok: true });
      return Response.json({ ok: false, error: 'provider_error' }, { status: 502 });
    }

    if (webhookUrl) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'expressionsofindia.com' }),
      });
      if (res.ok) return Response.json({ ok: true });
      return Response.json({ ok: false, error: 'provider_error' }, { status: 502 });
    }

    await storeInDatabase(email);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: 'network_error' }, { status: 502 });
  }
}
