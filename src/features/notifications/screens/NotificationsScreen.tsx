import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowDownLeft,
  Bell,
  CheckCheck,
  Clock,
  Settings,
  UserCheck,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSectionHeader,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  ListItem,
  LoadingState,
} from '@/components';
import { ROUTES } from '@/lib/constants/routes';
import { useNotificationStore } from '@/lib/stores/notification.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import { useNotificationsQuery } from '../hooks/useNotifications';
import type {
  AppNotificationItem,
  NotificationFilterTab,
} from '../types/notification.types';

const FILTER_OPTIONS = [
  { id: 'all', label: 'সব' },
  { id: 'low_stock', label: 'কম স্টক' },
  { id: 'expiry', label: 'মেয়াদ' },
  { id: 'due_reminder', label: 'বাকি তাগাদা' },
  { id: 'activity', label: 'পেমেন্ট ও কার্যক্রম' },
] as const;

export function NotificationsScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const notificationsQuery = useNotificationsQuery();
  const readIds = useNotificationStore((s) => s.readIds);
  const markRead = useNotificationStore((s) => s.markRead);
  const markAllRead = useNotificationStore((s) => s.markAllRead);

  const [filter, setFilter] = useState<NotificationFilterTab>('all');

  const items = notificationsQuery.data;
  const filtered = useMemo(() => {
    const list = items ?? [];
    if (filter === 'all') return list;
    return list.filter((item) => item.category === filter);
  }, [items, filter]);

  const unreadCount = useMemo(() => {
    const list = items ?? [];
    return list.filter((i) => !readIds.includes(i.id)).length;
  }, [items, readIds]);

  const handleOpenNotification = (item: AppNotificationItem) => {
    markRead(item.id);
    if (item.routeKind === 'inventory') {
      router.push(ROUTES.inventory.index);
      return;
    }
    if (item.routeKind === 'customer') {
      router.push(ROUTES.customers.detail(item.entityId));
      return;
    }
    router.push(ROUTES.payments.index);
  };

  const renderCategoryIcon = (item: AppNotificationItem) => {
    if (item.category === 'low_stock') {
      return (
        <AlertTriangle
          size={18}
          strokeWidth={1.5}
          color={item.severity === 'negative' ? colors.negative : colors.warning}
        />
      );
    }
    if (item.category === 'expiry') {
      return <Clock size={18} strokeWidth={1.5} color={colors.warning} />;
    }
    if (item.category === 'due_reminder') {
      return <UserCheck size={18} strokeWidth={1.5} color={colors.negative} />;
    }
    return <ArrowDownLeft size={18} strokeWidth={1.5} color={colors.positive} />;
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title="নোটিফিকেশন ও সতর্কতা"
          subtitle={`অপঠিত বার্তা: ${toBengaliDigits(unreadCount)} টি`}
          rightAction={
            <AppIconButton
              accessibilityLabel="নোটিফিকেশন সেটিংস"
              variant="surface"
              size={38}
              icon={
                <Settings size={17} strokeWidth={1.5} color={colors.textPrimary} />
              }
              onPress={() => router.push(ROUTES.settings.index)}
            />
          }
        />
      }
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.xl }}>
        <View style={styles.topBar}>
          <FilterBar<NotificationFilterTab>
            options={FILTER_OPTIONS}
            selectedId={filter}
            onSelect={setFilter}
          />
        </View>

        {unreadCount > 0 ? (
          <View style={styles.markAllRow}>
            <AppText variant="caption" color="secondary" tabular>
              মোট {toBengaliDigits((items ?? []).length)} টি বার্তার মধ্যে{' '}
              {toBengaliDigits(unreadCount)} টি অপঠিত
            </AppText>
            <AppButton
              label="সব পড়া হয়েছে"
              variant="secondary"
              size="sm"
              leftIcon={
                <CheckCheck size={14} strokeWidth={1.5} color={colors.textPrimary} />
              }
              onPress={() => {
                markAllRead((items ?? []).map((i) => i.id));
                showToast('সব নোটিফিকেশন পড়া হয়েছে হিসেবে চিহ্নিত', 'success');
              }}
            />
          </View>
        ) : null}

        {notificationsQuery.isLoading ? (
          <LoadingState label="সতর্কতা ও কার্যক্রম লোড হচ্ছে..." />
        ) : notificationsQuery.isError ? (
          <ErrorState
            title="নোটিফিকেশন লোড করা যায়নি"
            onRetry={() => void notificationsQuery.refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="কোনো নোটিফিকেশন নেই"
            description="আপনার নির্বাচিত বিভাগে কোনো সতর্কতা বা নতুন বার্তা নেই।"
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="সাম্প্রতিক সতর্কতা ও বার্তা"
              rightSlot={
                <AppText variant="caption" color="muted" tabular>
                  {toBengaliDigits(filtered.length)} টি আইটেম
                </AppText>
              }
            />
            <AppCard padding="none">
              {filtered.map((item, idx) => {
                const isRead = readIds.includes(item.id);
                return (
                  <React.Fragment key={item.id}>
                    <Pressable
                      onPress={() => handleOpenNotification(item)}
                      style={({ pressed }) => [
                        {
                          backgroundColor: isRead
                            ? 'transparent'
                            : colors.accentMuted,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <ListItem
                        title={item.title}
                        subtitle={item.description}
                        leftIcon={
                          <View
                            style={[
                              styles.iconBox,
                              {
                                backgroundColor: colors.surfaceRaised,
                                borderColor: colors.border,
                                borderRadius: radius.sm,
                              },
                            ]}
                          >
                            {renderCategoryIcon(item)}
                          </View>
                        }
                        rightContent={
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <View style={[styles.badgeLine, { gap: 6 }]}>
                              {!isRead ? (
                                <View
                                  style={[
                                    styles.unreadDot,
                                    { backgroundColor: colors.accent },
                                  ]}
                                />
                              ) : null}
                              <AppBadge
                                label={item.badgeLabel}
                                tone={item.severity}
                              />
                            </View>
                            {item.amountPaisa !== null ? (
                              <CurrencyText
                                paisa={item.amountPaisa}
                                variant="caption"
                                weight="semibold"
                              />
                            ) : null}
                          </View>
                        }
                        showChevron
                        onPress={() => handleOpenNotification(item)}
                      />
                    </Pressable>
                    {idx < filtered.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                );
              })}
            </AppCard>
          </View>
        )}

        <AppCard padding="sm">
          <View style={[styles.footerNote, { gap: spacing.xs }]}>
            <Bell size={15} strokeWidth={1.5} color={colors.textMuted} />
            <AppText variant="caption" color="muted" style={{ flex: 1 }}>
              সেটিংস থেকে কোন ধরনের সতর্কতা দেখতে চান তা যেকোনো সময় বন্ধ বা চালু করতে পারবেন।
            </AppText>
          </View>
        </AppCard>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    width: '100%',
  },
  markAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
