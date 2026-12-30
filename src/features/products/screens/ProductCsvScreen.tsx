import { Download, FileSpreadsheet, Upload } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppScreen,
  AppSectionHeader,
  AppSegmentedTabs,
  AppText,
} from '@/components';
import { SEED_SHOPS } from '@/data/authSeed';
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber, toBengaliDigits } from '@/lib/utils/digits';

import { useImportProductsCsvMutation } from '../hooks/useProducts';
import { productRepository } from '../repository/productRepository';
import type { CsvProductImportRow } from '../types/product.types';

const SAMPLE_CSV = [
  'প্রাণ লাচ্ছা সেমাই (২০০ গ্রাম),চাল, ডাল ও আটা,প্রাণ (PRAN),GRC-101,890100101011,প্যাকেট,35,45,40,30,8',
  'স্যালন হেয়ার অয়েল (১০০ মিলি),কসমেটিকস ও স্কিনকেয়ার,মেরিল,COS-102,890100101012,বোতল,95,125,110,18,5',
].join('\n');

function parseCsvRows(rawCsv: string): CsvProductImportRow[] {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: CsvProductImportRow[] = [];
  for (const line of lines) {
    if (line.toLowerCase().startsWith('name,')) continue;
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 8) continue;

    const name = cols[0] ?? '';
    const categoryName = cols[1] || 'অন্যান্য';
    const brandName = cols[2] || '';
    const sku = cols[3] || `CSV-${parsed.length + 1}`;
    const barcode = cols[4] || '';
    const baseUnit = cols[5] || 'পিস';
    const purchasePricePaisa = parseInputToPaisa(cols[6] ?? '0');
    const sellingPricePaisa = parseInputToPaisa(cols[7] ?? '0');
    const wholesalePricePaisa = parseInputToPaisa(cols[8] ?? cols[7] ?? '0');
    const initialStock = parseBilingualNumber(cols[9] ?? '0') ?? 0;
    const minStock = parseBilingualNumber(cols[10] ?? '5') ?? 5;

    if (name.length >= 2) {
      parsed.push({
        name,
        categoryName,
        brandName,
        sku,
        barcode,
        baseUnit,
        purchasePricePaisa,
        sellingPricePaisa,
        wholesalePricePaisa,
        initialStock,
        minStock,
      });
    }
  }
  return parsed;
}

export function ProductCsvScreen() {
  const { colors, spacing } = useAppTheme();
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<'import' | 'export'>('import');
  const [csvInput, setCsvInput] = useState(SAMPLE_CSV);
  const [exportedCsv, setExportedCsv] = useState('');
  const [exporting, setExporting] = useState(false);

  const importMutation = useImportProductsCsvMutation();
  const parsedPreview = parseCsvRows(csvInput);

  const handleImport = async () => {
    if (parsedPreview.length === 0) {
      showToast('সঠিক CSV সারি পাওয়া যায়নি', 'error');
      return;
    }
    try {
      const count = await importMutation.mutateAsync(parsedPreview);
      showToast(`${toBengaliDigits(count)}টি পণ্য আমদানি হয়েছে`, 'success');
    } catch {
      showToast('CSV আমদানি করা যায়নি', 'error');
    }
  };

  const handleGenerateExport = async () => {
    setExporting(true);
    try {
      const csv = await productRepository.exportProductsCsv(shopId);
      setExportedCsv(csv);
      showToast('CSV ফাইল ডেমো তৈরি হয়েছে', 'success');
    } catch {
      showToast('CSV তৈরি করা যায়নি', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppScreen header={<AppHeader title="CSV আমদানি ও রপ্তানি" showBack />}>
      <AppSegmentedTabs
        options={[
          { id: 'import', label: 'CSV আমদানি' },
          { id: 'export', label: 'CSV রপ্তানি' },
        ]}
        selectedId={tab}
        onSelect={setTab}
      />

      {tab === 'import' ? (
        <View style={{ gap: spacing.md }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title="CSV তথ্য পেস্ট করুন"
                actionLabel="স্যাম্পল লোড"
                onActionPress={() => setCsvInput(SAMPLE_CSV)}
              />
              <AppText variant="caption" color="muted">
                ক্রম: নাম, ক্যাটাগরি, ব্র্যান্ড, SKU, বারকোড, একক, ক্রয়মূল্য, বিক্রয়মূল্য, পাইকারি, স্টক, মিন-স্টক
              </AppText>
              <AppInput
                multiline
                value={csvInput}
                onChangeText={setCsvInput}
                placeholder="CSV সারি লিখুন"
              />
            </View>
          </AppCard>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <View style={styles.previewHeader}>
                <AppText variant="subhead" weight="semibold">
                  প্রিভিউ ({toBengaliDigits(parsedPreview.length)}টি পণ্য)
                </AppText>
                <AppBadge
                  label={parsedPreview.length > 0 ? 'প্রস্তুত' : 'খালি'}
                  tone={parsedPreview.length > 0 ? 'positive' : 'neutral'}
                />
              </View>
              {parsedPreview.map((row, index) => (
                <AppText key={`${row.sku}-${index}`} variant="caption" color="secondary">
                  • {row.name} ({row.sku}) — স্টক {toBengaliDigits(row.initialStock)} {row.baseUnit}
                </AppText>
              ))}
              <AppButton
                label="ডাটাবেসে আমদানি করুন"
                leftIcon={
                  <Upload
                    size={16}
                    strokeWidth={1.5}
                    color={colors.primaryActionText}
                  />
                }
                loading={importMutation.isPending}
                disabled={parsedPreview.length === 0}
                onPress={handleImport}
                fullWidth
              />
            </View>
          </AppCard>
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.md }}>
              <View style={[styles.exportRow, { gap: spacing.sm }]}>
                <FileSpreadsheet
                  size={20}
                  strokeWidth={1.5}
                  color={colors.accentText}
                />
                <AppText variant="body" style={styles.flex}>
                  বর্তমান দোকানের সব সক্রিয় পণ্য CSV ফরম্যাটে রপ্তানি করুন।
                </AppText>
              </View>
              <AppButton
                label="CSV তৈরি ও প্রিভিউ দেখুন"
                leftIcon={
                  <Download
                    size={16}
                    strokeWidth={1.5}
                    color={colors.primaryActionText}
                  />
                }
                loading={exporting}
                onPress={handleGenerateExport}
                fullWidth
              />
            </View>
          </AppCard>

          {exportedCsv ? (
            <AppCard padding="md">
              <View style={{ gap: spacing.sm }}>
                <AppSectionHeader title="তৈরি হওয়া CSV প্রিভিউ" />
                <AppInput multiline editable={false} value={exportedCsv} />
              </View>
            </AppCard>
          ) : null}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exportRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
});
