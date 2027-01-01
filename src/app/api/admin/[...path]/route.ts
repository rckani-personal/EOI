// Administrative JSON API. Every request checks the session and a server-side
// permission. Responses never include password hashes, tokens or secrets.

import { db } from '@/lib/db';
import { AdminApiError, recordAudit, requireAdminApi } from '@/lib/admin/server';
import { ADMIN_NAV, ALL_PERMISSION_KEYS, hasPermission } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

function ok(data: unknown, status = 200) {
  return Response.json({ ok: true, data }, { status, headers: { 'cache-control': 'no-store' } });
}

function errorResponse(error: unknown) {
  if (error instanceof AdminApiError) return Response.json({ ok: false, error: error.message }, { status: error.status });
  console.error('[admin api] error:', error);
  return Response.json({ ok: false, error: 'Server error' }, { status: 500 });
}

function pageArgs(url: URL) {
  const page = Math.max(1, Math.floor(Number(url.searchParams.get('page') || 1)) || 1);
  const limit = Math.min(100, Math.max(1, Math.floor(Number(url.searchParams.get('limit') || 25)) || 25));
  return { skip: (page - 1) * limit, take: limit, page, limit };
}

function str(value: unknown, max = 400): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

const GET_PERMISSIONS: Record<string, string> = {
  me: 'dashboard.view',
  dashboard: 'dashboard.view',
  editorial: 'editorial.read',
  content: 'content.read',
  sources: 'content.read',
  events: 'events.read',
  users: 'users.read',
  taxonomy: 'taxonomy.read',
  newsletters: 'newsletters.read',
  campaigns: 'campaigns.read',
  partners: 'partners.read',
  affiliates: 'affiliates.read',
  revenue: 'revenue.read',
  ai: 'ai.read',
  moderation: 'moderation.read',
  analytics: 'analytics.read',
  integrations: 'integrations.read',
  system: 'system.read',
  roles: 'roles.read',
  'audit-logs': 'audit.read',
};

async function handleGet(segments: string[], url: URL) {
  const [resource, id] = segments;
  const permission = GET_PERMISSIONS[resource];
  if (!permission) throw new AdminApiError('Not found', 404);
  const access = await requireAdminApi(permission);
  const { skip, take, page, limit } = pageArgs(url);
  const q = (url.searchParams.get('q') || '').trim();
  const meta = (total: number) => ({ page, limit, total });

  if (resource === 'me') {
    return ok({
      userId: access.userId,
      email: access.email,
      name: access.name,
      roles: access.roleKeys,
      permissions: access.permissions,
      mfaRequired: access.mfaRequired,
      modules: ADMIN_NAV.filter((item) => hasPermission(access.roleKeys, item.permission)).map((item) => item.href),
      totalPermissions: ALL_PERMISSION_KEYS.length,
    });
  }
  if (resource === 'dashboard') {
    const [users, activeUsers, articles, published, pendingEvents, upcomingEvents, sources, failedJobs, clicks, pendingCommission, paidCommission] = await Promise.all([
      db.user.count({ where: { deletedAt: null } }),
      db.user.count({ where: { deletedAt: null, status: 'active' } }),
      db.article.count(),
      db.article.count({ where: { status: 'PUBLISHED' } }),
      db.event.count({ where: { approvalStatus: 'pending' } }),
      db.event.count({ where: { startAt: { gte: new Date() }, status: { in: ['scheduled', 'postponed'] } } }),
      db.contentSource.count(),
      db.ingestionJob.count({ where: { status: 'failed' } }),
      db.eventClick.count(),
      db.commissionRecord.aggregate({ where: { status: 'pending' }, _sum: { amount: true }, _count: true }),
      db.commissionRecord.aggregate({ where: { status: 'paid' }, _sum: { amount: true }, _count: true }),
    ]);
    return ok({
      users, activeUsers, articles, published, pendingEvents, upcomingEvents, sources, failedJobs,
      affiliateClicks: clicks,
      pendingCommissions: { count: pendingCommission._count, amount: Number(pendingCommission._sum.amount || 0) },
      paidCommissions: { count: paidCommission._count, amount: Number(paidCommission._sum.amount || 0) },
      unavailable: ['guestVsRegisteredPageViews', 'retention', 'apiErrorRate'],
    });
  }
  if (resource === 'editorial') {
    if (id) {
      const article = await db.article.findUnique({ where: { id }, include: { category: true, region: true, language: true, workflow: { orderBy: { createdAt: 'desc' }, take: 20 } } });
      if (!article) throw new AdminApiError('Article not found', 404);
      return ok(article);
    }
    const where = { ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {}), ...(url.searchParams.get('status') ? { status: url.searchParams.get('status') as 'PENDING' | 'REVIEW' | 'PUBLISHED' | 'REJECTED' } : {}) };
    const [total, rows] = await Promise.all([
      db.article.count({ where }),
      db.article.findMany({ where, select: { id: true, title: true, slug: true, status: true, isOriginal: true, author: true, publishedAt: true, updatedAt: true, category: { select: { name: true } } }, orderBy: { updatedAt: 'desc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items: rows });
  }
  if (resource === 'content') {
    const [total, items] = await Promise.all([
      db.ingestionJob.count(),
      db.ingestionJob.findMany({ include: { source: { select: { name: true, kind: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items });
  }
  if (resource === 'sources') {
    const items = await db.contentSource.findMany({ include: { health: true }, orderBy: { name: 'asc' } });
    return ok({ total: items.length, items });
  }
  if (resource === 'events') {
    if (id) {
      const event = await db.event.findUnique({ where: { id }, include: { category: true, venue: true, organizer: true } });
      if (!event) throw new AdminApiError('Event not found', 404);
      return ok(event);
    }
    const where = {
      ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }] } : {}),
      ...(url.searchParams.get('status') ? { status: url.searchParams.get('status') as string } : {}),
      ...(url.searchParams.get('approvalStatus') ? { approvalStatus: url.searchParams.get('approvalStatus') as string } : {}),
      ...(url.searchParams.get('country') ? { venue: { country: url.searchParams.get('country') as string } } : {}),
    };
    const [total, rows] = await Promise.all([
      db.event.count({ where }),
      db.event.findMany({ where, include: { category: { select: { name: true } }, venue: { select: { name: true, city: true, country: true } } }, orderBy: { startAt: 'asc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items: rows });
  }
  if (resource === 'users') {
    const where = q ? { OR: [{ email: { contains: q } }, { name: { contains: q } }] } : {};
    const [total, rows] = await Promise.all([
      db.user.count({ where }),
      db.user.findMany({
        where,
        select: { id: true, email: true, name: true, role: true, status: true, createdAt: true, profile: { select: { displayName: true, country: true, state: true, city: true } }, adminRoles: { select: { role: { select: { key: true, name: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);
    await recordAudit({ actorId: access.userId, action: 'users.api.view', entityType: 'UserList', metadata: { q: q || null, page } });
    return ok({ ...meta(total), items: rows });
  }
  if (resource === 'taxonomy') {
    const [categories, regions, languages, topics] = await Promise.all([
      db.category.findMany({ orderBy: { name: 'asc' } }),
      db.region.findMany({ orderBy: { name: 'asc' } }),
      db.language.findMany({ orderBy: { name: 'asc' } }),
      db.topic.findMany({ orderBy: { name: 'asc' }, take: 500 }),
    ]);
    return ok({ categories, regions, languages, topics });
  }
  if (resource === 'newsletters') {
    const where = q ? { email: { contains: q } } : {};
    const [total, rows] = await Promise.all([
      db.newsletterSubscription.count({ where }),
      db.newsletterSubscription.findMany({ where, select: { id: true, email: true, frequency: true, subscribed: true, verified: true, language: true, consentedAt: true, createdAt: true }, orderBy: { createdAt: 'desc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items: rows });
  }
  if (resource === 'campaigns') {
    const [total, rows] = await Promise.all([
      db.newsletterCampaign.count(),
      db.newsletterCampaign.findMany({ include: { _count: { select: { deliveries: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items: rows });
  }
  if (resource === 'partners') {
    const rows = await db.affiliatePartner.findMany({ include: { _count: { select: { links: true, conversions: true } } }, orderBy: { name: 'asc' } });
    return ok({ total: rows.length, items: rows });
  }
  if (resource === 'affiliates') {
    const [links, conversions] = await Promise.all([
      db.affiliateLink.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
      db.affiliateConversion.findMany({ include: { commission: true, partner: { select: { name: true } } }, orderBy: { occurredAt: 'desc' }, skip, take }),
    ]);
    return ok({ links, conversions });
  }
  if (resource === 'revenue') {
    const [sums, clicks, byPartner] = await Promise.all([
      db.commissionRecord.groupBy({ by: ['status'], _sum: { amount: true }, _count: { _all: true } }),
      db.eventClick.count(),
      db.commissionRecord.groupBy({ by: ['partnerId'], _sum: { amount: true }, _count: { _all: true } }),
    ]);
    return ok({
      clicks,
      totals: sums.map((row) => ({ status: row.status, count: row._count._all, amount: Number(row._sum.amount || 0) })),
      byPartner: byPartner.map((row) => ({ partnerId: row.partnerId, count: row._count._all, amount: Number(row._sum.amount || 0) })),
      note: 'Amounts are in the currency stored on each commission record.',
    });
  }
  if (resource === 'ai') {
    const [prompts, requests] = await Promise.all([
      db.aiPromptVersion.findMany({ orderBy: [{ feature: 'asc' }, { version: 'desc' }] }),
      db.aiRequestLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    return ok({ providerConfigured: Boolean(process.env.AI_PROVIDER && process.env.AI_API_KEY), prompts, requests });
  }
  if (resource === 'moderation') {
    const where = url.searchParams.get('status') ? { status: url.searchParams.get('status') as string } : {};
    const [total, rows] = await Promise.all([
      db.moderationCase.count({ where }),
      db.moderationCase.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items: rows });
  }
  if (resource === 'analytics') {
    const to = url.searchParams.get('to') ? new Date(`${url.searchParams.get('to')}T23:59:59.999Z`) : new Date();
    const from = url.searchParams.get('from') ? new Date(`${url.searchParams.get('from')}T00:00:00.000Z`) : new Date(to.getTime() - 29 * 86400000);
    const range = { gte: from, lte: to };
    const [newUsers, savedStories, bookmarks, clicks, conversions, commissions, published, eventStatus] = await Promise.all([
      db.user.count({ where: { deletedAt: null, createdAt: range } }),
      db.userSavedStory.count({ where: { savedAt: range } }),
      db.eventBookmark.count({ where: { createdAt: range } }),
      db.eventClick.count({ where: { clickedAt: range } }),
      db.affiliateConversion.count({ where: { occurredAt: range } }),
      db.commissionRecord.aggregate({ where: { createdAt: range, status: { in: ['approved', 'paid'] } }, _sum: { amount: true } }),
      db.article.count({ where: { status: 'PUBLISHED', publishedAt: range } }),
      db.event.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    return ok({
      range: { from, to },
      audience: { newUsers, savedStories, pageViews: null, retention: null },
      editorial: { publishedInRange: published, storyViews: null },
      events: { bookmarks, clicks, eventStatus },
      monetization: { clicks, conversions, approvedAndPaidCommission: Number(commissions._sum.amount || 0) },
    });
  }
  if (resource === 'integrations') {
    const rows = await db.integrationConfiguration.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] });
    return ok({ items: rows });
  }
  if (resource === 'system') {
    let dbOk = true;
    try { await db.$queryRawUnsafe('SELECT 1'); } catch { dbOk = false; }
    const [audit, contentJobs, eventJobs] = await Promise.all([
      db.adminAuditLog.count(),
      db.ingestionJob.count({ where: { status: 'failed' } }),
      db.eventIngestionJob.count({ where: { status: 'failed' } }),
    ]);
    return ok({
      dbOk,
      failedContentJobs: contentJobs,
      failedEventJobs: eventJobs,
      auditRecords: audit,
      checks: {
        googleAuth: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
        facebookAuth: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
        newsletterWebhook: Boolean(process.env.NEWSLETTER_WEBHOOK_URL),
        aiProvider: Boolean(process.env.AI_PROVIDER && process.env.AI_API_KEY),
        affiliateTemplate: Boolean(process.env.EVENTBRITE_AFFILIATE_TEMPLATE || process.env.EVENTS_AFFILIATE_TEMPLATE),
        mfa: false,
      },
    });
  }
  if (resource === 'roles') {
    const [roles, assignments] = await Promise.all([
      db.adminRole.findMany({ include: { _count: { select: { users: true, permissions: true } } }, orderBy: { name: 'asc' } }),
      db.adminUserRole.findMany({ include: { role: { select: { key: true, name: true } }, user: { select: { id: true, email: true } } }, orderBy: { createdAt: 'desc' }, take: 200 }),
    ]);
    return ok({ roles, assignments });
  }
  if (resource === 'audit-logs') {
    const where = {
      ...(q ? { OR: [{ action: { contains: q } }, { entityId: { contains: q } }] } : {}),
      ...(url.searchParams.get('action') ? { action: { contains: url.searchParams.get('action') as string } } : {}),
      ...(url.searchParams.get('entity') ? { entityType: { contains: url.searchParams.get('entity') as string } } : {}),
    };
    const [total, rows] = await Promise.all([
      db.adminAuditLog.count({ where }),
      db.adminAuditLog.findMany({ where, include: { actor: { select: { email: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
    ]);
    return ok({ ...meta(total), items: rows });
  }
  throw new AdminApiError('Not found', 404);
}

export async function GET(request: Request, context: { params: Promise<{ path?: string[] }> }) {
  try {
    const { path = [] } = await context.params;
    return await handleGet(path, new URL(request.url));
  } catch (error) {
    return errorResponse(error);
  }
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new AdminApiError('Expected application/json body', 415);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') throw new AdminApiError('Invalid JSON body', 400);
  return body as Record<string, unknown>;
}

async function handleWrite(request: Request, segments: string[]) {
  const [resource, id, action] = segments;
  const body = await readJson(request);

  if (resource === 'events' && id) {
    const access = await requireAdminApi('events.approve');
    const event = await db.event.findUnique({ where: { id } });
    if (!event) throw new AdminApiError('Event not found', 404);
    const status = str(body.status, 30);
    const approvalStatus = str(body.approvalStatus, 30);
    const isFeatured = typeof body.isFeatured === 'boolean' ? body.isFeatured : undefined;
    if (status && !['scheduled', 'cancelled', 'postponed', 'completed'].includes(status)) throw new AdminApiError('Invalid status', 400);
    if (approvalStatus && !['pending', 'approved', 'rejected'].includes(approvalStatus)) throw new AdminApiError('Invalid approvalStatus', 400);
    const updated = await db.event.update({
      where: { id },
      data: { ...(status ? { status } : {}), ...(approvalStatus ? { approvalStatus } : {}), ...(isFeatured !== undefined ? { isFeatured } : {}), lastVerifiedAt: new Date() },
    });
    await recordAudit({ actorId: access.userId, action: 'event.api.update', entityType: 'Event', entityId: id, metadata: { status, approvalStatus, isFeatured } });
    return ok({ id: updated.id, status: updated.status, approvalStatus: updated.approvalStatus, isFeatured: updated.isFeatured });
  }
  if (resource === 'users' && id) {
    const access = await requireAdminApi('users.write');
    const status = str(body.status, 30);
    if (!['active', 'suspended'].includes(status)) throw new AdminApiError('Invalid status', 400);
    if (id === access.userId) throw new AdminApiError('You cannot change your own status', 400);
    const user = await db.user.findUnique({ where: { id } });
    if (!user) throw new AdminApiError('User not found', 404);
    if (user.role === 'ADMIN' && !access.isSuper) throw new AdminApiError('Only a Super Admin can change an admin account', 403);
    await db.user.update({ where: { id }, data: { status } });
    await recordAudit({ actorId: access.userId, action: `user.${status}`, entityType: 'User', entityId: id, metadata: { email: user.email, source: 'api' } });
    return ok({ id, status });
  }
  if (resource === 'editorial' && id) {
    const status = str(body.status, 20);
    if (!['PENDING', 'REVIEW', 'PUBLISHED', 'REJECTED'].includes(status)) throw new AdminApiError('Invalid article status', 400);
    const permission = status === 'PUBLISHED' ? 'editorial.publish' : 'editorial.review';
    const access = await requireAdminApi(permission);
    const article = await db.article.findUnique({ where: { id } });
    if (!article) throw new AdminApiError('Article not found', 404);
    if (article.status === 'PUBLISHED' && status !== 'PUBLISHED' && !hasPermission(access.roleKeys, 'editorial.publish')) throw new AdminApiError('Forbidden', 403);
    await db.$transaction([
      db.article.update({ where: { id }, data: { status: status as 'PENDING' | 'REVIEW' | 'PUBLISHED' | 'REJECTED', ...(status === 'PUBLISHED' ? { publishedAt: new Date() } : {}) } }),
      db.editorialWorkflow.create({ data: { articleId: id, status: status.toLowerCase(), note: str(body.note, 400) || null, actorId: access.userId } }),
    ]);
    await recordAudit({ actorId: access.userId, action: 'article.api.status', entityType: 'Article', entityId: id, metadata: { status } });
    return ok({ id, status });
  }
  if (resource === 'roles' && action === 'assign') {
    const access = await requireAdminApi('roles.write');
    const userId = str(body.userId, 60);
    const roleKey = str(body.roleKey, 60);
    const role = await db.adminRole.findUnique({ where: { key: roleKey } });
    if (!role) throw new AdminApiError('Unknown role', 400);
    if (role.key === 'super_admin' && !access.isSuper) throw new AdminApiError('Only a Super Admin can grant Super Admin', 403);
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) throw new AdminApiError('User not found', 404);
    await db.adminUserRole.upsert({ where: { userId_roleId: { userId, roleId: role.id } }, update: {}, create: { userId, roleId: role.id, assignedBy: access.userId } });
    await recordAudit({ actorId: access.userId, action: 'role.assign', entityType: 'AdminUserRole', entityId: userId, metadata: { roleKey, source: 'api' } });
    return ok({ userId, roleKey });
  }
  if (resource === 'moderation' && id) {
    const access = await requireAdminApi('moderation.write');
    const status = str(body.status, 30);
    if (!['open', 'in_review', 'resolved', 'rejected'].includes(status)) throw new AdminApiError('Invalid status', 400);
    const row = await db.moderationCase.findUnique({ where: { id } });
    if (!row) throw new AdminApiError('Case not found', 404);
    const updated = await db.moderationCase.update({
      where: { id },
      data: { status, resolution: str(body.resolution, 2000) || row.resolution, resolvedAt: status === 'resolved' || status === 'rejected' ? new Date() : null },
    });
    await recordAudit({ actorId: access.userId, action: 'moderation.case.update', entityType: 'ModerationCase', entityId: id, metadata: { status, source: 'api' } });
    return ok({ id: updated.id, status: updated.status });
  }
  if (resource === 'commissions' && id && action === 'status') {
    const access = await requireAdminApi('revenue.write');
    const status = str(body.status, 20);
    if (!['approved', 'paid', 'rejected'].includes(status)) throw new AdminApiError('Invalid commission status', 400);
    const commission = await db.commissionRecord.findUnique({ where: { id } });
    if (!commission) throw new AdminApiError('Commission not found', 404);
    const allowed = status === 'approved' ? commission.status === 'pending' : status === 'paid' ? commission.status === 'approved' : commission.status !== 'paid';
    if (!allowed) throw new AdminApiError('Status transition not allowed', 409);
    const payoutRef = str(body.payoutRef, 160) || null;
    if (status === 'paid' && !payoutRef) throw new AdminApiError('payoutRef is required to mark a commission paid', 400);
    const now = new Date();
    await db.$transaction([
      db.commissionRecord.update({
        where: { id },
        data: {
          status,
          ...(status === 'approved' ? { approvedAt: commission.approvedAt || now } : {}),
          ...(status === 'paid' ? { paidAt: now, payoutRef } : {}),
        },
      }),
      db.affiliateConversion.update({ where: { id: commission.conversionId }, data: { status, verifiedAt: status === 'approved' || status === 'paid' ? now : null } }),
    ]);
    await recordAudit({ actorId: access.userId, action: `commission.${status}`, entityType: 'CommissionRecord', entityId: id, metadata: { source: 'api' } });
    return ok({ id, status });
  }
  throw new AdminApiError('Not found', 404);
}

export async function POST(request: Request, context: { params: Promise<{ path?: string[] }> }) {
  try {
    const { path = [] } = await context.params;
    return await handleWrite(request, path);
  } catch (error) {
    return errorResponse(error);
  }
}

export const PATCH = POST;
