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
import { useTranslation } from '@/lib/i18n';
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
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const modeTabs = [
    { id: 'collect' as const, label: bi('টাকা পেলাম (আদায়)', 'Collect Payment') },
    { id: 'give_due' as const, label: bi('বাকি দিলাম (+ যোগ)', 'Add New Due (+)') },
  ] as const;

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
  const maxCollectiblePaisa = Math.max(0, customer.currentDuePaisa);
  const exceedsDue = isCollect && enteredPaisa > maxCollectiblePaisa;
  const noDueToCollect = isCollect && maxCollectiblePaisa <= 0;
  const projectedBalancePaisa = isCollect
    ? Math.max(0, customer.currentDuePaisa - Math.max(0, enteredPaisa))
    : customer.currentDuePaisa + Math.max(0, enteredPaisa);

  const liveAmountError = noDueToCollect
    ? bi(
        'এই কাস্টমারের কোনো বকেয়া নেই — নতুন বাকি দিতে চাইলে পাশের ট্যাব ব্যবহার করুন',
        'This customer has no due — switch tab to add new due'
      )
    : exceedsDue
      ? bi(
          `বর্তমান বকেয়া ৳ ${digits((maxCollectiblePaisa / 100).toFixed(2))}-এর বেশি আদায় করা যাবে না`,
          `Cannot collect more than current due (৳ ${(maxCollectiblePaisa / 100).toFixed(2)})`
        )
      : amountError;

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
      if (maxCollectiblePaisa <= 0) {
        setAmountError(
          bi('এই কাস্টমারের কোনো বকেয়া নেই', 'This customer has no due')
        );
        return;
      }
      const parsed = dueCollectionFormSchema.safeParse({
        method,
        amountText,
        note,
      });
      if (!parsed.success) {
        setAmountError(parsed.error.issues[0]?.message ?? 'সঠিক তথ্য দিন');
        return;
      }
      const parsedPaisa = parseInputToPaisa(parsed.data.amountText);
      if (parsedPaisa > maxCollectiblePaisa) {
        setAmountError(
          bi(
            `বর্তমান বকেয়া ৳ ${digits((maxCollectiblePaisa / 100).toFixed(2))}-এর বেশি আদায় করা যাবে না`,
            `Cannot collect more than current due (৳ ${(maxCollectiblePaisa / 100).toFixed(2)})`
          )
        );
        return;
      }
      setAmountError(undefined);
      try {
        await collectMutation.mutateAsync({
          customerId: customer.id,
          method: parsed.data.method,
          amountPaisa: parsedPaisa,
          note: parsed.data.note?.trim() || null,
        });
        showToast(
          bi('বাকি আদায় খাতায় যুক্ত হয়েছে', 'Payment recorded in ledger'),
          'success'
        );
        onClose();
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : bi('বাকি আদায় করা যায়নি', 'Failed to record payment'),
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
      setAmountError(
        parsedDue.error.issues[0]?.message ?? bi('সঠিক পরিমাণ লিখুন', 'Enter a valid amount')
      );
      return;
    }
    setAmountError(undefined);
    try {
      await addDueMutation.mutateAsync({
        customerId: customer.id,
        amountPaisa: parseInputToPaisa(parsedDue.data.amountText),
        note: parsedDue.data.note?.trim() || null,
      });
      showToast(
        bi('নতুন বাকি কাস্টমারের খাতায় যুক্ত হয়েছে', 'New due added to ledger'),
        'success'
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('বাকি যোগ করা যায়নি', 'Failed to add due'),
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
            {bi('বর্তমান মোট বাকি', 'Current Net Due')}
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
        options={modeTabs}
        selectedId={mode}
        onSelect={handleModeSwitch}
      />

      {isCollect && customer.currentDuePaisa > 0 ? (
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <AppButton
            label={bi('পুরো বাকি', 'Full Due')}
            variant="secondary"
            size="sm"
            onPress={() => {
              setAmountError(undefined);
              setAmountText((customer.currentDuePaisa / 100).toString());
            }}
            style={{ flex: 1 }}
          />
          <AppButton
            label={bi('অর্ধেক', 'Half')}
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
        label={
          isCollect
            ? bi('আদায়ের পরিমাণ (টাকা)', 'Payment Amount (BDT)')
            : bi('নতুন বাকির পরিমাণ (টাকা)', 'New Due Amount (BDT)')
        }
        value={amountText}
        onChangeText={(text) => {
          setAmountText(text);
          setAmountError(undefined);
        }}
        numericMode={{ allowDecimal: true }}
        keyboardType="decimal-pad"
        placeholder={digits('0.00')}
        helperText={
          isCollect && maxCollectiblePaisa > 0
            ? bi(
                `সর্বোচ্চ আদায়যোগ্য: ৳ ${digits((maxCollectiblePaisa / 100).toFixed(2))}`,
                `Max collectible: ৳ ${(maxCollectiblePaisa / 100).toFixed(2)}`
              )
            : undefined
        }
        errorText={liveAmountError}
      />

      {isCollect ? (
        <PaymentMethodSelector value={method} onChange={setMethod} />
      ) : null}

      <AppInput
        label={
          isCollect
            ? bi('নোট / বিবরণ (ঐচ্ছিক)', 'Note / Reference (Optional)')
            : bi('কী বাবদ বাকি? (ঐচ্ছিক)', 'Reason / Items (Optional)')
        }
        value={note}
        onChangeText={setNote}
        placeholder={
          isCollect
            ? bi('যেমন: আংশিক বাকি পরিশোধ', 'e.g. Partial due collection')
            : bi('যেমন: মিনিকেট চাল ৫ কেজি ও সয়াবিন তেল', 'e.g. 5 kg rice & cooking oil')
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
            {isCollect
              ? bi('আদায়ের পর সম্ভাব্য জের', 'Projected balance after payment')
              : bi('নতুন মোট বাকি হবে', 'New total due')}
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
        label={
          isCollect
            ? bi('আদায় নিশ্চিত করুন', 'Confirm Payment')
            : bi('বাকি খাতায় তুলুন', 'Save New Due')
        }
        disabled={noDueToCollect || exceedsDue}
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
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('বাকি-খাতা লেনদেন', 'Credit Ledger Transaction')}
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
