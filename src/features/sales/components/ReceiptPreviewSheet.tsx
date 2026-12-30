import { FileText, Printer, Share2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppSegmentedTabs,
} from '@/components';
import {
  buildReceiptShareMessage,
  getReceiptFormatTabs,
  ThermalReceiptPreview,
  type ReceiptPaperFormat,
} from '@/features/receipts/components/ThermalReceiptPreview';
import { useTranslation } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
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
  const { locale, t, bi } = useTranslation();
  const receiptLocale = useSessionStore((s) => s.receiptLocale);
  const showToast = useUiStore((s) => s.showToast);
  const [paperFormat, setPaperFormat] = useState<ReceiptPaperFormat>('58');

  const formatTabs = useMemo(() => getReceiptFormatTabs(locale), [locale]);

  if (!sale) return null;

  const handleSimulatedPrint = () => {
    const label =
      paperFormat === 'pdf'
        ? bi(
            'A4 PDF চালান প্রিন্ট কিউতে পাঠানো হয়েছে (ডেমো)',
            'A4 PDF invoice sent to print queue (Demo)'
          )
        : bi(
            `থার্মাল প্রিন্টারে (${paperFormat}mm) প্রিন্ট পাঠানো হয়েছে (ডেমো)`,
            `Sent to ${paperFormat}mm thermal printer (Demo)`
          );
    showToast(label, 'success');
  };

  const handleShareText = async () => {
    const message = buildReceiptShareMessage(sale, paperFormat, receiptLocale);
    try {
      await Share.share({ message });
    } catch {
      showToast(bi('রসিদ শেয়ার করা যায়নি', 'Could not share receipt'), 'error');
    }
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('রসিদ ও PDF প্রিভিউ', 'Receipt & PDF Preview')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppSegmentedTabs
          options={formatTabs}
          selectedId={paperFormat}
          onSelect={setPaperFormat}
        />

        <ThermalReceiptPreview
          sale={sale}
          format={paperFormat}
          locale={receiptLocale}
        />

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <AppButton
            label={t('common.share')}
            variant="secondary"
            leftIcon={
              <Share2 size={16} strokeWidth={1.5} color={colors.textPrimary} />
            }
            onPress={() => void handleShareText()}
            style={styles.halfBtn}
          />
          <AppButton
            label={
              paperFormat === 'pdf'
                ? bi('PDF সংরক্ষণ', 'Save PDF')
                : t('common.print')
            }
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
