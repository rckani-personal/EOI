'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getAdminAccess, recordAudit } from '@/lib/admin/server';
import { hasPermission } from '@/lib/admin/rbac';

export async function setAiFeatureAction(fd: FormData) {
  const access = await getAdminAccess();
  if (!access || !hasPermission(access.roleKeys, 'ai.write')) {
    throw new Error('You do not have permission for this action.');
  }
  const rawReturn = fd.get('returnTo');
  const returnTo = typeof rawReturn === 'string' && rawReturn.startsWith('/admin') && !rawReturn.startsWith('//') ? rawReturn : '/admin/ai';
  const fail = (message: string): never => redirect(`${returnTo}?error=${encodeURIComponent(message.slice(0, 200))}`);
  const done = (message: string): never => {
    revalidatePath('/admin', 'layout');
    redirect(`${returnTo}?done=${encodeURIComponent(message)}`);
  };
  const feature = typeof fd.get('feature') === 'string' ? String(fd.get('feature')).trim().slice(0, 80) : '';
  const enabled = fd.get('enabled') === 'true';
  const versions = await db.aiPromptVersion.findMany({ where: { feature }, orderBy: { version: 'desc' } });
  if (!versions.length) fail('No prompt versions exist for this feature');
  if (enabled) {
    const latest = versions[0];
    await db.$transaction([
      db.aiPromptVersion.updateMany({ where: { feature, isActive: true }, data: { isActive: false } }),
      db.aiPromptVersion.update({ where: { id: latest.id }, data: { isActive: true } }),
    ]);
  } else {
    await db.aiPromptVersion.updateMany({ where: { feature }, data: { isActive: false } });
  }
  await recordAudit({ actorId: access.userId, action: enabled ? 'ai.feature.enable' : 'ai.feature.disable', entityType: 'AiPromptVersion', entityId: feature, metadata: { feature } });
  done(enabled ? 'AI feature enabled' : 'AI feature disabled');
}
