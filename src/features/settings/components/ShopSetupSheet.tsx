import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppText,
} from '@/components';
import type { ShopSummary } from '@/features/auth/types/auth.types';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import {
  useCreateShopMutation,
  useUpdateShopProfileMutation,
} from '../hooks/useSettings';
import { shopProfileSchema } from '../schemas/settings.schema';

export interface ShopSetupSheetProps {
  readonly visible: boolean;
  readonly mode: 'edit' | 'create';
  readonly shop: ShopSummary | null;
  readonly onClose: () => void;
}

interface FormErrors {
  name?: string;
  businessType?: string;
  phone?: string;
  address?: string;
}

function ShopSetupBody({
  mode,
  shop,
  onClose,
}: Omit<ShopSetupSheetProps, 'visible'>) {
  const { spacing } = useAppTheme();
  const { t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const updateMutation = useUpdateShopProfileMutation();
  const createMutation = useCreateShopMutation();

  const [name, setName] = useState(mode === 'edit' ? shop?.name ?? '' : '');
  const [businessType, setBusinessType] = useState(
    mode === 'edit'
      ? shop?.businessType ?? ''
      : bi('মুদি ও জেনারেল স্টোর', 'Grocery & General Store')
  );
  const [phone, setPhone] = useState(mode === 'edit' ? shop?.phone ?? '' : '');
  const [address, setAddress] = useState(
    mode === 'edit' ? shop?.address ?? '' : ''
  );
  const [errors, setErrors] = useState<FormErrors>({});

  const isPending = updateMutation.isPending || createMutation.isPending;

  const handleSave = async () => {
    const parsed = shopProfileSchema.safeParse({
      name,
      businessType,
      phone,
      address,
    });

    if (!parsed.success) {
      const next: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormErrors | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    try {
      if (mode === 'edit' && shop) {
        await updateMutation.mutateAsync({
          shopId: shop.id,
          name: parsed.data.name,
          businessType: parsed.data.businessType,
          phone: parsed.data.phone,
          address: parsed.data.address,
        });
        showToast(
          bi('দোকানের তথ্য হালনাগাদ হয়েছে', 'Shop profile updated'),
          'success'
        );
      } else {
        await createMutation.mutateAsync({
          name: parsed.data.name,
          businessType: parsed.data.businessType,
          phone: parsed.data.phone,
          address: parsed.data.address,
        });
        showToast(
          bi('নতুন দোকান তৈরি ও সক্রিয় করা হয়েছে', 'New shop created and activated'),
          'success'
        );
      }
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi('দোকানের তথ্য সংরক্ষণ করা যায়নি', 'Could not save shop details'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppInput
        label={bi('দোকানের নাম', 'Shop Name')}
        placeholder={bi('যেমন: মা-বাবা এন্টারপ্রাইজ', 'e.g. Maa-Baba Enterprise')}
        value={name}
        onChangeText={setName}
        errorText={errors.name}
      />

      <AppInput
        label={bi('ব্যবসার ধরন', 'Business Type')}
        placeholder={bi('যেমন: মুদি ও কসমেটিকস', 'e.g. Grocery & Cosmetics')}
        value={businessType}
        onChangeText={setBusinessType}
        errorText={errors.businessType}
      />

      <AppInput
        label={bi('মোবাইল নম্বর', 'Mobile Number')}
        placeholder={digits('01711112233')}
        value={phone}
        onChangeText={setPhone}
        numericMode={{ allowDecimal: false }}
        maxLength={14}
        errorText={errors.phone}
      />

      <AppInput
        label={bi('ঠিকানা', 'Address')}
        placeholder={bi('বাজার বা রোডের নাম, জেলা', 'Market or street, District')}
        value={address}
        onChangeText={setAddress}
        errorText={errors.address}
      />

      {mode === 'create' ? (
        <AppText variant="caption" color="muted">
          {bi(
            'নতুন দোকান তৈরি করলে স্বয়ংক্রিয়ভাবে সেটি বর্তমান সক্রিয় দোকান হিসেবে চালু হবে।',
            'Creating a new shop will automatically set it as the active shop.'
          )}
        </AppText>
      ) : null}

      <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.xs }]}>
        <AppButton
          label={t('common.cancel')}
          variant="secondary"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <AppButton
          label={
            mode === 'edit'
              ? bi('তথ্য সংরক্ষণ', 'Save Changes')
              : bi('দোকান তৈরি করুন', 'Create Shop')
          }
          loading={isPending}
          onPress={() => void handleSave()}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

export function ShopSetupSheet({
  visible,
  mode,
  shop,
  onClose,
}: ShopSetupSheetProps) {
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={
        mode === 'edit'
          ? bi('দোকানের প্রোফাইল সম্পাদনা', 'Edit Shop Profile')
          : bi('নতুন দোকান সেটআপ', 'Setup New Shop')
      }
    >
      {visible ? (
        <ShopSetupBody
          key={`${mode}-${shop?.id ?? 'new'}`}
          mode={mode}
          shop={shop}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
