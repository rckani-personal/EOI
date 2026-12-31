import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLES,
  ALL_PERMISSION_KEYS,
  effectivePermissions,
  hasPermission,
  requiresMfa,
  rolePermissions,
} from './rbac';

test('role and permission catalog has unique keys and valid grants', () => {
  const permissionKeys = new Set(ADMIN_PERMISSIONS.map((item) => item.key));
  assert.equal(permissionKeys.size, ADMIN_PERMISSIONS.length);
  assert.equal(new Set(ADMIN_ROLES.map((role) => role.key)).size, 11);
  for (const role of ADMIN_ROLES) {
    for (const permission of rolePermissions(role.key)) {
      assert.ok(permissionKeys.has(permission), `${role.key} grants unknown ${permission}`);
    }
  }
});

test('super admin gets all permissions and other roles stay least-privilege', () => {
  assert.deepEqual(rolePermissions('super_admin').sort(), [...ALL_PERMISSION_KEYS].sort());
  assert.equal(hasPermission(['platform_admin'], 'roles.write'), false);
  assert.equal(hasPermission(['editor'], 'editorial.publish'), false);
  assert.equal(hasPermission(['analyst'], 'system.write'), false);
  assert.equal(hasPermission(['editor'], 'editorial.write'), true);
  assert.equal(hasPermission(['moderator'], 'users.write'), false);
  assert.equal(hasPermission(['finance_admin'], 'revenue.export'), true);
});

test('effective permissions merge roles and ignore unknown roles', () => {
  const merged = effectivePermissions(['analyst', 'editor', 'not_a_role']);
  assert.ok(merged.includes('editorial.write'));
  assert.ok(merged.includes('analytics.export'));
  assert.equal(merged.includes('editorial.publish'), false);
  assert.deepEqual(effectivePermissions(['not_a_role']), []);
});

test('privileged roles require MFA', () => {
  assert.equal(requiresMfa(['super_admin']), true);
  assert.equal(requiresMfa(['platform_admin']), true);
  assert.equal(requiresMfa(['editor']), false);
  assert.equal(requiresMfa([]), false);
});
