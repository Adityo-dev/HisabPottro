import { RefreshCw, Wifi, WifiOff } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { httpClient } from '@/lib/api/httpClient';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import { AppText } from './AppText';

export function NetworkStatusBanner() {
  const { colors, radius, spacing } = useAppTheme();
  const { bi } = useTranslation();
  const networkStatus = useUiStore((s) => s.networkStatus);
  const setNetworkStatus = useUiStore((s) => s.setNetworkStatus);
  const [checking, setChecking] = useState(false);

  if (networkStatus === 'online') {
    return null;
  }

  const isOffline = networkStatus === 'offline';

  const handleRetryHealth = async () => {
    if (checking) return;
    setChecking(true);
    try {
      await httpClient.get('/api/v1/health', {
        requiresAuth: false,
        timeoutMs: 6_000,
      });
      setNetworkStatus('online');
    } catch {
      // httpClient network hook keeps offline/slow status accurate
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: isOffline
          ? colors.negativeSubtle
          : colors.warningSubtle,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: isOffline ? colors.negative : colors.warning,
      }}
    >
      <View
        style={[
          styles.inner,
          { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, gap: spacing.xs },
        ]}
      >
        {isOffline ? (
          <WifiOff size={15} strokeWidth={1.7} color={colors.negative} />
        ) : (
          <Wifi size={15} strokeWidth={1.7} color={colors.warning} />
        )}
        <AppText
          variant="caption"
          weight="medium"
          style={[
            styles.text,
            { color: isOffline ? colors.negative : colors.warning },
          ]}
        >
          {isOffline
            ? bi(
                'ইন্টারনেট বা সার্ভার সংযোগ বিচ্ছিন্ন — সংযোগ পেলে আবার চেষ্টা করুন',
                'Offline or server unreachable — retry when connected'
              )
            : bi(
                'নেটওয়ার্ক ধীরগতির হচ্ছে — লেনদেনে একটু সময় লাগতে পারে',
                'Slow network connection — requests may take longer'
              )}
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleRetryHealth()}
          style={({ pressed }) => [
            styles.retryBtn,
            {
              borderColor: isOffline ? colors.negative : colors.warning,
              borderRadius: radius.xs,
              opacity: pressed || checking ? 0.65 : 1,
            },
          ]}
        >
          <RefreshCw
            size={12}
            strokeWidth={1.8}
            color={isOffline ? colors.negative : colors.warning}
          />
          <AppText
            variant="caption"
            weight="semibold"
            style={{ color: isOffline ? colors.negative : colors.warning }}
          >
            {checking ? bi('দেখছি...', 'Checking') : bi('পুনঃচেষ্টা', 'Retry')}
          </AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
