export interface ThemeColors {
  readonly isDark: boolean;
  readonly background: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly surfaceDeep: string;
  readonly heroBg: string;
  readonly heroSurface: string;
  readonly heroBorder: string;
  readonly heroText: string;
  readonly heroTextMuted: string;
  readonly heroAccent: string;
  readonly heroAccentText: string;
  readonly dockBg: string;
  readonly dockBorder: string;
  readonly dockActive: string;
  readonly dockActiveText: string;
  readonly dockInactive: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly primaryActionBg: string;
  readonly primaryActionText: string;
  readonly accent: string;
  readonly accentText: string;
  readonly accentMuted: string;
  readonly positive: string;
  readonly positiveSubtle: string;
  readonly warning: string;
  readonly warningSubtle: string;
  readonly negative: string;
  readonly negativeSubtle: string;
  readonly overlay: string;
}

export const lightColors: ThemeColors = {
  isDark: false,
  background: '#F5F4EE',
  surface: '#FFFFFF',
  surfaceRaised: '#ECEBE3',
  surfaceDeep: '#E2E0D5',
  heroBg: '#0E3B31',
  heroSurface: '#16493E',
  heroBorder: 'rgba(247, 246, 240, 0.14)',
  heroText: '#F7F6F0',
  heroTextMuted: '#B2C9C2',
  heroAccent: '#D8EA68',
  heroAccentText: '#112922',
  dockBg: '#0E3B31',
  dockBorder: 'rgba(247, 246, 240, 0.12)',
  dockActive: '#D8EA68',
  dockActiveText: '#112922',
  dockInactive: '#9EB8B1',
  textPrimary: '#161A17',
  textSecondary: '#4D544F',
  textMuted: '#646C66',
  border: 'rgba(22, 26, 23, 0.08)',
  borderStrong: 'rgba(22, 26, 23, 0.16)',
  primaryActionBg: '#0E3B31',
  primaryActionText: '#F7F6F0',
  accent: '#0E3B31',
  accentText: '#0E3B31',
  accentMuted: 'rgba(14, 59, 49, 0.08)',
  positive: '#15803D',
  positiveSubtle: 'rgba(21, 128, 61, 0.10)',
  warning: '#B45309',
  warningSubtle: 'rgba(180, 83, 9, 0.10)',
  negative: '#B91C1C',
  negativeSubtle: 'rgba(185, 28, 28, 0.10)',
  overlay: 'rgba(14, 24, 20, 0.48)',
};

export const darkColors: ThemeColors = {
  isDark: true,
  background: '#101412',
  surface: '#171C19',
  surfaceRaised: '#212824',
  surfaceDeep: '#0B0E0C',
  heroBg: '#132A23',
  heroSurface: '#1A372E',
  heroBorder: 'rgba(240, 239, 233, 0.12)',
  heroText: '#F2F1EA',
  heroTextMuted: '#9CB4AC',
  heroAccent: '#D8EA68',
  heroAccentText: '#112922',
  dockBg: '#17221E',
  dockBorder: 'rgba(240, 239, 233, 0.12)',
  dockActive: '#D8EA68',
  dockActiveText: '#112922',
  dockInactive: '#8FA39C',
  textPrimary: '#F0EFE9',
  textSecondary: '#A7AEA8',
  textMuted: '#858E88',
  border: 'rgba(240, 239, 233, 0.09)',
  borderStrong: 'rgba(240, 239, 233, 0.20)',
  primaryActionBg: '#D8EA68',
  primaryActionText: '#112922',
  accent: '#D8EA68',
  accentText: '#D8EA68',
  accentMuted: 'rgba(216, 234, 104, 0.14)',
  positive: '#4CC38A',
  positiveSubtle: 'rgba(76, 195, 138, 0.14)',
  warning: '#F59E0B',
  warningSubtle: 'rgba(245, 158, 11, 0.14)',
  negative: '#E5484D',
  negativeSubtle: 'rgba(229, 72, 77, 0.14)',
  overlay: 'rgba(0, 0, 0, 0.66)',
};
