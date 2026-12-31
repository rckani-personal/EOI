// Server-side admin guard, RBAC seeding and audit helpers.
// Every admin page, server action and API route calls these checks on the server.

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import type { UserAccountRecord } from '@/lib/account-store';
import { currentUser } from '@/lib/session';
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLES,
  effectivePermissions,
  hasPermission,
  requiresMfa,
} from '@/lib/admin/rbac';

export interface AdminAccess {
  userId: string;
  email: string;
  name: string;
  roleKeys: string[];
  permissions: string[];
  isSuper: boolean;
  mfaRequired: boolean;
}

function demoAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

/** Resolve the admin roles and permissions for a signed-in account. */
export async function resolveAdminAccess(rec: UserAccountRecord | null): Promise<AdminAccess | null> {
  if (!rec || rec.status !== 'active') return null;
  const keys = new Set<string>();
  if (rec.role === 'ADMIN' || demoAdminEmails().includes(rec.email.toLowerCase())) {
    keys.add('super_admin');
  }
  try {
    const assignments = await db.adminUserRole.findMany({
      where: { userId: rec.id },
      include: { role: true },
    });
    for (const item of assignments) keys.add(item.role.key);
  } catch (error) {
    console.error('[admin] role lookup failed:', error);
  }
  if (keys.size === 0) return null;
  const roleKeys = [...keys];
  return {
    userId: rec.id,
    email: rec.email,
    name: rec.profile.displayName || rec.name || rec.email,
    roleKeys,
    permissions: effectivePermissions(roleKeys),
    isSuper: roleKeys.includes('super_admin'),
    mfaRequired: requiresMfa(roleKeys),
  };
}

export async function getAdminAccess(): Promise<AdminAccess | null> {
  const rec = await currentUser();
  if (!rec) return null;
  return resolveAdminAccess(rec);
}

/** Page guard. Guests go to sign-in; signed-in users without the permission go to /admin. */
export async function requireAdminPage(permission: string, nextPath = '/admin/dashboard'): Promise<AdminAccess> {
  const rec = await currentUser();
  if (!rec) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}&reason=signin`);
  const access = await resolveAdminAccess(rec);
  if (!access) redirect('/admin?denied=1');
  if (!hasPermission(access.roleKeys, permission)) redirect('/admin?denied=1');
  return access;
}

export function accessHas(access: AdminAccess | null, permission: string): boolean {
  return Boolean(access && hasPermission(access.roleKeys, permission));
}

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
  }
}

/** API guard. Returns the access record or throws AdminApiError(401/403). */
export async function requireAdminApi(permission: string): Promise<AdminAccess> {
  const rec = await currentUser();
  if (!rec) throw new AdminApiError('Unauthorized', 401);
  const access = await resolveAdminAccess(rec);
  if (!access) throw new AdminApiError('Forbidden', 403);
  if (!hasPermission(access.roleKeys, permission)) throw new AdminApiError('Forbidden', 403);
  return access;
}

export async function requestContext(): Promise<{ ipAddress: string | null; userAgent: string | null }> {
  try {
    const h = await headers();
    const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null;
    const ua = h.get('user-agent');
    return { ipAddress: ip ? ip.slice(0, 64) : null, userAgent: ua ? ua.slice(0, 255) : null };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/** Append an administrative audit record. Never throw: logging must not break an action. */
export async function recordAudit(input: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const ctx = await requestContext();
    await db.adminAuditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        metadata: input.metadata ? JSON.parse(JSON.stringify(input.metadata)) : undefined,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });
  } catch (error) {
    console.error('[admin] audit write failed:', error);
  }
}

export interface IntegrationSeed {
  key: string;
  name: string;
  category: string;
  provider: string;
  configured: boolean;
}

export function integrationCatalog(): IntegrationSeed[] {
  const env = process.env;
  return [
    { key: 'google_auth', name: 'Google sign-in', category: 'Authentication', provider: 'Google OAuth', configured: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) },
    { key: 'facebook_auth', name: 'Facebook sign-in', category: 'Authentication', provider: 'Facebook OAuth', configured: Boolean(env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET) },
    { key: 'email_provider', name: 'Email delivery', category: 'Messaging', provider: 'Buttondown / webhook', configured: Boolean(env.BUTTONDOWN_API_KEY || env.NEWSLETTER_WEBHOOK_URL) },
    { key: 'storage_provider', name: 'Object storage', category: 'Storage', provider: 'S3 compatible', configured: Boolean(env.S3_BUCKET || env.STORAGE_BUCKET) },
    { key: 'ai_provider', name: 'AI provider', category: 'AI', provider: process.env.AI_PROVIDER || 'Not set', configured: Boolean(env.AI_PROVIDER && env.AI_API_KEY) },
    { key: 'eventbrite_api', name: 'Eventbrite events', category: 'Events', provider: 'Eventbrite public search', configured: true },
    { key: 'ticketmaster_api', name: 'Ticketmaster events', category: 'Events', provider: 'Ticketmaster Discovery API', configured: Boolean(env.TICKETMASTER_API_KEY) },
    { key: 'affiliate_impact', name: 'Eventbrite affiliate link', category: 'Affiliates', provider: 'Impact', configured: Boolean(env.EVENTBRITE_AFFILIATE_TEMPLATE || env.EVENTS_AFFILIATE_TEMPLATE) },
    { key: 'razorpay', name: 'Payments', category: 'Payments', provider: 'Razorpay', configured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) },
    { key: 'newsletter_webhook', name: 'Newsletter capture', category: 'Messaging', provider: 'Webhook', configured: Boolean(env.NEWSLETTER_WEBHOOK_URL) },
    { key: 'analytics', name: 'Site analytics', category: 'Analytics', provider: 'First-party counters', configured: true },
  ];
}

const DEFAULT_AI_PROMPTS: { feature: string; prompt: string }[] = [
  { feature: 'summarization', prompt: 'Summarize this cultural story in two neutral sentences. Do not add facts that are not in the source.' },
  { feature: 'categorization', prompt: 'Choose the best category for this cultural story from the provided taxonomy list. Return the slug only.' },
  { feature: 'tagging', prompt: 'Suggest up to five cultural topics from the provided list for this story. Return slugs only.' },
  { feature: 'event_summary', prompt: 'Write a short neutral summary of this cultural event from the provided official data. Never invent dates, prices or venues.' },
  { feature: 'translation', prompt: 'Translate the text into the requested Indian language. Keep names and proper nouns unchanged.' },
  { feature: 'recommendation', prompt: 'Rank candidate stories for a reader using only their explicit interests and saved items.' },
  { feature: 'duplicate_detection', prompt: 'Decide if two event records describe the same event. Return duplicate or distinct with a reason.' },
  { feature: 'search_enrichment', prompt: 'Expand this search query with cultural synonyms and linked art forms. Return keywords only.' },
];

/** Idempotent seed of RBAC catalogue, event source, integrations and AI prompts. */
export async function ensureAdminSeed(): Promise<void> {
  try {
    for (const permission of ADMIN_PERMISSIONS) {
      const id = `perm_${permission.key.replace(/[^a-z0-9]+/gi, '_')}`;
      await db.adminPermission.upsert({
        where: { key: permission.key },
        update: { module: permission.module, action: permission.action, description: permission.description },
        create: { id, key: permission.key, module: permission.module, action: permission.action, description: permission.description },
      });
    }
    for (const role of ADMIN_ROLES) {
      const id = `role_${role.key}`;
      await db.adminRole.upsert({
        where: { key: role.key },
        update: { name: role.name, description: role.description, isSystem: true },
        create: { id, key: role.key, name: role.name, description: role.description, isSystem: true },
      });
      const permissions = await db.adminPermission.findMany({
        where: { key: { in: role.permissions === 'ALL' ? ADMIN_PERMISSIONS.map((item) => item.key) : role.permissions } },
        select: { id: true },
      });
      const wanted = new Set(permissions.map((item) => item.id));
      const current = await db.adminRolePermission.findMany({ where: { roleId: id } });
      for (const item of current) {
        if (!wanted.has(item.permissionId)) {
          await db.adminRolePermission.delete({ where: { roleId_permissionId: { roleId: id, permissionId: item.permissionId } } });
        }
      }
      const have = new Set(current.map((item) => item.permissionId));
      for (const permissionId of wanted) {
        if (!have.has(permissionId)) {
          await db.adminRolePermission.create({ data: { roleId: id, permissionId } });
        }
      }
    }
    const existingSource = await db.eventSource.findFirst({ where: { kind: 'eventbrite' } });
    if (!existingSource) {
      await db.eventSource.create({
        data: {
          name: 'Eventbrite public search',
          kind: 'eventbrite',
          feedUrl: 'https://www.eventbrite.com/d/india--online/events/',
          isEnabled: true,
          pollIntervalMins: 60,
        },
      });
    }
    for (const integration of integrationCatalog()) {
      await db.integrationConfiguration.upsert({
        where: { key: integration.key },
        update: {
          name: integration.name,
          category: integration.category,
          provider: integration.provider,
          status: integration.configured ? 'configured' : 'not_configured',
          isEnabled: integration.configured,
        },
        create: {
          key: integration.key,
          name: integration.name,
          category: integration.category,
          provider: integration.provider,
          status: integration.configured ? 'configured' : 'not_configured',
          isEnabled: integration.configured,
        },
      });
    }
    for (const item of DEFAULT_AI_PROMPTS) {
      const existing = await db.aiPromptVersion.findFirst({ where: { feature: item.feature } });
      if (!existing) {
        await db.aiPromptVersion.create({
          data: {
            feature: item.feature,
            version: 1,
            provider: process.env.AI_PROVIDER || 'not_configured',
            model: process.env.AI_MODEL || 'not_configured',
            prompt: item.prompt,
            isActive: true,
          },
        });
      }
    }
  } catch (error) {
    console.error('[admin] seed failed:', error);
  }
}
