import { useRouter } from 'expo-router';
import {
  Minus,
  Plus,
  ReceiptText,
  ScanBarcode,
  ShoppingCart,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSearchInput,
  AppSegmentedTabs,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  FLOATING_DOCK_CLEARANCE,
  LoadingState,
} from '@/components';
import { useCategoriesQuery } from '@/features/categories/hooks/useCategories';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useCartStore } from '@/lib/stores/cart.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { calculateInvoiceTotals } from '@/lib/utils/calculations/sales.calculation';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import { BarcodeScanSheet } from '../components/BarcodeScanSheet';
import { PosCheckoutSheet } from '../components/PosCheckoutSheet';
import {
  usePosProductsQuery,
  useSalesHistoryQuery,
  useShopCheckoutSettingsQuery,
} from '../hooks/useSales';
import type { PosProductOption } from '../types/sales.types';

const MODE_TABS = [
  { id: 'pos', label: 'নতুন বিক্রি (POS)' },
  { id: 'history', label: 'বিক্রয় তালিকা' },
] as const;

const HISTORY_FILTERS = [
  { id: 'all', label: 'সকল' },
  { id: 'paid', label: 'পরিশোধিত' },
  { id: 'partial', label: 'আংশিক' },
  { id: 'due', label: 'বাকি' },
  { id: 'returned', label: 'রিটার্ন' },
] as const;

export function SalesScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const [mode, setMode] = useState<'pos' | 'history'>('pos');
  const [posSearch, setPosSearch] = useState('');
  const debouncedPosSearch = useDebounce(posSearch, 200);
  const [categoryId, setCategoryId] = useState<string>('all');

  const [historySearch, setHistorySearch] = useState('');
  const debouncedHistorySearch = useDebounce(historySearch, 250);
  const [historyFilter, setHistoryFilter] = useState<string>('all');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);

  const settingsQuery = useShopCheckoutSettingsQuery();
  const categoriesQuery = useCategoriesQuery();
  const posProductsQuery = usePosProductsQuery({
    search: debouncedPosSearch,
    categoryId: categoryId === 'all' ? null : categoryId,
  });
  const allPosProductsQuery = usePosProductsQuery();
  const historyQuery = useSalesHistoryQuery({
    search: debouncedHistorySearch,
    filter: historyFilter,
  });

  const allowNegativeStock = settingsQuery.data?.allowNegativeStock ?? false;

  const categoryFilterOptions = useMemo(
    () => [
      { id: 'all', label: 'সব পণ্য' },
      ...(categoriesQuery.data ?? []).slice(0, 12).map((c) => ({
        id: c.id,
        label: c.name,
      })),
    ],
    [categoriesQuery.data]
  );

  const cartTotals = useMemo(
    () =>
      calculateInvoiceTotals({
        lines: cartItems.map((entry) => ({
          quantity: entry.quantity,
          unitPricePaisa: entry.unitPricePaisa,
          lineDiscountPaisa: entry.discountPaisa,
        })),
      }),
    [cartItems]
  );

  const handleAddProduct = (product: PosProductOption) => {
    const existing = cartItems.find(
      (c) => c.productId === product.id && c.variantId === null
    );
    const nextQty = (existing?.quantity ?? 0) + 1;
    const factor =
      existing?.unitMode === 'pack' ? product.packConversionFactor : 1;

    if (!allowNegativeStock && nextQty * factor > product.currentStock) {
      showToast(`${product.name}-এর পর্যাপ্ত স্টক নেই`, 'error');
      return;
    }

    addItem({
      productId: product.id,
      variantId: null,
      name: product.name,
      baseUnit: product.baseUnit,
      packUnit: product.packUnit,
      packConversionFactor: product.packConversionFactor,
      unitMode: 'base',
      unitName: product.baseUnit,
      quantity: 1,
      unitPricePaisa: product.sellingPricePaisa,
      baseUnitSellingPricePaisa: product.sellingPricePaisa,
      baseUnitCostPricePaisa: product.purchasePricePaisa,
      availableBaseStock: product.currentStock,
      discountPaisa: 0,
    });
  };

  const posProducts = posProductsQuery.data ?? [];
  const salesHistory = historyQuery.data ?? [];

  return (
    <View style={styles.root}>
      <AppScreen
        hasTabBar
        contentContainerStyle={
          mode === 'pos' && cartItems.length > 0
            ? { paddingBottom: FLOATING_DOCK_CLEARANCE + 84 }
            : undefined
        }
        header={
          <AppHeader
            title="বিক্রি ও POS"
            subtitle={
              mode === 'pos'
                ? 'দ্রুত বিল ও রসিদ তৈরি'
                : 'পূর্বের বিক্রয় চালান ও রিটার্ন'
            }
          />
        }
      >
        <AppSegmentedTabs
          options={MODE_TABS}
          selectedId={mode}
          onSelect={setMode}
        />

        {mode === 'pos' ? (
          <View style={{ gap: spacing.md }}>
            <AppSearchInput
              value={posSearch}
              onChangeText={setPosSearch}
              placeholder="পণ্যের নাম, SKU বা বারকোড খুঁজুন"
              rightAction={
                <AppIconButton
                  accessibilityLabel="বারকোড স্ক্যান (ডেমো)"
                  variant="ghost"
                  size={32}
                  onPress={() => setScannerOpen(true)}
                  icon={
                    <ScanBarcode
                      size={18}
                      strokeWidth={1.5}
                      color={colors.textSecondary}
                    />
                  }
                />
              }
            />

            <FilterBar<string>
              options={categoryFilterOptions}
              selectedId={categoryId}
              onSelect={setCategoryId}
            />

            {posProductsQuery.isLoading ? (
              <LoadingState label="বিক্রয়ের পণ্য লোড হচ্ছে" />
            ) : posProductsQuery.isError ? (
              <ErrorState
                title="পণ্য লোড করা যায়নি"
                onRetry={() => void posProductsQuery.refetch()}
              />
            ) : posProducts.length === 0 ? (
              <EmptyState
                title="কোনো পণ্য পাওয়া যায়নি"
                description="সার্চ বা ক্যাটাগরি পরিবর্তন করে দেখুন।"
              />
            ) : (
              <View style={{ gap: spacing.sm }}>
                {posProducts.map((product) => {
                  const inCart = cartItems.find(
                    (c) => c.productId === product.id && c.variantId === null
                  );
                  const isOut = product.currentStock <= 0;
                  const isLow =
                    product.currentStock > 0 &&
                    product.currentStock <= product.minStock;

                  return (
                    <AppCard key={product.id} padding="md">
                      <View style={styles.posRow}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <AppText
                            variant="body"
                            weight="semibold"
                            numberOfLines={1}
                          >
                            {product.name}
                          </AppText>
                          <View style={[styles.posMeta, { gap: spacing.xs }]}>
                            <CurrencyText
                              paisa={product.sellingPricePaisa}
                              weight="semibold"
                              color="accent"
                            />
                            <AppText variant="caption" color="muted">
                              / {product.baseUnit}
                            </AppText>
                            <AppBadge
                              label={
                                isOut
                                  ? 'স্টক শেষ'
                                  : formatQuantity(
                                      product.currentStock,
                                      product.baseUnit
                                    )
                              }
                              tone={
                                isOut
                                  ? 'negative'
                                  : isLow
                                    ? 'warning'
                                    : 'positive'
                              }
                            />
                          </View>
                        </View>

                        {inCart ? (
                          <View style={[styles.stepper, { gap: spacing.xs }]}>
                            <AppIconButton
                              accessibilityLabel="পরিমাণ কমান"
                              variant="surface"
                              size={34}
                              onPress={() =>
                                updateQuantity(
                                  product.id,
                                  null,
                                  inCart.quantity - 1
                                )
                              }
                              icon={
                                <Minus
                                  size={14}
                                  strokeWidth={1.6}
                                  color={colors.textPrimary}
                                />
                              }
                            />
                            <AppText
                              variant="body"
                              weight="semibold"
                              style={styles.cartQtyLabel}
                            >
                              {toBengaliDigits(inCart.quantity)}
                            </AppText>
                            <AppIconButton
                              accessibilityLabel="পরিমাণ বাড়ান"
                              variant="accent"
                              size={34}
                              onPress={() => handleAddProduct(product)}
                              icon={
                                <Plus
                                  size={14}
                                  strokeWidth={1.8}
                                  color={colors.heroAccentText}
                                />
                              }
                            />
                          </View>
                        ) : (
                          <AppButton
                            label="যোগ করুন"
                            size="sm"
                            variant={isOut && !allowNegativeStock ? 'secondary' : 'primary'}
                            disabled={isOut && !allowNegativeStock}
                            onPress={() => handleAddProduct(product)}
                          />
                        )}
                      </View>
                    </AppCard>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            <AppSearchInput
              value={historySearch}
              onChangeText={setHistorySearch}
              placeholder="চালান নম্বর বা কাস্টমারের নাম খুঁজুন"
            />

            <FilterBar<string>
              options={HISTORY_FILTERS}
              selectedId={historyFilter}
              onSelect={setHistoryFilter}
            />

            {historyQuery.isLoading ? (
              <LoadingState label="বিক্রয় তালিকা লোড হচ্ছে" />
            ) : historyQuery.isError ? (
              <ErrorState
                title="বিক্রয় তালিকা লোড করা যায়নি"
                onRetry={() => void historyQuery.refetch()}
              />
            ) : salesHistory.length === 0 ? (
              <EmptyState
                icon={
                  <ReceiptText
                    size={20}
                    strokeWidth={1.5}
                    color={colors.textMuted}
                  />
                }
                title="কোনো বিক্রি পাওয়া যায়নি"
                description="নতুন বিক্রি তৈরি করলে এখানে চালান দেখা যাবে।"
              />
            ) : (
              <View style={{ gap: spacing.sm }}>
                {salesHistory.map((sale) => (
                  <Pressable
                    key={sale.id}
                    accessibilityRole="button"
                    onPress={() => router.push(ROUTES.sales.detail(sale.id))}
                    style={({ pressed }) => [
                      { opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <AppCard padding="md">
                      <View style={{ gap: spacing.xs }}>
                        <View style={styles.historyTop}>
                          <View style={{ flex: 1, gap: 2 }}>
                            <AppText variant="body" weight="semibold">
                              {sale.invoiceNo} · {sale.customerName}
                            </AppText>
                            <AppText variant="caption" color="muted">
                              {formatDateTimeBn(sale.soldAt)} ·{' '}
                              {toBengaliDigits(sale.itemCount)}টি আইটেম
                            </AppText>
                          </View>
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <CurrencyText
                              paisa={sale.grandTotalPaisa}
                              weight="semibold"
                            />
                            <AppBadge
                              label={
                                sale.status === 'returned'
                                  ? 'রিটার্ন'
                                  : sale.paymentStatus === 'paid'
                                    ? 'পরিশোধিত'
                                    : sale.paymentStatus === 'partial'
                                      ? 'আংশিক'
                                      : 'বাকি'
                              }
                              tone={
                                sale.status === 'returned'
                                  ? 'neutral'
                                  : sale.paymentStatus === 'paid'
                                    ? 'positive'
                                    : sale.paymentStatus === 'partial'
                                      ? 'warning'
                                      : 'negative'
                              }
                            />
                          </View>
                        </View>
                        {sale.duePaisa > 0 ? (
                          <AppText variant="caption" color="negative">
                            বাকি:{' '}
                            <CurrencyText
                              paisa={sale.duePaisa}
                              variant="caption"
                              color="negative"
                              weight="medium"
                            />
                          </AppText>
                        ) : null}
                      </View>
                    </AppCard>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}
      </AppScreen>

      {mode === 'pos' && cartItems.length > 0 ? (
        <View
          style={[
            styles.floatingCheckoutWrap,
            {
              bottom: FLOATING_DOCK_CLEARANCE + spacing.xs,
              paddingHorizontal: spacing.lg,
            },
          ]}
        >
          <View
            style={[
              styles.checkoutBar,
              {
                backgroundColor: colors.heroBg,
                borderColor: colors.heroBorder,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <AppText
                variant="caption"
                style={{ color: colors.heroTextMuted }}
              >
                {toBengaliDigits(cartItems.length)}টি পণ্য নির্বাচিত
              </AppText>
              <CurrencyText
                paisa={cartTotals.grandTotalPaisa}
                variant="title"
                weight="semibold"
                style={{ color: colors.heroText }}
              />
            </View>
            <AppButton
              label="কার্ট ও বিল"
              variant="accent"
              size="sm"
              leftIcon={
                <ShoppingCart
                  size={15}
                  strokeWidth={1.8}
                  color={colors.heroAccentText}
                />
              }
              onPress={() => setCheckoutOpen(true)}
            />
          </View>
        </View>
      ) : null}

      <BarcodeScanSheet
        visible={scannerOpen}
        products={allPosProductsQuery.data ?? []}
        onSelectProduct={(prod) => {
          handleAddProduct(prod);
          showToast(`${prod.name} কার্টে যোগ হয়েছে`, 'success');
        }}
        onClose={() => setScannerOpen(false)}
      />

      <PosCheckoutSheet
        visible={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onSaleCreated={(saleId) => {
          setMode('history');
          router.push(ROUTES.sales.detail(saleId));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  posRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  posMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartQtyLabel: {
    minWidth: 24,
    textAlign: 'center',
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  floatingCheckoutWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  checkoutBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 12,
  },
});
