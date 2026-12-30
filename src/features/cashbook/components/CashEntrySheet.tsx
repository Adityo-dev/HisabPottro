import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  PaymentMethodSelector,
} from '@/components';
import { useTranslation } from '@/lib/i18n';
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

function CashEntryBody({
  initialType,
  onClose,
}: {
  readonly initialType: 'CASH_IN' | 'CASH_OUT';
  readonly onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const createMutation = useCreateCashEntryMutation();

  const entryTypeTabs = useMemo(
    () => [
      { id: 'CASH_IN' as const, label: bi('ক্যাশ ইন (+)', 'Cash In (+)') },
      { id: 'CASH_OUT' as const, label: bi('ক্যাশ আউট (-)', 'Cash Out (-)') },
      { id: 'OPENING' as const, label: bi('প্রারম্ভিক জের', 'Opening') },
    ],
    [bi]
  );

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
        initialType === 'CASH_IN'
          ? bi('পুঁজি / অন্যান্য জমা', 'Capital / Other Cash In')
          : bi('উত্তোলন / অন্যান্য', 'Drawings / Other Out'),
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
      showToast(
        bi('ক্যাশবুক এন্ট্রি সম্পন্ন হয়েছে', 'Cashbook entry saved'),
        'success'
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('এন্ট্রি সংরক্ষণ করা যায়নি', 'Could not save entry'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppSegmentedTabs
        options={entryTypeTabs}
        selectedId={entryType}
        onSelect={(nextType) => {
          setEntryType(nextType);
          setValue('entryType', nextType);
          if (nextType === 'CASH_IN') {
            setValue(
              'categoryLabel',
              bi('পুঁজি / অন্যান্য জমা', 'Capital / Other Cash In')
            );
          } else if (nextType === 'CASH_OUT') {
            setValue(
              'categoryLabel',
              bi('উত্তোলন / অন্যান্য', 'Drawings / Other Out')
            );
          } else {
            setValue(
              'categoryLabel',
              bi('প্রারম্ভিক ক্যাশ জের', 'Opening Cash Balance')
            );
          }
        }}
      />

      <Controller
        control={control}
        name="amountText"
        render={({ field }) => (
          <AppInput
            label={bi('টাকার পরিমাণ', 'Amount')}
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder={digits('0.00')}
            errorText={errors.amountText?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="categoryLabel"
        render={({ field }) => (
          <AppInput
            label={bi('হিসাবের খাত / কারণ', 'Category / Reason')}
            value={field.value}
            onChangeText={field.onChange}
            placeholder={bi(
              'যেমন: মালিকের পুঁজি জমা বা উত্তোলন',
              'e.g. Owner capital or withdrawal'
            )}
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
            label={bi('নোট (ঐচ্ছিক)', 'Note (Optional)')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder={bi('বিস্তারিত মন্তব্য', 'Details')}
          />
        )}
      />

      <AppButton
        label={bi('ক্যাশবুকে সংরক্ষণ করুন', 'Save to Cashbook')}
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
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('নতুন ক্যাশ এন্ট্রি', 'New Cash Entry')}
    >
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
