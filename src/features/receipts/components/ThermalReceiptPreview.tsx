import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppDivider,
  AppText,
  CurrencyText,
} from '@/components';
import type { SaleDetail } from '@/features/sales/types/sales.types';
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/app';
import { useAppTheme } from '@/lib/theme';
import { formatPaisa } from '@/lib/utils/currency';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

export type ReceiptPaperFormat = '58' | '80' | 'pdf';

export const RECEIPT_FORMAT_TABS = [
  { id: '58', label: '৫৮ মিমি' },
  { id: '80', label: '৮০ মিমি' },
  { id: 'pdf', label: 'PDF চালান' },
] as const;

export function buildReceiptShareMessage(
  sale: SaleDetail,
  format: ReceiptPaperFormat
): string {
  const formatTitle =
    format === 'pdf'
      ? 'A4 PDF চালান'
      : format === '80'
        ? '৮০ মিমি থার্মাল রসিদ'
        : '৫৮ মিমি থার্মাল রসিদ';

  return [
    `${sale.shopName} (${formatTitle})`,
    `ঠিকানা: ${sale.shopAddress}`,
    `মোবাইল: ${toBengaliDigits(sale.shopPhone)}`,
    '---',
    `চালান নম্বর: ${sale.invoiceNo}`,
    `তারিখ: ${formatDateTimeBn(sale.soldAt)}`,
    `কাস্টমার: ${sale.customerName}`,
    '---',
    ...sale.items.map(
      (i) =>
        `${i.productName} (${formatQuantity(i.displayQuantity, i.unitName)} × ${formatPaisa(i.unitPricePaisa)}) = ${formatPaisa(i.netTotalPaisa)}`
    ),
    '---',
    `উপমোট: ${formatPaisa(sale.subtotalPaisa)}`,
    ...(sale.discountPaisa > 0
      ? [`ডিসকাউন্ট: -${formatPaisa(sale.discountPaisa)}`]
      : []),
    ...(sale.taxPaisa > 0 ? [`ভ্যাট/ট্যাক্স: ${formatPaisa(sale.taxPaisa)}`] : []),
    `সর্বমোট বিল: ${formatPaisa(sale.grandTotalPaisa)}`,
    `জমা: ${formatPaisa(sale.paidPaisa)}`,
    sale.duePaisa > 0 ? `বাকি: ${formatPaisa(sale.duePaisa)}` : 'অবস্থা: পরিশোধিত',
    '---',
    'হিসাবপত্তর — ধন্যবাদ, আবার আসবেন',
  ].join('\n');
}

export interface ThermalReceiptPreviewProps {
  readonly sale: SaleDetail;
  readonly format: ReceiptPaperFormat;
}

export function ThermalReceiptPreview({
  sale,
  format,
}: ThermalReceiptPreviewProps) {
  const { colors, radius, spacing } = useAppTheme();

  const isPdf = format === 'pdf';
  const paperWidth = format === '58' ? '82%' : '100%';

  return (
    <View style={styles.centerWrap}>
      <View
        style={[
          styles.receiptPaper,
          {
            width: paperWidth,
            backgroundColor: colors.surfaceRaised,
            borderColor: colors.borderStrong,
            borderRadius: radius.md,
            padding: isPdf ? spacing.lg : spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        {isPdf ? (
          <View style={styles.pdfTopRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="title" weight="semibold">
                {sale.shopName}
              </AppText>
              <AppText variant="caption" color="secondary">
                {sale.shopAddress}
              </AppText>
              <AppText variant="caption" color="muted" tabular>
                মোবাইল: {toBengaliDigits(sale.shopPhone)}
              </AppText>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <AppBadge label="বিক্রয় চালান (PDF)" tone="accent" />
              <AppText variant="caption" weight="semibold" tabular>
                {sale.invoiceNo}
              </AppText>
            </View>
          </View>
        ) : (
          <View style={{ alignItems: 'center', gap: 2 }}>
            <AppText variant="body" weight="semibold" align="center">
              {sale.shopName}
            </AppText>
            <AppText variant="caption" color="secondary" align="center">
              {sale.shopAddress}
            </AppText>
            <AppText variant="caption" color="muted" align="center" tabular>
              মোবাইল: {toBengaliDigits(sale.shopPhone)}
            </AppText>
          </View>
        )}

        <AppDivider />

        <View style={{ gap: 4 }}>
          <View style={styles.row}>
            <AppText variant="caption" color="secondary">
              চালান নম্বর:
            </AppText>
            <AppText variant="caption" weight="semibold" tabular>
              {sale.invoiceNo}
            </AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="caption" color="secondary">
              তারিখ ও সময়:
            </AppText>
            <AppText variant="caption" tabular>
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
          {sale.customerPhone ? (
            <View style={styles.row}>
              <AppText variant="caption" color="secondary">
                কাস্টমার মোবাইল:
              </AppText>
              <AppText variant="caption" tabular>
                {toBengaliDigits(sale.customerPhone)}
              </AppText>
            </View>
          ) : null}
        </View>

        <AppDivider />

        {isPdf ? (
          <View
            style={[
              styles.pdfHeaderRow,
              {
                backgroundColor: colors.surfaceRaised,
                borderRadius: radius.xs,
                paddingHorizontal: spacing.xs,
                paddingVertical: 6,
              },
            ]}
          >
            <AppText variant="caption" weight="semibold" style={{ flex: 2 }}>
              পণ্যের নাম
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              align="right"
              style={{ flex: 1 }}
            >
              পরিমাণ
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              align="right"
              style={{ flex: 1 }}
            >
              দর
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              align="right"
              style={{ flex: 1 }}
            >
              মোট
            </AppText>
          </View>
        ) : null}

        <View style={{ gap: spacing.xs }}>
          {sale.items.map((item) =>
            isPdf ? (
              <View key={item.id} style={styles.pdfItemRow}>
                <AppText variant="caption" numberOfLines={2} style={{ flex: 2 }}>
                  {item.productName}
                </AppText>
                <AppText
                  variant="caption"
                  color="secondary"
                  align="right"
                  tabular
                  style={{ flex: 1 }}
                >
                  {formatQuantity(item.displayQuantity, item.unitName)}
                </AppText>
                <CurrencyText
                  paisa={item.unitPricePaisa}
                  variant="caption"
                  color="secondary"
                  style={{ flex: 1, textAlign: 'right' }}
                />
                <CurrencyText
                  paisa={item.netTotalPaisa}
                  variant="caption"
                  weight="semibold"
                  style={{ flex: 1, textAlign: 'right' }}
                />
              </View>
            ) : (
              <View key={item.id} style={styles.itemBlock}>
                <AppText variant="caption" weight="medium" numberOfLines={1}>
                  {item.productName}
                </AppText>
                <View style={styles.row}>
                  <AppText variant="caption" color="muted" tabular>
                    {formatQuantity(item.displayQuantity, item.unitName)} ×{' '}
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
            )
          )}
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
          {sale.roundOffPaisa !== 0 ? (
            <View style={styles.row}>
              <AppText variant="caption" color="secondary">
                রাউন্ড সমন্বয়
              </AppText>
              <CurrencyText paisa={sale.roundOffPaisa} variant="caption" />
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

        {sale.payments.length > 0 && format !== '58' ? (
          <>
            <AppDivider />
            <View style={{ gap: 2 }}>
              <AppText variant="caption" weight="semibold" color="secondary">
                পেমেন্ট মাধ্যম
              </AppText>
              {sale.payments.map((pay) => (
                <View key={pay.id} style={styles.row}>
                  <AppText variant="caption" color="muted">
                    {PAYMENT_METHOD_LABELS[pay.method]}
                  </AppText>
                  <CurrencyText paisa={pay.amountPaisa} variant="caption" />
                </View>
              ))}
            </View>
          </>
        ) : null}

        <AppDivider />

        {isPdf ? (
          <View style={styles.pdfFooter}>
            <AppText variant="caption" color="muted">
              ক্রেতার স্বাক্ষর
            </AppText>
            <AppText variant="caption" color="muted">
              দোকান কর্তৃপক্ষের স্বাক্ষর
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" color="muted" align="center">
            ধন্যবাদ, আবার আসবেন
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    alignItems: 'center',
  },
  receiptPaper: {
    borderWidth: 1,
  },
  pdfTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  pdfHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pdfItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  pdfFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 18,
  },
});
