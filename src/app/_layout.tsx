import {
  NotoSansBengali_400Regular,
  NotoSansBengali_500Medium,
  NotoSansBengali_600SemiBold,
  useFonts,
} from '@expo-google-fonts/noto-sans-bengali';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppToastHost } from '@/components';
import { authRepository } from '@/features/auth/repository/authRepository';
import { settingsRepository } from '@/features/settings/repository/settingsRepository';
import { registerSessionExpiredHandler } from '@/lib/api/httpClient';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { queryClient } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';
import { AppThemeProvider, useAppTheme } from '@/lib/theme';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { colors, resolvedScheme } = useAppTheme();

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    document.documentElement.style.colorScheme = resolvedScheme;
    document.body.style.backgroundColor = colors.background;

    const styleId = 'hisabpottro-focus-reset';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      'input, textarea, input:focus, textarea:focus, input:focus-visible, textarea:focus-visible { outline: none !important; box-shadow: none !important; }' +
      `input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus { -webkit-text-fill-color: ${colors.textPrimary} !important; -webkit-box-shadow: 0 0 0 1000px ${colors.surface} inset !important; caret-color: ${colors.textPrimary}; }`;
  }, [colors.background, colors.surface, colors.textPrimary, resolvedScheme]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="products" />
        <Stack.Screen name="inventory" />
        <Stack.Screen name="sales" />
        <Stack.Screen name="purchases" />
        <Stack.Screen name="customers" />
        <Stack.Screen name="suppliers" />
        <Stack.Screen name="payments" />
        <Stack.Screen name="expenses" />
        <Stack.Screen name="cashbook" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="users" />
        <Stack.Screen name="receipts" />
        <Stack.Screen name="voice-assistant" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="settings" />
      </Stack>
      <AppToastHost />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoSansBengali_400Regular,
    NotoSansBengali_500Medium,
    NotoSansBengali_600SemiBold,
  });
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let active = true;
    registerSessionExpiredHandler(() => {
      useSessionStore.getState().clearSession();
      queryClient.clear();
    });

    getDatabase()
      .then(() => ensureShopDataSeeded())
      .then(() => settingsRepository.loadPersistedLocales())
      .then((locales) => {
        if (active) {
          useSessionStore.getState().setLocale(locales.appLocale);
          useSessionStore.getState().setReceiptLocale(locales.receiptLocale);
        }
      })
      .then(() => authRepository.restoreSession())
      .catch((error) => {
        console.error('App bootstrap failed:', error);
      })
      .finally(() => {
        if (active) {
          setDbReady(true);
        }
      });
    return () => {
      active = false;
      registerSessionExpiredHandler(null);
    };
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && dbReady) {
      void SplashScreen.hideAsync();
    }
  }, [dbReady, fontError, fontsLoaded]);

  if ((!fontsLoaded && !fontError) || !dbReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppThemeProvider>
            <RootNavigator />
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
