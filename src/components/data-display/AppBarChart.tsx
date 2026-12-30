import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';
import { formatCompactPaisa } from '@/lib/utils/currency';

export interface BarChartSeriesPoint {
  readonly label: string;
  readonly primaryValue: number;
  readonly secondaryValue?: number;
}

export interface AppBarChartProps {
  readonly data: readonly BarChartSeriesPoint[];
  readonly primaryLabel: string;
  readonly secondaryLabel?: string;
  readonly height?: number;
  readonly formatValue?: (val: number) => string;
}

export function AppBarChart({
  data,
  primaryLabel,
  secondaryLabel,
  height = 176,
  formatValue = (val) => formatCompactPaisa(val),
}: AppBarChartProps) {
  const { colors, radius, spacing } = useAppTheme();
  const primaryBarColor = colors.isDark ? colors.accentText : colors.accent;

  const maxVal = data.reduce((max, item) => {
    const candidate = Math.max(item.primaryValue, item.secondaryValue ?? 0);
    return candidate > max ? candidate : max;
  }, 0);
  const scaleMax = maxVal > 0 ? maxVal : 1;

  const chartHeight = height - 28;
  const chartWidth = 300;
  const slotWidth = data.length > 0 ? chartWidth / data.length : chartWidth;
  const hasSecondary = secondaryLabel !== undefined;
  const barWidth = hasSecondary ? Math.min(11, slotWidth * 0.28) : Math.min(18, slotWidth * 0.45);
  const barGap = hasSecondary ? 4 : 0;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.legendRow, { gap: spacing.lg }]}>
        <View style={[styles.legendItem, { gap: spacing.xs }]}>
          <View
            style={[
              styles.legendDot,
              {
                backgroundColor: primaryBarColor,
                borderRadius: radius.xs,
                borderCurve: 'continuous',
              },
            ]}
          />
          <AppText variant="caption" color="secondary">
            {primaryLabel}
          </AppText>
        </View>
        {hasSecondary ? (
          <View style={[styles.legendItem, { gap: spacing.xs }]}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: colors.warning, borderRadius: radius.xs },
              ]}
            />
            <AppText variant="caption" color="secondary">
              {secondaryLabel}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" color="muted" tabular style={styles.maxText}>
          সর্বোচ্চ: {formatValue(maxVal)}
        </AppText>
      </View>

      <View style={[styles.chartWrap, { gap: spacing.xs }]}>
        <Svg
          width="100%"
          height={chartHeight}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          preserveAspectRatio="none"
        >
          {[0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = chartHeight - chartHeight * fraction;
            return (
              <Line
                key={fraction}
                x1={0}
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            );
          })}
          <Line
            x1={0}
            y1={chartHeight - 1}
            x2={chartWidth}
            y2={chartHeight - 1}
            stroke={colors.borderStrong}
            strokeWidth={1}
          />

          {data.map((point, index) => {
            const centerX = index * slotWidth + slotWidth / 2;
            const isLatest = index === data.length - 1;
            const primaryHeight = Math.max(
              point.primaryValue > 0 ? 4 : 0,
              (point.primaryValue / scaleMax) * (chartHeight - 12)
            );
            const secondaryHeight = hasSecondary
              ? Math.max(
                  (point.secondaryValue ?? 0) > 0 ? 4 : 0,
                  ((point.secondaryValue ?? 0) / scaleMax) * (chartHeight - 12)
                )
              : 0;

            const groupWidth = hasSecondary ? barWidth * 2 + barGap : barWidth;
            const primaryX = centerX - groupWidth / 2;
            const secondaryX = primaryX + barWidth + barGap;

            return (
              <React.Fragment key={`${point.label}-${index}`}>
                {primaryHeight > 0 ? (
                  <Rect
                    x={primaryX}
                    y={chartHeight - primaryHeight - 1}
                    width={barWidth}
                    height={primaryHeight}
                    rx={1}
                    fill={primaryBarColor}
                    fillOpacity={isLatest ? 1 : colors.isDark ? 0.62 : 0.48}
                  />
                ) : null}
                {hasSecondary && secondaryHeight > 0 ? (
                  <Rect
                    x={secondaryX}
                    y={chartHeight - secondaryHeight - 1}
                    width={barWidth}
                    height={secondaryHeight}
                    rx={1}
                    fill={colors.warning}
                    fillOpacity={isLatest ? 1 : 0.55}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>

        <View style={styles.labelsRow}>
          {data.map((point, index) => (
            <AppText
              key={`${point.label}-${index}`}
              variant="micro"
              color="muted"
              align="center"
              numberOfLines={1}
              style={styles.xLabel}
            >
              {point.label}
            </AppText>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
  },
  maxText: {
    marginLeft: 'auto',
  },
  chartWrap: {
    width: '100%',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xLabel: {
    flex: 1,
  },
});
