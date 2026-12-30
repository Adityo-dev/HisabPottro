import { Printer, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppDivider,
  AppSegmentedTabs,
  AppText,
  CurrencyText,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatPaisa } from '@/lib/utils/currency';
import { formatDateTimeBn } from '@/lib/utils/date';
import { formatQuantity } from '@/lib/utils/number';

import type { SaleDetail } from '../types/sales.types';

export interface ReceiptPreviewSheetProps {
  readonly visible: boolean;
  readonly sale: SaleDetail | null;
  readonly onClose: () => void;
}

const WIDTH_TABS = [
  { id: '58', label: '৫৮ মিমি রসিদ' },
  { id: '80', label: '৮০ মিমি রসিদ' },
] as const;

export function ReceiptPreviewSheet({
  visible,
  sale,
  onClose,
}: ReceiptPreviewSheetProps) {
  const { colors, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const [paperWidth, setPaperWidth] = useState<'58' | '80'>('58');

  if (!sale) return null;

  const handleSimulatedPrint = () => {
    showToast(
      `থার্মাল প্রিন্টারে (${paperWidth}mm) প্রিন্ট পাঠানো হয়েছে (ডেমো)`,
      'success'
    );
  };

  const handleShareText = async () => {
    const lines = [
      sale.shopName,
      `চালান: ${sale.invoiceNo}`,
      `তারিখ: ${formatDateTimeBn(sale.soldAt)}`,
      `কাস্টমার: ${sale.customerName}`,
      '---',
      ...sale.items.map(
        (i) =>
          `${i.productName} (${formatQuantity(i.displayQuantity, i.unitName)}) - ${formatPaisa(i.netTotalPaisa)}`
      ),
      '---',
      `সর্বমোট: ${formatPaisa(sale.grandTotalPaisa)}`,
      `জমা: ${formatPaisa(sale.paidPaisa)}`,
      sale.duePaisa > 0 ? `বাকি: ${formatPaisa(sale.duePaisa)}` : 'পরিশোধিত',
    ].join('\n');

    try {
      await Share.share({ message: lines });
    } catch {
      showToast('রসিদ শেয়ার করা যায়নি', 'error');
    }
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="রসিদ প্রিভিউ">
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppSegmentedTabs
          options={WIDTH_TABS}
          selectedId={paperWidth}
          onSelect={setPaperWidth}
        />

        <View style={styles.centerWrap}>
          <View
            style={[
              styles.receiptPaper,
              {
                width: paperWidth === '58' ? '82%' : '100%',
                backgroundColor: colors.surfaceRaised,
                borderColor: colors.borderStrong,
                borderRadius: radius.md,
                padding: spacing.lg,
                gap: spacing.sm,
              },
            ]}
          >
            <View style={{ alignItems: 'center', gap: 2 }}>
              <AppText variant="body" weight="semibold" align="center">
                {sale.shopName}
              </AppText>
              <AppText variant="caption" color="secondary" align="center">
                {sale.shopAddress}
              </AppText>
              <AppText variant="caption" color="muted" align="center">
                মোবাইল: {sale.shopPhone}
              </AppText>
            </View>

            <AppDivider />

            <View style={{ gap: 2 }}>
              <View style={styles.row}>
                <AppText variant="caption" color="secondary">
                  চালান নম্বর:
                </AppText>
                <AppText variant="caption" weight="semibold">
                  {sale.invoiceNo}
                </AppText>
              </View>
              <View style={styles.row}>
                <AppText variant="caption" color="secondary">
                  তারিখ:
                </AppText>
                <AppText variant="caption">
                  {formatDateTimeBn(sale.soldAt)}
                </AppText>
              </View>
              <View style={styles.row}>
                <AppText variant="caption" color="secondary">
                  কাস্টমার:
                </AppText>
                <AppText variant="caption" weight="medium">
                  {sale.customerName}
                </AppText>
              </View>
            </View>

            <AppDivider />

            <View style={{ gap: spacing.xs }}>
              {sale.items.map((item) => (
                <View key={item.id} style={styles.itemBlock}>
                  <AppText variant="caption" weight="medium" numberOfLines={1}>
                    {item.productName}
                  </AppText>
                  <View style={styles.row}>
                    <AppText variant="caption" color="muted">
                      {formatQuantity(item.displayQuantity, item.unitName)} x{' '}
                      <CurrencyText
                        paisa={item.unitPricePaisa}
                        variant="caption"
                        color="muted"
                      />
                    </AppText>
                    <CurrencyText
                      paisa={item.netTotalPaisa}
                      variant="caption"
                      weight="semibold"
                    />
                  </View>
                </View>
              ))}
            </View>

            <AppDivider />

            <View style={{ gap: 4 }}>
              <View style={styles.row}>
                <AppText variant="caption" color="secondary">
                  উপমোট
                </AppText>
                <CurrencyText paisa={sale.subtotalPaisa} variant="caption" />
              </View>
              {sale.discountPaisa > 0 ? (
                <View style={styles.row}>
                  <AppText variant="caption" color="secondary">
                    ডিসকাউন্ট
                  </AppText>
                  <CurrencyText
                    paisa={-sale.discountPaisa}
                    variant="caption"
                    color="positive"
                  />
                </View>
              ) : null}
              {sale.taxPaisa > 0 ? (
                <View style={styles.row}>
                  <AppText variant="caption" color="secondary">
                    ভ্যাট/ট্যাক্স
                  </AppText>
                  <CurrencyText paisa={sale.taxPaisa} variant="caption" />
                </View>
              ) : null}
              <View style={styles.row}>
                <AppText variant="secondary" weight="semibold">
                  সর্বমোট বিল
                </AppText>
                <CurrencyText paisa={sale.grandTotalPaisa} weight="semibold" />
              </View>
              <View style={styles.row}>
                <AppText variant="caption" color="positive">
                  জমা
                </AppText>
                <CurrencyText
                  paisa={sale.paidPaisa}
                  variant="caption"
                  color="positive"
                />
              </View>
              {sale.duePaisa > 0 ? (
                <View style={styles.row}>
                  <AppText variant="caption" color="negative">
                    বাকি
                  </AppText>
                  <CurrencyText
                    paisa={sale.duePaisa}
                    variant="caption"
                    color="negative"
                  />
                </View>
              ) : null}
            </View>

            <AppDivider />
            <AppText variant="caption" color="muted" align="center">
              ধন্যবাদ, আবার আসবেন
            </AppText>
          </View>
        </View>

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <AppButton
            label="শেয়ার করুন"
            variant="secondary"
            leftIcon={
              <Share2 size={16} strokeWidth={1.5} color={colors.textPrimary} />
            }
            onPress={() => void handleShareText()}
            style={styles.halfBtn}
          />
          <AppButton
            label="প্রিন্ট করুন"
            leftIcon={
              <Printer
                size={16}
                strokeWidth={1.5}
                color={colors.primaryActionText}
              />
            }
            onPress={handleSimulatedPrint}
            style={styles.halfBtn}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    alignItems: 'center',
  },
  receiptPaper: {
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemBlock: {
    gap: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
