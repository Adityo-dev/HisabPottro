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
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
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
  const { bi, digits } = useTranslation();
  const hasAny = lowStockProducts.length > 0 || topCustomerDues.length > 0;

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('স্টক ও বাকি সতর্কতা', 'Stock & Due Alerts')}
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
        {!hasAny ? (
          <EmptyState
            title={bi('কোনো সতর্কতা নেই', 'No alerts right now')}
            description={bi(
              'সব পণ্যের স্টক ও কাস্টমার হিসাব স্বাভাবিক আছে।',
              'All stock levels and customer balances look healthy.'
            )}
          />
        ) : null}

        {lowStockProducts.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('কম স্টক ও স্টক শেষ পণ্য', 'Low & Out of Stock')}
            />
            <AppCard padding="none">
              {lowStockProducts.map((item, idx) => {
                const isOut = item.currentStock <= 0;
                return (
                  <React.Fragment key={item.id}>
                    <ListItem
                      title={item.name}
                      subtitle={bi(
                        `ন্যূনতম প্রয়োজন: ${formatQuantity(item.minStock, item.baseUnit)}`,
                        `Minimum needed: ${formatQuantity(item.minStock, item.baseUnit)}`
                      )}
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
                              ? bi('স্টক শেষ', 'Out of stock')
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
            <AppSectionHeader
              title={bi('সর্বোচ্চ কাস্টমার বাকি', 'Top Customer Dues')}
            />
            <AppCard padding="none">
              {topCustomerDues.map((customer, idx) => (
                <React.Fragment key={customer.id}>
                  <ListItem
                    title={customer.name}
                    subtitle={digits(customer.phone)}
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
            label={bi('সব সতর্কতা ও নোটিফিকেশন দেখুন', 'View All Notifications')}
            variant="secondary"
            onPress={onOpenAllNotifications}
            fullWidth
          />
        ) : null}
      </View>
    </AppBottomSheet>
  );
}
