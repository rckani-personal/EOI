// RSS and Atom content ingestion for the administration console.
// Fetches a registered feed, normalises metadata only and stores PENDING
// articles with source attribution. Full publisher text is never stored.

import { createHash } from 'node:crypto';
import { db } from '@/lib/db';

export interface FeedItem {
  title: string;
  link: string;
  summary: string;
  publishedAt: Date | null;
  externalId: string | null;
}

export interface FeedResult {
  ok: boolean;
  items: FeedItem[];
  error?: string;
}

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&nbsp;/g, ' ');
}

export function stripHtml(text: string): string {
  return decodeEntities(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function tag(block: string, names: string[]): string {
  for (const name of names) {
    const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
    if (match) return match[1].trim();
  }
  return '';
}

function parseDate(value: string): Date | null {
  if (!value) return null;
  const d = new Date(stripHtml(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Parse RSS 2.0 or Atom XML text into feed items. Pure function. */
export function parseFeed(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  const rssBlocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  const atomBlocks = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const block of rssBlocks) {
    const title = stripHtml(tag(block, ['title']));
    const link = stripHtml(tag(block, ['link']));
    if (!title || !/^https?:\/\//i.test(link)) continue;
    items.push({
      title: title.slice(0, 240),
      link,
      summary: stripHtml(tag(block, ['description', 'content:encoded', 'summary'])).slice(0, 600),
      publishedAt: parseDate(tag(block, ['pubDate', 'dc:date', 'published', 'updated'])),
      externalId: stripHtml(tag(block, ['guid'])) || null,
    });
  }
  for (const block of atomBlocks) {
    const title = stripHtml(tag(block, ['title']));
    const linkMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
    const link = linkMatch ? decodeEntities(linkMatch[1]).trim() : stripHtml(tag(block, ['id']));
    if (!title || !/^https?:\/\//i.test(link)) continue;
    items.push({
      title: title.slice(0, 240),
      link,
      summary: stripHtml(tag(block, ['summary', 'content'])).slice(0, 600),
      publishedAt: parseDate(tag(block, ['published', 'updated'])),
      externalId: stripHtml(tag(block, ['id'])) || null,
    });
  }
  return items;
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 120) || 'story';
}

function hash(value: string): string {
  return createHash('sha1').update(value).digest('hex').slice(0, 10);
}

/** Fetch and parse a feed URL. Respects a short timeout and honest errors. */
export async function fetchFeed(url: string): Promise<FeedResult> {
  if (!/^https?:\/\//i.test(url)) return { ok: false, items: [], error: 'Feed URL must start with http:// or https://' };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'user-agent': 'ExpressionsOfIndiaBot/1.0 (+https://expressionsofindia.com/about)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!response.ok) return { ok: false, items: [], error: `Feed returned HTTP ${response.status}` };
    const text = (await response.text()).slice(0, 2_000_000);
    const items = parseFeed(text);
    if (!items.length) return { ok: false, items: [], error: 'No RSS items or Atom entries found in the response' };
    return { ok: true, items };
  } catch (error) {
    return { ok: false, items: [], error: error instanceof Error ? error.message : String(error) };
  }
}

export interface IngestSummary {
  jobId: string;
  status: string;
  itemsRead: number;
  itemsAdded: number;
  itemsRejected: number;
  duplicates: number;
  error?: string;
}

/** Fetch a source feed and store new items as PENDING articles. Idempotent per source URL. */
export async function runSourceIngestion(sourceId: string): Promise<IngestSummary> {
  const source = await db.contentSource.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error('Source not found');
  const job = await db.ingestionJob.create({
    data: { sourceId, status: 'running', startedAt: new Date(), attempts: 1 },
  });
  const url = source.feedUrl || source.url;
  const feed = await fetchFeed(url);
  if (!feed.ok) {
    const now = new Date();
    await db.ingestionJob.update({ where: { id: job.id }, data: { status: 'failed', finishedAt: now, error: feed.error || 'Feed fetch failed' } });
    await db.sourceHealth.upsert({
      where: { sourceId },
      update: { lastFailureAt: now, consecutiveErrors: { increment: 1 }, lastError: feed.error || 'Feed fetch failed' },
      create: { sourceId, lastFailureAt: now, consecutiveErrors: 1, lastError: feed.error || 'Feed fetch failed' },
    });
    await db.contentSource.update({ where: { id: sourceId }, data: { lastStatus: 'failed', lastError: feed.error || 'Feed fetch failed' } });
    return { jobId: job.id, status: 'failed', itemsRead: 0, itemsAdded: 0, itemsRejected: 0, duplicates: 0, error: feed.error };
  }
  let added = 0;
  let rejected = 0;
  let duplicates = 0;
  for (const item of feed.items.slice(0, 40)) {
    const canonicalUrl = item.link.split('#')[0];
    try {
      const existing = await db.article.findUnique({ where: { canonicalUrl } });
      if (existing) {
        duplicates += 1;
        continue;
      }
      let slug = slugify(item.title);
      const slugTaken = await db.article.findUnique({ where: { slug } });
      if (slugTaken) slug = `${slug}-${hash(canonicalUrl)}`.slice(0, 130);
      const article = await db.article.create({
        data: {
          canonicalUrl,
          slug,
          title: item.title,
          excerpt: item.summary || null,
          sourceUrl: canonicalUrl,
          attribution: source.name,
          originalPublishedAt: item.publishedAt,
          publishedAt: item.publishedAt,
          status: 'PENDING',
          isOriginal: false,
          categoryId: source.categoryId,
          languageId: source.languageId,
          regionId: source.regionId,
          sources: {
            create: {
              sourceId: source.id,
              sourceUrl: canonicalUrl,
              externalId: item.externalId ? item.externalId.slice(0, 180) : null,
            },
          },
        },
      });
      await db.editorialWorkflow.create({ data: { articleId: article.id, status: 'submitted', note: `Imported from ${source.name}` } });
      added += 1;
    } catch (error) {
      // A unique race (same URL from another job) counts as duplicate, other errors as rejected.
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('Unique constraint') || message.includes('duplicate')) duplicates += 1;
      else rejected += 1;
    }
  }
  const now = new Date();
  const status = rejected > 0 && added === 0 ? 'failed' : 'completed';
  const errorText = rejected > 0 ? `${rejected} item(s) could not be saved.` : null;
  await db.ingestionJob.update({
    where: { id: job.id },
    data: { status, finishedAt: now, itemsRead: feed.items.length, itemsAdded: added, error: errorText },
  });
  await db.sourceHealth.upsert({
    where: { sourceId },
    update: { lastSuccessAt: now, consecutiveErrors: 0, lastError: null },
    create: { sourceId, lastSuccessAt: now },
  });
  await db.contentSource.update({
    where: { id: sourceId },
    data: { lastFetchedAt: now, lastStatus: status, lastError: errorText },
  });
  return { jobId: job.id, status, itemsRead: feed.items.length, itemsAdded: added, itemsRejected: rejected, duplicates };
}
