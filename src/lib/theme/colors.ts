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
  background: '#F4F3EE',
  surface: '#FFFFFF',
  surfaceRaised: '#EAE8DF',
  surfaceDeep: '#DFDDD2',
  heroBg: '#0E3B31',
  heroSurface: '#15463B',
  heroBorder: 'rgba(247, 246, 240, 0.16)',
  heroText: '#F7F6F0',
  heroTextMuted: '#AFC6BF',
  heroAccent: '#D8EA68',
  heroAccentText: '#0E241E',
  dockBg: '#0E3B31',
  dockBorder: 'rgba(247, 246, 240, 0.14)',
  dockActive: '#D8EA68',
  dockActiveText: '#0E241E',
  dockInactive: '#9AB4AC',
  textPrimary: '#141915',
  textSecondary: '#48504A',
  textMuted: '#636B65',
  border: 'rgba(20, 25, 21, 0.10)',
  borderStrong: 'rgba(20, 25, 21, 0.20)',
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
  background: '#0F1311',
  surface: '#161B18',
  surfaceRaised: '#1F2622',
  surfaceDeep: '#0A0D0B',
  heroBg: '#112821',
  heroSurface: '#18362D',
  heroBorder: 'rgba(240, 239, 233, 0.14)',
  heroText: '#F2F1EA',
  heroTextMuted: '#9BB3AB',
  heroAccent: '#D8EA68',
  heroAccentText: '#0E241E',
  dockBg: '#14201C',
  dockBorder: 'rgba(240, 239, 233, 0.14)',
  dockActive: '#D8EA68',
  dockActiveText: '#0E241E',
  dockInactive: '#8EA39B',
  textPrimary: '#EFF0EA',
  textSecondary: '#A8B0AA',
  textMuted: '#838C86',
  border: 'rgba(240, 239, 233, 0.11)',
  borderStrong: 'rgba(240, 239, 233, 0.22)',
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
