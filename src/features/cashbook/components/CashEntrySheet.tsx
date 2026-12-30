import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  PaymentMethodSelector,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';

import { useCreateCashEntryMutation } from '../hooks/useCashbook';
import {
  cashEntryFormSchema,
  type CashEntryFormValues,
} from '../schemas/cashbook.schema';

export interface CashEntrySheetProps {
  readonly visible: boolean;
  readonly initialType?: 'CASH_IN' | 'CASH_OUT';
  readonly onClose: () => void;
}

const ENTRY_TYPE_TABS = [
  { id: 'CASH_IN', label: 'ক্যাশ ইন (+)' },
  { id: 'CASH_OUT', label: 'ক্যাশ আউট (-)' },
  { id: 'OPENING', label: 'প্রারম্ভিক জের' },
] as const;

function CashEntryBody({
  initialType,
  onClose,
}: {
  readonly initialType: 'CASH_IN' | 'CASH_OUT';
  readonly onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const createMutation = useCreateCashEntryMutation();

  const [entryType, setEntryType] = useState<'CASH_IN' | 'CASH_OUT' | 'OPENING'>(
    initialType
  );

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CashEntryFormValues>({
    resolver: zodResolver(cashEntryFormSchema),
    defaultValues: {
      entryType: initialType,
      paymentMethod: 'cash',
      amountText: '',
      categoryLabel:
        initialType === 'CASH_IN' ? 'পুঁজি / অন্যান্য জমা' : 'উত্তোলন / অন্যান্য',
      note: '',
    },
  });

  const onSubmit = async (values: CashEntryFormValues) => {
    try {
      await createMutation.mutateAsync({
        entryType: values.entryType,
        paymentMethod: values.paymentMethod,
        amountPaisa: parseInputToPaisa(values.amountText),
        categoryLabel: values.categoryLabel,
        note: values.note?.trim() || null,
      });
      showToast('ক্যাশবুক এন্ট্রি সম্পন্ন হয়েছে', 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'এন্ট্রি সংরক্ষণ করা যায়নি',
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppSegmentedTabs
        options={ENTRY_TYPE_TABS}
        selectedId={entryType}
        onSelect={(nextType) => {
          setEntryType(nextType);
          setValue('entryType', nextType);
          if (nextType === 'CASH_IN') {
            setValue('categoryLabel', 'পুঁজি / অন্যান্য জমা');
          } else if (nextType === 'CASH_OUT') {
            setValue('categoryLabel', 'উত্তোলন / অন্যান্য');
          } else {
            setValue('categoryLabel', 'প্রারম্ভিক ক্যাশ জের');
          }
        }}
      />

      <Controller
        control={control}
        name="amountText"
        render={({ field }) => (
          <AppInput
            label="টাকার পরিমাণ"
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder="০.০০"
            errorText={errors.amountText?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="categoryLabel"
        render={({ field }) => (
          <AppInput
            label="হিসাবের খাত / কারণ"
            value={field.value}
            onChangeText={field.onChange}
            placeholder="যেমন: মালিকের পুঁজি জমা বা উত্তোলন"
            errorText={errors.categoryLabel?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="paymentMethod"
        render={({ field }) => (
          <PaymentMethodSelector
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <AppInput
            label="নোট (ঐচ্ছিক)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder="বিস্তারিত মন্তব্য"
          />
        )}
      />

      <AppButton
        label="ক্যাশবুকে সংরক্ষণ করুন"
        variant={entryType === 'CASH_OUT' ? 'danger' : 'primary'}
        loading={createMutation.isPending}
        onPress={handleSubmit(onSubmit)}
        fullWidth
      />
    </View>
  );
}

export function CashEntrySheet({
  visible,
  initialType = 'CASH_IN',
  onClose,
}: CashEntrySheetProps) {
  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="নতুন ক্যাশ এন্ট্রি">
      {visible ? (
        <CashEntryBody
          key={initialType}
          initialType={initialType}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}
