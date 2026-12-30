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
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import {
  useBrandsQuery,
  useCreateBrandMutation,
  useDeleteBrandMutation,
  useUpdateBrandMutation,
} from '../hooks/useBrands';
import { brandSchema, type Brand, type BrandFormValues } from '../types/brand.types';

export function BrandsScreen() {
  const { colors, spacing } = useAppTheme();
  const { bi, t, digits } = useTranslation();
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
        showToast(bi('ব্র্যান্ড আপডেট হয়েছে', 'Brand updated'), 'success');
      } else {
        await createMutation.mutateAsync(values);
        showToast(bi('নতুন ব্র্যান্ড যোগ হয়েছে', 'New brand added'), 'success');
      }
      setSheetOpen(false);
    } catch {
      showToast(bi('সংরক্ষণ করা যায়নি', 'Failed to save'), 'error');
    }
  });

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      showToast(bi('ব্র্যান্ড মুছে ফেলা হয়েছে', 'Brand removed'), 'info');
      setDeleteTarget(null);
    } catch {
      showToast(bi('মুছে ফেলা যায়নি', 'Could not delete'), 'error');
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={bi('ব্র্যান্ড সমূহ', 'Brands')}
          subtitle={bi(`${digits(brands.length)}টি ব্র্যান্ড`, `${digits(brands.length)} brands`)}
          showBack
          rightAction={
            <AppButton
              label={bi('নতুন', 'New')}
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
        <LoadingState label={bi('ব্র্যান্ড লোড হচ্ছে', 'Loading brands...')} />
      ) : brands.length === 0 ? (
        <EmptyState
          title={bi('কোনো ব্র্যান্ড নেই', 'No brands')}
          description={bi(
            'পণ্যের ব্র্যান্ড অনুযায়ী সাজাতে নতুন ব্র্যান্ড যোগ করুন।',
            'Add brands to group your products.'
          )}
          actionLabel={bi('নতুন ব্র্যান্ড', 'New Brand')}
          onAction={openCreate}
        />
      ) : (
        <AppCard padding="none">
          {brands.map((brand, idx) => (
            <React.Fragment key={brand.id}>
              <ListItem
                title={brand.name}
                subtitle={bi(`${digits(brand.productCount)}টি পণ্য`, `${digits(brand.productCount)} items`)}
                leftIcon={
                  <Tag size={18} strokeWidth={1.5} color={colors.accentText} />
                }
                rightContent={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <AppIconButton
                      accessibilityLabel={bi('এডিট', 'Edit')}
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
                      accessibilityLabel={bi('মুছুন', 'Delete')}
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
        title={
          editing
            ? bi('ব্র্যান্ড এডিট', 'Edit Brand')
            : bi('নতুন ব্র্যান্ড', 'New Brand')
        }
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <FormField
            control={control}
            name="name"
            label={bi('ব্র্যান্ডের নাম', 'Brand Name')}
            placeholder={bi('যেমন: প্রাণ (PRAN)', 'e.g. PRAN')}
          />
          <AppButton
            label={editing ? bi('আপডেট করুন', 'Update') : t('common.save')}
            loading={createMutation.isPending || updateMutation.isPending}
            onPress={onSubmit}
            fullWidth
          />
        </View>
      </AppBottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title={bi('ব্র্যান্ড মুছে ফেলবেন?', 'Delete brand?')}
        description={bi(
          `"${deleteTarget?.name ?? ''}" তালিকা থেকে সরানো হবে।`,
          `"${deleteTarget?.name ?? ''}" will be removed from brands.`
        )}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppScreen>
  );
}
