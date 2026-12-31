// Role-based access control catalog for the administration console.
// Pure data and pure functions: safe to import from tests, server and client.

export type AdminPermissionKey = string;

export interface AdminRoleDefinition {
  key: string;
  name: string;
  description: string;
  permissions: string[] | 'ALL';
}

export interface AdminPermissionDefinition {
  key: string;
  module: string;
  action: string;
  description: string;
}

const p = (module: string, action: string, description: string): AdminPermissionDefinition => ({
  key: `${module}.${action}`,
  module,
  action,
  description,
});

export const ADMIN_PERMISSIONS: AdminPermissionDefinition[] = [
  p('dashboard', 'view', 'View the admin dashboard'),
  p('editorial', 'read', 'View editorial content'),
  p('editorial', 'write', 'Create and edit articles'),
  p('editorial', 'review', 'Submit, approve and reject articles'),
  p('editorial', 'publish', 'Publish, schedule, unpublish and archive articles'),
  p('editorial', 'delete', 'Delete draft articles'),
  p('content', 'read', 'View sources and ingestion jobs'),
  p('content', 'write', 'Create and edit content sources'),
  p('content', 'sync', 'Trigger content source synchronization'),
  p('sources', 'manage', 'Validate, enable or disable sources and retry jobs'),
  p('events', 'read', 'View events and event sources'),
  p('events', 'write', 'Create and edit events'),
  p('events', 'approve', 'Approve, reject, publish and feature events'),
  p('events', 'delete', 'Archive and remove events'),
  p('events', 'sync', 'Run event synchronization and retry jobs'),
  p('users', 'read', 'View user accounts'),
  p('users', 'write', 'Suspend and reactivate user accounts'),
  p('users', 'export', 'Export user lists'),
  p('taxonomy', 'read', 'View taxonomy'),
  p('taxonomy', 'write', 'Create and edit taxonomy'),
  p('taxonomy', 'delete', 'Delete unused taxonomy'),
  p('newsletters', 'read', 'View newsletter subscribers'),
  p('newsletters', 'write', 'Manage newsletter subscribers and templates'),
  p('campaigns', 'read', 'View newsletter campaigns'),
  p('campaigns', 'write', 'Create and edit newsletter campaigns'),
  p('campaigns', 'send', 'Send or schedule newsletter campaigns'),
  p('partners', 'read', 'View partners'),
  p('partners', 'write', 'Create and edit partners'),
  p('affiliates', 'read', 'View affiliate links and conversions'),
  p('affiliates', 'write', 'Manage affiliate links and conversions'),
  p('revenue', 'read', 'View revenue and commissions'),
  p('revenue', 'write', 'Approve, pay or reject commissions'),
  p('revenue', 'export', 'Export revenue reports'),
  p('ai', 'read', 'View AI operations and prompts'),
  p('ai', 'write', 'Configure AI prompts and features'),
  p('moderation', 'read', 'View moderation cases'),
  p('moderation', 'write', 'Resolve moderation cases'),
  p('analytics', 'read', 'View platform analytics'),
  p('analytics', 'export', 'Export analytics reports'),
  p('integrations', 'read', 'View integration status'),
  p('integrations', 'write', 'Configure integration settings'),
  p('system', 'read', 'View system health'),
  p('system', 'write', 'Change system settings'),
  p('roles', 'read', 'View admin roles and assignments'),
  p('roles', 'write', 'Assign and change admin roles'),
  p('audit', 'read', 'View audit logs'),
  p('audit', 'export', 'Export audit logs'),
];

export const ALL_PERMISSION_KEYS = ADMIN_PERMISSIONS.map((item) => item.key);

export const ADMIN_ROLES: AdminRoleDefinition[] = [
  {
    key: 'super_admin',
    name: 'Super Admin',
    description: 'Full access to every module and permission.',
    permissions: 'ALL',
  },
  {
    key: 'platform_admin',
    name: 'Platform Admin',
    description: 'Runs the platform. No permission to change admin roles.',
    permissions: ALL_PERMISSION_KEYS.filter((key) => key !== 'roles.write'),
  },
  {
    key: 'editorial_admin',
    name: 'Editorial Admin',
    description: 'Owns editorial planning, review and publication.',
    permissions: [
      'dashboard.view', 'editorial.read', 'editorial.write', 'editorial.review', 'editorial.publish',
      'editorial.delete', 'content.read', 'content.write', 'content.sync', 'sources.manage',
      'taxonomy.read', 'taxonomy.write', 'moderation.read', 'moderation.write', 'ai.read', 'ai.write',
      'analytics.read', 'analytics.export', 'newsletters.read', 'campaigns.read', 'campaigns.write',
    ],
  },
  {
    key: 'editor',
    name: 'Editor',
    description: 'Writes and submits stories for review.',
    permissions: [
      'dashboard.view', 'editorial.read', 'editorial.write', 'editorial.review', 'content.read',
      'taxonomy.read', 'moderation.read', 'ai.read', 'analytics.read',
    ],
  },
  {
    key: 'events_admin',
    name: 'Events Admin',
    description: 'Manages the global events catalog and event sources.',
    permissions: [
      'dashboard.view', 'events.read', 'events.write', 'events.approve', 'events.delete', 'events.sync',
      'moderation.read', 'moderation.write', 'taxonomy.read', 'analytics.read', 'partners.read',
      'affiliates.read',
    ],
  },
  {
    key: 'content_ops_admin',
    name: 'Content Operations Admin',
    description: 'Manages sources, ingestion, taxonomy and content review.',
    permissions: [
      'dashboard.view', 'content.read', 'content.write', 'content.sync', 'sources.manage',
      'taxonomy.read', 'taxonomy.write', 'moderation.read', 'moderation.write', 'ai.read', 'ai.write',
      'analytics.read', 'editorial.read',
    ],
  },
  {
    key: 'marketing_admin',
    name: 'Marketing Admin',
    description: 'Runs newsletters and campaigns.',
    permissions: [
      'dashboard.view', 'newsletters.read', 'newsletters.write', 'campaigns.read', 'campaigns.write',
      'campaigns.send', 'analytics.read', 'analytics.export', 'users.read', 'taxonomy.read',
    ],
  },
  {
    key: 'partnerships_admin',
    name: 'Partnerships Admin',
    description: 'Manages partners, affiliate links and sponsor records.',
    permissions: [
      'dashboard.view', 'partners.read', 'partners.write', 'affiliates.read', 'affiliates.write',
      'revenue.read', 'events.read', 'editorial.read',
    ],
  },
  {
    key: 'finance_admin',
    name: 'Finance Admin',
    description: 'Verifies conversions, commissions and settlements.',
    permissions: [
      'dashboard.view', 'revenue.read', 'revenue.write', 'revenue.export', 'partners.read',
      'affiliates.read', 'audit.read',
    ],
  },
  {
    key: 'moderator',
    name: 'Moderator',
    description: 'Handles reports, complaints and content moderation.',
    permissions: [
      'dashboard.view', 'moderation.read', 'moderation.write', 'editorial.read', 'events.read',
      'users.read', 'content.read',
    ],
  },
  {
    key: 'analyst',
    name: 'Analyst',
    description: 'Reads analytics and business reports.',
    permissions: [
      'dashboard.view', 'analytics.read', 'analytics.export', 'editorial.read', 'events.read',
      'revenue.read', 'users.read', 'content.read',
    ],
  },
];

export const ADMIN_ROLE_KEYS = ADMIN_ROLES.map((role) => role.key);

const ROLE_MAP: Record<string, AdminRoleDefinition> = Object.fromEntries(
  ADMIN_ROLES.map((role) => [role.key, role]),
);

export function rolePermissions(roleKey: string): string[] {
  const role = ROLE_MAP[roleKey];
  if (!role) return [];
  return role.permissions === 'ALL' ? [...ALL_PERMISSION_KEYS] : [...role.permissions];
}

/** Combine permissions for a set of role keys. Unknown role keys add nothing. */
export function effectivePermissions(roleKeys: string[]): string[] {
  const set = new Set<string>();
  for (const key of roleKeys) {
    for (const permission of rolePermissions(key)) set.add(permission);
  }
  return [...set].sort();
}

export function hasPermission(roleKeys: string[], permission: string): boolean {
  for (const key of roleKeys) {
    const role = ROLE_MAP[key];
    if (!role) continue;
    if (role.permissions === 'ALL') return true;
    if (role.permissions.includes(permission)) return true;
  }
  return false;
}

export function isAdminRole(roleKey: string): boolean {
  return Boolean(ROLE_MAP[roleKey]);
}

/** Roles that need an extra authentication step for high-impact actions. */
export const PRIVILEGED_ROLE_KEYS = ['super_admin', 'platform_admin'];

export function requiresMfa(roleKeys: string[]): boolean {
  return roleKeys.some((key) => PRIVILEGED_ROLE_KEYS.includes(key));
}

export const ADMIN_NAV: { href: string; label: string; permission: string; group: string }[] = [
  { href: '/admin/dashboard', label: 'Dashboard', permission: 'dashboard.view', group: 'Overview' },
  { href: '/admin/editorial', label: 'Editorial', permission: 'editorial.read', group: 'Content' },
  { href: '/admin/content', label: 'Content', permission: 'content.read', group: 'Content' },
  { href: '/admin/sources', label: 'Sources', permission: 'content.read', group: 'Content' },
  { href: '/admin/taxonomy', label: 'Taxonomy', permission: 'taxonomy.read', group: 'Content' },
  { href: '/admin/moderation', label: 'Moderation', permission: 'moderation.read', group: 'Content' },
  { href: '/admin/events', label: 'Events', permission: 'events.read', group: 'Events' },
  { href: '/admin/users', label: 'Users', permission: 'users.read', group: 'Audience' },
  { href: '/admin/newsletters', label: 'Newsletters', permission: 'newsletters.read', group: 'Marketing' },
  { href: '/admin/campaigns', label: 'Campaigns', permission: 'campaigns.read', group: 'Marketing' },
  { href: '/admin/partners', label: 'Partners', permission: 'partners.read', group: 'Monetization' },
  { href: '/admin/affiliates', label: 'Affiliates', permission: 'affiliates.read', group: 'Monetization' },
  { href: '/admin/revenue', label: 'Revenue', permission: 'revenue.read', group: 'Monetization' },
  { href: '/admin/ai', label: 'AI operations', permission: 'ai.read', group: 'Intelligence' },
  { href: '/admin/analytics', label: 'Analytics', permission: 'analytics.read', group: 'Intelligence' },
  { href: '/admin/integrations', label: 'Integrations', permission: 'integrations.read', group: 'Platform' },
  { href: '/admin/system', label: 'System', permission: 'system.read', group: 'Platform' },
  { href: '/admin/roles', label: 'Roles', permission: 'roles.read', group: 'Platform' },
  { href: '/admin/audit-logs', label: 'Audit logs', permission: 'audit.read', group: 'Platform' },
];
