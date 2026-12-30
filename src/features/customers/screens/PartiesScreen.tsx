import { useRouter } from 'expo-router';
import { Building2, Plus, User } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSegmentedTabs,
  AppStatCard,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
} from '@/components';
import { SupplierFormSheet } from '@/features/suppliers/components/SupplierFormSheet';
import { SupplierPaymentSheet } from '@/features/suppliers/components/SupplierPaymentSheet';
import { useSuppliersQuery } from '@/features/suppliers/hooks/useSuppliers';
import type { SupplierListItem } from '@/features/suppliers/types/supplier.types';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import { CustomerFormSheet } from '../components/CustomerFormSheet';
import { DueCollectionSheet } from '../components/DueCollectionSheet';
import { useCustomersQuery } from '../hooks/useCustomers';
import type { CustomerListItem } from '../types/customer.types';

const PARTY_TABS = [
  { id: 'customers', label: 'কাস্টমার' },
  { id: 'suppliers', label: 'সাপ্লায়ার' },
] as const;

const FILTER_OPTIONS = [
  { id: 'all', label: 'সকল' },
  { id: 'outstanding', label: 'শুধু বাকি / দেনা' },
] as const;

export function PartiesScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();

  const [partyType, setPartyType] = useState<'customers' | 'suppliers'>(
    'customers'
  );
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [filterMode, setFilterMode] = useState<'all' | 'outstanding'>('all');

  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [addSupplierOpen, setAddSupplierOpen] = useState(false);
  const [collectTarget, setCollectTarget] = useState<CustomerListItem | null>(
    null
  );
  const [payTarget, setPayTarget] = useState<SupplierListItem | null>(null);

  const customersQuery = useCustomersQuery({
    search: debouncedSearch,
    dueOnly: filterMode === 'outstanding',
  });
  const suppliersQuery = useSuppliersQuery({
    search: debouncedSearch,
    payableOnly: filterMode === 'outstanding',
  });

  const allCustomersSummaryQuery = useCustomersQuery();
  const allSuppliersSummaryQuery = useSuppliersQuery();

  const totalReceivablePaisa = useMemo(
    () =>
      (allCustomersSummaryQuery.data ?? []).reduce(
        (sum, c) => sum + Math.max(0, c.currentDuePaisa),
        0
      ),
    [allCustomersSummaryQuery.data]
  );

  const totalPayablePaisa = useMemo(
    () =>
      (allSuppliersSummaryQuery.data ?? []).reduce(
        (sum, s) => sum + Math.max(0, s.currentPayablePaisa),
        0
      ),
    [allSuppliersSummaryQuery.data]
  );

  const isCustomers = partyType === 'customers';
  const customers = customersQuery.data ?? [];
  const suppliers = suppliersQuery.data ?? [];

  return (
    <AppScreen
      hasTabBar
      header={
        <AppHeader
          title="বাকি-খাতা"
          subtitle="কাস্টমার পাওনা ও সাপ্লায়ার দেনা"
          rightAction={
            <AppButton
              label={isCustomers ? 'নতুন কাস্টমার' : 'নতুন সাপ্লায়ার'}
              size="sm"
              leftIcon={
                <Plus
                  size={15}
                  strokeWidth={2}
                  color={colors.primaryActionText}
                />
              }
              onPress={() => {
                if (isCustomers) {
                  setAddCustomerOpen(true);
                } else {
                  setAddSupplierOpen(true);
                }
              }}
            />
          }
        />
      }
    >
      <View style={[styles.kpiRow, { gap: spacing.sm }]}>
        <AppStatCard
          label="কাস্টমার পাওনা"
          amountPaisa={totalReceivablePaisa}
          valueColor={totalReceivablePaisa > 0 ? 'negative' : 'positive'}
          style={styles.kpiHalf}
        />
        <AppStatCard
          label="সাপ্লায়ার দেনা"
          amountPaisa={totalPayablePaisa}
          valueColor={totalPayablePaisa > 0 ? 'warning' : 'primary'}
          style={styles.kpiHalf}
        />
      </View>

      <AppSegmentedTabs
        options={PARTY_TABS}
        selectedId={partyType}
        onSelect={setPartyType}
      />

      <AppSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={
          isCustomers
            ? 'কাস্টমারের নাম, ফোন বা ঠিকানা খুঁজুন'
            : 'সাপ্লায়ার, প্রতিষ্ঠান বা ফোন খুঁজুন'
        }
      />

      <FilterBar<'all' | 'outstanding'>
        options={FILTER_OPTIONS}
        selectedId={filterMode}
        onSelect={setFilterMode}
      />

      {isCustomers ? (
        customersQuery.isLoading ? (
          <LoadingState label="কাস্টমার তালিকা লোড হচ্ছে" />
        ) : customersQuery.isError ? (
          <ErrorState
            title="কাস্টমার লোড করা যায়নি"
            onRetry={() => void customersQuery.refetch()}
          />
        ) : customers.length === 0 ? (
          <EmptyState
            icon={<User size={20} strokeWidth={1.5} color={colors.textMuted} />}
            title="কোনো কাস্টমার পাওয়া যায়নি"
            description="নতুন কাস্টমার যোগ করুন বা সার্চ ফিল্টার বদলান।"
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {customers.map((customer) => {
              const hasDue = customer.currentDuePaisa > 0;
              return (
                <AppCard key={customer.id} padding="md">
                  <View style={{ gap: spacing.sm }}>
                    <Pressable
                      onPress={() =>
                        router.push(ROUTES.customers.detail(customer.id))
                      }
                      style={styles.cardTopRow}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="body" weight="semibold">
                          {customer.name}
                        </AppText>
                        <AppText variant="caption" color="muted">
                          {toBengaliDigits(customer.phone)} · {customer.address}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <CurrencyText
                          paisa={Math.max(0, customer.currentDuePaisa)}
                          weight="semibold"
                          color={hasDue ? 'negative' : 'positive'}
                        />
                        <AppBadge
                          label={hasDue ? 'বাকি' : 'পরিশোধিত'}
                          tone={hasDue ? 'negative' : 'positive'}
                        />
                      </View>
                    </Pressable>

                    <AppDivider />

                    <View style={[styles.cardActions, { gap: spacing.sm }]}>
                      <AppButton
                        label="খাতা দেখুন"
                        variant="secondary"
                        size="sm"
                        onPress={() =>
                          router.push(ROUTES.customers.detail(customer.id))
                        }
                        style={styles.halfBtn}
                      />
                      <AppButton
                        label="বাকি / আদায়"
                        variant={hasDue ? 'primary' : 'secondary'}
                        size="sm"
                        onPress={() => setCollectTarget(customer)}
                        style={styles.halfBtn}
                      />
                    </View>
                  </View>
                </AppCard>
              );
            })}
          </View>
        )
      ) : suppliersQuery.isLoading ? (
        <LoadingState label="সাপ্লায়ার তালিকা লোড হচ্ছে" />
      ) : suppliersQuery.isError ? (
        <ErrorState
          title="সাপ্লায়ার লোড করা যায়নি"
          onRetry={() => void suppliersQuery.refetch()}
        />
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={
            <Building2 size={20} strokeWidth={1.5} color={colors.textMuted} />
          }
          title="কোনো সাপ্লায়ার পাওয়া যায়নি"
          description="নতুন সাপ্লায়ার যোগ করুন বা সার্চ ফিল্টার বদলান।"
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {suppliers.map((supplier) => {
            const hasPayable = supplier.currentPayablePaisa > 0;
            return (
              <AppCard key={supplier.id} padding="md">
                <View style={{ gap: spacing.sm }}>
                  <Pressable
                    onPress={() =>
                      router.push(ROUTES.suppliers.detail(supplier.id))
                    }
                    style={styles.cardTopRow}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="body" weight="semibold">
                        {supplier.companyName}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {supplier.name} · {toBengaliDigits(supplier.phone)}
                      </AppText>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <CurrencyText
                        paisa={Math.max(0, supplier.currentPayablePaisa)}
                        weight="semibold"
                        color={hasPayable ? 'warning' : 'positive'}
                      />
                      <AppBadge
                        label={hasPayable ? 'দেনা' : 'পরিশোধিত'}
                        tone={hasPayable ? 'warning' : 'positive'}
                      />
                    </View>
                  </Pressable>

                  <AppDivider />

                  <View style={[styles.cardActions, { gap: spacing.sm }]}>
                    <AppButton
                      label="খাতা দেখুন"
                      variant="secondary"
                      size="sm"
                      onPress={() =>
                        router.push(ROUTES.suppliers.detail(supplier.id))
                      }
                      style={styles.halfBtn}
                    />
                    <AppButton
                      label="পরিশোধ করুন"
                      variant={hasPayable ? 'primary' : 'secondary'}
                      size="sm"
                      onPress={() => setPayTarget(supplier)}
                      style={styles.halfBtn}
                    />
                  </View>
                </View>
              </AppCard>
            );
          })}
        </View>
      )}

      <CustomerFormSheet
        visible={addCustomerOpen}
        onClose={() => setAddCustomerOpen(false)}
      />

      <SupplierFormSheet
        visible={addSupplierOpen}
        onClose={() => setAddSupplierOpen(false)}
      />

      <DueCollectionSheet
        visible={collectTarget !== null}
        customer={collectTarget}
        onClose={() => setCollectTarget(null)}
      />

      <SupplierPaymentSheet
        visible={payTarget !== null}
        supplier={payTarget}
        onClose={() => setPayTarget(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  kpiRow: {
    flexDirection: 'row',
  },
  kpiHalf: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
