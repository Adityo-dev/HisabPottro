import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIconButton } from '@/components/ui/AppIconButton';
import { AppText } from '@/components/ui/AppText';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

export interface AppHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly showBack?: boolean;
  readonly onBackPress?: () => void;
  readonly rightAction?: React.ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  rightAction,
}: AppHeaderProps) {
  const router = useRouter();
  const { colors, layout, spacing } = useAppTheme();
  const { t } = useTranslation();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          minHeight: layout.headerHeight,
          paddingHorizontal: layout.pagePadding,
          borderBottomColor: colors.border,
          backgroundColor: colors.background,
          gap: spacing.sm,
        },
      ]}
    >
      {showBack ? (
        <AppIconButton
          accessibilityLabel={t('common.back')}
          variant="ghost"
          size={40}
          onPress={handleBack}
          icon={
            <ArrowLeft size={20} strokeWidth={1.5} color={colors.textPrimary} />
          }
        />
      ) : null}

      <View style={styles.titleBlock}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {rightAction ? <View style={styles.rightSlot}>{rightAction}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleBlock: {
    flex: 1,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
