import '@testing-library/react-native';

jest.mock('react-native-reanimated', () => {
  const { View, Text, ScrollView } = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
      Text,
      ScrollView,
    },
    useSharedValue: <T,>(initialValue: T) => {
      let current = initialValue;
      return {
        value: current,
        get: () => current,
        set: (next: T) => {
          current = next;
        },
      };
    },
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    withTiming: <T,>(toValue: T) => toValue,
    Easing: {
      bezier: () => (t: number) => t,
    },
  };
});

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: jest.fn(async () => undefined),
    runAsync: jest.fn(async () => ({ changes: 0, lastInsertRowId: 0 })),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
    withTransactionAsync: jest.fn(async (cb: () => Promise<void>) => cb()),
    closeAsync: jest.fn(async () => undefined),
  })),
}));

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => '00000000-0000-4000-8000-000000000001'),
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('@expo-google-fonts/noto-sans-bengali', () => ({
  useFonts: jest.fn(() => [true, null]),
  NotoSansBengali_400Regular: 'NotoSansBengali_400Regular',
  NotoSansBengali_500Medium: 'NotoSansBengali_500Medium',
  NotoSansBengali_600SemiBold: 'NotoSansBengali_600SemiBold',
}));
