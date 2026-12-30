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
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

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

export function ProductListScreen() {
  const router = useRouter();
  const { colors, layout, radius, spacing } = useAppTheme();
  const { bi, t, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const stockFilterOptions = [
    { id: 'all' as const, label: bi('সব পণ্য', 'All Products') },
    { id: 'in_stock' as const, label: bi('পর্যাপ্ত', 'In Stock') },
    { id: 'low' as const, label: bi('কম স্টক', 'Low Stock') },
    { id: 'out' as const, label: bi('স্টক শেষ', 'Out of Stock') },
    { id: 'archived' as const, label: bi('আর্কাইভ', 'Archived') },
  ] as const;

  const sortOptions: { value: ProductSortOption; label: string }[] = [
    { value: 'name_asc', label: bi('নাম (ক-হ)', 'Name (A-Z)') },
    { value: 'price_asc', label: bi('দাম: কম থেকে বেশি', 'Price: Low to High') },
    { value: 'price_desc', label: bi('দাম: বেশি থেকে কম', 'Price: High to Low') },
    { value: 'stock_asc', label: bi('স্টক: কম থেকে বেশি', 'Stock: Low to High') },
    { value: 'newest', label: bi('নতুন যোগ করা', 'Newest') },
  ];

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
      { value: 'all', label: bi('সব ক্যাটাগরি', 'All Categories') },
      ...(categoriesQuery.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
      })),
    ],
    [categoriesQuery.data, bi]
  );

  const brandOptions = useMemo(
    () => [
      { value: 'all', label: bi('সব ব্র্যান্ড', 'All Brands') },
      ...(brandsQuery.data ?? []).map((b) => ({
        value: b.id,
        label: b.name,
      })),
    ],
    [brandsQuery.data, bi]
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
    showToast(
      bi(
        'বারকোড স্ক্যান (ডেমো): মিনিকেট চাল পাওয়া গেছে',
        'Barcode scan (demo): Miniket Rice matched'
      ),
      'info'
    );
  };

  const handleBulkArchive = async () => {
    if (selectedIds.length === 0) return;
    try {
      const count = await bulkArchiveMutation.mutateAsync(selectedIds);
      showToast(
        bi(`${digits(count)}টি পণ্য আর্কাইভ হয়েছে`, `${digits(count)} products archived`),
        'info'
      );
      setBulkArchiveConfirm(false);
      exitSelectionMode();
    } catch {
      showToast(bi('আর্কাইভ করা যায়নি', 'Failed to archive'), 'error');
    }
  };

  return (
    <AppScreen
      scroll={false}
      padded={false}
      header={
        <AppHeader
          title={bi('পণ্য তালিকা', 'Products')}
          subtitle={bi(`মোট ${digits(totalCount)}টি পণ্য`, `${digits(totalCount)} products total`)}
          rightAction={
            <View style={[styles.headerActions, { gap: spacing.xs }]}>
              <AppIconButton
                accessibilityLabel={bi('একাধিক নির্বাচন', 'Bulk Select')}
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
                label={bi('নতুন পণ্য', 'New Product')}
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
          placeholder={bi('নাম, SKU বা বারকোড খুঁজুন', 'Search name, SKU, or barcode')}
          rightAction={
            <AppIconButton
              accessibilityLabel={bi('বারকোড স্ক্যান (ডেমো)', 'Barcode scan (demo)')}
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
          options={stockFilterOptions}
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
              sheetTitle={bi('ক্যাটাগরি ফিল্টার', 'Filter Category')}
            />
          </View>
          <View style={styles.dropdownItem}>
            <AppSelect
              value={brandId}
              options={brandOptions}
              onChange={setBrandId}
              searchable
              sheetTitle={bi('ব্র্যান্ড ফিল্টার', 'Filter Brand')}
            />
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.utilityRow, { gap: spacing.sm }]}
        >
          <AppButton
            label={bi('স্টক ও ইনভেন্টরি', 'Stock & Inventory')}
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
            label={bi('ক্যাটাগরি', 'Categories')}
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
            label={bi('ব্র্যান্ড', 'Brands')}
            variant="secondary"
            size="sm"
            leftIcon={
              <Tag size={15} strokeWidth={1.5} color={colors.textSecondary} />
            }
            onPress={() => router.push(ROUTES.products.brands)}
          />
          <AppButton
            label={bi('CSV আমদানি/রপ্তানি', 'CSV Import / Export')}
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
              options={sortOptions}
              onChange={setSort}
              sheetTitle={bi('সাজানোর ক্রম', 'Sort Order')}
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
              {bi(`${digits(selectedIds.length)}টি নির্বাচিত`, `${digits(selectedIds.length)} selected`)}
            </AppText>
            <View style={[styles.bulkActions, { gap: spacing.xs }]}>
              <AppButton
                label={bi('দাম আপডেট', 'Update Price')}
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
                label={bi('আর্কাইভ', 'Archive')}
                variant="secondary"
                size="sm"
                disabled={selectedIds.length === 0}
                onPress={() => setBulkArchiveConfirm(true)}
              />
              <AppButton
                label={t('common.cancel')}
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
          <LoadingState label={bi('পণ্য তালিকা লোড হচ্ছে', 'Loading products...')} />
        ) : productsQuery.isError ? (
          <ErrorState
            title={bi('পণ্য তালিকা লোড করা যায়নি', 'Failed to load products')}
            onRetry={() => void productsQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Package size={20} strokeWidth={1.5} color={colors.textMuted} />}
            title={bi('কোনো পণ্য পাওয়া যায়নি', 'No products found')}
            description={bi(
              'ফিল্টার পরিবর্তন করুন অথবা নতুন পণ্য যোগ করুন।',
              'Change your filters or add a new product.'
            )}
            actionLabel={bi('নতুন পণ্য যোগ করুন', 'Add Product')}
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
        title={bi('নির্বাচিত পণ্য আর্কাইভ করবেন?', 'Archive selected products?')}
        description={bi(
          `${digits(selectedIds.length)}টি পণ্য আর্কাইভ তালিকায় সরানো হবে।`,
          `${digits(selectedIds.length)} products will be moved to archive.`
        )}
        confirmLabel={bi('আর্কাইভ', 'Archive')}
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
