import type { Tabs } from 'expo-router';
import {
  LayoutGrid,
  Package,
  Plus,
  SlidersHorizontal,
  Users,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { getElevation } from '@/lib/theme/shadows';

export const FLOATING_DOCK_CLEARANCE = 96;

export type FloatingTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: FloatingTabBarProps) {
  const { colors, fonts, radius, spacing } = useAppTheme();
  const { bi } = useTranslation();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardOpen(true);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardOpen(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardOpen) {
    return null;
  }

  const renderIcon = (routeName: string, focused: boolean) => {
    const color = focused ? colors.dockActive : colors.dockInactive;
    switch (routeName) {
      case 'index':
        return <LayoutGrid size={18} strokeWidth={1.6} color={color} />;
      case 'products/index':
        return <Package size={18} strokeWidth={1.6} color={color} />;
      case 'parties/index':
        return <Users size={18} strokeWidth={1.6} color={color} />;
      case 'more/index':
        return <SlidersHorizontal size={18} strokeWidth={1.6} color={color} />;
      default:
        return <LayoutGrid size={18} strokeWidth={1.6} color={color} />;
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerContainer,
        {
          paddingHorizontal: spacing.lg,
          paddingBottom: Math.max(insets.bottom, spacing.md),
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          {
            backgroundColor: colors.dockBg,
            borderColor: colors.dockBorder,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            paddingHorizontal: spacing.sm,
          },
          getElevation(colors.isDark, 'floating'),
        ]}
      >
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          const label =
            typeof descriptor?.options.title === 'string'
              ? descriptor.options.title
              : route.name;
          const isFocused = state.index === index;
          const isCenterAction = route.name === 'sales/index';

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          if (isCenterAction) {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={bi('নতুন বিক্রি', 'New Sale')}
                onPress={onPress}
                style={({ pressed }) => [
                  styles.centerSlot,
                  { opacity: pressed ? 0.9 : 1 },
                ]}
              >
                <View
                  style={[
                    styles.centerCircle,
                    {
                      backgroundColor: colors.dockActive,
                      borderRadius: radius.sm,
                      borderCurve: 'continuous',
                      borderColor: colors.dockBorder,
                    },
                  ]}
                >
                  <Plus
                    size={22}
                    strokeWidth={2.2}
                    color={colors.dockActiveText}
                  />
                </View>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={({ pressed }) => [
                styles.tabButton,
                {
                  borderRadius: radius.xs,
                  borderCurve: 'continuous',
                  gap: spacing.xxs,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              {renderIcon(route.name, isFocused)}
              <AppText
                variant="micro"
                numberOfLines={1}
                style={{
                  fontFamily: isFocused ? fonts.semibold : fonts.regular,
                  color: isFocused ? colors.dockActive : colors.dockInactive,
                }}
              >
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: 480,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  tabButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSlot: {
    width: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCircle: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
