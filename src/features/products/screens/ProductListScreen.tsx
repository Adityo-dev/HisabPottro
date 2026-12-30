import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import {
  ArrowUpDown,
  CheckSquare,
  FileSpreadsheet,
  FolderTree,
  Layers,
  Package,
  Plus,
  ScanBarcode,
  Tag,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSearchInput,
  AppSelect,
  AppText,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterBar,
  FLOATING_DOCK_CLEARANCE,
  LoadingState,
} from '@/components';
import { useBrandsQuery } from '@/features/brands/hooks/useBrands';
import { useCategoriesQuery } from '@/features/categories/hooks/useCategories';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import { BulkPriceSheet } from '../components/BulkPriceSheet';
import { ProductListCard } from '../components/ProductListCard';
import {
  useBulkArchiveMutation,
  useInfiniteProductsQuery,
} from '../hooks/useProducts';
import type {
  ProductListItem,
  ProductSortOption,
  ProductStockFilter,
} from '../types/product.types';

const STOCK_FILTER_OPTIONS = [
  { id: 'all', label: 'সব পণ্য' },
  { id: 'in_stock', label: 'পর্যাপ্ত' },
  { id: 'low', label: 'কম স্টক' },
  { id: 'out', label: 'স্টক শেষ' },
  { id: 'archived', label: 'আর্কাইভ' },
] as const;

const SORT_OPTIONS: { value: ProductSortOption; label: string }[] = [
  { value: 'name_asc', label: 'নাম (ক-হ)' },
  { value: 'price_asc', label: 'দাম: কম থেকে বেশি' },
  { value: 'price_desc', label: 'দাম: বেশি থেকে কম' },
  { value: 'stock_asc', label: 'স্টক: কম থেকে বেশি' },
  { value: 'newest', label: 'নতুন যোগ করা' },
];

export function ProductListScreen() {
  const router = useRouter();
  const { colors, layout, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [stockFilter, setStockFilter] = useState<ProductStockFilter>('all');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [brandId, setBrandId] = useState<string>('all');
  const [sort, setSort] = useState<ProductSortOption>('name_asc');

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [bulkArchiveConfirm, setBulkArchiveConfirm] = useState(false);

  const categoriesQuery = useCategoriesQuery();
  const brandsQuery = useBrandsQuery();
  const bulkArchiveMutation = useBulkArchiveMutation();

  const productsQuery = useInfiniteProductsQuery({
    search: debouncedSearch,
    categoryId: categoryId === 'all' ? null : categoryId,
    brandId: brandId === 'all' ? null : brandId,
    stockFilter,
    sort,
    pageSize: 20,
  });

  const items = useMemo(
    () => productsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [productsQuery.data]
  );
  const totalCount = productsQuery.data?.pages[0]?.totalCount ?? 0;

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'সব ক্যাটাগরি' },
      ...(categoriesQuery.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
      })),
    ],
    [categoriesQuery.data]
  );

  const brandOptions = useMemo(
    () => [
      { value: 'all', label: 'সব ব্র্যান্ড' },
      ...(brandsQuery.data ?? []).map((b) => ({
        value: b.id,
        label: b.name,
      })),
    ],
    [brandsQuery.data]
  );

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const handleSimulatedBarcodeScan = () => {
    setSearchInput('890100100001');
    showToast('বারকোড স্ক্যান (ডেমো): মিনিকেট চাল পাওয়া গেছে', 'info');
  };

  const handleBulkArchive = async () => {
    if (selectedIds.length === 0) return;
    try {
      const count = await bulkArchiveMutation.mutateAsync(selectedIds);
      showToast(`${toBengaliDigits(count)}টি পণ্য আর্কাইভ হয়েছে`, 'info');
      setBulkArchiveConfirm(false);
      exitSelectionMode();
    } catch {
      showToast('আর্কাইভ করা যায়নি', 'error');
    }
  };

  return (
    <AppScreen
      scroll={false}
      padded={false}
      header={
        <AppHeader
          title="পণ্য তালিকা"
          subtitle={`মোট ${toBengaliDigits(totalCount)}টি পণ্য`}
          rightAction={
            <View style={[styles.headerActions, { gap: spacing.xs }]}>
              <AppIconButton
                accessibilityLabel="একাধিক নির্বাচন"
                variant={selectionMode ? 'accent' : 'surface'}
                onPress={() => {
                  if (selectionMode) {
                    exitSelectionMode();
                  } else {
                    setSelectionMode(true);
                  }
                }}
                icon={
                  <CheckSquare
                    size={18}
                    strokeWidth={1.5}
                    color={
                      selectionMode ? colors.accentText : colors.textPrimary
                    }
                  />
                }
              />
              <AppButton
                label="নতুন পণ্য"
                size="sm"
                leftIcon={
                  <Plus
                    size={16}
                    strokeWidth={2}
                    color={colors.primaryActionText}
                  />
                }
                onPress={() => router.push(ROUTES.products.new)}
              />
            </View>
          }
        />
      }
    >
      <View
        style={[
          styles.controlsArea,
          {
            paddingHorizontal: layout.pagePadding,
            paddingTop: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <AppSearchInput
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="নাম, SKU বা বারকোড খুঁজুন"
          rightAction={
            <AppIconButton
              accessibilityLabel="বারকোড স্ক্যান (ডেমো)"
              variant="ghost"
              size={32}
              onPress={handleSimulatedBarcodeScan}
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

        <FilterBar<ProductStockFilter>
          options={STOCK_FILTER_OPTIONS}
          selectedId={stockFilter}
          onSelect={setStockFilter}
        />

        <View style={[styles.dropdownRow, { gap: spacing.sm }]}>
          <View style={styles.dropdownItem}>
            <AppSelect
              value={categoryId}
              options={categoryOptions}
              onChange={setCategoryId}
              searchable
              sheetTitle="ক্যাটাগরি ফিল্টার"
            />
          </View>
          <View style={styles.dropdownItem}>
            <AppSelect
              value={brandId}
              options={brandOptions}
              onChange={setBrandId}
              searchable
              sheetTitle="ব্র্যান্ড ফিল্টার"
            />
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.utilityRow, { gap: spacing.sm }]}
        >
          <AppButton
            label="স্টক ও ইনভেন্টরি"
            variant="secondary"
            size="sm"
            leftIcon={
              <Layers
                size={15}
                strokeWidth={1.5}
                color={colors.textSecondary}
              />
            }
            onPress={() => router.push(ROUTES.inventory.index)}
          />
          <AppButton
            label="ক্যাটাগরি"
            variant="secondary"
            size="sm"
            leftIcon={
              <FolderTree
                size={15}
                strokeWidth={1.5}
                color={colors.textSecondary}
              />
            }
            onPress={() => router.push(ROUTES.products.categories)}
          />
          <AppButton
            label="ব্র্যান্ড"
            variant="secondary"
            size="sm"
            leftIcon={
              <Tag size={15} strokeWidth={1.5} color={colors.textSecondary} />
            }
            onPress={() => router.push(ROUTES.products.brands)}
          />
          <AppButton
            label="CSV আমদানি/রপ্তানি"
            variant="secondary"
            size="sm"
            leftIcon={
              <FileSpreadsheet
                size={15}
                strokeWidth={1.5}
                color={colors.textSecondary}
              />
            }
            onPress={() => router.push(ROUTES.products.csv)}
          />
          <View style={styles.sortSelectWrap}>
            <AppSelect<ProductSortOption>
              value={sort}
              options={SORT_OPTIONS}
              onChange={setSort}
              sheetTitle="সাজানোর ক্রম"
            />
          </View>
        </ScrollView>

        {selectionMode ? (
          <View
            style={[
              styles.bulkBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderRadius: radius.md,
                padding: spacing.sm,
                gap: spacing.sm,
              },
            ]}
          >
            <AppText variant="secondary" weight="medium">
              {toBengaliDigits(selectedIds.length)}টি নির্বাচিত
            </AppText>
            <View style={[styles.bulkActions, { gap: spacing.xs }]}>
              <AppButton
                label="দাম আপডেট"
                size="sm"
                disabled={selectedIds.length === 0}
                leftIcon={
                  <ArrowUpDown
                    size={14}
                    strokeWidth={1.5}
                    color={colors.primaryActionText}
                  />
                }
                onPress={() => setBulkPriceOpen(true)}
              />
              <AppButton
                label="আর্কাইভ"
                variant="secondary"
                size="sm"
                disabled={selectedIds.length === 0}
                onPress={() => setBulkArchiveConfirm(true)}
              />
              <AppButton
                label="বাতিল"
                variant="ghost"
                size="sm"
                onPress={exitSelectionMode}
              />
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.listWrap}>
        {productsQuery.isLoading ? (
          <LoadingState label="পণ্য তালিকা লোড হচ্ছে" />
        ) : productsQuery.isError ? (
          <ErrorState
            title="পণ্য তালিকা লোড করা যায়নি"
            onRetry={() => void productsQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Package size={20} strokeWidth={1.5} color={colors.textMuted} />}
            title="কোনো পণ্য পাওয়া যায়নি"
            description="ফিল্টার পরিবর্তন করুন অথবা নতুন পণ্য যোগ করুন।"
            actionLabel="নতুন পণ্য যোগ করুন"
            onAction={() => router.push(ROUTES.products.new)}
          />
        ) : (
          <FlashList<ProductListItem>
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: layout.pagePadding,
              paddingTop: spacing.sm,
              paddingBottom: FLOATING_DOCK_CLEARANCE + spacing.md,
            }}
            ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
            onEndReachedThreshold={0.4}
            onEndReached={() => {
              if (productsQuery.hasNextPage && !productsQuery.isFetchingNextPage) {
                void productsQuery.fetchNextPage();
              }
            }}
            ListFooterComponent={
              productsQuery.isFetchingNextPage ? (
                <View style={{ paddingVertical: spacing.md }}>
                  <ActivityIndicator size="small" color={colors.accentText} />
                </View>
              ) : null
            }
            renderItem={({ item }) => (
              <ProductListCard
                item={item}
                selectionMode={selectionMode}
                selected={selectedIds.includes(item.id)}
                onPress={() => router.push(ROUTES.products.detail(item.id))}
                onToggleSelect={() => toggleSelectId(item.id)}
              />
            )}
          />
        )}
      </View>

      <BulkPriceSheet
        visible={bulkPriceOpen}
        selectedIds={selectedIds}
        onClose={() => setBulkPriceOpen(false)}
        onCompleted={() => {
          setBulkPriceOpen(false);
          exitSelectionMode();
        }}
      />

      <ConfirmDialog
        visible={bulkArchiveConfirm}
        title="নির্বাচিত পণ্য আর্কাইভ করবেন?"
        description={`${toBengaliDigits(selectedIds.length)}টি পণ্য আর্কাইভ তালিকায় সরানো হবে।`}
        confirmLabel="আর্কাইভ"
        destructive
        loading={bulkArchiveMutation.isPending}
        onConfirm={handleBulkArchive}
        onCancel={() => setBulkArchiveConfirm(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlsArea: {
    width: '100%',
  },
  dropdownRow: {
    flexDirection: 'row',
  },
  dropdownItem: {
    flex: 1,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortSelectWrap: {
    minWidth: 164,
  },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    flexWrap: 'wrap',
  },
  bulkActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listWrap: {
    flex: 1,
  },
});
