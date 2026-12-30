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
  background: '#0D0E10',
  surface: '#151619',
  surfaceRaised: '#1F2024',
  surfaceDeep: '#09090B',
  heroBg: '#121518',
  heroSurface: '#1B1F23',
  heroBorder: 'rgba(244, 244, 242, 0.11)',
  heroText: '#F4F4F1',
  heroTextMuted: '#9BA1AA',
  heroAccent: '#5EC28A',
  heroAccentText: '#0A1610',
  dockBg: '#18191D',
  dockBorder: 'rgba(244, 244, 242, 0.13)',
  dockActive: '#5EC28A',
  dockActiveText: '#0A1610',
  dockInactive: '#8B919A',
  textPrimary: '#F3F3F0',
  textSecondary: '#A3A8B0',
  textMuted: '#787E88',
  border: 'rgba(244, 244, 242, 0.08)',
  borderStrong: 'rgba(244, 244, 242, 0.16)',
  primaryActionBg: '#F0EFEA',
  primaryActionText: '#111214',
  accent: '#5EC28A',
  accentText: '#6ED19A',
  accentMuted: 'rgba(94, 194, 138, 0.12)',
  positive: '#56C288',
  positiveSubtle: 'rgba(86, 194, 136, 0.13)',
  warning: '#E5A54B',
  warningSubtle: 'rgba(229, 165, 75, 0.13)',
  negative: '#F07175',
  negativeSubtle: 'rgba(240, 113, 117, 0.13)',
  overlay: 'rgba(4, 5, 7, 0.76)',
};
