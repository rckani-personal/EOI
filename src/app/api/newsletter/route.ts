// Newsletter signup endpoint.
// Works with Buttondown (set BUTTONDOWN_API_KEY) or any webhook
// (set NEWSLETTER_WEBHOOK_URL). Without these, it reports not_configured
// and the form offers an email fallback.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  } catch {
    return Response.json({ ok: false, error: 'network_error' }, { status: 502 });
  }

  return Response.json({ ok: false, error: 'not_configured' }, { status: 503 });
}
