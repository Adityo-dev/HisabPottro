export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const layout = {
  pagePadding: spacing.lg,
  cardPadding: spacing.lg,
  sectionGap: spacing.xxl,
  groupGap: spacing.md,
  rowGap: spacing.sm,
  headerHeight: 56,
  tabBarHeight: 64,
  touchTarget: 44,
  controlHeightSm: 36,
  controlHeightMd: 44,
  controlHeightLg: 48,
} as const;
