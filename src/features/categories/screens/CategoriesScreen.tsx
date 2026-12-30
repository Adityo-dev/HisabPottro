import { zodResolver } from '@hookform/resolvers/zod';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSelect,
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
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryMutation,
} from '../hooks/useCategories';
import {
  categorySchema,
  type Category,
  type CategoryFormValues,
} from '../types/category.types';

export function CategoriesScreen() {
  const { colors, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const categoriesQuery = useCategoriesQuery();
  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();
  const deleteMutation = useDeleteCategoryMutation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [parentId, setParentId] = useState<string>('none');

  const { control, handleSubmit, reset } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', parentId: null },
  });

  const categories = categoriesQuery.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setParentId('none');
    reset({ name: '', parentId: null });
    setSheetOpen(true);
  };

  const openEdit = (item: Category) => {
    setEditing(item);
    setParentId(item.parentId ?? 'none');
    reset({ name: item.name, parentId: item.parentId });
    setSheetOpen(true);
  };

  const onSubmit = handleSubmit(async (values) => {
    const payload: CategoryFormValues = {
      name: values.name,
      parentId: parentId === 'none' ? null : parentId,
    };

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, values: payload });
        showToast('ক্যাটাগরি আপডেট হয়েছে', 'success');
      } else {
        await createMutation.mutateAsync(payload);
        showToast('নতুন ক্যাটাগরি যোগ হয়েছে', 'success');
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
      showToast('ক্যাটাগরি মুছে ফেলা হয়েছে', 'info');
      setDeleteTarget(null);
    } catch {
      showToast('মুছে ফেলা যায়নি', 'error');
    }
  };

  const parentOptions = [
    { value: 'none', label: 'মূল ক্যাটাগরি (কোনো প্যারেন্ট নেই)' },
    ...categories
      .filter((c) => c.id !== editing?.id && !c.parentId)
      .map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <AppScreen
      header={
        <AppHeader
          title="ক্যাটাগরি ও সাব-ক্যাটাগরি"
          subtitle={`${toBengaliDigits(categories.length)}টি ক্যাটাগরি`}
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
      {categoriesQuery.isLoading ? (
        <LoadingState label="ক্যাটাগরি লোড হচ্ছে" />
      ) : categories.length === 0 ? (
        <EmptyState
          title="কোনো ক্যাটাগরি নেই"
          description="পণ্যের ধরন সাজাতে নতুন ক্যাটাগরি তৈরি করুন।"
          actionLabel="নতুন ক্যাটাগরি"
          onAction={openCreate}
        />
      ) : (
        <AppCard padding="none">
          {categories.map((cat, idx) => (
            <React.Fragment key={cat.id}>
              <ListItem
                title={cat.name}
                subtitle={
                  cat.parentName
                    ? `মূল: ${cat.parentName} · ${toBengaliDigits(cat.productCount)}টি পণ্য`
                    : `${toBengaliDigits(cat.productCount)}টি পণ্য`
                }
                leftIcon={
                  <FolderTree
                    size={18}
                    strokeWidth={1.5}
                    color={colors.accentText}
                  />
                }
                rightContent={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    {cat.parentName ? (
                      <AppBadge label="সাব" tone="neutral" showDot={false} />
                    ) : null}
                    <AppIconButton
                      accessibilityLabel="এডিট"
                      variant="ghost"
                      size={36}
                      onPress={() => openEdit(cat)}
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
                      onPress={() => setDeleteTarget(cat)}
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
              {idx < categories.length - 1 ? <AppDivider /> : null}
            </React.Fragment>
          ))}
        </AppCard>
      )}

      <AppBottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'ক্যাটাগরি এডিট' : 'নতুন ক্যাটাগরি'}
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <FormField
            control={control}
            name="name"
            label="ক্যাটাগরির নাম"
            placeholder="যেমন: চাল ও ডাল"
          />

          <AppSelect
            label="মূল ক্যাটাগরি (ঐচ্ছিক)"
            value={parentId}
            options={parentOptions}
            onChange={setParentId}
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
        title="ক্যাটাগরি মুছে ফেলবেন?"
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
