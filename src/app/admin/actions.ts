'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getAdminAccess, recordAudit, type AdminAccess } from '@/lib/admin/server';
import { hasPermission } from '@/lib/admin/rbac';
import { fetchFeed, runSourceIngestion, slugify } from '@/lib/admin/content-ingest';
import { refreshEventsNow } from '@/lib/events-server';
import { ArticleStatus, SourceKind } from '@/generated/prisma/enums';

async function actor(permission: string): Promise<AdminAccess> {
  const access = await getAdminAccess();
  if (!access || !hasPermission(access.roleKeys, permission)) {
    throw new Error('You do not have permission for this action.');
  }
  return access;
}

function text(fd: FormData, key: string, max = 4000): string {
  const value = fd.get(key);
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function optional(fd: FormData, key: string, max = 4000): string | null {
  const value = text(fd, key, max);
  return value ? value : null;
}

function num(fd: FormData, key: string): number | null {
  const raw = text(fd, key, 40);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function bit(fd: FormData, key: string): boolean {
  const value = fd.get(key);
  return value === 'on' || value === 'true' || value === '1';
}

function dateValue(fd: FormData, key: string): Date | null {
  const raw = text(fd, key, 60);
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function safeReturn(fd: FormData, fallback: string): string {
  const raw = text(fd, 'returnTo', 300);
  if (raw.startsWith('/admin') && !raw.startsWith('//') && !raw.includes('\\')) return raw;
  return fallback;
}

function finish(fd: FormData, fallback: string, done: string): never {
  const target = safeReturn(fd, fallback);
  const url = new URL(target, 'http://admin.local');
  url.searchParams.delete('error');
  url.searchParams.set('done', done);
  revalidatePath('/admin', 'layout');
  redirect(`${url.pathname}${url.search}`);
}

function fail(fd: FormData, fallback: string, message: string): never {
  const target = safeReturn(fd, fallback);
  const url = new URL(target, 'http://admin.local');
  url.searchParams.delete('done');
  url.searchParams.set('error', message.slice(0, 200));
  redirect(`${url.pathname}${url.search}`);
}

function asArticleStatus(value: string): ArticleStatus {
  if (value === 'REVIEW' || value === 'PUBLISHED' || value === 'REJECTED' || value === 'PENDING') return value;
  return ArticleStatus.PENDING;
}

function asSourceKind(value: string): SourceKind {
  if (value === 'ATOM' || value === 'API' || value === 'INSTITUTION' || value === 'MANUAL' || value === 'RSS') return value;
  return SourceKind.RSS;
}

// ---------- Editorial ----------

export async function saveArticleAction(fd: FormData) {
  const fallback = '/admin/editorial';
  const access = await actor('editorial.write');
  const id = optional(fd, 'id', 60);
  const title = text(fd, 'title', 240);
  if (!title) fail(fd, fallback, 'Title is required');
  let slug = text(fd, 'slug', 140) || slugify(title);
  if (!/^[a-z0-9-]+$/.test(slug)) fail(fd, fallback, 'Slug can use only lowercase letters, numbers and hyphens');
  const existing = id
    ? await db.article.findUnique({ where: { id } })
    : await db.article.findUnique({ where: { slug } });
  if (!id && existing) fail(fd, fallback, 'That slug is already used');
  if (id && existing) slug = existing.slug;
  const data = {
    title,
    slug,
    subtitle: optional(fd, 'subtitle', 300),
    excerpt: optional(fd, 'excerpt', 600),
    imageUrl: optional(fd, 'imageUrl', 500),
    imageCredit: optional(fd, 'imageCredit', 240),
    author: optional(fd, 'author', 160),
    categoryId: optional(fd, 'categoryId', 60),
    regionId: optional(fd, 'regionId', 60),
    languageId: optional(fd, 'languageId', 60),
    publishedAt: dateValue(fd, 'publishedAt'),
    seoTitle: optional(fd, 'seoTitle', 200),
    seoDescription: optional(fd, 'seoDescription', 400),
    sourceUrl: optional(fd, 'sourceUrl', 600),
    originalPublishedAt: dateValue(fd, 'originalPublishedAt'),
    attribution: optional(fd, 'attribution', 400),
    isOriginal: bit(fd, 'isOriginal'),
  };
  if (id) {
    const current = await db.article.findUnique({ where: { id } });
    if (!current) fail(fd, fallback, 'Article not found');
    await db.article.update({ where: { id }, data });
    await db.editorialWorkflow.create({ data: { articleId: id, status: 'edited', note: 'Content updated', actorId: access.userId } });
    await recordAudit({ actorId: access.userId, action: 'article.update', entityType: 'Article', entityId: id, metadata: { title } });
  } else {
    const canonicalUrl = optional(fd, 'canonicalUrl', 600) || `https://expressionsofindia.com/stories/${slug}`;
    const taken = await db.article.findUnique({ where: { canonicalUrl } });
    if (taken) fail(fd, fallback, 'That canonical URL is already used');
    const created = await db.article.create({ data: { ...data, canonicalUrl, status: 'PENDING' } });
    await db.editorialWorkflow.create({ data: { articleId: created.id, status: 'draft', note: 'Created in admin console', actorId: access.userId } });
    await recordAudit({ actorId: access.userId, action: 'article.create', entityType: 'Article', entityId: created.id, metadata: { title } });
  }
  finish(fd, fallback, 'article saved');
}

export async function setArticleStatusAction(fd: FormData) {
  const fallback = '/admin/editorial';
  const action = text(fd, 'action', 40);
  const id = text(fd, 'id', 60);
  const needsPublish = ['publish', 'unpublish', 'archive'].includes(action);
  const access = await actor(needsPublish ? 'editorial.publish' : 'editorial.review');
  const article = await db.article.findUnique({ where: { id } });
  if (!article) fail(fd, fallback, 'Article not found');
  const note = optional(fd, 'note', 400);
  let articleStatus: ArticleStatus | undefined;
  let workflowStatus = 'draft';
  if (action === 'submit') { articleStatus = ArticleStatus.REVIEW; workflowStatus = 'submitted'; }
  else if (action === 'approve') { workflowStatus = 'approved'; }
  else if (action === 'reject') { articleStatus = ArticleStatus.REJECTED; workflowStatus = 'rejected'; }
  else if (action === 'publish') { articleStatus = ArticleStatus.PUBLISHED; workflowStatus = 'published'; }
  else if (action === 'schedule') { articleStatus = ArticleStatus.PUBLISHED; workflowStatus = 'scheduled'; }
  else if (action === 'unpublish') { articleStatus = ArticleStatus.PENDING; workflowStatus = 'unpublished'; }
  else if (action === 'archive') { articleStatus = ArticleStatus.PENDING; workflowStatus = 'archived'; }
  else if (action === 'restore') { articleStatus = ArticleStatus.PENDING; workflowStatus = 'draft'; }
  else fail(fd, fallback, 'Unknown workflow action');
  try {
    await db.$transaction(async (tx) => {
      await tx.editorialWorkflow.create({ data: { articleId: id, status: workflowStatus, note, actorId: access.userId } });
      await tx.article.update({
        where: { id },
        data: {
          ...(articleStatus ? { status: articleStatus } : {}),
          ...(action === 'publish' ? { publishedAt: new Date() } : {}),
        },
      });
    });
  } catch (error) {
    fail(fd, fallback, error instanceof Error ? error.message : 'Workflow update failed');
  }
  await recordAudit({ actorId: access.userId, action: `article.${action}`, entityType: 'Article', entityId: id, metadata: { title: article.title } });
  finish(fd, fallback, `article ${action}`);
}

export async function deleteArticleAction(fd: FormData) {
  const fallback = '/admin/editorial';
  const access = await actor('editorial.delete');
  const id = text(fd, 'id', 60);
  const article = await db.article.findUnique({ where: { id } });
  if (!article) fail(fd, fallback, 'Article not found');
  if (article.status === 'PUBLISHED') fail(fd, fallback, 'Unpublish the article before deleting it');
  await db.article.delete({ where: { id } });
  await recordAudit({ actorId: access.userId, action: 'article.delete', entityType: 'Article', entityId: id, metadata: { title: article.title } });
  finish(fd, fallback, 'article deleted');
}

export async function savePlacementAction(fd: FormData) {
  const fallback = '/admin/editorial';
  const access = await actor('editorial.publish');
  const slot = text(fd, 'slot', 40);
  const title = optional(fd, 'title', 200);
  const articleId = optional(fd, 'articleId', 60);
  const linkUrl = optional(fd, 'linkUrl', 400);
  if (!slot) fail(fd, fallback, 'Choose a homepage slot');
  if (!title && !articleId) fail(fd, fallback, 'Add a title or select an article');
  const created = await db.homepagePlacement.create({
    data: { slot, title, articleId, linkUrl, priority: num(fd, 'priority') ?? 0, endsAt: dateValue(fd, 'endsAt'), isActive: true },
  });
  await recordAudit({ actorId: access.userId, action: 'homepage.placement.create', entityType: 'HomepagePlacement', entityId: created.id, metadata: { slot } });
  finish(fd, fallback, 'homepage placement saved');
}

export async function togglePlacementAction(fd: FormData) {
  const fallback = '/admin/editorial';
  const access = await actor('editorial.publish');
  const id = text(fd, 'id', 60);
  const row = await db.homepagePlacement.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Placement not found');
  await db.homepagePlacement.update({ where: { id }, data: { isActive: !row.isActive } });
  await recordAudit({ actorId: access.userId, action: 'homepage.placement.toggle', entityType: 'HomepagePlacement', entityId: id, metadata: { isActive: !row.isActive } });
  finish(fd, fallback, row.isActive ? 'placement paused' : 'placement activated');
}

export async function deletePlacementAction(fd: FormData) {
  const fallback = '/admin/editorial';
  const access = await actor('editorial.publish');
  const id = text(fd, 'id', 60);
  await db.homepagePlacement.delete({ where: { id } }).catch(() => null);
  await recordAudit({ actorId: access.userId, action: 'homepage.placement.delete', entityType: 'HomepagePlacement', entityId: id });
  finish(fd, fallback, 'placement removed');
}

// ---------- Content sources ----------

export async function saveSourceAction(fd: FormData) {
  const fallback = '/admin/sources';
  const access = await actor('content.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  const url = text(fd, 'url', 500);
  if (!name || !/^https?:\/\//i.test(url)) fail(fd, fallback, 'A name and an http(s) URL are required');
  const data = {
    name,
    url,
    feedUrl: optional(fd, 'feedUrl', 500),
    kind: asSourceKind(text(fd, 'kind', 20)),
    termsUrl: optional(fd, 'termsUrl', 500),
    pollIntervalMins: Math.max(15, num(fd, 'pollIntervalMins') ?? 360),
    categoryId: optional(fd, 'categoryId', 60),
    languageId: optional(fd, 'languageId', 60),
    regionId: optional(fd, 'regionId', 60),
    isEnabled: bit(fd, 'isEnabled'),
  };
  if (id) {
    await db.contentSource.update({ where: { id }, data });
    await recordAudit({ actorId: access.userId, action: 'source.update', entityType: 'ContentSource', entityId: id, metadata: { name } });
  } else {
    const created = await db.contentSource.create({ data });
    await recordAudit({ actorId: access.userId, action: 'source.create', entityType: 'ContentSource', entityId: created.id, metadata: { name } });
  }
  finish(fd, fallback, 'source saved');
}

export async function toggleSourceAction(fd: FormData) {
  const fallback = '/admin/sources';
  const access = await actor('sources.manage');
  const id = text(fd, 'id', 60);
  const row = await db.contentSource.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Source not found');
  await db.contentSource.update({ where: { id }, data: { isEnabled: !row.isEnabled } });
  await recordAudit({ actorId: access.userId, action: 'source.toggle', entityType: 'ContentSource', entityId: id, metadata: { isEnabled: !row.isEnabled } });
  finish(fd, fallback, row.isEnabled ? 'source disabled' : 'source enabled');
}

export async function validateSourceAction(fd: FormData) {
  const fallback = '/admin/sources';
  const access = await actor('sources.manage');
  const id = text(fd, 'id', 60);
  const source = await db.contentSource.findUnique({ where: { id } });
  if (!source) fail(fd, fallback, 'Source not found');
  const feed = await fetchFeed(source.feedUrl || source.url);
  await db.contentSource.update({
    where: { id },
    data: { lastStatus: feed.ok ? `validated (${feed.items.length} items)` : 'failed', lastError: feed.error ?? null },
  });
  await recordAudit({ actorId: access.userId, action: 'source.validate', entityType: 'ContentSource', entityId: id, metadata: { ok: feed.ok, items: feed.items.length } });
  finish(fd, fallback, feed.ok ? `source valid with ${feed.items.length} items` : 'source validation failed');
}

export async function runSourceAction(fd: FormData) {
  const fallback = '/admin/sources';
  const access = await actor('content.sync');
  const id = text(fd, 'id', 60);
  try {
    const result = await runSourceIngestion(id);
    await recordAudit({ actorId: access.userId, action: 'source.sync', entityType: 'ContentSource', entityId: id, metadata: { ...result } });
    if (result.status === 'failed') fail(fd, fallback, result.error || 'Feed sync failed');
    finish(fd, fallback, `sync done: ${result.itemsAdded} added, ${result.duplicates} duplicates`);
  } catch (error) {
    fail(fd, fallback, error instanceof Error ? error.message : 'Sync failed');
  }
}

// ---------- Events ----------

export async function saveEventAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.write');
  const id = optional(fd, 'id', 60);
  const title = text(fd, 'title', 240);
  const startAt = dateValue(fd, 'startAt');
  if (!title || !startAt) fail(fd, fallback, 'Title and start date are required');
  const categoryName = optional(fd, 'categoryName', 120);
  let categoryId = optional(fd, 'categoryId', 60);
  if (!categoryId && categoryName) {
    const slug = slugify(categoryName);
    const cat = await db.eventCategory.upsert({ where: { slug }, update: { name: categoryName }, create: { name: categoryName, slug } });
    categoryId = cat.id;
  }
  const venueName = optional(fd, 'venueName', 160);
  const city = optional(fd, 'city', 120);
  const country = optional(fd, 'country', 120);
  let venueId = optional(fd, 'venueId', 60);
  if (venueName && city && country) {
    const existing = await db.eventVenue.findFirst({ where: { name: venueName, city, country } });
    if (existing) {
      await db.eventVenue.update({
        where: { id: existing.id },
        data: { address: optional(fd, 'address', 400), state: optional(fd, 'state', 120), lat: num(fd, 'lat'), lng: num(fd, 'lng'), timeZone: optional(fd, 'timeZone', 80) },
      });
      venueId = existing.id;
    } else {
      const created = await db.eventVenue.create({
        data: { name: venueName, city, country, address: optional(fd, 'address', 400), state: optional(fd, 'state', 120), lat: num(fd, 'lat'), lng: num(fd, 'lng'), timeZone: optional(fd, 'timeZone', 80) },
      });
      venueId = created.id;
    }
  }
  const organizerName = optional(fd, 'organizerName', 160);
  let organizerId = optional(fd, 'organizerId', 60);
  if (organizerName) {
    const existing = await db.eventOrganizer.findFirst({ where: { name: organizerName } });
    if (existing) organizerId = existing.id;
    else organizerId = (await db.eventOrganizer.create({ data: { name: organizerName, website: optional(fd, 'organizerWebsite', 400) } })).id;
  }
  const data = {
    title,
    description: optional(fd, 'description', 4000),
    editorialSummary: optional(fd, 'editorialSummary', 1200),
    categoryId,
    venueId,
    organizerId,
    imageUrl: optional(fd, 'imageUrl', 600),
    startAt,
    endAt: dateValue(fd, 'endAt'),
    timeZone: optional(fd, 'timeZone', 80),
    registrationUrl: optional(fd, 'registrationUrl', 600),
    officialSourceUrl: optional(fd, 'officialSourceUrl', 600),
    externalInfoUrl: optional(fd, 'externalInfoUrl', 600),
    affiliateUrl: optional(fd, 'affiliateUrl', 600),
    price: optional(fd, 'price', 60),
    currency: optional(fd, 'currency', 10),
    isVirtual: bit(fd, 'isVirtual'),
    isSponsored: bit(fd, 'isSponsored'),
    isFeatured: bit(fd, 'isFeatured'),
    status: optional(fd, 'status', 30) || 'scheduled',
    lastVerifiedAt: new Date(),
  };
  if (id) {
    const current = await db.event.findUnique({ where: { id } });
    if (!current) fail(fd, fallback, 'Event not found');
    await db.event.update({ where: { id }, data });
    await recordAudit({ actorId: access.userId, action: 'event.update', entityType: 'Event', entityId: id, metadata: { title } });
  } else {
    let slug = text(fd, 'slug', 160) || slugify(title);
    if (await db.event.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const created = await db.event.create({
      data: {
        ...data,
        slug,
        canonicalId: `admin:${slug}`,
        sourceName: 'Manual entry',
        approvalStatus: 'pending',
      },
    });
    await recordAudit({ actorId: access.userId, action: 'event.create', entityType: 'Event', entityId: created.id, metadata: { title } });
  }
  finish(fd, fallback, 'event saved');
}

export async function setEventApprovalAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.approve');
  const id = text(fd, 'id', 60);
  const decision = text(fd, 'decision', 30);
  const map: Record<string, { approvalStatus: string; status?: string }> = {
    approve: { approvalStatus: 'approved' },
    reject: { approvalStatus: 'rejected' },
    publish: { approvalStatus: 'approved', status: 'scheduled' },
  };
  const update = map[decision];
  if (!update) fail(fd, fallback, 'Unknown decision');
  const event = await db.event.findUnique({ where: { id } });
  if (!event) fail(fd, fallback, 'Event not found');
  await db.event.update({ where: { id }, data: { ...update, lastVerifiedAt: new Date() } });
  await recordAudit({ actorId: access.userId, action: `event.${decision}`, entityType: 'Event', entityId: id, metadata: { title: event.title } });
  finish(fd, fallback, `event ${decision}`);
}

export async function updateEventStatusAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.approve');
  const id = text(fd, 'id', 60);
  const status = text(fd, 'status', 30);
  if (!['scheduled', 'cancelled', 'postponed', 'completed'].includes(status)) fail(fd, fallback, 'Unknown event status');
  const event = await db.event.findUnique({ where: { id } });
  if (!event) fail(fd, fallback, 'Event not found');
  await db.event.update({ where: { id }, data: { status, lastVerifiedAt: new Date() } });
  await recordAudit({ actorId: access.userId, action: 'event.status', entityType: 'Event', entityId: id, metadata: { status } });
  finish(fd, fallback, `event marked ${status}`);
}

export async function toggleEventFeaturedAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.approve');
  const id = text(fd, 'id', 60);
  const event = await db.event.findUnique({ where: { id } });
  if (!event) fail(fd, fallback, 'Event not found');
  await db.event.update({ where: { id }, data: { isFeatured: !event.isFeatured } });
  await recordAudit({ actorId: access.userId, action: 'event.feature', entityType: 'Event', entityId: id, metadata: { isFeatured: !event.isFeatured } });
  finish(fd, fallback, event.isFeatured ? 'event unfeatured' : 'event featured');
}

export async function deleteEventAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.delete');
  const id = text(fd, 'id', 60);
  const event = await db.event.findUnique({ where: { id } });
  if (!event) fail(fd, fallback, 'Event not found');
  if (event.sourceName === 'Eventbrite' && event.affiliateUrl) {
    // Keep ingested commission events; archive instead of delete.
    await db.event.update({ where: { id }, data: { status: 'completed', approvalStatus: 'rejected' } });
    await recordAudit({ actorId: access.userId, action: 'event.archive', entityType: 'Event', entityId: id, metadata: { title: event.title } });
    finish(fd, fallback, 'event archived');
  }
  await db.event.delete({ where: { id } });
  await recordAudit({ actorId: access.userId, action: 'event.delete', entityType: 'Event', entityId: id, metadata: { title: event.title } });
  finish(fd, fallback, 'event deleted');
}

export async function syncEventsAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.sync');
  const source = (await db.eventSource.findFirst({ where: { kind: 'eventbrite' } })) || null;
  const job = source
    ? await db.eventIngestionJob.create({ data: { sourceId: source.id, status: 'running', startedAt: new Date(), attempts: 1 } })
    : null;
  try {
    const result = await refreshEventsNow();
    const now = new Date();
    const duplicate = Math.max(0, result.processed - result.saved - result.errors);
    if (job) {
      await db.eventIngestionJob.update({
        where: { id: job.id },
        data: { status: 'completed', finishedAt: now, itemsRead: result.candidates, itemsAccepted: result.saved, itemsRejected: result.errors, itemsDuplicate: duplicate },
      });
    }
    if (source) {
      await db.eventSource.update({
        where: { id: source.id },
        data: { lastSyncAt: now, lastSuccessAt: now, lastError: result.errors ? `${result.errors} item error(s)` : null, consecutiveErrors: 0 },
      });
    }
    await recordAudit({ actorId: access.userId, action: 'events.sync', entityType: 'EventSource', entityId: source?.id, metadata: { ...result } });
    finish(fd, fallback, `events synced: ${result.saved} saved from ${result.candidates} candidates`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Event sync failed';
    const now = new Date();
    if (job) await db.eventIngestionJob.update({ where: { id: job.id }, data: { status: 'failed', finishedAt: now, error: message } }).catch(() => null);
    if (source) {
      await db.eventSource.update({ where: { id: source.id }, data: { lastSyncAt: now, lastFailureAt: now, lastError: message, consecutiveErrors: { increment: 1 } } }).catch(() => null);
    }
    await recordAudit({ actorId: access.userId, action: 'events.sync.failed', entityType: 'EventSource', entityId: source?.id, metadata: { error: message } });
    fail(fd, fallback, message);
  }
}

export async function retryEventJobAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.sync');
  const id = text(fd, 'id', 60);
  const job = await db.eventIngestionJob.findUnique({ where: { id } });
  if (!job) fail(fd, fallback, 'Job not found');
  await db.eventIngestionJob.update({ where: { id }, data: { status: 'running', attempts: { increment: 1 }, startedAt: new Date(), error: null } });
  try {
    const result = await refreshEventsNow();
    const now = new Date();
    const duplicate = Math.max(0, result.processed - result.saved - result.errors);
    await db.eventIngestionJob.update({
      where: { id },
      data: { status: 'completed', finishedAt: now, itemsRead: result.candidates, itemsAccepted: result.saved, itemsRejected: result.errors, itemsDuplicate: duplicate },
    });
    await db.eventSource.update({ where: { id: job.sourceId }, data: { lastSuccessAt: now, lastError: null, consecutiveErrors: 0 } }).catch(() => null);
    await recordAudit({ actorId: access.userId, action: 'events.job.retry', entityType: 'EventIngestionJob', entityId: id, metadata: { ...result } });
    finish(fd, fallback, `job retried: ${result.saved} events saved`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Event sync failed';
    await db.eventIngestionJob.update({ where: { id }, data: { status: 'failed', finishedAt: new Date(), error: message } });
    fail(fd, fallback, message);
  }
}

export async function saveEventSourceAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.sync');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  if (!name) fail(fd, fallback, 'Source name is required');
  const data = {
    name,
    kind: optional(fd, 'kind', 30) || 'eventbrite',
    feedUrl: optional(fd, 'feedUrl', 500),
    pollIntervalMins: Math.max(15, num(fd, 'pollIntervalMins') ?? 60),
    quotaLimit: num(fd, 'quotaLimit'),
    isEnabled: bit(fd, 'isEnabled'),
  };
  if (id) {
    await db.eventSource.update({ where: { id }, data });
    await recordAudit({ actorId: access.userId, action: 'event_source.update', entityType: 'EventSource', entityId: id, metadata: { name } });
  } else {
    const created = await db.eventSource.create({ data });
    await recordAudit({ actorId: access.userId, action: 'event_source.create', entityType: 'EventSource', entityId: created.id, metadata: { name } });
  }
  finish(fd, fallback, 'event source saved');
}

export async function toggleEventSourceAction(fd: FormData) {
  const fallback = '/admin/events';
  const access = await actor('events.sync');
  const id = text(fd, 'id', 60);
  const row = await db.eventSource.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Source not found');
  await db.eventSource.update({ where: { id }, data: { isEnabled: !row.isEnabled } });
  await recordAudit({ actorId: access.userId, action: 'event_source.toggle', entityType: 'EventSource', entityId: id, metadata: { isEnabled: !row.isEnabled } });
  finish(fd, fallback, row.isEnabled ? 'event source disabled' : 'event source enabled');
}

// ---------- Users ----------

export async function setUserStatusAction(fd: FormData) {
  const fallback = '/admin/users';
  const access = await actor('users.write');
  const userId = text(fd, 'userId', 60);
  const status = text(fd, 'status', 30);
  if (!['active', 'suspended'].includes(status)) fail(fd, fallback, 'Unknown status');
  if (userId === access.userId) fail(fd, fallback, 'You cannot change your own account status');
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) fail(fd, fallback, 'User not found');
  if (user.role === 'ADMIN' && !access.isSuper) fail(fd, fallback, 'Only a Super Admin can change an admin account');
  await db.user.update({ where: { id: userId }, data: { status } });
  await recordAudit({ actorId: access.userId, action: `user.${status}`, entityType: 'User', entityId: userId, metadata: { email: user.email, status } });
  finish(fd, fallback, `user ${status}`);
}

// ---------- Taxonomy ----------

export async function saveCategoryAction(fd: FormData) {
  const fallback = '/admin/taxonomy';
  const access = await actor('taxonomy.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  if (!name) fail(fd, fallback, 'Name is required');
  const slug = text(fd, 'slug', 160) || slugify(name);
  if (id) {
    if (optional(fd, 'parentId', 60) === id) fail(fd, fallback, 'A category cannot be its own parent');
    await db.category.update({ where: { id }, data: { name, slug, description: optional(fd, 'description', 400), parentId: optional(fd, 'parentId', 60), sortOrder: num(fd, 'sortOrder') ?? 0 } });
  } else {
    const dup = await db.category.findUnique({ where: { slug } });
    if (dup) fail(fd, fallback, 'That category slug already exists');
    await db.category.create({ data: { name, slug, description: optional(fd, 'description', 400), parentId: optional(fd, 'parentId', 60), sortOrder: num(fd, 'sortOrder') ?? 0 } });
  }
  await recordAudit({ actorId: access.userId, action: id ? 'taxonomy.category.update' : 'taxonomy.category.create', entityType: 'Category', entityId: id, metadata: { name, slug } });
  finish(fd, fallback, 'category saved');
}

export async function deleteCategoryAction(fd: FormData) {
  const fallback = '/admin/taxonomy';
  const access = await actor('taxonomy.delete');
  const id = text(fd, 'id', 60);
  const [articles, children] = await Promise.all([
    db.article.count({ where: { categoryId: id } }),
    db.category.count({ where: { parentId: id } }),
  ]);
  if (articles > 0) fail(fd, fallback, `Cannot delete: ${articles} article(s) use this category`);
  if (children > 0) fail(fd, fallback, 'Cannot delete: remove child categories first');
  await db.category.delete({ where: { id } });
  await recordAudit({ actorId: access.userId, action: 'taxonomy.category.delete', entityType: 'Category', entityId: id });
  finish(fd, fallback, 'category deleted');
}

export async function saveTopicAction(fd: FormData) {
  const fallback = '/admin/taxonomy';
  const access = await actor('taxonomy.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  if (!name) fail(fd, fallback, 'Name is required');
  const slug = text(fd, 'slug', 160) || slugify(name);
  const data = { name, slug, kind: optional(fd, 'kind', 40) || 'topic', description: optional(fd, 'description', 400), categoryId: optional(fd, 'categoryId', 60) };
  if (id) await db.topic.update({ where: { id }, data });
  else {
    if (await db.topic.findUnique({ where: { slug } })) fail(fd, fallback, 'That topic slug already exists');
    await db.topic.create({ data });
  }
  await recordAudit({ actorId: access.userId, action: 'taxonomy.topic.save', entityType: 'Topic', entityId: id, metadata: { name } });
  finish(fd, fallback, 'topic saved');
}

export async function saveRegionAction(fd: FormData) {
  const fallback = '/admin/taxonomy';
  const access = await actor('taxonomy.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  if (!name) fail(fd, fallback, 'Name is required');
  const slug = text(fd, 'slug', 160) || slugify(name);
  const data = { name, slug, parentId: optional(fd, 'parentId', 60), description: optional(fd, 'description', 400) };
  if (id) {
    if (optional(fd, 'parentId', 60) === id) fail(fd, fallback, 'A region cannot be its own parent');
    await db.region.update({ where: { id }, data });
  } else {
    if (await db.region.findUnique({ where: { slug } })) fail(fd, fallback, 'That region slug already exists');
    await db.region.create({ data });
  }
  await recordAudit({ actorId: access.userId, action: 'taxonomy.region.save', entityType: 'Region', entityId: id, metadata: { name } });
  finish(fd, fallback, 'region saved');
}

export async function saveLanguageAction(fd: FormData) {
  const fallback = '/admin/taxonomy';
  const access = await actor('taxonomy.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 120);
  const code = text(fd, 'code', 20);
  if (!name || !code) fail(fd, fallback, 'Language name and code are required');
  if (id) await db.language.update({ where: { id }, data: { name, code } });
  else {
    if (await db.language.findUnique({ where: { code } })) fail(fd, fallback, 'That language code already exists');
    await db.language.create({ data: { name, code } });
  }
  await recordAudit({ actorId: access.userId, action: 'taxonomy.language.save', entityType: 'Language', entityId: id, metadata: { name, code } });
  finish(fd, fallback, 'language saved');
}

// ---------- Newsletters and campaigns ----------

export async function toggleSubscriptionAction(fd: FormData) {
  const fallback = '/admin/newsletters';
  const access = await actor('newsletters.write');
  const id = text(fd, 'id', 60);
  const row = await db.newsletterSubscription.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Subscriber not found');
  await db.newsletterSubscription.update({ where: { id }, data: { subscribed: !row.subscribed, verified: !row.subscribed ? true : row.verified } });
  await recordAudit({ actorId: access.userId, action: 'newsletter.subscription.toggle', entityType: 'NewsletterSubscription', entityId: id, metadata: { subscribed: !row.subscribed } });
  finish(fd, fallback, row.subscribed ? 'subscriber unsubscribed' : 'subscriber reactivated');
}

export async function deleteSubscriptionAction(fd: FormData) {
  const fallback = '/admin/newsletters';
  const access = await actor('newsletters.write');
  const id = text(fd, 'id', 60);
  const row = await db.newsletterSubscription.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Subscriber not found');
  await db.newsletterSubscription.delete({ where: { id } });
  await recordAudit({ actorId: access.userId, action: 'newsletter.subscription.delete', entityType: 'NewsletterSubscription', entityId: id, metadata: { email: row.email } });
  finish(fd, fallback, 'subscriber removed');
}

export async function saveCampaignAction(fd: FormData) {
  const fallback = '/admin/campaigns';
  const access = await actor('campaigns.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  const subject = text(fd, 'subject', 200);
  if (!name || !subject) fail(fd, fallback, 'Campaign name and subject are required');
  const data = {
    name,
    subject,
    preheader: optional(fd, 'preheader', 200),
    template: optional(fd, 'template', 60) || 'editorial_digest',
    segment: optional(fd, 'segment', 60) || 'all_subscribers',
    body: optional(fd, 'body', 12000),
    scheduledAt: dateValue(fd, 'scheduledAt'),
  };
  if (id) {
    const current = await db.newsletterCampaign.findUnique({ where: { id } });
    if (!current) fail(fd, fallback, 'Campaign not found');
    if (current.status === 'sent') fail(fd, fallback, 'A sent campaign cannot be edited');
    await db.newsletterCampaign.update({ where: { id }, data: { ...data, status: data.scheduledAt && current.status === 'draft' ? 'scheduled' : current.status } });
  } else {
    const created = await db.newsletterCampaign.create({ data: { ...data, status: data.scheduledAt ? 'scheduled' : 'draft', createdById: access.userId } });
    await recordAudit({ actorId: access.userId, action: 'campaign.create', entityType: 'NewsletterCampaign', entityId: created.id, metadata: { name } });
    finish(fd, fallback, 'campaign saved');
  }
  await recordAudit({ actorId: access.userId, action: 'campaign.update', entityType: 'NewsletterCampaign', entityId: id, metadata: { name } });
  finish(fd, fallback, 'campaign saved');
}

export async function setCampaignStatusAction(fd: FormData) {
  const fallback = '/admin/campaigns';
  const access = await actor('campaigns.send');
  const id = text(fd, 'id', 60);
  const action = text(fd, 'action', 30);
  const campaign = await db.newsletterCampaign.findUnique({ where: { id } });
  if (!campaign) fail(fd, fallback, 'Campaign not found');
  if (campaign.status === 'sent') fail(fd, fallback, 'Campaign already sent');
  if (action === 'schedule') {
    const when = dateValue(fd, 'scheduledAt') || campaign.scheduledAt;
    if (!when) fail(fd, fallback, 'Set a schedule date first');
    await db.newsletterCampaign.update({ where: { id }, data: { status: 'scheduled', scheduledAt: when } });
    await recordAudit({ actorId: access.userId, action: 'campaign.schedule', entityType: 'NewsletterCampaign', entityId: id, metadata: { scheduledAt: when.toISOString() } });
    finish(fd, fallback, 'campaign scheduled');
  }
  if (action === 'pause') {
    await db.newsletterCampaign.update({ where: { id }, data: { status: 'paused' } });
    await recordAudit({ actorId: access.userId, action: 'campaign.pause', entityType: 'NewsletterCampaign', entityId: id });
    finish(fd, fallback, 'campaign paused');
  }
  if (action === 'send') {
    const webhook = process.env.NEWSLETTER_WEBHOOK_URL;
    if (!webhook) fail(fd, fallback, 'Email delivery is not configured. Set NEWSLETTER_WEBHOOK_URL first.');
    const segment = campaign.segment;
    const subs = await db.newsletterSubscription.findMany({
      where: { subscribed: true, email: { not: '' } },
      take: 5000,
      orderBy: { createdAt: 'asc' },
    });
    const recipients = subs.filter((sub) => {
      if (segment === 'all_subscribers') return true;
      if (segment === 'verified') return sub.verified;
      if (segment === 'weekly') return sub.frequency === 'weekly';
      if (segment === 'daily') return sub.frequency === 'daily';
      return true;
    });
    if (!recipients.length) fail(fd, fallback, 'No subscribed recipients match this segment');
    let sent = 0;
    let failed = 0;
    for (const sub of recipients) {
      const existing = await db.newsletterDelivery.findUnique({ where: { campaignId_email: { campaignId: id, email: sub.email } } });
      if (existing && existing.status === 'sent') { sent += 1; continue; }
      let status = 'sent';
      let error: string | null = null;
      try {
        const response = await fetch(webhook, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ campaignId: id, name: campaign.name, subject: campaign.subject, preheader: campaign.preheader, body: campaign.body, email: sub.email, unsubscribeUrl: 'https://expressionsofindia.com/account/newsletter' }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) { status = 'failed'; error = `Webhook HTTP ${response.status}`; }
      } catch (err) {
        status = 'failed';
        error = err instanceof Error ? err.message : 'Delivery failed';
      }
      if (status === 'sent') sent += 1; else failed += 1;
      await db.newsletterDelivery.upsert({
        where: { campaignId_email: { campaignId: id, email: sub.email } },
        update: { status, error, sentAt: status === 'sent' ? new Date() : null },
        create: { campaignId: id, email: sub.email, status, error, sentAt: status === 'sent' ? new Date() : null },
      });
    }
    await db.newsletterCampaign.update({ where: { id }, data: { status: failed > 0 && sent === 0 ? 'paused' : 'sent', sentAt: new Date() } });
    await recordAudit({ actorId: access.userId, action: 'campaign.send', entityType: 'NewsletterCampaign', entityId: id, metadata: { sent, failed, segment } });
    finish(fd, fallback, `campaign send: ${sent} sent, ${failed} failed`);
  }
  fail(fd, fallback, 'Unknown campaign action');
}

export async function deleteCampaignAction(fd: FormData) {
  const fallback = '/admin/campaigns';
  const access = await actor('campaigns.write');
  const id = text(fd, 'id', 60);
  const campaign = await db.newsletterCampaign.findUnique({ where: { id } });
  if (!campaign) fail(fd, fallback, 'Campaign not found');
  if (campaign.status === 'sent') fail(fd, fallback, 'Sent campaigns are kept for records');
  await db.newsletterCampaign.delete({ where: { id } });
  await recordAudit({ actorId: access.userId, action: 'campaign.delete', entityType: 'NewsletterCampaign', entityId: id, metadata: { name: campaign.name } });
  finish(fd, fallback, 'campaign deleted');
}

// ---------- Partners, affiliates, revenue ----------

export async function savePartnerAction(fd: FormData) {
  const fallback = '/admin/partners';
  const access = await actor('partners.write');
  const id = optional(fd, 'id', 60);
  const name = text(fd, 'name', 160);
  if (!name) fail(fd, fallback, 'Partner name is required');
  const data = {
    name,
    programName: optional(fd, 'programName', 160),
    partnerId: optional(fd, 'partnerId', 120),
    commissionModel: optional(fd, 'commissionModel', 120),
    website: optional(fd, 'website', 400),
    contactEmail: optional(fd, 'contactEmail', 200),
    country: optional(fd, 'country', 120),
    notes: optional(fd, 'notes', 2000),
    isActive: bit(fd, 'isActive'),
  };
  if (id) {
    await db.affiliatePartner.update({ where: { id }, data });
    await recordAudit({ actorId: access.userId, action: 'partner.update', entityType: 'AffiliatePartner', entityId: id, metadata: { name } });
  } else {
    const created = await db.affiliatePartner.create({ data });
    await recordAudit({ actorId: access.userId, action: 'partner.create', entityType: 'AffiliatePartner', entityId: created.id, metadata: { name } });
  }
  finish(fd, fallback, 'partner saved');
}

export async function saveAffiliateLinkAction(fd: FormData) {
  const fallback = '/admin/affiliates';
  const access = await actor('affiliates.write');
  const id = optional(fd, 'id', 60);
  const partnerId = text(fd, 'partnerId', 60);
  const label = text(fd, 'label', 160);
  const targetUrl = text(fd, 'targetUrl', 800);
  const trackingUrl = text(fd, 'trackingUrl', 1200);
  if (!partnerId || !label || !targetUrl || !trackingUrl) fail(fd, fallback, 'Partner, label, target URL and tracking URL are required');
  if (!/^https?:\/\//i.test(targetUrl) || !/^https?:\/\//i.test(trackingUrl)) fail(fd, fallback, 'URLs must start with http(s)://');
  const data = {
    partnerId,
    eventId: optional(fd, 'eventId', 60),
    label,
    targetUrl,
    trackingUrl,
    campaign: optional(fd, 'campaign', 120),
    isActive: bit(fd, 'isActive'),
  };
  if (id) await db.affiliateLink.update({ where: { id }, data });
  else await db.affiliateLink.create({ data });
  await recordAudit({ actorId: access.userId, action: id ? 'affiliate.link.update' : 'affiliate.link.create', entityType: 'AffiliateLink', entityId: id, metadata: { label } });
  finish(fd, fallback, 'affiliate link saved');
}

export async function toggleAffiliateLinkAction(fd: FormData) {
  const fallback = '/admin/affiliates';
  const access = await actor('affiliates.write');
  const id = text(fd, 'id', 60);
  const link = await db.affiliateLink.findUnique({ where: { id } });
  if (!link) fail(fd, fallback, 'Link not found');
  await db.affiliateLink.update({ where: { id }, data: { isActive: !link.isActive } });
  await recordAudit({ actorId: access.userId, action: 'affiliate.link.toggle', entityType: 'AffiliateLink', entityId: id, metadata: { isActive: !link.isActive } });
  finish(fd, fallback, link.isActive ? 'link paused' : 'link activated');
}

export async function saveConversionAction(fd: FormData) {
  const fallback = '/admin/affiliates';
  const access = await actor('affiliates.write');
  const partnerId = text(fd, 'partnerId', 60);
  const externalId = optional(fd, 'externalId', 120);
  const amount = num(fd, 'amount');
  if (!partnerId || amount === null || amount < 0) fail(fd, fallback, 'Partner and a non-negative amount are required');
  const currency = (optional(fd, 'currency', 10) || 'INR').toUpperCase();
  const status = ['pending', 'approved', 'rejected', 'paid'].includes(text(fd, 'status', 20)) ? text(fd, 'status', 20) : 'pending';
  if (externalId) {
    const dup = await db.affiliateConversion.findUnique({ where: { partnerId_externalId: { partnerId, externalId } } });
    if (dup) fail(fd, fallback, 'A conversion with that partner reference already exists');
  }
  const exchangeRate = num(fd, 'exchangeRate');
  const baseAmount = num(fd, 'baseAmount');
  const conversion = await db.affiliateConversion.create({
    data: {
      partnerId,
      linkId: optional(fd, 'linkId', 60),
      eventId: optional(fd, 'eventId', 60),
      externalId,
      status,
      amount,
      currency,
      exchangeRate,
      baseAmount,
      exchangeRateSource: exchangeRate ? optional(fd, 'exchangeRateSource', 160) : null,
      exchangeRateAt: exchangeRate ? new Date() : null,
      note: optional(fd, 'note', 1000),
      occurredAt: dateValue(fd, 'occurredAt') || new Date(),
      verifiedAt: status === 'approved' || status === 'paid' ? new Date() : null,
    },
  });
  const commissionAmount = baseAmount !== null ? baseAmount : amount;
  await db.commissionRecord.create({
    data: {
      conversionId: conversion.id,
      partnerId,
      amount: commissionAmount,
      currency: baseAmount !== null ? 'INR' : currency,
      status: status === 'paid' ? 'paid' : status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending',
      approvedAt: status === 'approved' || status === 'paid' ? new Date() : null,
      paidAt: status === 'paid' ? new Date() : null,
    },
  });
  await recordAudit({ actorId: access.userId, action: 'affiliate.conversion.create', entityType: 'AffiliateConversion', entityId: conversion.id, metadata: { partnerId, amount, currency, status } });
  finish(fd, fallback, 'conversion recorded');
}

export async function setConversionStatusAction(fd: FormData) {
  const fallback = '/admin/affiliates';
  const access = await actor('affiliates.write');
  const id = text(fd, 'id', 60);
  const status = text(fd, 'status', 20);
  if (!['pending', 'approved', 'rejected', 'paid'].includes(status)) fail(fd, fallback, 'Unknown conversion status');
  const conversion = await db.affiliateConversion.findUnique({ where: { id }, include: { commission: true } });
  if (!conversion) fail(fd, fallback, 'Conversion not found');
  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.affiliateConversion.update({
      where: { id },
      data: { status, verifiedAt: status === 'pending' ? null : now },
    });
    if (conversion.commission) {
      await tx.commissionRecord.update({
        where: { id: conversion.commission.id },
        data: {
          status,
          approvedAt: status === 'approved' || status === 'paid' ? conversion.commission.approvedAt || now : null,
          paidAt: status === 'paid' ? conversion.commission.paidAt || now : null,
        },
      });
    }
  });
  await recordAudit({ actorId: access.userId, action: 'affiliate.conversion.status', entityType: 'AffiliateConversion', entityId: id, metadata: { status } });
  finish(fd, fallback, `conversion ${status}`);
}

export async function setCommissionStatusAction(fd: FormData) {
  const fallback = '/admin/revenue';
  const access = await actor('revenue.write');
  const id = text(fd, 'id', 60);
  const action = text(fd, 'action', 20);
  const commission = await db.commissionRecord.findUnique({ where: { id } });
  if (!commission) fail(fd, fallback, 'Commission not found');
  const now = new Date();
  if (action === 'approve') {
    if (commission.status !== 'pending') fail(fd, fallback, 'Only pending commissions can be approved');
    await db.$transaction([
      db.commissionRecord.update({ where: { id }, data: { status: 'approved', approvedAt: now } }),
      db.affiliateConversion.update({ where: { id: commission.conversionId }, data: { status: 'approved', verifiedAt: now } }),
    ]);
  } else if (action === 'pay') {
    if (commission.status !== 'approved') fail(fd, fallback, 'Approve the commission before marking it paid');
    const payoutRef = optional(fd, 'payoutRef', 160);
    if (!payoutRef) fail(fd, fallback, 'Add a payout reference for the settlement record');
    await db.$transaction([
      db.commissionRecord.update({ where: { id }, data: { status: 'paid', paidAt: now, payoutRef } }),
      db.affiliateConversion.update({ where: { id: commission.conversionId }, data: { status: 'paid' } }),
    ]);
  } else if (action === 'reject') {
    if (commission.status === 'paid') fail(fd, fallback, 'Paid commissions cannot be rejected');
    await db.$transaction([
      db.commissionRecord.update({ where: { id }, data: { status: 'rejected' } }),
      db.affiliateConversion.update({ where: { id: commission.conversionId }, data: { status: 'rejected' } }),
    ]);
  } else {
    fail(fd, fallback, 'Unknown commission action');
  }
  await recordAudit({ actorId: access.userId, action: `commission.${action}`, entityType: 'CommissionRecord', entityId: id, metadata: { previous: commission.status } });
  finish(fd, fallback, `commission ${action}`);
}

// ---------- Moderation ----------

export async function saveCaseAction(fd: FormData) {
  const fallback = '/admin/moderation';
  const access = await actor('moderation.write');
  const kind = text(fd, 'kind', 60);
  const targetType = text(fd, 'targetType', 60);
  const summary = text(fd, 'summary', 2000);
  if (!kind || !targetType || !summary) fail(fd, fallback, 'Kind, target type and summary are required');
  const priority = ['low', 'normal', 'high', 'urgent'].includes(text(fd, 'priority', 20)) ? text(fd, 'priority', 20) : 'normal';
  const created = await db.moderationCase.create({
    data: {
      kind,
      targetType,
      targetId: optional(fd, 'targetId', 120),
      targetLabel: optional(fd, 'targetLabel', 200),
      summary,
      reporterEmail: optional(fd, 'reporterEmail', 200),
      priority,
    },
  });
  await recordAudit({ actorId: access.userId, action: 'moderation.case.create', entityType: 'ModerationCase', entityId: created.id, metadata: { kind } });
  finish(fd, fallback, 'case opened');
}

export async function updateCaseAction(fd: FormData) {
  const fallback = '/admin/moderation';
  const access = await actor('moderation.write');
  const id = text(fd, 'id', 60);
  const status = text(fd, 'status', 30);
  if (!['open', 'in_review', 'resolved', 'rejected'].includes(status)) fail(fd, fallback, 'Unknown case status');
  const row = await db.moderationCase.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Case not found');
  await db.moderationCase.update({
    where: { id },
    data: {
      status,
      assignedToId: optional(fd, 'assignedToId', 60) || (status === 'in_review' ? access.userId : row.assignedToId),
      resolution: optional(fd, 'resolution', 2000) ?? row.resolution,
      resolvedAt: status === 'resolved' || status === 'rejected' ? new Date() : null,
    },
  });
  await recordAudit({ actorId: access.userId, action: 'moderation.case.update', entityType: 'ModerationCase', entityId: id, metadata: { status } });
  finish(fd, fallback, `case ${status}`);
}

// ---------- Platforms: integrations, AI, roles ----------

export async function toggleIntegrationAction(fd: FormData) {
  const fallback = '/admin/integrations';
  const access = await actor('integrations.write');
  const key = text(fd, 'key', 80);
  const row = await db.integrationConfiguration.findUnique({ where: { key } });
  if (!row) fail(fd, fallback, 'Integration not found');
  await db.integrationConfiguration.update({ where: { key }, data: { isEnabled: !row.isEnabled, lastCheckedAt: new Date() } });
  await recordAudit({ actorId: access.userId, action: 'integration.toggle', entityType: 'IntegrationConfiguration', entityId: key, metadata: { isEnabled: !row.isEnabled } });
  finish(fd, fallback, row.isEnabled ? 'integration disabled' : 'integration enabled');
}

export async function savePromptAction(fd: FormData) {
  const fallback = '/admin/ai';
  const access = await actor('ai.write');
  const feature = text(fd, 'feature', 80);
  const prompt = text(fd, 'prompt', 6000);
  if (!feature || !prompt) fail(fd, fallback, 'Feature and prompt text are required');
  const last = await db.aiPromptVersion.findFirst({ where: { feature }, orderBy: { version: 'desc' } });
  const version = (last?.version || 0) + 1;
  const activate = bit(fd, 'activate');
  if (activate) {
    await db.aiPromptVersion.updateMany({ where: { feature, isActive: true }, data: { isActive: false } });
  }
  const created = await db.aiPromptVersion.create({
    data: {
      feature,
      version,
      provider: optional(fd, 'provider', 80) || process.env.AI_PROVIDER || 'not_configured',
      model: optional(fd, 'model', 120) || process.env.AI_MODEL || 'not_configured',
      prompt,
      isActive: activate || !last,
      createdById: access.userId,
    },
  });
  await recordAudit({ actorId: access.userId, action: 'ai.prompt.create', entityType: 'AiPromptVersion', entityId: created.id, metadata: { feature, version } });
  finish(fd, fallback, `prompt version ${version} saved`);
}

export async function activatePromptAction(fd: FormData) {
  const fallback = '/admin/ai';
  const access = await actor('ai.write');
  const id = text(fd, 'id', 60);
  const row = await db.aiPromptVersion.findUnique({ where: { id } });
  if (!row) fail(fd, fallback, 'Prompt version not found');
  await db.$transaction([
    db.aiPromptVersion.updateMany({ where: { feature: row.feature, isActive: true }, data: { isActive: false } }),
    db.aiPromptVersion.update({ where: { id }, data: { isActive: true } }),
  ]);
  await recordAudit({ actorId: access.userId, action: 'ai.prompt.activate', entityType: 'AiPromptVersion', entityId: id, metadata: { feature: row.feature, version: row.version } });
  finish(fd, fallback, `prompt v${row.version} activated`);
}

export async function assignRoleAction(fd: FormData) {
  const fallback = '/admin/roles';
  const access = await actor('roles.write');
  const userId = text(fd, 'userId', 60);
  const roleKey = text(fd, 'roleKey', 60);
  const role = await db.adminRole.findUnique({ where: { key: roleKey } });
  if (!role) fail(fd, fallback, 'Unknown role');
  if (role.key === 'super_admin' && !access.isSuper) fail(fd, fallback, 'Only a Super Admin can grant Super Admin');
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) fail(fd, fallback, 'User not found');
  await db.adminUserRole.upsert({
    where: { userId_roleId: { userId, roleId: role.id } },
    update: {},
    create: { userId, roleId: role.id, assignedBy: access.userId },
  });
  await recordAudit({ actorId: access.userId, action: 'role.assign', entityType: 'AdminUserRole', entityId: userId, metadata: { roleKey, email: user.email } });
  finish(fd, fallback, `role ${roleKey} assigned`);
}

export async function removeRoleAction(fd: FormData) {
  const fallback = '/admin/roles';
  const access = await actor('roles.write');
  const id = text(fd, 'id', 60);
  const assignment = await db.adminUserRole.findUnique({ where: { id }, include: { role: true, user: true } });
  if (!assignment) fail(fd, fallback, 'Role assignment not found');
  if (assignment.userId === access.userId && assignment.role.key === 'super_admin') fail(fd, fallback, 'You cannot remove your own Super Admin role');
  if (assignment.role.key === 'super_admin') {
    const count = await db.adminUserRole.count({ where: { roleId: assignment.roleId } });
    if (count <= 1) fail(fd, fallback, 'The last Super Admin assignment cannot be removed');
  }
  await db.adminUserRole.delete({ where: { id } });
  await recordAudit({ actorId: access.userId, action: 'role.remove', entityType: 'AdminUserRole', entityId: id, metadata: { roleKey: assignment.role.key, email: assignment.user.email } });
  finish(fd, fallback, 'role removed');
}

export async function setAiFeatureAction(fd: FormData) {
  const fallback = '/admin/ai';
  const access = await actor('ai.write');
  const feature = text(fd, 'feature', 80);
  const enabled = text(fd, 'enabled', 10) === 'true';
  const versions = await db.aiPromptVersion.findMany({ where: { feature }, orderBy: { version: 'desc' } });
  if (!versions.length) fail(fd, fallback, 'No prompt versions exist for this feature');
  if (enabled) {
    const latest = versions[0];
    await db.$transaction([
      db.aiPromptVersion.updateMany({ where: { feature, isActive: true }, data: { isActive: false } }),
      db.aiPromptVersion.update({ where: { id: latest.id }, data: { isActive: true } }),
    ]);
  } else {
    db.aiPromptVersion.updateMany({ where: { feature }, data: { isActive: false } });
  }
  await recordAudit({ actorId: access.userId, action: enabled ? 'ai.feature.enable' : 'ai.feature.disable', entityType: 'AiPromptVersion', entityId: feature, metadata: { feature } });
  finish(fd, fallback, enabled ? 'AI feature enabled' : 'AI feature disabled');
}
