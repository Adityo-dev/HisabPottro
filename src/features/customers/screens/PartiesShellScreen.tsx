import { Users } from 'lucide-react-native';
import { useState } from 'react';

import {
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSegmentedTabs,
  EmptyState,
} from '@/components';
import { useAppTheme } from '@/lib/theme';

const PARTY_TABS = [
  { id: 'customers', label: 'কাস্টমার' },
  { id: 'suppliers', label: 'সাপ্লায়ার' },
] as const;

export function PartiesShellScreen() {
  const { colors } = useAppTheme();
  const [search, setSearch] = useState('');
  const [partyType, setPartyType] = useState<'customers' | 'suppliers'>('customers');

  return (
    <AppScreen
      hasTabBar
      header={<AppHeader title="বাকি-খাতা" subtitle="কাস্টমার ও সাপ্লায়ার লেজার" />}
    >
      <AppSegmentedTabs
        options={PARTY_TABS}
        selectedId={partyType}
        onSelect={setPartyType}
      />
      <AppSearchInput
        value={search}
        onChangeText={setSearch}
        placeholder={partyType === 'customers' ? 'কাস্টমার খুঁজুন' : 'সাপ্লায়ার খুঁজুন'}
      />
      <EmptyState
        icon={<Users size={20} strokeWidth={1.5} color={colors.textMuted} />}
        title="লেজার হিসাব প্রস্তুত হচ্ছে"
        description="Phase 5-এ কাস্টমার ও সাপ্লায়ারের বাকি ও আদায়ের পূর্ণ হিসাব যুক্ত হবে।"
      />
    </AppScreen>
  );
}
