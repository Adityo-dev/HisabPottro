module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/src/tests/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
  },
  transformIgnorePatterns: [
    'node_modules[\\\\/](?!.*(?:react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|lucide-react-native|@shopify/flash-list|standard-navigation))',
    'node_modules[\\\\/]react-native-reanimated[\\\\/]plugin[\\\\/]',
    'node_modules[\\\\/]@react-native[\\\\/]babel-preset[\\\\/]',
  ],
};
