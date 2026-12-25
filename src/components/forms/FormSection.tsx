import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

export interface FormSectionProps {
  readonly title: string;
  readonly description?: string;
  readonly children: React.ReactNode;
}

export function FormSection({
  title,
  description,
  children,
}: FormSectionProps) {
  const { spacing } = useAppTheme();

  return (
    <View style={[styles.section, { gap: spacing.sm }]}>
      <View style={{ gap: spacing.xxs }}>
        <AppText variant="subhead" weight="semibold">
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" color="muted">
            {description}
          </AppText>
        ) : null}
      </View>
      <AppCard padding="md">
        <View style={{ gap: spacing.md }}>{children}</View>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
  },
});
