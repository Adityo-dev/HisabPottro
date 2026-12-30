import { useRouter } from 'expo-router';
import {
  Archive,
  Barcode,
  Layers,
  Package,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSectionHeader,
  AppStatCard,
  AppText,
  ConfirmDialog,
  CurrencyText,
  EmptyState,
  ErrorState,
  ListItem,
  LoadingState,
} from '@/components';
import { ROUTES } from '@/lib/constants/routes';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { calculateStockValuePaisa } from '@/lib/utils/calculations/inventory.calculation';
import { formatShortDateBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import { AddVariantSheet } from '../components/AddVariantSheet';
import {
  useArchiveProductMutation,
  useDeleteVariantMutation,
  useProductDetailQuery,
} from '../hooks/useProducts';

export interface ProductDetailScreenProps {
  readonly productId: string;
}

export function ProductDetailScreen({ productId }: ProductDetailScreenProps) {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const detailQuery = useProductDetailQuery(productId);
  const archiveMutation = useArchiveProductMutation();
  const deleteVariantMutation = useDeleteVariantMutation(productId);

  const [variantSheetOpen, setVariantSheetOpen] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [variantToDelete, setVariantToDelete] = useState<string | null>(null);

  const product = detailQuery.data;

  const handleToggleArchive = async () => {
    if (!product) return;
    const nextArchived = product.status === 'active';
    try {
      await archiveMutation.mutateAsync({
        id: product.id,
        archived: nextArchived,
      });
      showToast(
        nextArchived ? 'পণ্য আর্কাইভ করা হয়েছে' : 'পণ্য পুনরায় সক্রিয় হয়েছে',
        'info'
      );
      setArchiveConfirmOpen(false);
    } catch {
      showToast('অবস্থা পরিবর্তন করা যায়নি', 'error');
    }
  };

  const handleConfirmDeleteVariant = async () => {
    if (!variantToDelete) return;
    try {
      await deleteVariantMutation.mutateAsync(variantToDelete);
      showToast('ভ্যারিয়েন্ট মুছে ফেলা হয়েছে', 'info');
      setVariantToDelete(null);
    } catch {
      showToast('ভ্যারিয়েন্ট মুছা যায়নি', 'error');
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title="পণ্যের বিবরণ"
          subtitle={product?.sku}
          showBack
          rightAction={
            product ? (
              <View style={[styles.headerBtns, { gap: spacing.xs }]}>
                <AppIconButton
                  accessibilityLabel="এডিট করুন"
                  onPress={() => router.push(ROUTES.products.edit(product.id))}
                  icon={
                    <Pencil
                      size={18}
                      strokeWidth={1.5}
                      color={colors.textPrimary}
                    />
                  }
                />
                <AppIconButton
                  accessibilityLabel={
                    product.status === 'active' ? 'আর্কাইভ করুন' : 'সক্রিয় করুন'
                  }
                  onPress={() => setArchiveConfirmOpen(true)}
                  icon={
                    product.status === 'active' ? (
                      <Archive
                        size={18}
                        strokeWidth={1.5}
                        color={colors.negative}
                      />
                    ) : (
                      <RotateCcw
                        size={18}
                        strokeWidth={1.5}
                        color={colors.positive}
                      />
                    )
                  }
                />
              </View>
            ) : null
          }
        />
      }
    >
      {detailQuery.isLoading ? (
        <LoadingState label="পণ্যের তথ্য লোড হচ্ছে" />
      ) : detailQuery.isError || !product ? (
        <ErrorState
          title="পণ্যটি পাওয়া যায়নি"
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <>
          <AppCard padding="md">
            <View style={[styles.topMeta, { gap: spacing.md }]}>
              <View
                style={[
                  styles.productIconBox,
                  {
                    backgroundColor: colors.surfaceRaised,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Package size={24} strokeWidth={1.5} color={colors.accentText} />
              </View>
              <View style={styles.titleBlock}>
                <AppText variant="title">{product.name}</AppText>
                <AppText variant="secondary" color="muted">
                  {product.categoryName}
                  {product.brandName ? ` · ${product.brandName}` : ''}
                </AppText>
                <View style={[styles.badgesRow, { gap: spacing.xs }]}>
                  <AppBadge
                    label={
                      product.status === 'archived'
                        ? 'আর্কাইভড'
                        : product.currentStock <= 0
                          ? 'স্টক শেষ'
                          : product.currentStock <= product.minStock
                            ? 'স্টক কম'
                            : 'সক্রিয়'
                    }
                    tone={
                      product.status === 'archived'
                        ? 'neutral'
                        : product.currentStock <= 0
                          ? 'negative'
                          : product.currentStock <= product.minStock
                            ? 'warning'
                            : 'positive'
                    }
                  />
                  {product.trackExpiry ? (
                    <AppBadge label="মেয়াদ ট্র্যাক চালু" tone="accent" />
                  ) : null}
                </View>
              </View>
            </View>
          </AppCard>

          <View style={[styles.statRow, { gap: spacing.md }]}>
            <AppStatCard
              label="বর্তমান স্টক"
              valueText={formatQuantity(product.currentStock, product.baseUnit)}
              comparisonText={`ন্যূনতম: ${formatQuantity(product.minStock, product.baseUnit)}`}
              comparisonTone={
                product.currentStock <= product.minStock ? 'warning' : 'neutral'
              }
              style={styles.statItem}
            />
            <AppStatCard
              label="স্টক মূল্য"
              amountPaisa={calculateStockValuePaisa(
                Math.max(0, product.currentStock),
                product.purchasePricePaisa
              )}
              comparisonText="ক্রয়মূল্য অনুযায়ী"
              style={styles.statItem}
            />
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader title="মূল্য ও ইউনিট তথ্য" />
              <View style={styles.kvRow}>
                <AppText variant="secondary" color="muted">
                  খুচরা বিক্রয়মূল্য
                </AppText>
                <CurrencyText
                  paisa={product.sellingPricePaisa}
                  weight="semibold"
                />
              </View>
              <View style={styles.kvRow}>
                <AppText variant="secondary" color="muted">
                  পাইকারি মূল্য
                </AppText>
                <CurrencyText paisa={product.wholesalePricePaisa} />
              </View>
              <View style={styles.kvRow}>
                <AppText variant="secondary" color="muted">
                  গড় ক্রয়মূল্য
                </AppText>
                <CurrencyText paisa={product.purchasePricePaisa} />
              </View>
              <AppDivider verticalGap="sm" />
              <View style={styles.kvRow}>
                <AppText variant="secondary" color="muted">
                  SKU ও বারকোড
                </AppText>
                <View style={[styles.barcodeRight, { gap: spacing.xs }]}>
                  <Barcode size={16} strokeWidth={1.5} color={colors.textMuted} />
                  <AppText variant="secondary" tabular>
                    {product.sku}
                    {product.barcode ? ` · ${product.barcode}` : ''}
                  </AppText>
                </View>
              </View>
              {product.packUnit ? (
                <View style={styles.kvRow}>
                  <AppText variant="secondary" color="muted">
                    প্যাক রূপান্তর
                  </AppText>
                  <AppText variant="secondary" weight="medium">
                    ১ {product.packUnit} = {toBengaliDigits(product.packConversionFactor)} {product.baseUnit}
                  </AppText>
                </View>
              ) : null}
            </View>
          </AppCard>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="পণ্যের ভ্যারিয়েন্ট"
              actionLabel="+ ভ্যারিয়েন্ট"
              onActionPress={() => setVariantSheetOpen(true)}
            />
            {product.variants.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  icon={<Layers size={20} strokeWidth={1.5} color={colors.textMuted} />}
                  title="কোনো ভ্যারিয়েন্ট নেই"
                  description="সাইজ, রঙ, ওজন বা প্যাকেজিং অনুযায়ী ভ্যারিয়েন্ট যোগ করতে পারেন।"
                  actionLabel="ভ্যারিয়েন্ট যোগ করুন"
                  onAction={() => setVariantSheetOpen(true)}
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {product.variants.map((v, idx) => (
                  <React.Fragment key={v.id}>
                    <ListItem
                      title={v.name}
                      subtitle={[v.sku, v.size, v.color, v.weight, v.packaging]
                        .filter(Boolean)
                        .join(' · ')}
                      rightContent={
                        <View style={[styles.variantRight, { gap: spacing.sm }]}>
                          <CurrencyText
                            paisa={v.sellingPricePaisa}
                            weight="semibold"
                          />
                          <AppIconButton
                            accessibilityLabel="ভ্যারিয়েন্ট মুছুন"
                            variant="ghost"
                            size={32}
                            onPress={() => setVariantToDelete(v.id)}
                            icon={
                              <Trash2
                                size={15}
                                strokeWidth={1.5}
                                color={colors.negative}
                              />
                            }
                          />
                        </View>
                      }
                    />
                    {idx < product.variants.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                ))}
              </AppCard>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader title="সাম্প্রতিক স্টক মুভমেন্ট" />
            {product.recentMovements.length === 0 ? (
              <AppCard padding="md">
                <EmptyState title="কোনো স্টক মুভমেন্ট নেই" />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {product.recentMovements.map((mv, idx) => {
                  const isIn = mv.quantityDelta > 0;
                  return (
                    <React.Fragment key={mv.id}>
                      <ListItem
                        title={mv.note ?? mv.movementType}
                        subtitle={`${formatShortDateBn(mv.createdAt)}${mv.batchNumber ? ` · ব্যাচ ${mv.batchNumber}` : ''}`}
                        rightContent={
                          <AppBadge
                            label={`${isIn ? '+' : '-'}${formatQuantity(Math.abs(mv.quantityDelta), product.baseUnit)}`}
                            tone={isIn ? 'positive' : 'negative'}
                          />
                        }
                      />
                      {idx < product.recentMovements.length - 1 ? (
                        <AppDivider />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </AppCard>
            )}
          </View>

          <AppButton
            label="পণ্যের তথ্য এডিট করুন"
            leftIcon={
              <Pencil
                size={16}
                strokeWidth={1.5}
                color={colors.primaryActionText}
              />
            }
            onPress={() => router.push(ROUTES.products.edit(product.id))}
            fullWidth
          />

          <AddVariantSheet
            visible={variantSheetOpen}
            productId={product.id}
            baseSku={product.sku}
            defaultPurchasePaisa={product.purchasePricePaisa}
            defaultSellingPaisa={product.sellingPricePaisa}
            defaultWholesalePaisa={product.wholesalePricePaisa}
            onClose={() => setVariantSheetOpen(false)}
          />

          <ConfirmDialog
            visible={archiveConfirmOpen}
            title={
              product.status === 'active'
                ? 'পণ্য আর্কাইভ করবেন?'
                : 'পণ্য পুনরায় সক্রিয় করবেন?'
            }
            description={
              product.status === 'active'
                ? 'আর্কাইভ করলে পণ্যটি মূল বিক্রি তালিকা থেকে লুকানো থাকবে।'
                : 'পণ্যটি আবার সক্রিয় তালিকায় ফিরে আসবে।'
            }
            confirmLabel={product.status === 'active' ? 'আর্কাইভ' : 'সক্রিয় করুন'}
            destructive={product.status === 'active'}
            loading={archiveMutation.isPending}
            onConfirm={handleToggleArchive}
            onCancel={() => setArchiveConfirmOpen(false)}
          />

          <ConfirmDialog
            visible={Boolean(variantToDelete)}
            title="ভ্যারিয়েন্ট মুছে ফেলবেন?"
            confirmLabel="মুছুন"
            destructive
            loading={deleteVariantMutation.isPending}
            onConfirm={handleConfirmDeleteVariant}
            onCancel={() => setVariantToDelete(null)}
          />
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  productIconBox: {
    width: 56,
    height: 56,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  statRow: {
    flexDirection: 'row',
  },
  statItem: {
    flex: 1,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  barcodeRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  variantRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
