import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  AppText,
  CurrencyText,
  PaymentMethodSelector,
} from '@/components';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';

import {
  useAddCustomerDueMutation,
  useCollectDueMutation,
} from '../hooks/useCustomers';
import {
  addDueFormSchema,
  dueCollectionFormSchema,
} from '../schemas/customer.schema';
import type { CustomerListItem } from '../types/customer.types';

export type CustomerKhataActionMode = 'collect' | 'give_due';

export interface DueCollectionSheetProps {
  readonly visible: boolean;
  readonly customer: CustomerListItem | null;
  readonly initialMode?: CustomerKhataActionMode;
  readonly onClose: () => void;
}

const MODE_TABS = [
  { id: 'collect', label: 'টাকা পেলাম (আদায়)' },
  { id: 'give_due', label: 'বাকি দিলাম (+ যোগ)' },
] as const;

interface KhataSheetBodyProps {
  readonly customer: CustomerListItem;
  readonly initialMode: CustomerKhataActionMode;
  readonly onClose: () => void;
}

function KhataSheetBody({
  customer,
  initialMode,
  onClose,
}: KhataSheetBodyProps) {
  const { colors, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const collectMutation = useCollectDueMutation();
  const addDueMutation = useAddCustomerDueMutation();

  const [mode, setMode] = useState<CustomerKhataActionMode>(initialMode);
  const [method, setMethod] = useState<PaymentMethodCode>('cash');
  const [amountText, setAmountText] = useState(
    initialMode === 'collect' && customer.currentDuePaisa > 0
      ? (customer.currentDuePaisa / 100).toString()
      : ''
  );
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState<string | undefined>(undefined);

  const isCollect = mode === 'collect';
  const enteredPaisa = parseInputToPaisa(amountText);
  const projectedBalancePaisa = isCollect
    ? customer.currentDuePaisa - Math.max(0, enteredPaisa)
    : customer.currentDuePaisa + Math.max(0, enteredPaisa);

  const handleModeSwitch = (nextMode: CustomerKhataActionMode) => {
    setMode(nextMode);
    setAmountError(undefined);
    if (nextMode === 'collect' && customer.currentDuePaisa > 0 && !amountText) {
      setAmountText((customer.currentDuePaisa / 100).toString());
    } else if (nextMode === 'give_due') {
      setAmountText('');
    }
  };

  const handleSubmit = async () => {
    if (isCollect) {
      const parsed = dueCollectionFormSchema.safeParse({
        method,
        amountText,
        note,
      });
      if (!parsed.success) {
        setAmountError(parsed.error.issues[0]?.message ?? 'সঠিক তথ্য দিন');
        return;
      }
      setAmountError(undefined);
      try {
        await collectMutation.mutateAsync({
          customerId: customer.id,
          method: parsed.data.method,
          amountPaisa: parseInputToPaisa(parsed.data.amountText),
          note: parsed.data.note?.trim() || null,
        });
        showToast('বাকি আদায় খাতায় যুক্ত হয়েছে', 'success');
        onClose();
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'বাকি আদায় করা যায়নি',
          'error'
        );
      }
      return;
    }

    const parsedDue = addDueFormSchema.safeParse({
      amountText,
      note,
    });
    if (!parsedDue.success) {
      setAmountError(parsedDue.error.issues[0]?.message ?? 'সঠিক পরিমাণ লিখুন');
      return;
    }
    setAmountError(undefined);
    try {
      await addDueMutation.mutateAsync({
        customerId: customer.id,
        amountPaisa: parseInputToPaisa(parsedDue.data.amountText),
        note: parsedDue.data.note?.trim() || null,
      });
      showToast('নতুন বাকি কাস্টমারের খাতায় যুক্ত হয়েছে', 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'বাকি যোগ করা যায়নি',
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <View
        style={[
          styles.summaryBanner,
          {
            backgroundColor: colors.surfaceRaised,
            borderColor: colors.border,
            borderRadius: radius.sm,
            padding: spacing.md,
          },
        ]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="body" weight="semibold">
            {customer.name}
          </AppText>
          <AppText variant="caption" color="muted">
            বর্তমান মোট বাকি
          </AppText>
        </View>
        <CurrencyText
          paisa={Math.max(0, customer.currentDuePaisa)}
          variant="subhead"
          weight="semibold"
          color={customer.currentDuePaisa > 0 ? 'negative' : 'positive'}
        />
      </View>

      <AppSegmentedTabs<CustomerKhataActionMode>
        options={MODE_TABS}
        selectedId={mode}
        onSelect={handleModeSwitch}
      />

      {isCollect && customer.currentDuePaisa > 0 ? (
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <AppButton
            label="পুরো বাকি"
            variant="secondary"
            size="sm"
            onPress={() => {
              setAmountError(undefined);
              setAmountText((customer.currentDuePaisa / 100).toString());
            }}
            style={{ flex: 1 }}
          />
          <AppButton
            label="অর্ধেক"
            variant="secondary"
            size="sm"
            onPress={() => {
              setAmountError(undefined);
              setAmountText(
                (Math.round(customer.currentDuePaisa / 2) / 100).toString()
              );
            }}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}

      <AppInput
        label={isCollect ? 'আদায়ের পরিমাণ (টাকা)' : 'নতুন বাকির পরিমাণ (টাকা)'}
        value={amountText}
        onChangeText={(text) => {
          setAmountText(text);
          setAmountError(undefined);
        }}
        numericMode={{ allowDecimal: true }}
        keyboardType="decimal-pad"
        placeholder="০.০০"
        errorText={amountError}
      />

      {isCollect ? (
        <PaymentMethodSelector value={method} onChange={setMethod} />
      ) : null}

      <AppInput
        label={isCollect ? 'নোট / বিবরণ (ঐচ্ছিক)' : 'কী বাবদ বাকি? (ঐচ্ছিক)'}
        value={note}
        onChangeText={setNote}
        placeholder={
          isCollect
            ? 'যেমন: আংশিক বাকি পরিশোধ'
            : 'যেমন: মিনিকেট চাল ৫ কেজি ও সয়াবিন তেল'
        }
      />

      {enteredPaisa > 0 ? (
        <View
          style={[
            styles.previewRow,
            {
              backgroundColor: colors.accentMuted,
              borderColor: colors.border,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
            },
          ]}
        >
          <AppText variant="caption" color="secondary">
            {isCollect ? 'আদায়ের পর সম্ভাব্য জের' : 'নতুন মোট বাকি হবে'}
          </AppText>
          <CurrencyText
            paisa={projectedBalancePaisa}
            variant="secondary"
            weight="semibold"
            color={projectedBalancePaisa > 0 ? 'negative' : 'positive'}
          />
        </View>
      ) : null}

      <AppButton
        label={isCollect ? 'আদায় নিশ্চিত করুন' : 'বাকি খাতায় তুলুন'}
        loading={collectMutation.isPending || addDueMutation.isPending}
        onPress={() => void handleSubmit()}
        fullWidth
      />
    </View>
  );
}

export function DueCollectionSheet({
  visible,
  customer,
  initialMode = 'collect',
  onClose,
}: DueCollectionSheetProps) {
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="বাকি-খাতা লেনদেন"
    >
      {visible && customer ? (
        <KhataSheetBody
          key={`${customer.id}-${initialMode}`}
          customer={customer}
          initialMode={initialMode}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  summaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 12,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
});
