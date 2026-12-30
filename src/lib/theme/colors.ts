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
  readonly dangerActionBg: string;
  readonly dangerActionText: string;
  readonly accent: string;
  readonly accentText: string;
  readonly accentMuted: string;
  readonly positive: string;
  readonly positiveSubtle: string;
  readonly positiveBorder: string;
  readonly warning: string;
  readonly warningSubtle: string;
  readonly warningBorder: string;
  readonly negative: string;
  readonly negativeSubtle: string;
  readonly negativeBorder: string;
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
  dangerActionBg: '#B91C1C',
  dangerActionText: '#FDFBF7',
  accent: '#0E3B31',
  accentText: '#0E3B31',
  accentMuted: 'rgba(14, 59, 49, 0.08)',
  positive: '#15803D',
  positiveSubtle: 'rgba(21, 128, 61, 0.10)',
  positiveBorder: 'rgba(21, 128, 61, 0.22)',
  warning: '#B45309',
  warningSubtle: 'rgba(180, 83, 9, 0.10)',
  warningBorder: 'rgba(180, 83, 9, 0.22)',
  negative: '#B91C1C',
  negativeSubtle: 'rgba(185, 28, 28, 0.10)',
  negativeBorder: 'rgba(185, 28, 28, 0.22)',
  overlay: 'rgba(14, 24, 20, 0.48)',
};

export const darkColors: ThemeColors = {
  isDark: true,
  background: '#0F1419',
  surface: '#171E25',
  surfaceRaised: '#212A34',
  surfaceDeep: '#090D11',
  heroBg: '#122E27',
  heroSurface: '#193D34',
  heroBorder: 'rgba(232, 243, 238, 0.14)',
  heroText: '#F7FAF9',
  heroTextMuted: '#A7C1BA',
  heroAccent: '#C6DF68',
  heroAccentText: '#10261F',
  dockBg: '#132B25',
  dockBorder: 'rgba(232, 243, 238, 0.16)',
  dockActive: '#C6DF68',
  dockActiveText: '#10261F',
  dockInactive: '#96AEA7',
  textPrimary: '#EDF2F0',
  textSecondary: '#A8B3BE',
  textMuted: '#818E9B',
  border: 'rgba(226, 236, 240, 0.09)',
  borderStrong: 'rgba(226, 236, 240, 0.18)',
  primaryActionBg: '#157552',
  primaryActionText: '#F8FAFC',
  dangerActionBg: '#B9383E',
  dangerActionText: '#F8FAFC',
  accent: '#157552',
  accentText: '#58D69D',
  accentMuted: 'rgba(21, 117, 82, 0.20)',
  positive: '#4ED296',
  positiveSubtle: 'rgba(78, 210, 150, 0.13)',
  positiveBorder: 'rgba(78, 210, 150, 0.26)',
  warning: '#FBBF4B',
  warningSubtle: 'rgba(251, 191, 75, 0.13)',
  warningBorder: 'rgba(251, 191, 75, 0.26)',
  negative: '#F58285',
  negativeSubtle: 'rgba(245, 130, 133, 0.13)',
  negativeBorder: 'rgba(245, 130, 133, 0.26)',
  overlay: 'rgba(5, 9, 13, 0.78)',
};
