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
import { useTranslation } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

export interface DashboardHeroProps {
  readonly contextLabel: string;
  readonly totalCashPaisa: number;
  readonly periodNetProfitPaisa?: number;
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
  periodNetProfitPaisa = 0,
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
  const { bi, t } = useTranslation();
  const [hideBalance, setHideBalance] = useState(true);

  const dateScopes: readonly { id: DashboardDatePreset; label: string }[] = [
    { id: 'today', label: bi('আজ', 'Today') },
    { id: 'week', label: bi('সপ্তাহ', 'Week') },
    { id: 'month', label: bi('মাস', 'Month') },
    { id: 'year', label: bi('বছর', 'Year') },
  ];

  return (
    <View
      style={[
        styles.heroSection,
        {
          backgroundColor: colors.heroBg,
          borderBottomColor: colors.heroBorder,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.lg,
          gap: spacing.md,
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
                borderRadius: radius.sm,
                borderCurve: 'continuous',
              },
            ]}
          >
            <HisabPottroMark size={34} variant="forest" />
          </View>
          <View style={styles.brandText}>
            <View style={[styles.titleLine, { gap: spacing.xs }]}>
              <AppText
                variant="subhead"
                weight="semibold"
                numberOfLines={1}
                style={{ color: colors.heroText }}
              >
                {t('common.appName')}
              </AppText>
              <View
                style={[
                  styles.liveTag,
                  {
                    backgroundColor: colors.heroSurface,
                    borderColor: colors.heroBorder,
                    borderRadius: radius.xs,
                    borderCurve: 'continuous',
                    paddingHorizontal: spacing.xs,
                    paddingVertical: spacing.xxs,
                    gap: spacing.xs,
                  },
                ]}
              >
                <View
                  style={[
                    styles.liveDot,
                    {
                      backgroundColor: colors.heroAccent,
                      borderRadius: radius.xs,
                    },
                  ]}
                />
                <AppText
                  variant="micro"
                  style={{ color: colors.heroTextMuted }}
                >
                  {bi('লাইভ খাতা', 'Live Ledger')}
                </AppText>
              </View>
            </View>
            <AppText
              variant="caption"
              numberOfLines={1}
              style={{ color: colors.heroTextMuted }}
            >
              {contextLabel}
            </AppText>
          </View>
        </View>

        <View style={[styles.topActions, { gap: spacing.xs }]}>
          <AppIconButton
            accessibilityLabel={bi('থিম পরিবর্তন করুন', 'Toggle theme')}
            variant="hero"
            size={38}
            onPress={onToggleTheme}
            icon={
              resolvedScheme === 'dark' ? (
                <Sun size={17} strokeWidth={1.6} color={colors.heroText} />
              ) : (
                <Moon size={17} strokeWidth={1.6} color={colors.heroText} />
              )
            }
          />
          <View style={styles.bellWrap}>
            <AppIconButton
              accessibilityLabel={bi('সতর্কতা ও নোটিফিকেশন', 'Alerts & Notifications')}
              variant="hero"
              size={38}
              onPress={onOpenAlerts}
              icon={<Bell size={17} strokeWidth={1.6} color={colors.heroText} />}
            />
            {alertCount > 0 ? (
              <View
                style={[
                  styles.alertDot,
                  {
                    backgroundColor: colors.heroAccent,
                    borderColor: colors.heroBg,
                    borderRadius: radius.xs,
                  },
                ]}
              />
            ) : null}
          </View>
        </View>
      </View>

      <View
        style={[
          styles.balanceDeck,
          {
            backgroundColor: colors.heroSurface,
            borderColor: colors.heroBorder,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            padding: spacing.md,
            gap: spacing.xs,
          },
        ]}
      >
        <View style={styles.deckTopRow}>
          <Pressable
            accessibilityRole="button"
            onPress={onOpenCashBreakdown}
            style={[styles.balanceTrigger, { gap: spacing.xs }]}
          >
            <AppText variant="caption" style={{ color: colors.heroTextMuted }}>
              {bi('মোট ক্যাশ ও অ্যাকাউন্ট স্থিতি', 'Cash & Account Balance')}
            </AppText>
            <ChevronDown
              size={14}
              strokeWidth={1.6}
              color={colors.heroTextMuted}
            />
          </Pressable>

          <View
            style={[
              styles.profitChip,
              {
                borderColor: colors.heroBorder,
                borderRadius: radius.xs,
                borderCurve: 'continuous',
                paddingHorizontal: spacing.xs,
                paddingVertical: spacing.xxs,
              },
            ]}
          >
            <AppText variant="caption" style={{ color: colors.heroTextMuted }}>
              {bi('নিট লাভ: ', 'Net Profit: ')}
            </AppText>
            {hideBalance ? (
              <AppText
                variant="caption"
                weight="semibold"
                tabular
                style={{ color: colors.heroTextMuted }}
              >
                ••••
              </AppText>
            ) : (
              <CurrencyText
                paisa={periodNetProfitPaisa}
                variant="caption"
                weight="semibold"
                style={{
                  color:
                    periodNetProfitPaisa >= 0
                      ? colors.heroAccent
                      : colors.heroText,
                }}
              />
            )}
          </View>
        </View>

        <View style={styles.balanceRow}>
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
            accessibilityLabel={
              hideBalance
                ? bi('টাকা দেখান', 'Show balance')
                : bi('টাকা লুকান', 'Hide balance')
            }
            onPress={() => setHideBalance((prev) => !prev)}
            hitSlop={8}
            style={styles.eyeBtn}
          >
            {hideBalance ? (
              <EyeOff
                size={18}
                strokeWidth={1.5}
                color={colors.heroTextMuted}
              />
            ) : (
              <Eye size={18} strokeWidth={1.5} color={colors.heroTextMuted} />
            )}
          </Pressable>
        </View>
      </View>

      <View style={[styles.ctaRow, { gap: spacing.sm }]}>
        <View style={styles.ctaItem}>
          <AppButton
            label={bi('নতুন বিক্রি', 'New Sale')}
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
            label={bi('বাকি আদায়', 'Collect Due')}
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
        options={dateScopes}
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
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    gap: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveDot: {
    width: 5,
    height: 5,
  },
  shopAvatar: {
    width: 40,
    height: 40,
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
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderWidth: 1,
  },
  balanceDeck: {
    borderWidth: 1,
  },
  deckTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  balanceTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyeBtn: {
    padding: 4,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaItem: {
    flex: 1,
  },
});
