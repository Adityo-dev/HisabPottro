import { Platform, type ViewStyle } from 'react-native';

export function getElevation(isDark: boolean, level: 'none' | 'card' | 'floating'): ViewStyle {
  if (isDark || level === 'none') {
    return {};
  }

  if (level === 'card') {
    return Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#1F1B16',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
      },
      android: {
        elevation: 1,
      },
      default: {
        boxShadow: '0 1px 2px rgba(31, 27, 22, 0.05)',
      },
    });
  }

  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#1F1B16',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 4,
    },
    default: {
      boxShadow: '0 8px 24px rgba(31, 27, 22, 0.08)',
    },
  });
}
