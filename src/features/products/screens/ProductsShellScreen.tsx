import { Package } from 'lucide-react-native';
import React, { useState } from 'react';

import {
  AppHeader,
  AppScreen,
  AppSearchInput,
  EmptyState,
  FilterBar,
} from '@/components';
import { useAppTheme } from '@/lib/theme';

const STOCK_FILTERS = [
  { id: 'all', label: 'সব পণ্য' },
  { id: 'low', label: 'স্টক কম' },
  { id: 'out', label: 'স্টক শেষ' },
] as const;

export function ProductsShellScreen() {
  const { colors } = useAppTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');

  return (
    <AppScreen
      hasTabBar
      header={<AppHeader title="পণ্য" subtitle="ক্যাটালগ ও ইনভেন্টরি" />}
    >
      <AppSearchInput value={search} onChangeText={setSearch} />
      <FilterBar
        options={STOCK_FILTERS}
        selectedId={filter}
        onSelect={setFilter}
      />
      <EmptyState
        icon={<Package size={20} strokeWidth={1.5} color={colors.textMuted} />}
        title="পণ্য তালিকা শীঘ্রই যুক্ত হবে"
        description="Phase 3-এ সিড ডেটা যুক্ত হলে এখানে হাজারো পণ্য, ক্যাটাগরি ও স্টক দেখা যাবে।"
      />
    </AppScreen>
  );
}
