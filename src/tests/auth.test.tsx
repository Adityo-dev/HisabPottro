import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PinKeypad } from '@/features/auth/components/PinKeypad';
import {
  forgotPasswordSchema,
  loginPasswordSchema,
  loginPinSchema,
  normalizeBangladeshPhone,
} from '@/features/auth/schemas/auth.schema';
import { LoginScreen } from '@/features/auth/screens/LoginScreen';
import { AppThemeProvider } from '@/lib/theme';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
  }),
}));

function TestHost({ children }: { readonly children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={client}>
        <AppThemeProvider>{children}</AppThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

describe('Auth schemas with bilingual digits', () => {
  it('normalizes Bengali and +880 phone formats', () => {
    expect(normalizeBangladeshPhone('০১৭১১-১১২২৩৩')).toBe('01711112233');
    expect(normalizeBangladeshPhone('+8801819223344')).toBe('01819223344');
  });

  it('validates password and PIN schemas with Bengali digits', () => {
    const pwParsed = loginPasswordSchema.parse({
      phone: '০১৭১১১১২২৩৩',
      password: 'demo1234',
    });
    expect(pwParsed.phone).toBe('01711112233');

    const pinParsed = loginPinSchema.parse({
      phone: '০১৯১২-৩৩৪৪৫৫',
      pin: '৩৪৫৬',
    });
    expect(pinParsed.phone).toBe('01912334455');
    expect(pinParsed.pin).toBe('3456');

    const resetParsed = forgotPasswordSchema.parse({
      phone: '০১৭১১১১২২৩৩',
      otp: '১২৩৪',
      newPassword: 'newpass12',
    });
    expect(resetParsed.otp).toBe('1234');
  });
});

describe('LoginScreen and PinKeypad UI', () => {
  it('allows entering 4 digits via PinKeypad and submitting', async () => {
    const onPinChange = jest.fn();
    const onSubmit = jest.fn();

    const { getByRole, rerender } = await render(
      <TestHost>
        <PinKeypad pin="" onPinChange={onPinChange} onSubmit={onSubmit} />
      </TestHost>
    );

    await fireEvent.press(getByRole('button', { name: '১' }));
    expect(onPinChange).toHaveBeenCalledWith('1');

    await rerender(
      <TestHost>
        <PinKeypad pin="1234" onPinChange={onPinChange} onSubmit={onSubmit} />
      </TestHost>
    );
    await fireEvent.press(getByRole('button', { name: 'পিন দিয়ে প্রবেশ করুন' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders LoginScreen and switches between password and PIN tabs', async () => {
    const { getByText, getByRole, queryByText } = await render(
      <TestHost>
        <LoginScreen />
      </TestHost>
    );

    expect(getByText('অ্যাকাউন্টে প্রবেশ')).toBeTruthy();
    expect(getByText('পাসওয়ার্ড ভুলে গেছেন?')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: '৪ সংখ্যার পিন' }));
    expect(getByText('পিন দিয়ে প্রবেশ করুন')).toBeTruthy();
    expect(queryByText('পাসওয়ার্ড ভুলে গেছেন?')).toBeNull();
  });
});
