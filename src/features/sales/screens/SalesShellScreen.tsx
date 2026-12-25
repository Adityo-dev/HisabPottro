import { ReceiptText } from 'lucide-react-native';
import React from 'react';

import { AppHeader, AppScreen, EmptyState } from '@/components';
import { useAppTheme } from '@/lib/theme';

export function SalesShellScreen() {
  const { colors } = useAppTheme();

  return (
    <AppScreen
      hasTabBar
      header={<AppHeader title="বিক্রি" subtitle="POS ও বিক্রয় তালিকা" />}
    >
      <EmptyState
        icon={<ReceiptText size={20} strokeWidth={1.5} color={colors.textMuted} />}
        title="বিক্রি মডিউল প্রস্তুত হচ্ছে"
        description="বিজনেস রুলস অনুমোদনের পর এখানে নতুন বিক্রি, কার্ট, ডিসকাউন্ট ও রসিদ যোগ করা হবে।"
      />
    </AppScreen>
  );
}
