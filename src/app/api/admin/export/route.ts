import { db } from '@/lib/db';
import { AdminApiError, recordAudit, requireAdminApi } from '@/lib/admin/server';

export const dynamic = 'force-dynamic';

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = value instanceof Date ? value.toISOString() : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}

const RESOURCE_PERMISSIONS: Record<string, string> = {
  dashboard: 'dashboard.view',
  articles: 'editorial.read',
  workflow: 'editorial.read',
  events: 'events.read',
  ingestion_jobs: 'content.read',
  users: 'users.export',
  conversions: 'affiliates.read',
  commissions: 'revenue.export',
  audit: 'audit.export',
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const resource = url.searchParams.get('resource') || '';
  const permission = RESOURCE_PERMISSIONS[resource];
  if (!permission) return Response.json({ ok: false, error: 'Unknown export resource' }, { status: 400 });
  try {
    const access = await requireAdminApi(permission);
    const q = (url.searchParams.get('q') || '').trim();
    const fromRaw = url.searchParams.get('from');
    const toRaw = url.searchParams.get('to');
    const from = fromRaw && !Number.isNaN(new Date(fromRaw).getTime()) ? new Date(`${fromRaw}T00:00:00.000Z`) : null;
    const to = toRaw && !Number.isNaN(new Date(toRaw).getTime()) ? new Date(`${toRaw}T23:59:59.999Z`) : null;
    const range = from || to ? { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } : undefined;

    let headers: string[] = [];
    let rows: unknown[][] = [];
    if (resource === 'dashboard') {
      const [users, articles, events, sources, clicks, pending, approved, paid, integrationRows] = await Promise.all([
        db.user.count({ where: { deletedAt: null } }),
        db.article.count(),
        db.event.count(),
        db.contentSource.count(),
        db.eventClick.count(),
        db.commissionRecord.aggregate({ where: { status: 'pending' }, _sum: { amount: true }, _count: true }),
        db.commissionRecord.aggregate({ where: { status: 'approved' }, _sum: { amount: true }, _count: true }),
        db.commissionRecord.aggregate({ where: { status: 'paid' }, _sum: { amount: true }, _count: true }),
        db.integrationConfiguration.count({ where: { status: 'configured' } }),
      ]);
      headers = ['metric', 'value'];
      rows = [
        ['users_total', users], ['articles_total', articles], ['events_total', events], ['content_sources', sources],
        ['affiliate_clicks', clicks], ['commissions_pending_count', pending._count],
        ['commissions_pending_amount', Number(pending._sum.amount || 0)], ['commissions_approved_count', approved._count],
        ['commissions_approved_amount', Number(approved._sum.amount || 0)], ['commissions_paid_count', paid._count],
        ['commissions_paid_amount', Number(paid._sum.amount || 0)], ['integrations_configured', integrationRows],
        ['generated_at', new Date()],
      ];
    } else if (resource === 'articles') {
      const list = await db.article.findMany({
        where: {
          ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {}),
          ...(range ? { createdAt: range } : {}),
          ...(url.searchParams.get('category') ? { categoryId: url.searchParams.get('category') as string } : {}),
        },
        include: { category: { select: { name: true } }, publisher: { select: { name: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 5000,
      });
      headers = ['id', 'title', 'slug', 'status', 'is_original', 'category', 'publisher', 'author', 'canonical_url', 'source_url', 'attribution', 'published_at', 'updated_at'];
      rows = list.map((a) => [a.id, a.title, a.slug, a.status, a.isOriginal, a.category?.name, a.publisher?.name, a.author, a.canonicalUrl, a.sourceUrl, a.attribution, a.publishedAt, a.updatedAt]);
    } else if (resource === 'workflow') {
      const list = await db.editorialWorkflow.findMany({
        include: { article: { select: { title: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      });
      headers = ['id', 'article', 'slug', 'status', 'note', 'actor_id', 'created_at'];
      rows = list.map((w) => [w.id, w.article.title, w.article.slug, w.status, w.note, w.actorId, w.createdAt]);
    } else if (resource === 'events') {
      const list = await db.event.findMany({
        where: {
          ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {}),
          ...(range ? { createdAt: range } : {}),
          ...(url.searchParams.get('approval') ? { approvalStatus: url.searchParams.get('approval') as string } : {}),
          ...(url.searchParams.get('category') ? { categoryId: url.searchParams.get('category') as string } : {}),
        },
        include: { category: { select: { name: true } }, venue: { select: { name: true, city: true, state: true, country: true } }, organizer: { select: { name: true } } },
        orderBy: { startAt: 'asc' },
        take: 5000,
      });
      headers = ['id', 'title', 'slug', 'status', 'approval_status', 'is_featured', 'is_sponsored', 'category', 'organizer', 'venue', 'city', 'state', 'country', 'start_at', 'end_at', 'time_zone', 'price', 'currency', 'registration_url', 'affiliate_url', 'source', 'last_verified_at'];
      rows = list.map((e) => [e.id, e.title, e.slug, e.status, e.approvalStatus, e.isFeatured, e.isSponsored, e.category?.name, e.organizer?.name, e.venue?.name, e.venue?.city, e.venue?.state, e.venue?.country, e.startAt, e.endAt, e.timeZone, e.price, e.currency, e.registrationUrl, e.affiliateUrl, e.sourceName, e.lastVerifiedAt]);
    } else if (resource === 'ingestion_jobs') {
      const list = await db.ingestionJob.findMany({ include: { source: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 5000 });
      headers = ['id', 'source', 'status', 'attempts', 'items_read', 'items_added', 'error', 'started_at', 'finished_at', 'created_at'];
      rows = list.map((j) => [j.id, j.source.name, j.status, j.attempts, j.itemsRead, j.itemsAdded, j.error, j.startedAt, j.finishedAt, j.createdAt]);
    } else if (resource === 'users') {
      const list = await db.user.findMany({
        where: {
          ...(q ? { OR: [{ email: { contains: q } }, { name: { contains: q } }] } : {}),
          ...(range ? { createdAt: range } : {}),
        },
        include: { profile: { select: { country: true, state: true, city: true } }, newsletterSubs: { select: { subscribed: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      });
      headers = ['id', 'email', 'name', 'role', 'status', 'country', 'state', 'city', 'newsletter_subscribed', 'created_at'];
      // Never export password hashes, sessions or provider tokens.
      rows = list.map((u) => [u.id, u.email, u.name, u.role, u.status, u.profile?.country, u.profile?.state, u.profile?.city, u.newsletterSubs.some((s) => s.subscribed), u.createdAt]);
    } else if (resource === 'conversions') {
      const list = await db.affiliateConversion.findMany({
        where: range ? { occurredAt: range } : {},
        include: { partner: { select: { name: true } }, commission: true },
        orderBy: { occurredAt: 'desc' },
        take: 5000,
      });
      headers = ['id', 'partner', 'external_id', 'status', 'amount', 'currency', 'exchange_rate', 'base_amount', 'exchange_rate_source', 'exchange_rate_at', 'occurred_at', 'verified_at', 'commission_amount', 'commission_status'];
      rows = list.map((c) => [c.id, c.partner.name, c.externalId, c.status, Number(c.amount), c.currency, c.exchangeRate !== null ? Number(c.exchangeRate) : '', c.baseAmount !== null ? Number(c.baseAmount) : '', c.exchangeRateSource, c.exchangeRateAt, c.occurredAt, c.verifiedAt, c.commission ? Number(c.commission.amount) : '', c.commission?.status]);
    } else if (resource === 'commissions') {
      const list = await db.commissionRecord.findMany({ where: range ? { createdAt: range } : {}, include: { partner: { select: { name: true } }, conversion: { select: { externalId: true } } }, orderBy: { createdAt: 'desc' }, take: 5000 });
      headers = ['id', 'partner', 'conversion_id', 'external_id', 'amount', 'currency', 'status', 'approved_at', 'paid_at', 'payout_ref', 'created_at'];
      rows = list.map((c) => [c.id, c.partner.name, c.conversionId, c.conversion.externalId, Number(c.amount), c.currency, c.status, c.approvedAt, c.paidAt, c.payoutRef, c.createdAt]);
    } else if (resource === 'audit') {
      const action = (url.searchParams.get('action') || '').trim();
      const entity = (url.searchParams.get('entity') || '').trim();
      const list = await db.adminAuditLog.findMany({
        where: {
          ...(action ? { action: { contains: action } } : {}),
          ...(entity ? { entityType: { contains: entity } } : {}),
          ...(range ? { createdAt: range } : {}),
          ...(q ? { OR: [{ entityId: { contains: q } }, { action: { contains: q } }] } : {}),
        },
        include: { actor: { select: { email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      });
      headers = ['id', 'created_at', 'actor', 'action', 'entity_type', 'entity_id', 'metadata', 'ip_address', 'user_agent'];
      rows = list.map((a) => [a.id, a.createdAt, a.actor?.email || 'system', a.action, a.entityType, a.entityId, a.metadata, a.ipAddress, a.userAgent]);
    }

    await recordAudit({ actorId: access.userId, action: 'export.download', entityType: 'Export', entityId: resource, metadata: { resource, rows: rows.length } });
    const filename = `eoi-${resource}-${new Date().toISOString().slice(0, 10)}.csv`;
    return new Response(toCsv(headers, rows), {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${filename}"`,
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof AdminApiError) return Response.json({ ok: false, error: error.message }, { status: error.status });
    console.error('[admin export] failed:', error);
    return Response.json({ ok: false, error: 'Export failed' }, { status: 500 });
  }
}
