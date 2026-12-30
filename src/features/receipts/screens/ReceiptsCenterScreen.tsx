import { FileText, Printer, ReceiptText, Share2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSectionHeader,
  AppSegmentedTabs,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components';
import {
  useSaleDetailQuery,
  useSalesHistoryQuery,
  useShopCheckoutSettingsQuery,
} from '@/features/sales/hooks/useSales';
import { useTranslation } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import {
  buildReceiptShareMessage,
  getReceiptFormatTabs,
  ThermalReceiptPreview,
  type ReceiptPaperFormat,
} from '../components/ThermalReceiptPreview';

export function ReceiptsCenterScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const receiptLocale = useSessionStore((s) => s.receiptLocale);
  const setReceiptLocale = useSessionStore((s) => s.setReceiptLocale);
  const showToast = useUiStore((s) => s.showToast);

  const settingsQuery = useShopCheckoutSettingsQuery();
  const [search, setSearch] = useState('');
  const salesQuery = useSalesHistoryQuery({ search, filter: 'all' });

  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [overrideFormat, setOverrideFormat] =
    useState<ReceiptPaperFormat | null>(null);

  const defaultFormat: ReceiptPaperFormat =
    settingsQuery.data?.receiptWidthMm === 80 ? '80' : '58';
  const activeFormat = overrideFormat ?? defaultFormat;

  const formatTabs = useMemo(() => getReceiptFormatTabs(locale), [locale]);
  const receiptLanguageTabs = useMemo(
    () => [
      { id: 'bn' as const, label: bi('বাংলা রসিদ', 'Bangla Receipt') },
      { id: 'en' as const, label: bi('English রসিদ', 'English Receipt') },
    ],
    [bi]
  );

  const salesList = salesQuery.data;
  const activeSaleId = useMemo(() => {
    const list = salesList ?? [];
    if (selectedSaleId && list.some((s) => s.id === selectedSaleId)) {
      return selectedSaleId;
    }
    return list[0]?.id ?? '';
  }, [salesList, selectedSaleId]);

  const saleDetailQuery = useSaleDetailQuery(activeSaleId);
  const activeSale = saleDetailQuery.data ?? null;

  const handleSimulatedPrint = () => {
    if (!activeSale) return;
    const msg =
      activeFormat === 'pdf'
        ? bi(
            `${activeSale.invoiceNo} PDF চালান ডাউনলোড প্রস্তুত (ডেমো)`,
            `${activeSale.invoiceNo} PDF invoice ready to download (Demo)`
          )
        : bi(
            `${activeSale.invoiceNo} (${activeFormat}mm) থার্মাল প্রিন্টারে পাঠানো হয়েছে (ডেমো)`,
            `${activeSale.invoiceNo} (${activeFormat}mm) sent to thermal printer (Demo)`
          );
    showToast(msg, 'success');
  };

  const handleShare = async () => {
    if (!activeSale) return;
    try {
      await Share.share({
        message: buildReceiptShareMessage(
          activeSale,
          activeFormat,
          receiptLocale
        ),
      });
    } catch {
      showToast(bi('রসিদ শেয়ার করা যায়নি', 'Could not share receipt'), 'error');
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title={bi('রসিদ ও প্রিন্ট কেন্দ্র', 'Receipts & Print Center')}
          subtitle={bi(
            '৫৮ মিমি, ৮০ মিমি থার্মাল ও PDF চালান প্রিভিউ',
            '58mm, 80mm thermal & PDF invoice preview'
          )}
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi('বিক্রয় চালান নির্বাচন', 'Select Sales Invoice')}
            rightSlot={
              <AppText variant="caption" color="muted" tabular>
                {bi(
                  `প্রিন্ট মাপ: ${digits(
                    settingsQuery.data?.receiptWidthMm ?? 58
                  )} মিমি`,
                  `Paper Width: ${digits(
                    settingsQuery.data?.receiptWidthMm ?? 58
                  )}mm`
                )}
              </AppText>
            }
          />

          <AppSearchInput
            value={search}
            onChangeText={setSearch}
            placeholder={bi(
              'চালান নম্বর বা কাস্টমারের নাম খুঁজুন',
              'Search invoice number or customer name'
            )}
          />

          {salesQuery.isLoading ? (
            <LoadingState
              label={bi('বিক্রয় চালান লোড হচ্ছে...', 'Loading invoices...')}
            />
          ) : salesQuery.isError ? (
            <ErrorState
              title={bi('চালান লোড করা যায়নি', 'Could not load invoices')}
              onRetry={() => void salesQuery.refetch()}
            />
          ) : (salesList ?? []).length === 0 ? (
            <EmptyState
              title={bi('কোনো বিক্রয় চালান নেই', 'No sales invoices')}
              description={bi(
                'নতুন বিক্রি সম্পন্ন করলে এখানে রসিদ প্রিভিউ দেখা যাবে।',
                'Complete a sale to preview and print receipts here.'
              )}
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.invoiceRow, { gap: spacing.xs }]}
            >
              {(salesList ?? []).slice(0, 15).map((sale) => {
                const isSelected = sale.id === activeSaleId;
                return (
                  <Pressable
                    key={sale.id}
                    accessibilityRole="button"
                    accessibilityLabel={sale.invoiceNo}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelectedSaleId(sale.id)}
                    style={({ pressed }) => [
                      styles.invoiceChip,
                      {
                        backgroundColor: isSelected
                          ? colors.primaryActionBg
                          : colors.surfaceRaised,
                        borderColor: isSelected
                          ? colors.primaryActionBg
                          : colors.borderStrong,
                        borderRadius: radius.sm,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View style={[styles.chipTop, { gap: spacing.xs }]}>
                      <ReceiptText
                        size={14}
                        strokeWidth={1.5}
                        color={
                          isSelected
                            ? colors.primaryActionText
                            : colors.textSecondary
                        }
                      />
                      <AppText
                        variant="caption"
                        weight="semibold"
                        tabular
                        style={{
                          color: isSelected
                            ? colors.primaryActionText
                            : colors.textPrimary,
                        }}
                      >
                        {sale.invoiceNo}
                      </AppText>
                    </View>
                    <AppText
                      variant="caption"
                      numberOfLines={1}
                      style={{
                        color: isSelected
                          ? colors.primaryActionText
                          : colors.textSecondary,
                      }}
                    >
                      {sale.customerName}
                    </AppText>
                    <CurrencyText
                      paisa={sale.grandTotalPaisa}
                      variant="caption"
                      weight="semibold"
                      style={{
                        color: isSelected
                          ? colors.primaryActionText
                          : colors.textPrimary,
                      }}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {activeSaleId ? (
          <View style={{ gap: spacing.md }}>
            <AppSectionHeader
              title={bi('রসিদ লেআউট ও প্রিন্ট', 'Receipt Layout & Print')}
              rightSlot={
                activeSale ? (
                  <AppText variant="caption" color="muted" tabular>
                    {activeSale.invoiceNo} ·{' '}
                    {formatDateTimeBn(activeSale.soldAt, locale)}
                  </AppText>
                ) : null
              }
            />

            <AppSegmentedTabs
              options={formatTabs}
              selectedId={activeFormat}
              onSelect={setOverrideFormat}
            />

            <AppSegmentedTabs
              options={receiptLanguageTabs}
              selectedId={receiptLocale}
              onSelect={setReceiptLocale}
            />

            {saleDetailQuery.isLoading ? (
              <LoadingState
                label={bi('রসিদ প্রস্তুত হচ্ছে...', 'Preparing receipt...')}
              />
            ) : !activeSale ? (
              <EmptyState
                title={bi('চালানের তথ্য পাওয়া যায়নি', 'Invoice not found')}
                description={bi(
                  'দয়া করে অন্য একটি চালান বেছে নিন।',
                  'Please select another invoice.'
                )}
              />
            ) : (
              <>
                <AppCard padding="sm">
                  <View style={styles.statusBanner}>
                    <AppText variant="caption" color="secondary">
                      {bi('পেপার মোড:', 'Paper Mode:')}{' '}
                      {activeFormat === 'pdf'
                        ? bi('A4 অফিসিয়াল PDF', 'A4 Official PDF')
                        : bi(
                            `${digits(activeFormat)} মিমি থার্মাল`,
                            `${digits(activeFormat)}mm Thermal`
                          )}
                    </AppText>
                    <AppBadge
                      label={
                        activeSale.duePaisa > 0
                          ? bi('বাকি রয়েছে', 'Due Pending')
                          : bi('সম্পূর্ণ পরিশোধিত', 'Fully Paid')
                      }
                      tone={activeSale.duePaisa > 0 ? 'warning' : 'positive'}
                    />
                  </View>
                </AppCard>

                <ThermalReceiptPreview
                  sale={activeSale}
                  format={activeFormat}
                  locale={receiptLocale}
                />

                <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                  <AppButton
                    label={t('common.share')}
                    variant="secondary"
                    leftIcon={
                      <Share2
                        size={16}
                        strokeWidth={1.5}
                        color={colors.textPrimary}
                      />
                    }
                    onPress={() => void handleShare()}
                    style={styles.halfBtn}
                  />
                  <AppButton
                    label={
                      activeFormat === 'pdf'
                        ? bi('PDF প্রিভিউ / সেভ', 'Save PDF')
                        : t('common.print')
                    }
                    leftIcon={
                      activeFormat === 'pdf' ? (
                        <FileText
                          size={16}
                          strokeWidth={1.5}
                          color={colors.primaryActionText}
                        />
                      ) : (
                        <Printer
                          size={16}
                          strokeWidth={1.5}
                          color={colors.primaryActionText}
                        />
                      )
                    }
                    onPress={handleSimulatedPrint}
                    style={styles.halfBtn}
                  />
                </View>
              </>
            )}
          </View>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  invoiceRow: {
    flexDirection: 'row',
  },
  invoiceChip: {
    borderWidth: 1,
    minWidth: 144,
    gap: 2,
  },
  chipTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
