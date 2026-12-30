import { CheckCircle2, Lock } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppCard,
  AppDivider,
  AppSectionHeader,
  AppText,
  FilterBar,
} from '@/components';
import { getUserRoleLabel, type UserRole } from '@/lib/constants/app';
import {
  getPermissionLabel,
  hasPermission,
  PERMISSION_KEYS,
} from '@/lib/constants/permissions';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import { USER_ROLE_VALUES } from '../schemas/user.schema';

export function RolePermissionsCard({
  activeRole,
}: {
  readonly activeRole?: UserRole | null;
}) {
  const { colors, spacing } = useAppTheme();
  const { locale, bi } = useTranslation();
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    activeRole ?? 'manager'
  );

  const roleFilterOptions = useMemo(
    () =>
      USER_ROLE_VALUES.map((role) => ({
        id: role,
        label: getUserRoleLabel(role, locale),
      })),
    [locale]
  );

  return (
    <View style={{ gap: spacing.sm }}>
      <AppSectionHeader
        title={bi('রোল ও অনুমতি তালিকা', 'Role & Permission Matrix')}
        rightSlot={
          <AppText variant="caption" color="muted">
            {bi('ফ্রন্টএন্ড সিমুলেশন', 'Frontend Simulation')}
          </AppText>
        }
      />

      <FilterBar<UserRole>
        options={roleFilterOptions}
        selectedId={selectedRole}
        onSelect={setSelectedRole}
      />

      <AppCard padding="none">
        {PERMISSION_KEYS.map((key, idx) => {
          const allowed = hasPermission(selectedRole, key);
          return (
            <React.Fragment key={key}>
              <View style={[styles.row, { padding: spacing.md }]}>
                <View style={{ flex: 1 }}>
                  <AppText
                    variant="secondary"
                    weight={allowed ? 'medium' : 'regular'}
                    color={allowed ? 'primary' : 'muted'}
                  >
                    {getPermissionLabel(key, locale)}
                  </AppText>
                </View>
                <View style={[styles.statusWrap, { gap: spacing.xs }]}>
                  {allowed ? (
                    <CheckCircle2
                      size={16}
                      strokeWidth={1.5}
                      color={colors.positive}
                    />
                  ) : (
                    <Lock size={16} strokeWidth={1.5} color={colors.textMuted} />
                  )}
                  <AppText
                    variant="caption"
                    color={allowed ? 'positive' : 'muted'}
                  >
                    {allowed
                      ? bi('অনুমোদিত', 'Allowed')
                      : bi('সীমিত', 'Restricted')}
                  </AppText>
                </View>
              </View>
              {idx < PERMISSION_KEYS.length - 1 ? <AppDivider /> : null}
            </React.Fragment>
          );
        })}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
