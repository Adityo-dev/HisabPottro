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
import { useAppTheme } from '@/lib/theme';
import type { StockMovementType } from '@/lib/types/common.types';
import { formatDateBn, formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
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

const VIEW_TABS = [
  { id: 'stock', label: 'বর্তমান স্টক' },
  { id: 'movements', label: 'মুভমেন্ট ইতিহাস' },
] as const;

const STOCK_FILTER_CHIPS = [
  { id: 'all', label: 'সব পণ্য' },
  { id: 'low', label: 'কম স্টক' },
  { id: 'out', label: 'স্টক শেষ' },
  { id: 'expiring', label: 'মেয়াদ সতর্কতা' },
  { id: 'in_stock', label: 'পর্যাপ্ত' },
] as const;

const MOVEMENT_FILTER_CHIPS = [
  { id: 'all', label: 'সব ধরন' },
  { id: 'SALE', label: 'বিক্রি' },
  { id: 'PURCHASE', label: 'ক্রয়' },
  { id: 'ADJUSTMENT', label: 'সমন্বয়' },
  { id: 'TRANSFER', label: 'ট্রান্সফার' },
  { id: 'RETURN', label: 'রিটার্ন' },
] as const;

const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  OPENING: 'প্রারম্ভিক স্টক',
  PURCHASE: 'পণ্য ক্রয়',
  SALE: 'পণ্য বিক্রি',
  RETURN_IN: 'বিক্রি রিটার্ন',
  RETURN_OUT: 'ক্রয় রিটার্ন',
  ADJUSTMENT_IN: 'স্টক বৃদ্ধি',
  ADJUSTMENT_OUT: 'স্টক সমন্বয় (-)',
  TRANSFER_IN: 'ট্রান্সফার জমা',
  TRANSFER_OUT: 'ট্রান্সফার প্রেরণ',
};

export function InventoryScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();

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
          title="ইনভেন্টরি ও স্টক"
          subtitle="স্টক ভ্যালুয়েশন, সমন্বয় ও ট্রান্সফার"
          showBack
        />
      }
    >
      <View style={[styles.kpiGrid, { gap: spacing.sm }]}>
        <AppStatCard
          label="ক্রয়মূল্যে স্টক ভ্যালু"
          amountPaisa={valuation?.totalCostValuePaisa ?? 0}
          style={styles.kpiHalf}
        />
        <AppStatCard
          label="বিক্রয়মূল্যে স্টক ভ্যালু"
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
            কম স্টক
          </AppText>
          <AppText variant="title" weight="semibold" color="warning">
            {toBengaliDigits(valuation?.lowStockCount ?? 0)}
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
            স্টক শেষ
          </AppText>
          <AppText variant="title" weight="semibold" color="negative">
            {toBengaliDigits(valuation?.outOfStockCount ?? 0)}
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
            সম্ভাব্য লাভ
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
        options={VIEW_TABS}
        selectedId={viewMode}
        onSelect={setViewMode}
      />

      <AppSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={
          viewMode === 'stock'
            ? 'পণ্য, SKU বা বারকোড খুঁজুন'
            : 'পণ্য, ব্যাচ বা নোট খুঁজুন'
        }
      />

      {viewMode === 'stock' ? (
        <View style={{ gap: spacing.md }}>
          <FilterBar<InventoryFilterStatus>
            options={STOCK_FILTER_CHIPS}
            selectedId={stockFilter}
            onSelect={setStockFilter}
          />

          {overviewQuery.isLoading ? (
            <LoadingState label="স্টক তালিকা লোড হচ্ছে" />
          ) : overviewQuery.isError ? (
            <ErrorState
              title="ইনভেন্টরি লোড করা যায়নি"
              onRetry={() => void overviewQuery.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Layers size={20} strokeWidth={1.5} color={colors.textMuted} />}
              title="কোনো স্টক পণ্য পাওয়া যায়নি"
              description="ফিল্টার বা সার্চ পরিবর্তন করে দেখুন।"
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title={`স্টক তালিকা (${toBengaliDigits(items.length)})`}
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
                              ? 'স্টক শেষ'
                              : formatQuantity(item.currentStock, item.baseUnit)
                          }
                          tone={badgeTone}
                        />
                      </Pressable>

                      <View style={styles.metaRow}>
                        <AppText variant="caption" color="secondary">
                          স্টক ভ্যালু:{' '}
                          <CurrencyText
                            paisa={item.stockValueCostPaisa}
                            variant="caption"
                            weight="medium"
                            color="primary"
                          />
                        </AppText>
                        <AppText variant="caption" color="muted">
                          ন্যূনতম: {formatQuantity(item.minStock, item.baseUnit)}
                        </AppText>
                      </View>

                      {item.trackExpiry && item.nearestExpiryDate ? (
                        <AppText variant="caption" color="warning">
                          মেয়াদ: {formatDateBn(item.nearestExpiryDate)}
                          {item.nearestBatchNumber
                            ? ` · ব্যাচ ${item.nearestBatchNumber}`
                            : ''}
                        </AppText>
                      ) : null}

                      <AppDivider />

                      <View style={[styles.actionRow, { gap: spacing.sm }]}>
                        <AppButton
                          label="সমন্বয়"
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
                          label="ট্রান্সফার"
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
                          label="বিস্তারিত"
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
            options={MOVEMENT_FILTER_CHIPS}
            selectedId={movementFilter}
            onSelect={setMovementFilter}
          />

          {movementsQuery.isLoading ? (
            <LoadingState label="মুভমেন্ট ইতিহাস লোড হচ্ছে" />
          ) : movementsQuery.isError ? (
            <ErrorState
              title="ইতিহাস লোড করা যায়নি"
              onRetry={() => void movementsQuery.refetch()}
            />
          ) : movements.length === 0 ? (
            <EmptyState
              title="কোনো স্টক মুভমেন্ট নেই"
              description="পণ্য ক্রয়, বিক্রি বা সমন্বয়ের তথ্য এখানে দেখা যাবে।"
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
                            {MOVEMENT_LABELS[mov.movementType]} ·{' '}
                            {formatDateTimeBn(mov.createdAt)}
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
                          {mov.batchNumber ? ` · ব্যাচ ${mov.batchNumber}` : ''}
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
