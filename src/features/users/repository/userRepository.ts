import { normalizeBangladeshPhone } from '@/features/auth/schemas/auth.schema';
import type { ShopSummary } from '@/features/auth/types/auth.types';
import { httpClient } from '@/lib/api/httpClient';
import type { UserRole } from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type {
  CreateMemberInput,
  MemberDetailData,
  TeamMemberItem,
  TeamOverviewData,
  UpdateMemberInput,
  UserActivityItem,
} from '../types/user.types';

interface BackendUserDto {
  readonly id: string;
  readonly shopId: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly lastLoginAt?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

interface BackendShopDto {
  readonly id: string;
  readonly name: string;
  readonly businessType: string;
  readonly phone: string;
  readonly address: string;
  readonly currencyCode: string;
  readonly logoUrl?: string | null;
  readonly logoPublicId?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt?: string | null;
}

interface BackendUserDetailResponse {
  readonly member: BackendUserDto & { readonly shopName: string };
  readonly totalSalesCount: number;
  readonly totalPurchasesCount: number;
  readonly totalExpensesCount: number;
  readonly activities: readonly UserActivityItem[];
}

function mapMember(dto: BackendUserDto, shopName: string): TeamMemberItem {
  return {
    id: dto.id,
    shopId: dto.shopId,
    shopName,
    fullName: dto.fullName,
    phone: dto.phone,
    role: dto.role,
    isActive: dto.isActive,
    lastLoginAt: dto.lastLoginAt ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

function mapShop(dto: BackendShopDto): ShopSummary {
  return {
    id: dto.id,
    name: dto.name,
    businessType: dto.businessType,
    phone: dto.phone,
    address: dto.address,
    currencyCode: dto.currencyCode,
    logoUrl: dto.logoUrl ?? null,
    logoPublicId: dto.logoPublicId ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deletedAt: dto.deletedAt ?? null,
  };
}

const ROLE_ORDER: Record<UserRole, number> = {
  owner: 0,
  admin: 1,
  manager: 2,
  cashier: 3,
  staff: 4,
};

export interface UserRepository {
  getTeamOverview(shopId: string): Promise<TeamOverviewData>;
  getMemberDetail(memberId: string): Promise<MemberDetailData | null>;
  createMember(input: CreateMemberInput): Promise<TeamMemberItem>;
  updateMember(
    input: UpdateMemberInput,
    actingUserId?: string | null
  ): Promise<TeamMemberItem>;
  softDeleteMember(
    memberId: string,
    actingUserId?: string | null
  ): Promise<void>;
}

export const userRepository: UserRepository = {
  async getTeamOverview(_shopId) {
    const cachedShop = useSessionStore.getState().shop;
    const [usersRes, shopDto] = await Promise.all([
      httpClient.requestEnvelope<BackendUserDto[]>('/api/v1/users', {
        query: { page: 1, limit: 100 },
      }),
      cachedShop
        ? Promise.resolve(cachedShop)
        : httpClient.get<BackendShopDto>('/api/v1/shop').then(mapShop),
    ]);

    const shopName = shopDto.name;
    const members = usersRes.data
      .map((u) => mapMember(u, shopName))
      .sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        const roleDiff = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
        if (roleDiff !== 0) return roleDiff;
        return a.fullName.localeCompare(b.fullName, 'bn');
      });

    return {
      members,
      shops: [shopDto],
    };
  },

  async getMemberDetail(memberId) {
    const data = await httpClient.get<BackendUserDetailResponse>(
      `/api/v1/users/${memberId}`
    );
    return {
      member: mapMember(data.member, data.member.shopName),
      totalSalesCount: data.totalSalesCount,
      totalPurchasesCount: data.totalPurchasesCount,
      totalExpensesCount: data.totalExpensesCount,
      activities: data.activities,
    };
  },

  async createMember(input) {
    const created = await httpClient.post<BackendUserDto>('/api/v1/users', {
      fullName: input.fullName.trim(),
      phone: normalizeBangladeshPhone(input.phone),
      role: input.role,
      password: input.password.trim(),
      pin: normalizeDigitsToEnglish(input.pin).trim(),
    });
    const shopName = useSessionStore.getState().shop?.name ?? '';
    return mapMember(created, shopName);
  },

  async updateMember(input, actingUserId) {
    if (actingUserId && input.id === actingUserId && !input.isActive) {
      throw new Error(
        biText(
          'নিজের চলমান অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না',
          'Cannot deactivate your own active account'
        )
      );
    }

    const cleanPassword = input.password?.trim();
    const cleanPin = input.pin ? normalizeDigitsToEnglish(input.pin).trim() : '';

    const updated = await httpClient.patch<BackendUserDto>(
      `/api/v1/users/${input.id}`,
      {
        fullName: input.fullName.trim(),
        phone: normalizeBangladeshPhone(input.phone),
        role: input.role,
        isActive: input.isActive,
        ...(cleanPassword ? { password: cleanPassword } : {}),
        ...(cleanPin ? { pin: cleanPin } : {}),
      }
    );

    const shopName = useSessionStore.getState().shop?.name ?? '';
    return mapMember(updated, shopName);
  },

  async softDeleteMember(memberId, actingUserId) {
    if (actingUserId && memberId === actingUserId) {
      throw new Error(
        biText(
          'নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না',
          'Cannot delete your own account'
        )
      );
    }
    await httpClient.delete(`/api/v1/users/${memberId}`);
  },
};
