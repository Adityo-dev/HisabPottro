import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { useThemeStore, type ThemeMode } from '@/lib/stores/theme.store';

import { darkColors, lightColors, type ThemeColors } from './colors';
import { radius } from './radius';
import { layout, spacing } from './spacing';
import { fontFamilies, fontWeightMap, typographyScale } from './typography';

export interface AppTheme {
  readonly colors: ThemeColors;
  readonly spacing: typeof spacing;
  readonly layout: typeof layout;
  readonly radius: typeof radius;
  readonly typography: typeof typographyScale;
  readonly fonts: typeof fontFamilies;
  readonly fontWeights: typeof fontWeightMap;
  readonly mode: ThemeMode;
  readonly resolvedScheme: 'light' | 'dark';
}

const ThemeContext = createContext<AppTheme | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const mode = useThemeStore((state) => state.mode);

  const value = useMemo<AppTheme>(() => {
    const resolvedScheme: 'light' | 'dark' =
      mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

    return {
      colors: resolvedScheme === 'dark' ? darkColors : lightColors,
      spacing,
      layout,
      radius,
      typography: typographyScale,
      fonts: fontFamilies,
      fontWeights: fontWeightMap,
      mode,
      resolvedScheme,
    };
  }, [mode, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside AppThemeProvider');
  }
  return ctx;
}
