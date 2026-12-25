import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DashboardShellScreen } from '@/features/dashboard/screens/DashboardShellScreen';
import { AppThemeProvider } from '@/lib/theme';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
  }),
}));

describe('DashboardShellScreen', () => {
  it('renders HisabPottro app name in the dashboard header', async () => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
      },
    });

    const { getByText, findByText } = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <QueryClientProvider client={client}>
          <AppThemeProvider>
            <DashboardShellScreen />
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    );

    expect(getByText('হিসাবপত্তর')).toBeTruthy();
    expect(getByText('আজকের ক্যাশ স্থিতি')).toBeTruthy();
    expect(await findByText('সক্রিয়')).toBeTruthy();
    client.clear();
  });
});
