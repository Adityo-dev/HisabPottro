import {
  Bell,
  ChevronDown,
  Eye,
  EyeOff,
  Moon,
  Plus,
  Sun,
  Wallet,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppIconButton,
  AppSegmentedTabs,
  AppText,
  CurrencyText,
  HisabPottroMark,
} from '@/components';
import { APP_CONFIG } from '@/lib/constants/app';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

const DATE_SCOPES: readonly { id: DashboardDatePreset; label: string }[] = [
  { id: 'today', label: 'আজ' },
  { id: 'week', label: 'সপ্তাহ' },
  { id: 'month', label: 'মাস' },
  { id: 'year', label: 'বছর' },
];

export interface DashboardHeroProps {
  readonly contextLabel: string;
  readonly totalCashPaisa: number;
  readonly datePreset: DashboardDatePreset;
  readonly alertCount: number;
  readonly onChangeDatePreset: (preset: DashboardDatePreset) => void;
  readonly onToggleTheme: () => void;
  readonly onOpenAlerts: () => void;
  readonly onOpenCashBreakdown: () => void;
  readonly onNewSale: () => void;
  readonly onCollectDue: () => void;
}

export function DashboardHero({
  contextLabel,
  totalCashPaisa,
  datePreset,
  alertCount,
  onChangeDatePreset,
  onToggleTheme,
  onOpenAlerts,
  onOpenCashBreakdown,
  onNewSale,
  onCollectDue,
}: DashboardHeroProps) {
  const { colors, radius, resolvedScheme, spacing } = useAppTheme();
  const [hideBalance, setHideBalance] = useState(false);

  return (
    <View
      style={[
        styles.heroSection,
        {
          backgroundColor: colors.heroBg,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.xxl,
          gap: spacing.lg,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.brandCluster, { gap: spacing.sm }]}>
          <View
            style={[
              styles.shopAvatar,
              {
                backgroundColor: colors.heroSurface,
                borderColor: colors.heroBorder,
                borderRadius: radius.md,
              },
            ]}
          >
            <HisabPottroMark size={38} variant="forest" />
          </View>
          <View style={styles.brandText}>
            <AppText
              variant="subhead"
              weight="semibold"
              numberOfLines={1}
              style={{ color: colors.heroText }}
            >
              {APP_CONFIG.appNameBn}
            </AppText>
            <AppText
              variant="caption"
              numberOfLines={1}
              style={{ color: colors.heroTextMuted }}
            >
              {contextLabel}
            </AppText>
          </View>
        </View>

        <View style={[styles.topActions, { gap: spacing.sm }]}>
          <AppIconButton
            accessibilityLabel="থিম পরিবর্তন করুন"
            variant="hero"
            onPress={onToggleTheme}
            icon={
              resolvedScheme === 'dark' ? (
                <Sun size={18} strokeWidth={1.6} color={colors.heroText} />
              ) : (
                <Moon size={18} strokeWidth={1.6} color={colors.heroText} />
              )
            }
          />
          <View style={styles.bellWrap}>
            <AppIconButton
              accessibilityLabel="সতর্কতা ও নোটিফিকেশন"
              variant="hero"
              onPress={onOpenAlerts}
              icon={<Bell size={18} strokeWidth={1.6} color={colors.heroText} />}
            />
            {alertCount > 0 ? (
              <View
                style={[
                  styles.alertDot,
                  {
                    backgroundColor: colors.heroAccent,
                    borderColor: colors.heroBg,
                    borderRadius: radius.full,
                  },
                ]}
              />
            ) : null}
          </View>
        </View>
      </View>

      <View style={[styles.balanceBlock, { gap: spacing.xs }]}>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenCashBreakdown}
          style={[styles.balanceTrigger, { gap: spacing.xs }]}
        >
          <AppText variant="secondary" style={{ color: colors.heroTextMuted }}>
            মোট ক্যাশ ও অ্যাকাউন্ট স্থিতি
          </AppText>
          <ChevronDown size={14} strokeWidth={1.6} color={colors.heroTextMuted} />
        </Pressable>

        <View style={[styles.balanceRow, { gap: spacing.sm }]}>
          {hideBalance ? (
            <AppText
              variant="heroFigure"
              tabular
              style={{ color: colors.heroText }}
            >
              ৳ ••••••
            </AppText>
          ) : (
            <CurrencyText
              paisa={totalCashPaisa}
              variant="heroFigure"
              style={{ color: colors.heroText }}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hideBalance ? 'টাকা দেখান' : 'টাকা লুকান'}
            onPress={() => setHideBalance((prev) => !prev)}
            hitSlop={8}
          >
            {hideBalance ? (
              <EyeOff size={18} strokeWidth={1.6} color={colors.heroTextMuted} />
            ) : (
              <Eye size={18} strokeWidth={1.6} color={colors.heroTextMuted} />
            )}
          </Pressable>
        </View>
      </View>

      <View style={[styles.ctaRow, { gap: spacing.sm }]}>
        <View style={styles.ctaItem}>
          <AppButton
            label="নতুন বিক্রি"
            variant="accent"
            size="md"
            fullWidth
            leftIcon={
              <Plus size={16} strokeWidth={2} color={colors.heroAccentText} />
            }
            onPress={onNewSale}
          />
        </View>
        <View style={styles.ctaItem}>
          <AppButton
            label="বাকি আদায়"
            variant="tonalDark"
            size="md"
            fullWidth
            leftIcon={
              <Wallet size={16} strokeWidth={1.6} color={colors.heroText} />
            }
            onPress={onCollectDue}
          />
        </View>
      </View>

      <AppSegmentedTabs<DashboardDatePreset>
        options={DATE_SCOPES}
        selectedId={datePreset}
        onSelect={onChangeDatePreset}
        tone="hero"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heroSection: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  brandText: {
    flex: 1,
  },
  shopAvatar: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bellWrap: {
    position: 'relative',
  },
  alertDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderWidth: 1.5,
  },
  balanceBlock: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  balanceTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaItem: {
    flex: 1,
  },
});
