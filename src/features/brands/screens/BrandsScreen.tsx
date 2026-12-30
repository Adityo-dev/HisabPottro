import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppScreen,
  ConfirmDialog,
  EmptyState,
  FormField,
  ListItem,
  LoadingState,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import {
  useBrandsQuery,
  useCreateBrandMutation,
  useDeleteBrandMutation,
  useUpdateBrandMutation,
} from '../hooks/useBrands';
import { brandSchema, type Brand, type BrandFormValues } from '../types/brand.types';

export function BrandsScreen() {
  const { colors, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const brandsQuery = useBrandsQuery();
  const createMutation = useCreateBrandMutation();
  const updateMutation = useUpdateBrandMutation();
  const deleteMutation = useDeleteBrandMutation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);

  const { control, handleSubmit, reset } = useForm<BrandFormValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: { name: '' },
  });

  const brands = brandsQuery.data ?? [];

  const openCreate = () => {
    setEditing(null);
    reset({ name: '' });
    setSheetOpen(true);
  };

  const openEdit = (item: Brand) => {
    setEditing(item);
    reset({ name: item.name });
    setSheetOpen(true);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, values });
        showToast('ব্র্যান্ড আপডেট হয়েছে', 'success');
      } else {
        await createMutation.mutateAsync(values);
        showToast('নতুন ব্র্যান্ড যোগ হয়েছে', 'success');
      }
      setSheetOpen(false);
    } catch {
      showToast('সংরক্ষণ করা যায়নি', 'error');
    }
  });

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      showToast('ব্র্যান্ড মুছে ফেলা হয়েছে', 'info');
      setDeleteTarget(null);
    } catch {
      showToast('মুছে ফেলা যায়নি', 'error');
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title="ব্র্যান্ড সমূহ"
          subtitle={`${toBengaliDigits(brands.length)}টি ব্র্যান্ড`}
          showBack
          rightAction={
            <AppButton
              label="নতুন"
              size="sm"
              leftIcon={
                <Plus
                  size={16}
                  strokeWidth={2}
                  color={colors.primaryActionText}
                />
              }
              onPress={openCreate}
            />
          }
        />
      }
    >
      {brandsQuery.isLoading ? (
        <LoadingState label="ব্র্যান্ড লোড হচ্ছে" />
      ) : brands.length === 0 ? (
        <EmptyState
          title="কোনো ব্র্যান্ড নেই"
          description="পণ্যের ব্র্যান্ড অনুযায়ী সাজাতে নতুন ব্র্যান্ড যোগ করুন।"
          actionLabel="নতুন ব্র্যান্ড"
          onAction={openCreate}
        />
      ) : (
        <AppCard padding="none">
          {brands.map((brand, idx) => (
            <React.Fragment key={brand.id}>
              <ListItem
                title={brand.name}
                subtitle={`${toBengaliDigits(brand.productCount)}টি পণ্য`}
                leftIcon={
                  <Tag size={18} strokeWidth={1.5} color={colors.accentText} />
                }
                rightContent={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <AppIconButton
                      accessibilityLabel="এডিট"
                      variant="ghost"
                      size={36}
                      onPress={() => openEdit(brand)}
                      icon={
                        <Pencil
                          size={16}
                          strokeWidth={1.5}
                          color={colors.textSecondary}
                        />
                      }
                    />
                    <AppIconButton
                      accessibilityLabel="মুছুন"
                      variant="ghost"
                      size={36}
                      onPress={() => setDeleteTarget(brand)}
                      icon={
                        <Trash2
                          size={16}
                          strokeWidth={1.5}
                          color={colors.negative}
                        />
                      }
                    />
                  </View>
                }
              />
              {idx < brands.length - 1 ? <AppDivider /> : null}
            </React.Fragment>
          ))}
        </AppCard>
      )}

      <AppBottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'ব্র্যান্ড এডিট' : 'নতুন ব্র্যান্ড'}
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <FormField
            control={control}
            name="name"
            label="ব্র্যান্ডের নাম"
            placeholder="যেমন: প্রাণ (PRAN)"
          />
          <AppButton
            label={editing ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
            loading={createMutation.isPending || updateMutation.isPending}
            onPress={onSubmit}
            fullWidth
          />
        </View>
      </AppBottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="ব্র্যান্ড মুছে ফেলবেন?"
        description={`"${deleteTarget?.name ?? ''}" তালিকা থেকে সরানো হবে।`}
        confirmLabel="মুছুন"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppScreen>
  );
}
