import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { AppCard } from '@/components/ui/AppCard';
import { AppText, type TextColorRole } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

import { CurrencyText } from './CurrencyText';

export interface AppStatCardProps {
  readonly label: string;
  readonly amountPaisa?: number;
  readonly valueText?: string;
  readonly comparisonText?: string;
  readonly comparisonTone?: 'neutral' | 'positive' | 'negative' | 'warning';
  readonly valueColor?: TextColorRole;
  readonly onPress?: () => void;
  readonly style?: ViewStyle;
}

export function AppStatCard({
  label,
  amountPaisa,
  valueText,
  comparisonText,
  comparisonTone = 'neutral',
  valueColor = 'primary',
  onPress,
  style,
}: AppStatCardProps) {
  const { spacing } = useAppTheme();

  const toneColor: Record<NonNullable<AppStatCardProps['comparisonTone']>, TextColorRole> = {
    neutral: 'muted',
    positive: 'positive',
    negative: 'negative',
    warning: 'warning',
  };

  return (
    <AppCard onPress={onPress} padding="md" style={style}>
      <View style={[styles.stack, { gap: spacing.xs }]}>
        <AppText variant="secondary" color="secondary" numberOfLines={1}>
          {label}
        </AppText>
        {amountPaisa !== undefined ? (
          <CurrencyText
            paisa={amountPaisa}
            variant="figure"
            color={valueColor}
            numberOfLines={1}
          />
        ) : (
          <AppText variant="figure" color={valueColor} tabular numberOfLines={1}>
            {valueText ?? '০'}
          </AppText>
        )}
        {comparisonText ? (
          <AppText
            variant="caption"
            color={toneColor[comparisonTone]}
            numberOfLines={1}
          >
            {comparisonText}
          </AppText>
        ) : null}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  stack: {
    alignItems: 'flex-start',
  },
});
