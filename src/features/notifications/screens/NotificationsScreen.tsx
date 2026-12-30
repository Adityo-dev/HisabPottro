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
import { useTranslation } from '@/lib/i18n';
import { useNotificationStore } from '@/lib/stores/notification.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import { useNotificationsQuery } from '../hooks/useNotifications';
import type {
  AppNotificationItem,
  NotificationFilterTab,
} from '../types/notification.types';

export function NotificationsScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const { t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const filterOptions = useMemo(
    () => [
      { id: 'all' as const, label: t('common.all') },
      { id: 'low_stock' as const, label: bi('কম স্টক', 'Low Stock') },
      { id: 'expiry' as const, label: bi('মেয়াদ', 'Expiry') },
      { id: 'due_reminder' as const, label: bi('বাকি তাগাদা', 'Due Reminders') },
      {
        id: 'activity' as const,
        label: bi('পেমেন্ট ও কার্যক্রম', 'Payments & Activity'),
      },
    ],
    [bi, t]
  );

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
          title={bi('নোটিফিকেশন ও সতর্কতা', 'Notifications & Alerts')}
          subtitle={bi(
            `অপঠিত বার্তা: ${digits(unreadCount)} টি`,
            `Unread alerts: ${digits(unreadCount)}`
          )}
          rightAction={
            <AppIconButton
              accessibilityLabel={bi(
                'নোটিফিকেশন সেটিংস',
                'Notification settings'
              )}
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
            options={filterOptions}
            selectedId={filter}
            onSelect={setFilter}
          />
        </View>

        {unreadCount > 0 ? (
          <View style={styles.markAllRow}>
            <AppText variant="caption" color="secondary" tabular>
              {bi(
                `মোট ${digits((items ?? []).length)} টি বার্তার মধ্যে ${digits(
                  unreadCount
                )} টি অপঠিত`,
                `${digits(unreadCount)} unread of ${digits(
                  (items ?? []).length
                )} total`
              )}
            </AppText>
            <AppButton
              label={bi('সব পড়া হয়েছে', 'Mark All Read')}
              variant="secondary"
              size="sm"
              leftIcon={
                <CheckCheck size={14} strokeWidth={1.5} color={colors.textPrimary} />
              }
              onPress={() => {
                markAllRead((items ?? []).map((i) => i.id));
                showToast(
                  bi(
                    'সব নোটিফিকেশন পড়া হয়েছে হিসেবে চিহ্নিত',
                    'All notifications marked as read'
                  ),
                  'success'
                );
              }}
            />
          </View>
        ) : null}

        {notificationsQuery.isLoading ? (
          <LoadingState
            label={bi(
              'সতর্কতা ও কার্যক্রম লোড হচ্ছে...',
              'Loading alerts & activity...'
            )}
          />
        ) : notificationsQuery.isError ? (
          <ErrorState
            title={bi(
              'নোটিফিকেশন লোড করা যায়নি',
              'Failed to load notifications'
            )}
            onRetry={() => void notificationsQuery.refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={bi('কোনো নোটিফিকেশন নেই', 'No notifications')}
            description={bi(
              'আপনার নির্বাচিত বিভাগে কোনো সতর্কতা বা নতুন বার্তা নেই।',
              'No alerts or updates in the selected category.'
            )}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('সাম্প্রতিক সতর্কতা ও বার্তা', 'Recent Alerts & Updates')}
              rightSlot={
                <AppText variant="caption" color="muted" tabular>
                  {bi(
                    `${digits(filtered.length)} টি আইটেম`,
                    `${digits(filtered.length)} items`
                  )}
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
              {bi(
                'সেটিংস থেকে কোন ধরনের সতর্কতা দেখতে চান তা যেকোনো সময় বন্ধ বা চালু করতে পারবেন।',
                'You can toggle alert preferences anytime from Settings.'
              )}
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
