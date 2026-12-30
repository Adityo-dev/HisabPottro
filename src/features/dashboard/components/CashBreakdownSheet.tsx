import { Landmark, Smartphone, Wallet } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppCard,
  AppDivider,
  AppText,
  CurrencyText,
  ListItem,
} from '@/components';
import { getPaymentMethodLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import type { CashAccountBalance } from '../types/dashboard.types';

export interface CashBreakdownSheetProps {
  readonly visible: boolean;
  readonly totalCashPaisa: number;
  readonly accounts: readonly CashAccountBalance[];
  readonly onClose: () => void;
}

export function CashBreakdownSheet({
  visible,
  totalCashPaisa,
  accounts,
  onClose,
}: CashBreakdownSheetProps) {
  const { colors, spacing } = useAppTheme();
  const { bi, locale } = useTranslation();

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('ক্যাশ ও অ্যাকাউন্ট ব্যালেন্স', 'Cash & Account Balance')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppCard variant="raised" padding="md">
          <View style={styles.totalRow}>
            <AppText variant="secondary" color="secondary">
              {bi('মোট সমন্বিত ব্যালেন্স', 'Combined Balance')}
            </AppText>
            <CurrencyText variant="title" paisa={totalCashPaisa} />
          </View>
        </AppCard>

        <AppCard padding="none">
          {accounts.map((acc, index) => {
            const isMobileWallet =
              acc.method === 'bkash' ||
              acc.method === 'nagad' ||
              acc.method === 'rocket';
            const icon =
              acc.method === 'bank' || acc.method === 'card' ? (
                <Landmark
                  size={18}
                  strokeWidth={1.5}
                  color={colors.textSecondary}
                />
              ) : isMobileWallet ? (
                <Smartphone
                  size={18}
                  strokeWidth={1.5}
                  color={colors.textSecondary}
                />
              ) : (
                <Wallet
                  size={18}
                  strokeWidth={1.5}
                  color={colors.textSecondary}
                />
              );

            return (
              <React.Fragment key={acc.method}>
                <ListItem
                  title={getPaymentMethodLabel(acc.method, locale)}
                  leftIcon={icon}
                  rightContent={
                    <CurrencyText
                      paisa={acc.balancePaisa}
                      weight="semibold"
                      color={acc.balancePaisa >= 0 ? 'primary' : 'negative'}
                    />
                  }
                />
                {index < accounts.length - 1 ? <AppDivider /> : null}
              </React.Fragment>
            );
          })}
        </AppCard>
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
