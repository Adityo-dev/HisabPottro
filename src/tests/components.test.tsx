import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  AppBadge,
  AppButton,
  AppInput,
  ArcGauge,
  ConfirmDialog,
  CurrencyText,
} from '@/components';
import { useThemeStore } from '@/lib/stores/theme.store';
import { AppThemeProvider } from '@/lib/theme';
import { darkColors, lightColors } from '@/lib/theme/colors';

function TestWrapper({ children }: { readonly children: React.ReactNode }) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <AppThemeProvider>{children}</AppThemeProvider>
    </SafeAreaProvider>
  );
}

describe('Shared UI components', () => {
  it('renders CurrencyText in Bengali Taka format', async () => {
    const { getByText } = await render(
      <TestWrapper>
        <CurrencyText paisa={125000} />
      </TestWrapper>
    );
    expect(getByText('৳ ১,২৫০.০০')).toBeTruthy();
  });

  it('handles AppButton press and disabled state', async () => {
    const onPress = jest.fn();
    const { getByRole, rerender } = await render(
      <TestWrapper>
        <AppButton label="সংরক্ষণ করুন" onPress={onPress} />
      </TestWrapper>
    );

    await fireEvent.press(getByRole('button', { name: 'সংরক্ষণ করুন' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(
      <TestWrapper>
        <AppButton label="সংরক্ষণ করুন" disabled onPress={onPress} />
      </TestWrapper>
    );
    await fireEvent.press(getByRole('button', { name: 'সংরক্ষণ করুন' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('normalizes Bengali numeric input inside AppInput', async () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = await render(
      <TestWrapper>
        <AppInput
          placeholder="দাম লিখুন"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
          onChangeText={onChangeText}
        />
      </TestWrapper>
    );

    await fireEvent.changeText(getByPlaceholderText('দাম লিখুন'), '১২৫.৫০');
    expect(onChangeText).toHaveBeenCalledWith('125.50');
  });

  it('triggers ConfirmDialog callbacks', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const { getByRole } = await render(
      <TestWrapper>
        <ConfirmDialog
          visible
          title="মুছে ফেলবেন?"
          description="এই তথ্যটি আর্কাইভ করা হবে।"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </TestWrapper>
    );

    await fireEvent.press(getByRole('button', { name: 'নিশ্চিত করুন' }));
    await fireEvent.press(getByRole('button', { name: 'বাতিল' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renders ArcGauge stats accurately', async () => {
    const { getByText } = await render(
      <TestWrapper>
        <ArcGauge
          progress={0.65}
          centerValue="৬৫%"
          centerLabel="সংগ্রহ হার"
          leftValue="১২"
          leftLabel="চালান"
          rightValue="৩"
          rightLabel="বাকি"
        />
      </TestWrapper>
    );
    expect(getByText('৬৫%')).toBeTruthy();
    expect(getByText('সংগ্রহ হার')).toBeTruthy();
    expect(getByText('১২')).toBeTruthy();
    expect(getByText('৩')).toBeTruthy();
  });

  it('uses slate-pine dark palette while keeping light palette intact', async () => {
    expect(lightColors.background).toBe('#F4F3EE');
    expect(lightColors.heroBg).toBe('#0E3B31');

    expect(darkColors.background).toBe('#0F1419');
    expect(darkColors.surface).toBe('#171E25');
    expect(darkColors.heroBg).toBe('#122E27');
    expect(darkColors.primaryActionBg).toBe('#157552');
    expect(darkColors.heroAccent).toBe('#C6DF68');
    expect(Object.values(darkColors)).not.toContain('#F0EFEA');

    useThemeStore.getState().setMode('dark');
    const { getByText, unmount } = await render(
      <TestWrapper>
        <AppBadge label="পরিশোধিত" tone="positive" />
      </TestWrapper>
    );
    expect(getByText('পরিশোধিত')).toBeTruthy();
    await unmount();
    useThemeStore.getState().setMode('light');
  });
});
