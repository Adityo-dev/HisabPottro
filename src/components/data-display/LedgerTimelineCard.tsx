import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppBadge } from '@/components/ui/AppBadge';
import { AppCard } from '@/components/ui/AppCard';
import { AppDivider } from '@/components/ui/AppDivider';
import { AppText } from '@/components/ui/AppText';
import { CurrencyText } from '@/components/data-display/CurrencyText';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

export interface LedgerTimelineRowData {
  readonly id: string;
  readonly direction: 'increase' | 'decrease';
  readonly title: string;
  readonly badgeLabel?: string | null;
  readonly timestamp: string;
  readonly note?: string | null;
  readonly amountPaisa: number;
  readonly runningBalancePaisa: number;
  readonly increaseLabel: string;
  readonly decreaseLabel: string;
  readonly runningLabel: string;
  readonly increaseTone?: 'negative' | 'warning';
}

export interface LedgerTimelineCardProps {
  readonly entries: readonly LedgerTimelineRowData[];
  readonly emptyTitle: string;
  readonly emptyDescription: string;
}

export function LedgerTimelineCard({
  entries,
  emptyTitle,
  emptyDescription,
}: LedgerTimelineCardProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { locale } = useTranslation();

  if (entries.length === 0) {
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} />
    );
  }

  return (
    <AppCard padding="none">
      {entries.map((entry, idx) => {
        const isIncrease = entry.direction === 'increase';
        const incColor =
          entry.increaseTone === 'warning' ? colors.warning : colors.negative;
        const incBg =
          entry.increaseTone === 'warning'
            ? colors.warningSubtle
            : colors.negativeSubtle;

        const badgeTone = isIncrease
          ? entry.increaseTone === 'warning'
            ? 'warning'
            : 'negative'
          : 'positive';

        return (
          <React.Fragment key={entry.id}>
            <View
              style={[
                styles.entryRow,
                {
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.md,
                  gap: spacing.sm,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isIncrease ? incBg : colors.positiveSubtle,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                {isIncrease ? (
                  <ArrowUpRight size={16} strokeWidth={1.6} color={incColor} />
                ) : (
                  <ArrowDownLeft
                    size={16}
                    strokeWidth={1.6}
                    color={colors.positive}
                  />
                )}
              </View>

              <View style={styles.midCol}>
                <View style={[styles.titleLine, { gap: spacing.xs }]}>
                  <AppText variant="body" weight="medium">
                    {entry.title}
                  </AppText>
                  <AppBadge
                    label={
                      isIncrease ? entry.increaseLabel : entry.decreaseLabel
                    }
                    tone={badgeTone}
                  />
                  {entry.badgeLabel ? (
                    <AppBadge label={entry.badgeLabel} tone="neutral" />
                  ) : null}
                </View>

                <AppText variant="caption" color="muted" tabular>
                  {formatDateTimeBn(entry.timestamp, locale)}
                </AppText>

                {entry.note ? (
                  <AppText variant="caption" color="secondary">
                    {entry.note}
                  </AppText>
                ) : null}
              </View>

              <View style={styles.rightCol}>
                <View style={styles.deltaRow}>
                  <AppText
                    variant="body"
                    weight="semibold"
                    color={
                      isIncrease
                        ? entry.increaseTone === 'warning'
                          ? 'warning'
                          : 'negative'
                        : 'positive'
                    }
                  >
                    {isIncrease ? '+' : '-'}
                  </AppText>
                  <CurrencyText
                    paisa={entry.amountPaisa}
                    weight="semibold"
                    color={
                      isIncrease
                        ? entry.increaseTone === 'warning'
                          ? 'warning'
                          : 'negative'
                        : 'positive'
                    }
                  />
                </View>
                <AppText variant="caption" color="muted" tabular>
                  {entry.runningLabel}:{' '}
                  <CurrencyText
                    paisa={entry.runningBalancePaisa}
                    variant="caption"
                    weight="medium"
                    color="secondary"
                  />
                </AppText>
              </View>
            </View>
            {idx < entries.length - 1 ? <AppDivider /> : null}
          </React.Fragment>
        );
      })}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  entryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  midCol: {
    flex: 1,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
