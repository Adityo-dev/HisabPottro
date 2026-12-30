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
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import {
  buildReceiptShareMessage,
  RECEIPT_FORMAT_TABS,
  ThermalReceiptPreview,
  type ReceiptPaperFormat,
} from '../components/ThermalReceiptPreview';

export function ReceiptsCenterScreen() {
  const { colors, radius, spacing } = useAppTheme();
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
        ? `${activeSale.invoiceNo} PDF চালান ডাউনলোড প্রস্তুত (ডেমো)`
        : `${activeSale.invoiceNo} (${activeFormat}mm) থার্মাল প্রিন্টারে পাঠানো হয়েছে (ডেমো)`;
    showToast(msg, 'success');
  };

  const handleShare = async () => {
    if (!activeSale) return;
    try {
      await Share.share({
        message: buildReceiptShareMessage(activeSale, activeFormat),
      });
    } catch {
      showToast('রসিদ শেয়ার করা যায়নি', 'error');
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title="রসিদ ও প্রিন্ট কেন্দ্র"
          subtitle="৫৮ মিমি, ৮০ মিমি থার্মাল ও PDF চালান প্রিভিউ"
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title="বিক্রয় চালান নির্বাচন"
            rightSlot={
              <AppText variant="caption" color="muted" tabular>
                প্রিন্ট মাপ: {toBengaliDigits(settingsQuery.data?.receiptWidthMm ?? 58)} মিমি
              </AppText>
            }
          />

          <AppSearchInput
            value={search}
            onChangeText={setSearch}
            placeholder="চালান নম্বর বা কাস্টমারের নাম খুঁজুন"
          />

          {salesQuery.isLoading ? (
            <LoadingState label="বিক্রয় চালান লোড হচ্ছে..." />
          ) : salesQuery.isError ? (
            <ErrorState
              title="চালান লোড করা যায়নি"
              onRetry={() => void salesQuery.refetch()}
            />
          ) : (salesList ?? []).length === 0 ? (
            <EmptyState
              title="কোনো বিক্রয় চালান নেই"
              description="নতুন বিক্রি সম্পন্ন করলে এখানে রসিদ প্রিভিউ দেখা যাবে।"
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
              title="রসিদ লেআউট ও প্রিন্ট"
              rightSlot={
                activeSale ? (
                  <AppText variant="caption" color="muted" tabular>
                    {activeSale.invoiceNo} · {formatDateTimeBn(activeSale.soldAt)}
                  </AppText>
                ) : null
              }
            />

            <AppSegmentedTabs
              options={RECEIPT_FORMAT_TABS}
              selectedId={activeFormat}
              onSelect={setOverrideFormat}
            />

            {saleDetailQuery.isLoading ? (
              <LoadingState label="রসিদ প্রস্তুত হচ্ছে..." />
            ) : !activeSale ? (
              <EmptyState
                title="চালানের তথ্য পাওয়া যায়নি"
                description="দয়া করে অন্য একটি চালান বেছে নিন।"
              />
            ) : (
              <>
                <AppCard padding="sm">
                  <View style={styles.statusBanner}>
                    <AppText variant="caption" color="secondary">
                      পেপার মোড:{' '}
                      {activeFormat === 'pdf'
                        ? 'A4 অফিসিয়াল PDF'
                        : `${toBengaliDigits(activeFormat)} মিমি থার্মাল`}
                    </AppText>
                    <AppBadge
                      label={
                        activeSale.duePaisa > 0 ? 'বাকি রয়েছে' : 'সম্পূর্ণ পরিশোধিত'
                      }
                      tone={activeSale.duePaisa > 0 ? 'warning' : 'positive'}
                    />
                  </View>
                </AppCard>

                <ThermalReceiptPreview
                  sale={activeSale}
                  format={activeFormat}
                />

                <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                  <AppButton
                    label="শেয়ার করুন"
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
                    label={activeFormat === 'pdf' ? 'PDF প্রিভিউ / সেভ' : 'প্রিন্ট করুন'}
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
