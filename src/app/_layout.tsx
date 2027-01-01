import {
  NotoSansBengali_400Regular,
  NotoSansBengali_500Medium,
  NotoSansBengali_600SemiBold,
  useFonts,
} from '@expo-google-fonts/noto-sans-bengali';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  AppToastHost,
  ConfirmDialog,
  NetworkStatusBanner,
} from '@/components';
import { authRepository } from '@/features/auth/repository/authRepository';
import { settingsRepository } from '@/features/settings/repository/settingsRepository';
import {
  registerNetworkStatusHandler,
  registerSessionExpiredHandler,
} from '@/lib/api/httpClient';
import { ROUTES } from '@/lib/constants/routes';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import { queryClient } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { AppThemeProvider, useAppTheme } from '@/lib/theme';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const router = useRouter();
  const { colors, resolvedScheme } = useAppTheme();
  const sessionExpiredVisible = useUiStore(
    (s) => s.sessionExpiredPromptVisible
  );
  const setSessionExpiredVisible = useUiStore(
    (s) => s.setSessionExpiredPromptVisible
  );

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
      <NetworkStatusBanner />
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
      <ConfirmDialog
        visible={sessionExpiredVisible}
        title={biText('সেশনের মেয়াদ শেষ হয়েছে', 'Session Expired')}
        description={biText(
          'নিরাপত্তার জন্য আপনার লগইন সেশন শেষ হয়েছে। কাজ চালিয়ে যেতে অনুগ্রহ করে আবার লগইন করুন।',
          'Your login session expired for security. Please sign in again to continue.'
        )}
        confirmLabel={biText('আবার লগইন করুন', 'Sign In Again')}
        cancelLabel={biText('পরে', 'Later')}
        onConfirm={() => {
          setSessionExpiredVisible(false);
          router.replace(ROUTES.auth.login);
        }}
        onCancel={() => {
          setSessionExpiredVisible(false);
        }}
      />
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
      useUiStore.getState().setSessionExpiredPromptVisible(true);
      queryClient.clear();
    });
    registerNetworkStatusHandler((status) => {
      useUiStore.getState().setNetworkStatus(status);
    });

    const handleOnline = () => {
      useUiStore.getState().setNetworkStatus('online');
    };
    const handleOffline = () => {
      useUiStore.getState().setNetworkStatus('offline');
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        useUiStore.getState().setNetworkStatus('offline');
      }
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
    }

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
      registerNetworkStatusHandler(null);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      }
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
