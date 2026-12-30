import { useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ShieldAlert,
  Store,
  UserPlus,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSectionHeader,
  AppText,
  EmptyState,
  ErrorState,
  ListItem,
  LoadingState,
} from '@/components';
import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import { USER_ROLE_LABELS } from '@/lib/constants/app';
import { useSessionStore } from '@/lib/stores/session.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';
import { normalizeSearchText } from '@/lib/utils/search';

import { MemberFormSheet } from '../components/MemberFormSheet';
import { RolePermissionsCard } from '../components/RolePermissionsCard';
import { UserDetailSheet } from '../components/UserDetailSheet';
import { usePermission } from '../hooks/usePermission';
import { useTeamOverviewQuery } from '../hooks/useUsers';
import type { TeamMemberItem } from '../types/user.types';

export function UsersScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);
  const currentUserId = useSessionStore((s) => s.currentUserId);
  const currentShopId = useSessionStore((s) => s.currentShopId);
  const setShop = useSessionStore((s) => s.setShop);

  const sessionQuery = useActiveSessionQuery();
  const teamQuery = useTeamOverviewQuery();
  const permission = usePermission();

  const [search, setSearch] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberItem | null>(null);

  const members = teamQuery.data?.members;
  const filteredMembers = useMemo(() => {
    const list = members ?? [];
    const q = normalizeSearchText(search);
    if (!q) return list;
    return list.filter(
      (m) =>
        normalizeSearchText(m.fullName).includes(q) ||
        normalizeSearchText(m.phone).includes(q) ||
        normalizeSearchText(USER_ROLE_LABELS[m.role]).includes(q)
    );
  }, [members, search]);

  const handleOpenCreate = () => {
    if (!permission.can('users.manage')) {
      showToast(
        'আপনার বর্তমান রোলে নতুন সদস্য যোগ করার অনুমতি নেই',
        'warning'
      );
      return;
    }
    setEditingMember(null);
    setFormOpen(true);
  };

  const handleSwitchShop = (shopId: string, shopName: string) => {
    if (shopId === currentShopId) return;
    setShop(shopId);
    void queryClient.invalidateQueries();
    showToast(`${shopName} চালু করা হয়েছে`, 'success');
  };

  const shops = teamQuery.data?.shops ?? [];

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title="ইউজার ও দোকান ব্যবস্থাপনা"
          subtitle="পারিবারিক সদস্য, রোল ও দোকান পরিবর্তন"
          rightAction={
            <AppButton
              label="নতুন সদস্য"
              size="sm"
              leftIcon={
                <UserPlus
                  size={15}
                  strokeWidth={1.5}
                  color={colors.primaryActionText}
                />
              }
              onPress={handleOpenCreate}
            />
          }
        />
      }
    >
      {teamQuery.isLoading ? (
        <LoadingState label="সদস্য ও দোকানের তালিকা লোড হচ্ছে..." />
      ) : teamQuery.isError ? (
        <ErrorState
          title="তথ্য লোড করা যায়নি"
          description="দয়া করে আবার চেষ্টা করুন।"
          onRetry={() => void teamQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          {!permission.can('users.manage') ? (
            <AppCard padding="sm" style={{ borderColor: colors.warning }}>
              <View style={[styles.noticeRow, { gap: spacing.sm }]}>
                <ShieldAlert size={16} strokeWidth={1.5} color={colors.warning} />
                <AppText variant="caption" color="secondary" style={{ flex: 1 }}>
                  আপনার রোল (
                  {sessionQuery.data
                    ? USER_ROLE_LABELS[sessionQuery.data.user.role]
                    : 'সদস্য'}
                  ) শুধু তালিকা দেখার অনুমতি রাখে। পরিবর্তন করতে মালিক বা অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।
                </AppText>
              </View>
            </AppCard>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="সক্রিয় দোকান নির্বাচন"
              rightSlot={
                <AppText variant="caption" color="muted" tabular>
                  {toBengaliDigits(shops.length)} টি দোকান
                </AppText>
              }
            />
            <AppCard padding="none">
              {shops.map((shop, idx) => {
                const isSelected = shop.id === currentShopId;
                return (
                  <React.Fragment key={shop.id}>
                    <Pressable
                      onPress={() => handleSwitchShop(shop.id, shop.name)}
                      style={({ pressed }) => [
                        {
                          backgroundColor: isSelected
                            ? colors.accentMuted
                            : 'transparent',
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <ListItem
                        title={shop.name}
                        subtitle={`${shop.businessType} · ${shop.address}`}
                        leftIcon={
                          <Store
                            size={18}
                            strokeWidth={1.5}
                            color={
                              isSelected ? colors.accentText : colors.textSecondary
                            }
                          />
                        }
                        rightContent={
                          isSelected ? (
                            <AppBadge label="চলমান" tone="positive" />
                          ) : (
                            <AppText variant="caption" color="muted">
                              নির্বাচন করুন
                            </AppText>
                          )
                        }
                      />
                    </Pressable>
                    {idx < shops.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                );
              })}
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="দোকানের সদস্যবৃন্দ"
              rightSlot={
                <AppText variant="caption" color="muted" tabular>
                  {toBengaliDigits(filteredMembers.length)} জন
                </AppText>
              }
            />

            <AppSearchInput
              value={search}
              onChangeText={setSearch}
              placeholder="নাম, মোবাইল নম্বর বা রোল খুঁজুন"
            />

            {filteredMembers.length === 0 ? (
              <EmptyState
                title="কোনো সদস্য পাওয়া যায়নি"
                description="নতুন সদস্য যুক্ত করুন অথবা অনুসন্ধান পরিবর্তন করুন।"
                actionLabel={
                  permission.can('users.manage') ? 'নতুন সদস্য যোগ করুন' : undefined
                }
                onAction={
                  permission.can('users.manage') ? handleOpenCreate : undefined
                }
              />
            ) : (
              <AppCard padding="none">
                {filteredMembers.map((member, idx) => {
                  const isSelf = member.id === currentUserId;
                  const initials = member.fullName.trim().slice(0, 1) || 'স';
                  return (
                    <React.Fragment key={member.id}>
                      <ListItem
                        title={
                          isSelf ? `${member.fullName} (আপনি)` : member.fullName
                        }
                        subtitle={`${toBengaliDigits(member.phone)} · পিন: ${toBengaliDigits(member.demoPin)}`}
                        leftIcon={
                          <View
                            style={[
                              styles.avatarBox,
                              {
                                backgroundColor: member.isActive
                                  ? colors.accentMuted
                                  : colors.surfaceRaised,
                                borderColor: colors.border,
                                borderRadius: radius.sm,
                              },
                            ]}
                          >
                            <AppText
                              variant="secondary"
                              weight="semibold"
                              color={member.isActive ? 'primary' : 'muted'}
                            >
                              {initials}
                            </AppText>
                          </View>
                        }
                        rightContent={
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <AppBadge
                              label={USER_ROLE_LABELS[member.role]}
                              tone={
                                member.role === 'owner' || member.role === 'admin'
                                  ? 'accent'
                                  : 'neutral'
                              }
                            />
                            {!member.isActive ? (
                              <AppBadge label="নিষ্ক্রিয়" tone="negative" />
                            ) : isSelf ? (
                              <View style={[styles.selfBadge, { gap: 4 }]}>
                                <Check
                                  size={12}
                                  strokeWidth={1.6}
                                  color={colors.positive}
                                />
                                <AppText variant="caption" color="positive">
                                  সক্রিয় সেশন
                                </AppText>
                              </View>
                            ) : null}
                          </View>
                        }
                        showChevron
                        onPress={() => setSelectedMemberId(member.id)}
                      />
                      {idx < filteredMembers.length - 1 ? <AppDivider /> : null}
                    </React.Fragment>
                  );
                })}
              </AppCard>
            )}
          </View>

          <RolePermissionsCard activeRole={sessionQuery.data?.user.role} />
        </View>
      )}

      <MemberFormSheet
        visible={formOpen}
        member={editingMember}
        isCurrentUser={editingMember?.id === currentUserId}
        onClose={() => {
          setFormOpen(false);
          setEditingMember(null);
        }}
      />

      <UserDetailSheet
        memberId={selectedMemberId}
        isCurrentUser={selectedMemberId === currentUserId}
        canManageUsers={permission.can('users.manage')}
        onClose={() => setSelectedMemberId(null)}
        onEdit={(member) => {
          setSelectedMemberId(null);
          setEditingMember(member);
          setFormOpen(true);
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
