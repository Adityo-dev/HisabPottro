import { Platform, type TextStyle } from 'react-native';

export const fontFamilies = {
  regular: 'NotoSansBengali_400Regular',
  medium: 'NotoSansBengali_500Medium',
  semibold: 'NotoSansBengali_600SemiBold',
  fallback: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
} as const;

export type TextVariant =
  | 'micro'
  | 'caption'
  | 'secondary'
  | 'body'
  | 'subhead'
  | 'title'
  | 'pageTitle'
  | 'figure'
  | 'heroFigure';

export const typographyScale: Record<TextVariant, TextStyle> = {
  micro: {
    fontSize: 11,
    lineHeight: 15,
    fontFamily: fontFamilies.regular,
    letterSpacing: 0.1,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: fontFamilies.regular,
    letterSpacing: 0.1,
  },
  secondary: {
    fontSize: 13,
    lineHeight: 20,
    fontFamily: fontFamilies.regular,
    letterSpacing: 0,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontFamily: fontFamilies.regular,
    letterSpacing: 0,
  },
  subhead: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fontFamilies.medium,
    letterSpacing: 0,
  },
  title: {
    fontSize: 19,
    lineHeight: 27,
    fontFamily: fontFamilies.semibold,
    letterSpacing: 0,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 32,
    fontFamily: fontFamilies.semibold,
    letterSpacing: 0,
  },
  figure: {
    fontSize: 21,
    lineHeight: 27,
    fontFamily: fontFamilies.semibold,
    fontVariant: ['tabular-nums'],
  },
  heroFigure: {
    fontSize: 32,
    lineHeight: 38,
    fontFamily: fontFamilies.semibold,
    fontVariant: ['tabular-nums'],
  },
};

export const fontWeightMap = {
  regular: fontFamilies.regular,
  medium: fontFamilies.medium,
  semibold: fontFamilies.semibold,
} as const;
