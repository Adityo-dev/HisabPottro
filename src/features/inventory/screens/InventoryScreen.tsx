import { useRouter } from 'expo-router';
import {
  ArrowLeftRight,
  ArrowRight,
  Layers,
  SlidersHorizontal,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSectionHeader,
  AppSegmentedTabs,
  AppStatCard,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
} from '@/components';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import type { StockMovementType } from '@/lib/types/common.types';
import { formatDateBn, formatDateTimeBn } from '@/lib/utils/date';
import { formatQuantity } from '@/lib/utils/number';

import { StockAdjustmentSheet } from '../components/StockAdjustmentSheet';
import { StockTransferSheet } from '../components/StockTransferSheet';
import {
  useInventoryMovementsQuery,
  useInventoryOverviewQuery,
} from '../hooks/useInventory';
import type {
  InventoryFilterStatus,
  InventoryItemSummary,
} from '../types/inventory.types';

export function InventoryScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const { bi, locale, digits } = useTranslation();

  const viewTabs = [
    { id: 'stock' as const, label: bi('বর্তমান স্টক', 'Current Stock') },
    { id: 'movements' as const, label: bi('মুভমেন্ট ইতিহাস', 'Movement History') },
  ] as const;

  const stockFilterChips: readonly { id: InventoryFilterStatus; label: string }[] = [
    { id: 'all', label: bi('সব পণ্য', 'All') },
    { id: 'low', label: bi('কম স্টক', 'Low Stock') },
    { id: 'out', label: bi('স্টক শেষ', 'Out of Stock') },
    { id: 'expiring', label: bi('মেয়াদ সতর্কতা', 'Expiring') },
    { id: 'in_stock', label: bi('পর্যাপ্ত', 'In Stock') },
  ];

  const movementFilterChips = [
    { id: 'all', label: bi('সব ধরন', 'All Types') },
    { id: 'SALE', label: bi('বিক্রি', 'Sales') },
    { id: 'PURCHASE', label: bi('ক্রয়', 'Purchases') },
    { id: 'ADJUSTMENT', label: bi('সমন্বয়', 'Adjustment') },
    { id: 'TRANSFER', label: bi('ট্রান্সফার', 'Transfer') },
    { id: 'RETURN', label: bi('রিটার্ন', 'Return') },
  ] as const;

  const movementLabels: Record<StockMovementType, string> = {
    OPENING: bi('প্রারম্ভিক স্টক', 'Opening Stock'),
    PURCHASE: bi('পণ্য ক্রয়', 'Purchase'),
    SALE: bi('পণ্য বিক্রি', 'Sale'),
    RETURN_IN: bi('বিক্রি রিটার্ন', 'Sale Return'),
    RETURN_OUT: bi('ক্রয় রিটার্ন', 'Purchase Return'),
    ADJUSTMENT_IN: bi('স্টক বৃদ্ধি', 'Stock Increase'),
    ADJUSTMENT_OUT: bi('স্টক সমন্বয় (-)', 'Stock Decrease (-)'),
    TRANSFER_IN: bi('ট্রান্সফার জমা', 'Transfer In'),
    TRANSFER_OUT: bi('ট্রান্সফার প্রেরণ', 'Transfer Out'),
  };

  const [viewMode, setViewMode] = useState<'stock' | 'movements'>('stock');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [stockFilter, setStockFilter] = useState<InventoryFilterStatus>('all');
  const [movementFilter, setMovementFilter] = useState<string>('all');

  const [adjustProduct, setAdjustProduct] =
    useState<InventoryItemSummary | null>(null);
  const [transferProduct, setTransferProduct] =
    useState<InventoryItemSummary | null>(null);

  const overviewQuery = useInventoryOverviewQuery({
    search: debouncedSearch,
    filter: stockFilter,
  });

  const movementsQuery = useInventoryMovementsQuery({
    search: debouncedSearch,
    movementFilter,
  });

  const valuation = overviewQuery.data?.valuation;
  const items = overviewQuery.data?.items ?? [];
  const movements = movementsQuery.data ?? [];

  return (
    <AppScreen
      header={
        <AppHeader
          title={bi('ইনভেন্টরি ও স্টক', 'Inventory & Stock')}
          subtitle={bi('স্টক ভ্যালুয়েশন, সমন্বয় ও ট্রান্সফার', 'Stock valuation, adjustments & transfers')}
          showBack
        />
      }
    >
      <View style={[styles.kpiGrid, { gap: spacing.sm }]}>
        <AppStatCard
          label={bi('ক্রয়মূল্যে স্টক ভ্যালু', 'Stock Value (Cost)')}
          amountPaisa={valuation?.totalCostValuePaisa ?? 0}
          style={styles.kpiHalf}
        />
        <AppStatCard
          label={bi('বিক্রয়মূল্যে স্টক ভ্যালু', 'Stock Value (Sale)')}
          amountPaisa={valuation?.totalSellingValuePaisa ?? 0}
          valueColor="positive"
          style={styles.kpiHalf}
        />
      </View>

      <View style={[styles.summaryStrip, { gap: spacing.sm }]}>
        <View
          style={[
            styles.miniStat,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="caption" color="muted">
            {bi('কম স্টক', 'Low Stock')}
          </AppText>
          <AppText variant="title" weight="semibold" color="warning">
            {digits(valuation?.lowStockCount ?? 0)}
          </AppText>
        </View>
        <View
          style={[
            styles.miniStat,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="caption" color="muted">
            {bi('স্টক শেষ', 'Out of Stock')}
          </AppText>
          <AppText variant="title" weight="semibold" color="negative">
            {digits(valuation?.outOfStockCount ?? 0)}
          </AppText>
        </View>
        <View
          style={[
            styles.miniStat,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="caption" color="muted">
            {bi('সম্ভাব্য লাভ', 'Est. Margin')}
          </AppText>
          <CurrencyText
            paisa={valuation?.potentialProfitPaisa ?? 0}
            variant="secondary"
            weight="semibold"
            color="positive"
          />
        </View>
      </View>

      <AppSegmentedTabs
        options={viewTabs}
        selectedId={viewMode}
        onSelect={setViewMode}
      />

      <AppSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={
          viewMode === 'stock'
            ? bi('পণ্য, SKU বা বারকোড খুঁজুন', 'Search item, SKU, or barcode')
            : bi('পণ্য, ব্যাচ বা নোট খুঁজুন', 'Search item, batch, or note')
        }
      />

      {viewMode === 'stock' ? (
        <View style={{ gap: spacing.md }}>
          <FilterBar<InventoryFilterStatus>
            options={stockFilterChips}
            selectedId={stockFilter}
            onSelect={setStockFilter}
          />

          {overviewQuery.isLoading ? (
            <LoadingState label={bi('স্টক তালিকা লোড হচ্ছে', 'Loading inventory...')} />
          ) : overviewQuery.isError ? (
            <ErrorState
              title={bi('ইনভেন্টরি লোড করা যায়নি', 'Failed to load inventory')}
              onRetry={() => void overviewQuery.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Layers size={20} strokeWidth={1.5} color={colors.textMuted} />}
              title={bi('কোনো স্টক পণ্য পাওয়া যায়নি', 'No stock items found')}
              description={bi('ফিল্টার বা সার্চ পরিবর্তন করে দেখুন।', 'Try another filter or search query.')}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title={bi(
                  `স্টক তালিকা (${digits(items.length)})`,
                  `Stock List (${digits(items.length)})`
                )}
              />
              {items.map((item) => {
                const isOut = item.currentStock <= 0;
                const isLow =
                  item.currentStock > 0 && item.currentStock <= item.minStock;
                const badgeTone = isOut
                  ? 'negative'
                  : isLow
                    ? 'warning'
                    : 'positive';

                return (
                  <AppCard key={item.id} padding="md">
                    <View style={{ gap: spacing.sm }}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${item.name} ${bi('বিস্তারিত', 'Details')}`}
                        onPress={() =>
                          router.push(ROUTES.products.detail(item.id))
                        }
                        style={styles.itemTopRow}
                      >
                        <View style={{ flex: 1, gap: 2 }}>
                          <AppText
                            variant="body"
                            weight="semibold"
                            numberOfLines={1}
                          >
                            {item.name}
                          </AppText>
                          <AppText
                            variant="caption"
                            color="muted"
                            numberOfLines={1}
                          >
                            {item.categoryName} · {item.sku}
                          </AppText>
                        </View>
                        <AppBadge
                          label={
                            isOut
                              ? bi('স্টক শেষ', 'Out of stock')
                              : formatQuantity(item.currentStock, item.baseUnit)
                          }
                          tone={badgeTone}
                        />
                      </Pressable>

                      <View style={styles.metaRow}>
                        <AppText variant="caption" color="secondary">
                          {bi('স্টক ভ্যালু: ', 'Stock Value: ')}
                          <CurrencyText
                            paisa={item.stockValueCostPaisa}
                            variant="caption"
                            weight="medium"
                            color="primary"
                          />
                        </AppText>
                        <AppText variant="caption" color="muted">
                          {bi('ন্যূনতম: ', 'Min: ')}
                          {formatQuantity(item.minStock, item.baseUnit)}
                        </AppText>
                      </View>

                      {item.trackExpiry && item.nearestExpiryDate ? (
                        <AppText variant="caption" color="warning">
                          {bi('মেয়াদ: ', 'Expiry: ')}
                          {formatDateBn(item.nearestExpiryDate, false, locale)}
                          {item.nearestBatchNumber
                            ? bi(` · ব্যাচ ${item.nearestBatchNumber}`, ` · Batch ${item.nearestBatchNumber}`)
                            : ''}
                        </AppText>
                      ) : null}

                      <AppDivider />

                      <View style={[styles.actionRow, { gap: spacing.sm }]}>
                        <AppButton
                          label={bi('সমন্বয়', 'Adjust')}
                          variant="secondary"
                          size="sm"
                          leftIcon={
                            <SlidersHorizontal
                              size={14}
                              strokeWidth={1.5}
                              color={colors.textPrimary}
                            />
                          }
                          onPress={() => setAdjustProduct(item)}
                          style={styles.actionBtn}
                        />
                        <AppButton
                          label={bi('ট্রান্সফার', 'Transfer')}
                          variant="secondary"
                          size="sm"
                          leftIcon={
                            <ArrowLeftRight
                              size={14}
                              strokeWidth={1.5}
                              color={colors.textPrimary}
                            />
                          }
                          onPress={() => setTransferProduct(item)}
                          style={styles.actionBtn}
                        />
                        <AppButton
                          label={bi('বিস্তারিত', 'Details')}
                          variant="ghost"
                          size="sm"
                          rightIcon={
                            <ArrowRight
                              size={14}
                              strokeWidth={1.5}
                              color={colors.accentText}
                            />
                          }
                          onPress={() =>
                            router.push(ROUTES.products.detail(item.id))
                          }
                        />
                      </View>
                    </View>
                  </AppCard>
                );
              })}
            </View>
          )}
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <FilterBar<string>
            options={movementFilterChips}
            selectedId={movementFilter}
            onSelect={setMovementFilter}
          />

          {movementsQuery.isLoading ? (
            <LoadingState label={bi('মুভমেন্ট ইতিহাস লোড হচ্ছে', 'Loading movement history...')} />
          ) : movementsQuery.isError ? (
            <ErrorState
              title={bi('ইতিহাস লোড করা যায়নি', 'Failed to load history')}
              onRetry={() => void movementsQuery.refetch()}
            />
          ) : movements.length === 0 ? (
            <EmptyState
              title={bi('কোনো স্টক মুভমেন্ট নেই', 'No stock movements')}
              description={bi(
                'পণ্য ক্রয়, বিক্রি বা সমন্বয়ের তথ্য এখানে দেখা যাবে।',
                'Purchases, sales, and adjustments will appear here.'
              )}
            />
          ) : (
            <AppCard padding="none">
              {movements.map((mov, idx) => {
                const isPositive = mov.quantityDelta >= 0;
                const qtyText = `${isPositive ? '+' : '-'}${formatQuantity(
                  Math.abs(mov.quantityDelta),
                  mov.baseUnit
                )}`;

                return (
                  <React.Fragment key={mov.id}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${mov.productName} ${movementLabels[mov.movementType]}`}
                      onPress={() =>
                        router.push(ROUTES.products.detail(mov.productId))
                      }
                      style={[
                        styles.movementRow,
                        {
                          paddingHorizontal: spacing.lg,
                          paddingVertical: spacing.md,
                          gap: spacing.xs,
                        },
                      ]}
                    >
                      <View style={styles.movementTop}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <AppText
                            variant="body"
                            weight="medium"
                            numberOfLines={1}
                          >
                            {mov.productName}
                          </AppText>
                          <AppText variant="caption" color="muted">
                            {movementLabels[mov.movementType]} ·{' '}
                            {formatDateTimeBn(mov.createdAt, locale)}
                          </AppText>
                        </View>
                        <AppBadge
                          label={qtyText}
                          tone={isPositive ? 'positive' : 'neutral'}
                        />
                      </View>
                      {mov.note || mov.batchNumber ? (
                        <AppText
                          variant="caption"
                          color="secondary"
                          numberOfLines={1}
                        >
                          {mov.note ?? ''}
                          {mov.batchNumber
                            ? bi(` · ব্যাচ ${mov.batchNumber}`, ` · Batch ${mov.batchNumber}`)
                            : ''}
                        </AppText>
                      ) : null}
                    </Pressable>
                    {idx < movements.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                );
              })}
            </AppCard>
          )}
        </View>
      )}

      <StockAdjustmentSheet
        visible={adjustProduct !== null}
        product={adjustProduct}
        onClose={() => setAdjustProduct(null)}
      />

      <StockTransferSheet
        visible={transferProduct !== null}
        product={transferProduct}
        onClose={() => setTransferProduct(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: 'row',
  },
  kpiHalf: {
    flex: 1,
  },
  summaryStrip: {
    flexDirection: 'row',
  },
  miniStat: {
    flex: 1,
    borderWidth: 1,
    gap: 2,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    flex: 1,
  },
  movementRow: {
    flexDirection: 'column',
  },
  movementTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
