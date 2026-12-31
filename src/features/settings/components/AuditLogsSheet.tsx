import { ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppCard,
  AppDivider,
  EmptyState,
  ErrorState,
  ListItem,
  LoadingState,
} from '@/components';
import { getUserRoleLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { useAuditLogsQuery } from '../hooks/useSettings';

export interface AuditLogsSheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
}

const ACTION_LABELS: Record<string, { bn: string; en: string }> = {
  SHOP_REGISTERED: { bn: 'দোকান নিবন্ধন', en: 'Shop Registered' },
  SHOP_UPDATED: { bn: 'দোকানের তথ্য পরিবর্তন', en: 'Shop Updated' },
  SHOP_SETTINGS_UPDATED: { bn: 'সেটিংস পরিবর্তন', en: 'Settings Updated' },
  USER_CREATED: { bn: 'নতুন সদস্য যোগ', en: 'Member Added' },
  USER_UPDATED: { bn: 'সদস্যের তথ্য/রোল পরিবর্তন', en: 'Member Updated' },
  USER_DELETED: { bn: 'সদস্য অপসারণ', en: 'Member Removed' },
  LOGIN_PASSWORD: { bn: 'পাসওয়ার্ড লগইন', en: 'Password Login' },
  LOGIN_PIN: { bn: 'পিন লগইন', en: 'PIN Login' },
  CREDENTIALS_UPDATED: { bn: 'পাসওয়ার্ড/পিন পরিবর্তন', en: 'Credentials Changed' },
  SALE_CREATED: { bn: 'বিক্রয় চালান তৈরি', en: 'Sale Created' },
  PURCHASE_CREATED: { bn: 'ক্রয় চালান তৈরি', en: 'Purchase Created' },
  EXPENSE_CREATED: { bn: 'খরচ এন্ট্রি', en: 'Expense Recorded' },
};

export function AuditLogsSheet({ visible, onClose }: AuditLogsSheetProps) {
  const { colors, spacing } = useAppTheme();
  const { locale, bi } = useTranslation();
  const query = useAuditLogsQuery(visible);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('নিরাপত্তা ও অডিট লগ', 'Security & Audit Logs')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        {query.isLoading ? (
          <LoadingState label={bi('অডিট লগ লোড হচ্ছে...', 'Loading audit logs...')} />
        ) : query.isError ? (
          <ErrorState
            title={bi('অডিট লগ লোড করা যায়নি', 'Failed to load audit logs')}
            description={bi('আবার চেষ্টা করুন।', 'Please try again.')}
            onRetry={() => void query.refetch()}
          />
        ) : !query.data || query.data.length === 0 ? (
          <EmptyState
            title={bi('কোনো অডিট লগ নেই', 'No audit logs yet')}
            description={bi(
              'গুরুত্বপূর্ণ লেনদেন ও নিরাপত্তা কার্যক্রম এখানে দেখা যাবে।',
              'Security and operational events will appear here.'
            )}
          />
        ) : (
          <AppCard padding="none">
            {query.data.map((log, idx) => {
              const labelObj = ACTION_LABELS[log.action];
              const actionTitle = labelObj
                ? locale === 'en'
                  ? labelObj.en
                  : labelObj.bn
                : log.action;
              const actorText = log.actor
                ? `${log.actor.fullName} (${getUserRoleLabel(log.actor.role, locale)})`
                : bi('সিস্টেম', 'System');

              return (
                <React.Fragment key={log.id}>
                  <ListItem
                    title={actionTitle}
                    subtitle={`${actorText} · ${formatDateTimeBn(log.createdAt, locale)}`}
                    leftIcon={
                      <ShieldCheck
                        size={16}
                        strokeWidth={1.5}
                        color={colors.accent}
                      />
                    }
                    rightContent={
                      <AppBadge label={log.entityType} tone="neutral" />
                    }
                  />
                  {idx < query.data.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              );
            })}
          </AppCard>
        )}
      </View>
    </AppBottomSheet>
  );
}
