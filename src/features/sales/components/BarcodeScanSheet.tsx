import { ScanBarcode } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppInput,
  AppText,
  CurrencyText,
} from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type { PosProductOption } from '../types/sales.types';

export interface BarcodeScanSheetProps {
  readonly visible: boolean;
  readonly products: readonly PosProductOption[];
  readonly onSelectProduct: (product: PosProductOption) => void;
  readonly onClose: () => void;
}

export function BarcodeScanSheet({
  visible,
  products,
  onSelectProduct,
  onClose,
}: BarcodeScanSheetProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { t, bi } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const [codeInput, setCodeInput] = useState('');

  const quickBarcodes = products
    .filter((p) => Boolean(p.barcode))
    .slice(0, 5);

  const handleLookup = (rawCode?: string) => {
    const clean = normalizeDigitsToEnglish((rawCode ?? codeInput).trim()).toLowerCase();
    if (!clean) {
      showToast(bi('বারকোড বা SKU লিখুন', 'Enter a barcode or SKU'), 'error');
      return;
    }
    const found = products.find(
      (p) =>
        p.barcode?.toLowerCase() === clean || p.sku.toLowerCase() === clean
    );
    if (!found) {
      showToast(
        bi('এই বারকোডে কোনো পণ্য পাওয়া যায়নি', 'No product found for this barcode'),
        'error'
      );
      return;
    }
    onSelectProduct(found);
    setCodeInput('');
    onClose();
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('বারকোড স্ক্যান (ডেমো)', 'Barcode Scan (Demo)')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <View
          style={[
            styles.viewfinder,
            {
              backgroundColor: colors.heroSurface,
              borderColor: colors.heroAccent,
              borderRadius: radius.md,
              padding: spacing.lg,
              gap: spacing.xs,
            },
          ]}
        >
          <ScanBarcode size={32} strokeWidth={1.5} color={colors.heroAccent} />
          <AppText
            variant="body"
            weight="medium"
            style={{ color: colors.heroText }}
          >
            {bi(
              'ক্যামেরা বারকোড স্ক্যানার (সিমুলেটেড)',
              'Camera Barcode Scanner (Simulated)'
            )}
          </AppText>
          <AppText
            variant="caption"
            align="center"
            style={{ color: colors.heroTextMuted }}
          >
            {bi(
              'বারকোড নম্বর লিখুন অথবা নিচের ডেমো তালিকা থেকে একটি স্ক্যান করুন',
              'Enter a barcode number or pick a quick demo item below'
            )}
          </AppText>
        </View>

        <View style={[styles.manualRow, { gap: spacing.sm }]}>
          <AppInput
            value={codeInput}
            onChangeText={setCodeInput}
            placeholder={bi('যেমন: 890100100001', 'e.g. 890100100001')}
            containerStyle={styles.flexInput}
          />
          <AppButton label={t('common.search')} onPress={() => handleLookup()} />
        </View>

        {quickBarcodes.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="secondary" color="secondary" weight="medium">
              {bi('দ্রুত ডেমো স্ক্যান', 'Quick Demo Scan')}
            </AppText>
            <View style={{ gap: spacing.xs }}>
              {quickBarcodes.map((prod) => (
                <AppCard key={prod.id} padding="sm">
                  <View style={styles.presetRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="secondary" weight="medium">
                        {prod.name}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {prod.barcode} ·{' '}
                        <CurrencyText
                          paisa={prod.sellingPricePaisa}
                          variant="caption"
                          color="secondary"
                        />
                      </AppText>
                    </View>
                    <AppButton
                      label={t('common.add')}
                      variant="secondary"
                      size="sm"
                      onPress={() => {
                        onSelectProduct(prod);
                        onClose();
                      }}
                    />
                  </View>
                </AppCard>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  viewfinder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  manualRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  flexInput: {
    flex: 1,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
