import { type ViewStyle } from 'react-native';

export function getElevation(
  isDark: boolean,
  level: 'none' | 'card' | 'floating'
): ViewStyle {
  if (level === 'none') {
    return {};
  }

  if (isDark) {
    if (level === 'floating') {
      return {
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.38)',
      };
    }
    return {};
  }

  if (level === 'card') {
    return {
      boxShadow: '0 1px 2px rgba(20, 25, 21, 0.05)',
    };
  }

  return {
    boxShadow: '0 8px 24px rgba(20, 25, 21, 0.09)',
  };
}
