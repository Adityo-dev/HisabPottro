import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { APP_CONFIG } from '@/lib/constants/app';
import { useAppTheme } from '@/lib/theme';

export interface HisabPottroMarkProps {
  readonly size?: number;
  readonly variant?: 'forest' | 'hero' | 'light' | 'monochrome';
}

export function HisabPottroMark({
  size = 40,
  variant = 'forest',
}: HisabPottroMarkProps) {
  const { colors } = useAppTheme();

  const tileFill =
    variant === 'hero'
      ? colors.heroSurface
      : variant === 'light'
        ? colors.surface
        : variant === 'monochrome'
          ? colors.textPrimary
          : colors.heroBg;

  const tileStroke = variant === 'hero' ? colors.heroBorder : 'none';

  const spineFill =
    variant === 'monochrome' ? colors.background : colors.heroAccent;

  const pageFill =
    variant === 'light'
      ? colors.heroBg
      : variant === 'monochrome'
        ? colors.background
        : colors.heroText;

  const inkFill =
    variant === 'light'
      ? colors.heroText
      : variant === 'monochrome'
        ? colors.textPrimary
        : colors.heroBg;

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="হিসাবপত্তর লোগো">
      <Rect
        x={0.5}
        y={0.5}
        width={47}
        height={47}
        rx={10}
        fill={tileFill}
        stroke={tileStroke}
        strokeWidth={variant === 'hero' ? 1 : 0}
      />
      <Rect x={11} y={10} width={5} height={28} rx={2} fill={spineFill} />
      <Rect x={18} y={10} width={19} height={28} rx={2.5} fill={pageFill} />
      <Rect x={21.5} y={16} width={12} height={2.5} rx={1.25} fill={inkFill} />
      <Rect x={21.5} y={22.5} width={8.5} height={2.5} rx={1.25} fill={inkFill} />
      <Rect x={21.5} y={29} width={12} height={3.2} rx={1.25} fill={inkFill} />
    </Svg>
  );
}

export interface HisabPottroLogoProps {
  readonly markSize?: number;
  readonly showSubtitle?: boolean;
  readonly inverse?: boolean;
}

export function HisabPottroLogo({
  markSize = 40,
  showSubtitle = false,
  inverse = false,
}: HisabPottroLogoProps) {
  const { colors, spacing } = useAppTheme();

  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <HisabPottroMark size={markSize} variant={inverse ? 'forest' : 'light'} />
      <View style={styles.textWrap}>
        <AppText
          variant="subhead"
          weight="semibold"
          style={inverse ? { color: colors.heroText } : undefined}
        >
          {APP_CONFIG.appNameBn}
        </AppText>
        {showSubtitle ? (
          <AppText
            variant="caption"
            style={inverse ? { color: colors.heroTextMuted } : { color: colors.textMuted }}
          >
            দোকান ও ব্যবসা খাতা
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textWrap: {
    justifyContent: 'center',
  },
});
