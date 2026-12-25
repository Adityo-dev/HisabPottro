import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

export interface ArcGaugeProps {
  readonly progress: number;
  readonly centerValue: string;
  readonly centerLabel: string;
  readonly leftValue: string;
  readonly leftLabel: string;
  readonly rightValue: string;
  readonly rightLabel: string;
}

export function ArcGauge({
  progress,
  centerValue,
  centerLabel,
  leftValue,
  leftLabel,
  rightValue,
  rightLabel,
}: ArcGaugeProps) {
  const { colors, spacing } = useAppTheme();
  const clamped = Math.max(0, Math.min(1, progress));

  const size = 196;
  const strokeWidth = 10;
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;

  const startX = cx - r;
  const startY = cy;
  const endX = cx + r;
  const endY = cy;

  const angle = Math.PI * (1 - clamped);
  const activeX = cx + r * Math.cos(angle);
  const activeY = cy - r * Math.sin(angle);

  const trackPath = `M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}`;
  const progressPath =
    clamped > 0
      ? `M ${startX} ${startY} A ${r} ${r} 0 0 1 ${activeX.toFixed(2)} ${activeY.toFixed(2)}`
      : '';

  return (
    <View style={[styles.container, { gap: spacing.xs }]}>
      <View style={styles.gaugeRow}>
        <View style={styles.sideStat}>
          <AppText variant="subhead" weight="semibold" tabular>
            {leftValue}
          </AppText>
          <AppText variant="caption" color="muted">
            {leftLabel}
          </AppText>
        </View>

        <View style={styles.arcWrap}>
          <Svg width={size} height={size / 2 + strokeWidth}>
            <Path
              d={trackPath}
              stroke={colors.surfaceRaised}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            {progressPath ? (
              <Path
                d={progressPath}
                stroke={colors.accent}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                fill="none"
              />
            ) : null}
          </Svg>
          <View style={styles.centerOverlay}>
            <AppText variant="figure" tabular>
              {centerValue}
            </AppText>
            <AppText variant="caption" color="muted">
              {centerLabel}
            </AppText>
          </View>
        </View>

        <View style={styles.sideStat}>
          <AppText variant="subhead" weight="semibold" tabular>
            {rightValue}
          </AppText>
          <AppText variant="caption" color="muted">
            {rightLabel}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  gaugeRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  sideStat: {
    alignItems: 'center',
    minWidth: 64,
    paddingBottom: 12,
  },
  arcWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  centerOverlay: {
    position: 'absolute',
    bottom: 6,
    alignItems: 'center',
  },
});
