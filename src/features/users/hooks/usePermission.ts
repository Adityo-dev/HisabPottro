import { useMemo } from 'react';

import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import {
  hasPermission,
  ROLE_PERMISSIONS,
  type PermissionKey,
} from '@/lib/constants/permissions';
import { useSessionStore } from '@/lib/stores/session.store';

export function usePermission() {
  const sessionQuery = useActiveSessionQuery();
  const storeUser = useSessionStore((s) => s.user);
  const storePermissions = useSessionStore((s) => s.permissions);
  const role = sessionQuery.data?.user.role ?? storeUser?.role ?? null;

  return useMemo(
    () => ({
      role,
      can: (permission: PermissionKey) => hasPermission(role, permission),
      grantedPermissions:
        storePermissions && storePermissions.length > 0
          ? storePermissions
          : role
            ? ROLE_PERMISSIONS[role]
            : [],
      isOwnerOrAdmin: role === 'owner' || role === 'admin',
    }),
    [role, storePermissions]
  );
}
