import React from 'react';
import { View, type DimensionValue, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

export interface AppSkeletonProps {
  readonly width?: DimensionValue;
  readonly height?: number;
  readonly borderRadius?: number;
  readonly style?: ViewStyle;
}

export function AppSkeleton({
  width = '100%',
  height = 16,
  borderRadius,
  style,
}: AppSkeletonProps) {
  const { colors, radius } = useAppTheme();

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? radius.sm,
          backgroundColor: colors.surfaceRaised,
        },
        style,
      ]}
    />
  );
}
