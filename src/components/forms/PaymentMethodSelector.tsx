import {
  Banknote,
  Building2,
  CreditCard,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppIconButton } from '@/components/ui/AppIconButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { CurrencyText } from '@/components/data-display/CurrencyText';
import {
  getPaymentMethodLabel,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import {
  calculateChangeAmountPaisa,
  calculateDueAmountPaisa,
  calculatePaidAmountPaisa,
} from '@/lib/utils/calculations/payment.calculation';
import { parseInputToPaisa } from '@/lib/utils/currency';

const METHOD_ORDER: readonly PaymentMethodCode[] = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
  'card',
  'other',
];

function getMethodIcon(method: PaymentMethodCode, color: string) {
  switch (method) {
    case 'cash':
      return <Banknote size={15} strokeWidth={1.6} color={color} />;
    case 'bkash':
    case 'nagad':
    case 'rocket':
      return <Smartphone size={15} strokeWidth={1.6} color={color} />;
    case 'bank':
      return <Building2 size={15} strokeWidth={1.6} color={color} />;
    case 'card':
      return <CreditCard size={15} strokeWidth={1.6} color={color} />;
    case 'other':
    default:
      return <Wallet size={15} strokeWidth={1.6} color={color} />;
  }
}

export interface PaymentMethodSelectorProps {
  readonly value: PaymentMethodCode;
  readonly onChange: (method: PaymentMethodCode) => void;
  readonly label?: string;
}

export function PaymentMethodSelector({
  value,
  onChange,
  label,
}: PaymentMethodSelectorProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, bi } = useTranslation();
  const resolvedLabel = label ?? bi('পেমেন্ট মাধ্যম', 'Payment Method');

  return (
    <View style={{ gap: spacing.xs }}>
      {resolvedLabel ? (
        <AppText variant="secondary" color="secondary" weight="medium">
          {resolvedLabel}
        </AppText>
      ) : null}
      <View style={[styles.chipGrid, { gap: spacing.xs }]}>
        {METHOD_ORDER.map((code) => {
          const active = value === code;
          const iconColor = active
            ? colors.primaryActionText
            : colors.textSecondary;
          return (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(code)}
              style={({ pressed }) => [
                styles.methodChip,
                {
                  backgroundColor: active
                    ? colors.primaryActionBg
                    : colors.surface,
                  borderColor: active
                    ? colors.primaryActionBg
                    : colors.borderStrong,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs + 2,
                  gap: spacing.xs,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              {getMethodIcon(code, iconColor)}
              <AppText
                variant="secondary"
                weight={active ? 'semibold' : 'medium'}
                style={{
                  color: active ? colors.primaryActionText : colors.textPrimary,
                }}
              >
                {getPaymentMethodLabel(code, locale)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export interface DraftPaymentLine {
  readonly id: string;
  readonly method: PaymentMethodCode;
  readonly amountText: string;
}

export interface MultiPaymentEditorProps {
  readonly grandTotalPaisa: number;
  readonly lines: readonly DraftPaymentLine[];
  readonly onChangeLines: (next: readonly DraftPaymentLine[]) => void;
  readonly allowDue?: boolean;
  readonly allowOverpaymentChange?: boolean;
  readonly dueLabel?: string;
}

export function buildInitialPaymentLine(
  grandTotalPaisa: number,
  method: PaymentMethodCode = 'cash'
): DraftPaymentLine {
  const takaValue = grandTotalPaisa > 0 ? (grandTotalPaisa / 100).toString() : '';
  return {
    id: 'pay-line-1',
    method,
    amountText: takaValue,
  };
}

export function parsePaymentLinesPaisa(lines: readonly DraftPaymentLine[]) {
  return lines
    .map((line) => ({
      method: line.method,
      amountPaisa: parseInputToPaisa(line.amountText),
    }))
    .filter((entry) => entry.amountPaisa > 0);
}

export function MultiPaymentEditor({
  grandTotalPaisa,
  lines,
  onChangeLines,
  allowDue = true,
  allowOverpaymentChange = true,
  dueLabel,
}: MultiPaymentEditorProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { bi, digits } = useTranslation();

  const parsedLines = parsePaymentLinesPaisa(lines);
  const tenderedPaisa = calculatePaidAmountPaisa(parsedLines);
  const effectivePaidPaisa = Math.min(grandTotalPaisa, tenderedPaisa);
  const duePaisa = calculateDueAmountPaisa(grandTotalPaisa, effectivePaidPaisa);
  const changePaisa = allowOverpaymentChange
    ? calculateChangeAmountPaisa(grandTotalPaisa, tenderedPaisa)
    : 0;

  const setQuickMode = (mode: 'full' | 'half' | 'due') => {
    const primaryMethod = lines[0]?.method ?? 'cash';
    if (mode === 'due') {
      onChangeLines([{ id: 'pay-line-1', method: primaryMethod, amountText: '0' }]);
      return;
    }
    const targetPaisa =
      mode === 'full' ? grandTotalPaisa : Math.round(grandTotalPaisa / 2);
    onChangeLines([
      {
        id: 'pay-line-1',
        method: primaryMethod,
        amountText: (targetPaisa / 100).toString(),
      },
    ]);
  };

  const updateLine = (index: number, patch: Partial<DraftPaymentLine>) => {
    onChangeLines(
      lines.map((line, idx) => (idx === index ? { ...line, ...patch } : line))
    );
  };

  const addSplitRow = () => {
    const remainingPaisa = Math.max(0, grandTotalPaisa - tenderedPaisa);
    const usedMethods = new Set(lines.map((l) => l.method));
    const fallbackMethod =
      METHOD_ORDER.find((m) => !usedMethods.has(m)) ?? 'bkash';
    onChangeLines([
      ...lines,
      {
        id: `pay-line-${Date.now()}-${lines.length + 1}`,
        method: fallbackMethod,
        amountText: remainingPaisa > 0 ? (remainingPaisa / 100).toString() : '',
      },
    ]);
  };

  const removeRow = (index: number) => {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((_, idx) => idx !== index));
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.quickRow, { gap: spacing.xs }]}>
        <AppButton
          label={bi('পুরো টাকা', 'Full Paid')}
          variant="secondary"
          size="sm"
          onPress={() => setQuickMode('full')}
          style={styles.flexBtn}
        />
        <AppButton
          label={bi('আংশিক', 'Partial')}
          variant="secondary"
          size="sm"
          onPress={() => setQuickMode('half')}
          style={styles.flexBtn}
        />
        {allowDue ? (
          <AppButton
            label={bi('সম্পূর্ণ বাকি', 'Full Due')}
            variant="secondary"
            size="sm"
            onPress={() => setQuickMode('due')}
            style={styles.flexBtn}
          />
        ) : null}
      </View>

      {lines.map((line, index) => (
        <View
          key={line.id}
          style={[
            styles.paymentCard,
            {
              backgroundColor: colors.surfaceRaised,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <AppText variant="secondary" color="secondary" weight="medium">
              {lines.length > 1
                ? bi(`পেমেন্ট ${digits(index + 1)}`, `Payment ${digits(index + 1)}`)
                : bi('পেমেন্ট তথ্য', 'Payment Details')}
            </AppText>
            {lines.length > 1 ? (
              <AppIconButton
                accessibilityLabel={bi('পেমেন্ট লাইন মুছুন', 'Remove payment line')}
                variant="ghost"
                size={32}
                onPress={() => removeRow(index)}
                icon={
                  <Trash2 size={16} strokeWidth={1.5} color={colors.negative} />
                }
              />
            ) : null}
          </View>

          <PaymentMethodSelector
            label=""
            value={line.method}
            onChange={(method) => updateLine(index, { method })}
          />

          <AppInput
            label={bi('জমার পরিমাণ (টাকা)', 'Paid Amount (BDT)')}
            value={line.amountText}
            onChangeText={(text) => updateLine(index, { amountText: text })}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder={digits('0.00')}
          />
        </View>
      ))}

      <AppButton
        label={bi('আরেকটি পেমেন্ট মাধ্যম যোগ করুন', 'Add Another Payment Method')}
        variant="ghost"
        size="sm"
        leftIcon={<Plus size={16} strokeWidth={1.5} color={colors.accentText} />}
        onPress={addSplitRow}
      />

      <View
        style={[
          styles.summaryBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radius.md,
            padding: spacing.md,
            gap: spacing.xs,
          },
        ]}
      >
        <View style={styles.summaryRow}>
          <AppText variant="secondary" color="secondary">
            {bi('সর্বমোট বিল', 'Grand Total')}
          </AppText>
          <CurrencyText paisa={grandTotalPaisa} weight="semibold" />
        </View>
        <View style={styles.summaryRow}>
          <AppText variant="secondary" color="secondary">
            {bi('মোট জমা', 'Total Paid')}
          </AppText>
          <CurrencyText
            paisa={effectivePaidPaisa}
            weight="semibold"
            color="positive"
          />
        </View>
        {duePaisa > 0 ? (
          <View style={styles.summaryRow}>
            <AppText variant="secondary" color="negative" weight="medium">
              {dueLabel ?? bi('বাকি থাকবে', 'Due Balance')}
            </AppText>
            <CurrencyText paisa={duePaisa} weight="semibold" color="negative" />
          </View>
        ) : null}
        {changePaisa > 0 ? (
          <View style={styles.summaryRow}>
            <AppText variant="secondary" color="accent" weight="medium">
              {bi('কাস্টমার ফেরত পাবেন', 'Change Return')}
            </AppText>
            <CurrencyText paisa={changePaisa} weight="semibold" color="accent" />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 38,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexBtn: {
    flex: 1,
  },
  paymentCard: {
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryBox: {
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
