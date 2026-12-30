import { AlertTriangle, User } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppSectionHeader,
  CurrencyText,
  EmptyState,
  ListItem,
} from '@/components';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import type {
  CustomerDueSummary,
  LowStockProductItem,
} from '../types/dashboard.types';

export interface AlertsSheetProps {
  readonly visible: boolean;
  readonly lowStockProducts: readonly LowStockProductItem[];
  readonly topCustomerDues: readonly CustomerDueSummary[];
  readonly onClose: () => void;
  readonly onOpenAllNotifications?: () => void;
}

export function AlertsSheet({
  visible,
  lowStockProducts,
  topCustomerDues,
  onClose,
  onOpenAllNotifications,
}: AlertsSheetProps) {
  const { colors, spacing } = useAppTheme();
  const hasAny = lowStockProducts.length > 0 || topCustomerDues.length > 0;

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="স্টক ও বাকি সতর্কতা"
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
        {!hasAny ? (
          <EmptyState
            title="কোনো সতর্কতা নেই"
            description="সব পণ্যের স্টক ও কাস্টমার হিসাব স্বাভাবিক আছে।"
          />
        ) : null}

        {lowStockProducts.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader title="কম স্টক ও স্টক শেষ পণ্য" />
            <AppCard padding="none">
              {lowStockProducts.map((item, idx) => {
                const isOut = item.currentStock <= 0;
                return (
                  <React.Fragment key={item.id}>
                    <ListItem
                      title={item.name}
                      subtitle={`ন্যূনতম প্রয়োজন: ${formatQuantity(item.minStock, item.baseUnit)}`}
                      leftIcon={
                        <AlertTriangle
                          size={18}
                          strokeWidth={1.5}
                          color={isOut ? colors.negative : colors.warning}
                        />
                      }
                      rightContent={
                        <AppBadge
                          label={
                            isOut
                              ? 'স্টক শেষ'
                              : formatQuantity(item.currentStock, item.baseUnit)
                          }
                          tone={isOut ? 'negative' : 'warning'}
                        />
                      }
                    />
                    {idx < lowStockProducts.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                );
              })}
            </AppCard>
          </View>
        ) : null}

        {topCustomerDues.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader title="সর্বোচ্চ কাস্টমার বাকি" />
            <AppCard padding="none">
              {topCustomerDues.map((customer, idx) => (
                <React.Fragment key={customer.id}>
                  <ListItem
                    title={customer.name}
                    subtitle={toBengaliDigits(customer.phone)}
                    leftIcon={
                      <User
                        size={18}
                        strokeWidth={1.5}
                        color={colors.textSecondary}
                      />
                    }
                    rightContent={
                      <CurrencyText
                        paisa={customer.duePaisa}
                        weight="semibold"
                        color="negative"
                      />
                    }
                  />
                  {idx < topCustomerDues.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              ))}
            </AppCard>
          </View>
        ) : null}

        {onOpenAllNotifications ? (
          <AppButton
            label="সব সতর্কতা ও নোটিফিকেশন দেখুন"
            variant="secondary"
            onPress={onOpenAllNotifications}
            fullWidth
          />
        ) : null}
      </View>
    </AppBottomSheet>
  );
}
