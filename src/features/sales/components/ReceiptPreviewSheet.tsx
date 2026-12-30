import { FileText, Printer, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppSegmentedTabs,
} from '@/components';
import {
  buildReceiptShareMessage,
  RECEIPT_FORMAT_TABS,
  ThermalReceiptPreview,
  type ReceiptPaperFormat,
} from '@/features/receipts/components/ThermalReceiptPreview';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import type { SaleDetail } from '../types/sales.types';

export interface ReceiptPreviewSheetProps {
  readonly visible: boolean;
  readonly sale: SaleDetail | null;
  readonly onClose: () => void;
}

export function ReceiptPreviewSheet({
  visible,
  sale,
  onClose,
}: ReceiptPreviewSheetProps) {
  const { colors, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const [paperFormat, setPaperFormat] = useState<ReceiptPaperFormat>('58');

  if (!sale) return null;

  const handleSimulatedPrint = () => {
    const label =
      paperFormat === 'pdf'
        ? 'A4 PDF চালান প্রিন্ট কিউতে পাঠানো হয়েছে (ডেমো)'
        : `থার্মাল প্রিন্টারে (${paperFormat}mm) প্রিন্ট পাঠানো হয়েছে (ডেমো)`;
    showToast(label, 'success');
  };

  const handleShareText = async () => {
    const message = buildReceiptShareMessage(sale, paperFormat);
    try {
      await Share.share({ message });
    } catch {
      showToast('রসিদ শেয়ার করা যায়নি', 'error');
    }
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="রসিদ ও PDF প্রিভিউ">
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppSegmentedTabs
          options={RECEIPT_FORMAT_TABS}
          selectedId={paperFormat}
          onSelect={setPaperFormat}
        />

        <ThermalReceiptPreview sale={sale} format={paperFormat} />

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <AppButton
            label="শেয়ার করুন"
            variant="secondary"
            leftIcon={
              <Share2 size={16} strokeWidth={1.5} color={colors.textPrimary} />
            }
            onPress={() => void handleShareText()}
            style={styles.halfBtn}
          />
          <AppButton
            label={paperFormat === 'pdf' ? 'PDF সংরক্ষণ' : 'প্রিন্ট করুন'}
            leftIcon={
              paperFormat === 'pdf' ? (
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
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
