import { Image } from 'expo-image';
import { Package } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppCard,
  AppCheckbox,
  AppText,
  CurrencyText,
} from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { formatQuantity } from '@/lib/utils/number';

import type { ProductListItem } from '../types/product.types';

export interface ProductListCardProps {
  readonly item: ProductListItem;
  readonly selectionMode: boolean;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly onToggleSelect: () => void;
}

export function ProductListCard({
  item,
  selectionMode,
  selected,
  onPress,
  onToggleSelect,
}: ProductListCardProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const showImage = Boolean(item.imageUrl && failedImageUrl !== item.imageUrl);

  const isOut = item.currentStock <= 0;
  const isLow = item.currentStock > 0 && item.currentStock <= item.minStock;
  const stockTone = isOut ? 'negative' : isLow ? 'warning' : 'positive';
  const stockLabel = isOut
    ? bi('স্টক শেষ', 'Out of Stock')
    : formatQuantity(item.currentStock, item.baseUnit);

  return (
    <AppCard
      padding="md"
      onPress={selectionMode ? onToggleSelect : onPress}
      style={
        selected
          ? { borderColor: colors.accent, backgroundColor: colors.accentMuted }
          : undefined
      }
    >
      <View style={[styles.row, { gap: spacing.md }]}>
        {selectionMode ? (
          <AppCheckbox checked={selected} onToggle={onToggleSelect} />
        ) : (
          <View
            style={[
              styles.thumbBox,
              {
                backgroundColor: colors.surfaceRaised,
                borderColor: colors.border,
                borderRadius: radius.sm,
              },
            ]}
          >
            {showImage && item.imageUrl ? (
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.thumbImage}
                contentFit="cover"
                transition={150}
                accessibilityLabel={item.name}
                onError={() => setFailedImageUrl(item.imageUrl ?? null)}
              />
            ) : (
              <Package size={20} strokeWidth={1.5} color={colors.accentText} />
            )}
          </View>
        )}

        <View style={styles.mainCol}>
          <View style={[styles.titleRow, { gap: spacing.sm }]}>
            <AppText
              variant="body"
              weight="medium"
              numberOfLines={1}
              style={styles.nameText}
            >
              {item.name}
            </AppText>
            <AppBadge label={stockLabel} tone={stockTone} />
          </View>

          <AppText variant="caption" color="muted" numberOfLines={1}>
            {item.categoryName}
            {item.brandName ? ` · ${item.brandName}` : ''} · {item.sku}
            {item.variantCount > 0
              ? bi(
                  ` · ${digits(item.variantCount)} ভ্যারিয়েন্ট`,
                  ` · ${digits(item.variantCount)} variants`
                )
              : ''}
          </AppText>

          <View style={[styles.priceRow, { gap: spacing.md }]}>
            <View style={[styles.pricePair, { gap: spacing.xs }]}>
              <AppText variant="caption" color="muted">
                {bi('বিক্রয়:', 'Sale:')}
              </AppText>
              <CurrencyText
                paisa={item.sellingPricePaisa}
                variant="secondary"
                weight="semibold"
              />
            </View>
            <View style={[styles.pricePair, { gap: spacing.xs }]}>
              <AppText variant="caption" color="muted">
                {bi('পাইকারি:', 'Wholesale:')}
              </AppText>
              <CurrencyText
                paisa={item.wholesalePricePaisa}
                variant="caption"
                color="secondary"
              />
            </View>
            {item.status === 'archived' ? (
              <AppBadge label={bi('আর্কাইভ', 'Archived')} tone="neutral" showDot={false} />
            ) : null}
          </View>
        </View>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbBox: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  mainCol: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameText: {
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  pricePair: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
