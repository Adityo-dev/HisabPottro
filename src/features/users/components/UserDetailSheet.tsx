import { Clock, Edit3, Phone, Store, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppSectionHeader,
  AppText,
  ConfirmDialog,
  CurrencyText,
  EmptyState,
  ListItem,
  LoadingState,
} from '@/components';
import { getUserRoleLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import {
  useMemberDetailQuery,
  useSoftDeleteMemberMutation,
} from '../hooks/useUsers';
import type { TeamMemberItem } from '../types/user.types';

export interface UserDetailSheetProps {
  readonly memberId: string | null;
  readonly isCurrentUser: boolean;
  readonly canManageUsers: boolean;
  readonly onClose: () => void;
  readonly onEdit: (member: TeamMemberItem) => void;
}

export function UserDetailSheet({
  memberId,
  isCurrentUser,
  canManageUsers,
  onClose,
  onEdit,
}: UserDetailSheetProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const detailQuery = useMemberDetailQuery(memberId);
  const deleteMutation = useSoftDeleteMemberMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const detail = detailQuery.data;

  const handleDelete = async () => {
    if (!detail) return;
    try {
      await deleteMutation.mutateAsync(detail.member.id);
      setConfirmDelete(false);
      onClose();
      showToast(bi('সদস্যকে তালিকা থেকে সরানো হয়েছে', 'Member removed'), 'success');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi('সদস্য সরানো যায়নি', 'Could not remove member'),
        'error'
      );
    }
  };

  return (
    <AppBottomSheet
      visible={Boolean(memberId)}
      onClose={onClose}
      title={bi('সদস্যের বিবরণ ও কার্যক্রম', 'Member Details & Activity')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        {detailQuery.isLoading ? (
          <LoadingState
            label={bi('সদস্যের তথ্য লোড হচ্ছে...', 'Loading member details...')}
          />
        ) : !detail ? (
          <EmptyState
            title={bi('সদস্য পাওয়া যায়নি', 'Member not found')}
            description={bi(
              'এই সদস্যের তথ্য মুছে ফেলা হয়ে থাকতে পারে।',
              'This member record may have been removed.'
            )}
          />
        ) : (
          <>
            <AppCard padding="md">
              <View style={{ gap: spacing.sm }}>
                <View style={styles.headerRow}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="title" weight="semibold">
                      {detail.member.fullName}
                    </AppText>
                    <View style={[styles.metaRow, { gap: spacing.xs }]}>
                      <Phone size={14} strokeWidth={1.5} color={colors.textMuted} />
                      <AppText variant="secondary" color="secondary" tabular>
                        {digits(detail.member.phone)}
                      </AppText>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <AppBadge
                      label={getUserRoleLabel(detail.member.role, locale)}
                      tone="accent"
                    />
                    <AppBadge
                      label={
                        detail.member.isActive
                          ? bi('সক্রিয়', 'Active')
                          : bi('নিষ্ক্রিয়', 'Inactive')
                      }
                      tone={detail.member.isActive ? 'positive' : 'negative'}
                    />
                  </View>
                </View>

                <AppDivider />

                <View style={[styles.metaRow, { gap: spacing.xs }]}>
                  <Store size={14} strokeWidth={1.5} color={colors.textMuted} />
                  <AppText variant="caption" color="secondary">
                    {bi('দোকান:', 'Shop:')} {detail.member.shopName}
                  </AppText>
                </View>

                <View style={[styles.metaRow, { gap: spacing.xs }]}>
                  <Clock size={14} strokeWidth={1.5} color={colors.textMuted} />
                  <AppText variant="caption" color="muted" tabular>
                    {detail.member.lastLoginAt
                      ? `${bi('সর্বশেষ লগইন:', 'Last sign-in:')} ${formatDateTimeBn(
                          detail.member.lastLoginAt,
                          locale
                        )}`
                      : bi('এখনো লগইন করেননি', 'Never signed in yet')}
                  </AppText>
                </View>

                <View
                  style={[
                    styles.kpiStrip,
                    {
                      backgroundColor: colors.surfaceRaised,
                      borderRadius: radius.sm,
                      borderColor: colors.border,
                      padding: spacing.sm,
                      marginTop: spacing.xs,
                    },
                  ]}
                >
                  <View style={styles.kpiItem}>
                    <AppText variant="caption" color="muted">
                      {bi('মোট বিক্রি', 'Total Sales')}
                    </AppText>
                    <AppText variant="body" weight="semibold" tabular>
                      {bi(
                        `${digits(detail.totalSalesCount)} টি`,
                        `${digits(detail.totalSalesCount)}`
                      )}
                    </AppText>
                  </View>
                  <View style={styles.kpiItem}>
                    <AppText variant="caption" color="muted">
                      {bi('মোট ক্রয়', 'Total Purchases')}
                    </AppText>
                    <AppText variant="body" weight="semibold" tabular>
                      {bi(
                        `${digits(detail.totalPurchasesCount)} টি`,
                        `${digits(detail.totalPurchasesCount)}`
                      )}
                    </AppText>
                  </View>
                  <View style={styles.kpiItem}>
                    <AppText variant="caption" color="muted">
                      {bi('খরচ এন্ট্রি', 'Expenses')}
                    </AppText>
                    <AppText variant="body" weight="semibold" tabular>
                      {bi(
                        `${digits(detail.totalExpensesCount)} টি`,
                        `${digits(detail.totalExpensesCount)}`
                      )}
                    </AppText>
                  </View>
                </View>
              </View>
            </AppCard>

            {canManageUsers ? (
              <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                <AppButton
                  label={bi('তথ্য ও রোল সম্পাদনা', 'Edit Details & Role')}
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    <Edit3 size={16} strokeWidth={1.5} color={colors.textPrimary} />
                  }
                  onPress={() => onEdit(detail.member)}
                  style={{ flex: 1 }}
                />
                {!isCurrentUser ? (
                  <AppButton
                    label={bi('সরান', 'Remove')}
                    variant="danger"
                    size="sm"
                    leftIcon={
                      <Trash2
                        size={16}
                        strokeWidth={1.5}
                        color={colors.primaryActionText}
                      />
                    }
                    onPress={() => setConfirmDelete(true)}
                  />
                ) : null}
              </View>
            ) : null}

            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title={bi('সাম্প্রতিক কাজের ইতিহাস', 'Recent Activity')}
              />
              {detail.activities.length === 0 ? (
                <AppCard padding="md">
                  <AppText variant="secondary" color="muted">
                    {bi(
                      'এই সদস্যের মাধ্যমে কোনো লেনদেন এখনো রেকর্ড হয়নি।',
                      'No transactions recorded by this member yet.'
                    )}
                  </AppText>
                </AppCard>
              ) : (
                <AppCard padding="none">
                  {detail.activities.map((act, idx) => (
                    <React.Fragment key={act.id}>
                      <ListItem
                        title={act.title}
                        subtitle={`${act.subtitle} · ${formatDateTimeBn(
                          act.occurredAt,
                          locale
                        )}`}
                        rightContent={
                          act.amountPaisa !== null ? (
                            <CurrencyText
                              paisa={act.amountPaisa}
                              variant="secondary"
                              weight="semibold"
                            />
                          ) : (
                            <AppBadge label={t('nav.stock')} tone="neutral" />
                          )
                        }
                      />
                      {idx < detail.activities.length - 1 ? <AppDivider /> : null}
                    </React.Fragment>
                  ))}
                </AppCard>
              )}
            </View>
          </>
        )}
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title={bi('সদস্য সরিয়ে ফেলবেন?', 'Remove this member?')}
        description={bi(
          'এই সদস্যের অ্যাকাউন্টটি আর্কাইভ হবে এবং আর লগইন করতে পারবে না।',
          'This account will be archived and will no longer be able to log in.'
        )}
        confirmLabel={bi('হ্যাঁ, সরান', 'Yes, Remove')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kpiStrip: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  kpiItem: {
    flex: 1,
    gap: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
