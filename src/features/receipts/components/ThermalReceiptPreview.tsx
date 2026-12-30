import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppDivider,
  AppText,
  CurrencyText,
} from '@/components';
import type { SaleDetail } from '@/features/sales/types/sales.types';
import { getPaymentMethodLabel } from '@/lib/constants/app';
import { translate, type TranslationKey, useTranslation } from '@/lib/i18n';
import { type AppLocale, useSessionStore } from '@/lib/stores/session.store';
import { useAppTheme } from '@/lib/theme';
import { formatPaisa } from '@/lib/utils/currency';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toLocaleDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

export type ReceiptPaperFormat = '58' | '80' | 'pdf';

export const RECEIPT_FORMAT_TABS = [
  { id: '58', label: '৫৮ মিমি' },
  { id: '80', label: '৮০ মিমি' },
  { id: 'pdf', label: 'PDF চালান' },
] as const;

export function getReceiptFormatTabs(locale?: AppLocale) {
  return [
    { id: '58' as const, label: translate('receipt.tab58', undefined, locale) },
    { id: '80' as const, label: translate('receipt.tab80', undefined, locale) },
    { id: 'pdf' as const, label: translate('receipt.tabPdf', undefined, locale) },
  ];
}

export function buildReceiptShareMessage(
  sale: SaleDetail,
  format: ReceiptPaperFormat,
  localeOverride?: AppLocale
): string {
  const effectiveLocale =
    localeOverride ?? useSessionStore.getState().receiptLocale;
  const useBn = effectiveLocale === 'bn';
  const formatTitle =
    format === 'pdf'
      ? translate('receipt.titlePdf', undefined, effectiveLocale)
      : format === '80'
        ? translate('receipt.title80', undefined, effectiveLocale)
        : translate('receipt.title58', undefined, effectiveLocale);

  return [
    `${sale.shopName} (${formatTitle})`,
    `${translate('receipt.address', undefined, effectiveLocale)}: ${sale.shopAddress}`,
    `${translate('receipt.phone', undefined, effectiveLocale)}: ${toLocaleDigits(
      sale.shopPhone,
      effectiveLocale
    )}`,
    '---',
    `${translate('receipt.invoiceNo', undefined, effectiveLocale)}: ${sale.invoiceNo}`,
    `${translate('receipt.dateTime', undefined, effectiveLocale)}: ${formatDateTimeBn(
      sale.soldAt,
      effectiveLocale
    )}`,
    `${translate('receipt.customer', undefined, effectiveLocale)}: ${sale.customerName}`,
    '---',
    ...sale.items.map(
      (i) =>
        `${i.productName} (${formatQuantity(
          i.displayQuantity,
          i.unitName,
          useBn
        )} × ${formatPaisa(i.unitPricePaisa, { bengaliDigits: useBn })}) = ${formatPaisa(
          i.netTotalPaisa,
          { bengaliDigits: useBn }
        )}`
    ),
    '---',
    `${translate('receipt.subtotal', undefined, effectiveLocale)}: ${formatPaisa(
      sale.subtotalPaisa,
      { bengaliDigits: useBn }
    )}`,
    ...(sale.discountPaisa > 0
      ? [
          `${translate('receipt.discount', undefined, effectiveLocale)}: -${formatPaisa(
            sale.discountPaisa,
            { bengaliDigits: useBn }
          )}`,
        ]
      : []),
    ...(sale.taxPaisa > 0
      ? [
          `${translate('receipt.tax', undefined, effectiveLocale)}: ${formatPaisa(
            sale.taxPaisa,
            { bengaliDigits: useBn }
          )}`,
        ]
      : []),
    `${translate('receipt.grandTotal', undefined, effectiveLocale)}: ${formatPaisa(
      sale.grandTotalPaisa,
      { bengaliDigits: useBn }
    )}`,
    `${translate('receipt.paid', undefined, effectiveLocale)}: ${formatPaisa(
      sale.paidPaisa,
      { bengaliDigits: useBn }
    )}`,
    sale.duePaisa > 0
      ? `${translate('receipt.due', undefined, effectiveLocale)}: ${formatPaisa(
          sale.duePaisa,
          { bengaliDigits: useBn }
        )}`
      : `${useBn ? 'অবস্থা' : 'Status'}: ${translate(
          'receipt.paidFull',
          undefined,
          effectiveLocale
        )}`,
    '---',
    `${translate('common.appName', undefined, effectiveLocale)} — ${translate(
      'receipt.thankYou',
      undefined,
      effectiveLocale
    )}`,
  ].join('\n');
}

export interface ThermalReceiptPreviewProps {
  readonly sale: SaleDetail;
  readonly format: ReceiptPaperFormat;
  readonly locale?: AppLocale;
}

export function ThermalReceiptPreview({
  sale,
  format,
  locale: localeProp,
}: ThermalReceiptPreviewProps) {
  const { colors, radius, spacing } = useAppTheme();
  const receiptLocale = useSessionStore((s) => s.receiptLocale);
  const effectiveLocale = localeProp ?? receiptLocale;
  const isBn = effectiveLocale === 'bn';
  const { t: translateUi } = useTranslation();

  const tr = (key: TranslationKey) =>
    effectiveLocale === useSessionStore.getState().locale
      ? translateUi(key)
      : translate(key, undefined, effectiveLocale);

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
                {tr('receipt.phone')}: {toLocaleDigits(sale.shopPhone, effectiveLocale)}
              </AppText>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <AppBadge label={tr('receipt.badgePdf')} tone="accent" />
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
              {tr('receipt.phone')}: {toLocaleDigits(sale.shopPhone, effectiveLocale)}
            </AppText>
          </View>
        )}

        <AppDivider />

        <View style={{ gap: 4 }}>
          <View style={styles.row}>
            <AppText variant="caption" color="secondary">
              {tr('receipt.invoiceNo')}:
            </AppText>
            <AppText variant="caption" weight="semibold" tabular>
              {sale.invoiceNo}
            </AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="caption" color="secondary">
              {tr('receipt.dateTime')}:
            </AppText>
            <AppText variant="caption" tabular>
              {formatDateTimeBn(sale.soldAt, effectiveLocale)}
            </AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="caption" color="secondary">
              {tr('receipt.customer')}:
            </AppText>
            <AppText variant="caption" weight="medium">
              {sale.customerName}
            </AppText>
          </View>
          {sale.customerPhone ? (
            <View style={styles.row}>
              <AppText variant="caption" color="secondary">
                {tr('receipt.customerPhone')}:
              </AppText>
              <AppText variant="caption" tabular>
                {toLocaleDigits(sale.customerPhone, effectiveLocale)}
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
              {tr('receipt.productName')}
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              align="right"
              style={{ flex: 1 }}
            >
              {tr('receipt.quantity')}
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              align="right"
              style={{ flex: 1 }}
            >
              {tr('receipt.unitPrice')}
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              align="right"
              style={{ flex: 1 }}
            >
              {tr('receipt.total')}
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
                  {formatQuantity(item.displayQuantity, item.unitName, isBn)}
                </AppText>
                <CurrencyText
                  paisa={item.unitPricePaisa}
                  formatOptions={{ bengaliDigits: isBn }}
                  variant="caption"
                  color="secondary"
                  style={{ flex: 1, textAlign: 'right' }}
                />
                <CurrencyText
                  paisa={item.netTotalPaisa}
                  formatOptions={{ bengaliDigits: isBn }}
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
                    {formatQuantity(item.displayQuantity, item.unitName, isBn)} ×{' '}
                    <CurrencyText
                      paisa={item.unitPricePaisa}
                      formatOptions={{ bengaliDigits: isBn }}
                      variant="caption"
                      color="muted"
                    />
                  </AppText>
                  <CurrencyText
                    paisa={item.netTotalPaisa}
                    formatOptions={{ bengaliDigits: isBn }}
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
              {tr('receipt.subtotal')}
            </AppText>
            <CurrencyText
              paisa={sale.subtotalPaisa}
              formatOptions={{ bengaliDigits: isBn }}
              variant="caption"
            />
          </View>
          {sale.discountPaisa > 0 ? (
            <View style={styles.row}>
              <AppText variant="caption" color="secondary">
                {tr('receipt.discount')}
              </AppText>
              <CurrencyText
                paisa={-sale.discountPaisa}
                formatOptions={{ bengaliDigits: isBn }}
                variant="caption"
                color="positive"
              />
            </View>
          ) : null}
          {sale.taxPaisa > 0 ? (
            <View style={styles.row}>
              <AppText variant="caption" color="secondary">
                {tr('receipt.tax')}
              </AppText>
              <CurrencyText
                paisa={sale.taxPaisa}
                formatOptions={{ bengaliDigits: isBn }}
                variant="caption"
              />
            </View>
          ) : null}
          {sale.roundOffPaisa !== 0 ? (
            <View style={styles.row}>
              <AppText variant="caption" color="secondary">
                {tr('receipt.roundOff')}
              </AppText>
              <CurrencyText
                paisa={sale.roundOffPaisa}
                formatOptions={{ bengaliDigits: isBn }}
                variant="caption"
              />
            </View>
          ) : null}
          <View style={styles.row}>
            <AppText variant="secondary" weight="semibold">
              {tr('receipt.grandTotal')}
            </AppText>
            <CurrencyText
              paisa={sale.grandTotalPaisa}
              formatOptions={{ bengaliDigits: isBn }}
              weight="semibold"
            />
          </View>
          <View style={styles.row}>
            <AppText variant="caption" color="positive">
              {tr('receipt.paid')}
            </AppText>
            <CurrencyText
              paisa={sale.paidPaisa}
              formatOptions={{ bengaliDigits: isBn }}
              variant="caption"
              color="positive"
            />
          </View>
          {sale.duePaisa > 0 ? (
            <View style={styles.row}>
              <AppText variant="caption" color="negative">
                {tr('receipt.due')}
              </AppText>
              <CurrencyText
                paisa={sale.duePaisa}
                formatOptions={{ bengaliDigits: isBn }}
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
                {tr('receipt.paymentMethods')}
              </AppText>
              {sale.payments.map((pay) => (
                <View key={pay.id} style={styles.row}>
                  <AppText variant="caption" color="muted">
                    {getPaymentMethodLabel(pay.method, effectiveLocale)}
                  </AppText>
                  <CurrencyText
                    paisa={pay.amountPaisa}
                    formatOptions={{ bengaliDigits: isBn }}
                    variant="caption"
                  />
                </View>
              ))}
            </View>
          </>
        ) : null}

        <AppDivider />

        {isPdf ? (
          <View style={styles.pdfFooter}>
            <AppText variant="caption" color="muted">
              {tr('receipt.customerSig')}
            </AppText>
            <AppText variant="caption" color="muted">
              {tr('receipt.shopSig')}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" color="muted" align="center">
            {tr('receipt.thankYou')}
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
