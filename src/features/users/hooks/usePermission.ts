import { useMemo } from 'react';

import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import {
  hasPermission,
  ROLE_PERMISSIONS,
  type PermissionKey,
} from '@/lib/constants/permissions';

export function usePermission() {
  const sessionQuery = useActiveSessionQuery();
  const role = sessionQuery.data?.user.role ?? null;

  return useMemo(
    () => ({
      role,
      can: (permission: PermissionKey) => hasPermission(role, permission),
      grantedPermissions: role ? ROLE_PERMISSIONS[role] : [],
      isOwnerOrAdmin: role === 'owner' || role === 'admin',
    }),
    [role]
  );
}
