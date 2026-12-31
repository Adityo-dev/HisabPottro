import type { UserRole } from '@/lib/constants/app';
import type { ShopSummary } from '@/features/auth/types/auth.types';

export interface TeamMemberItem {
  readonly id: string;
  readonly shopId: string;
  readonly shopName: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly lastLoginAt?: string | null;
  readonly demoPassword?: string;
  readonly demoPin?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TeamOverviewData {
  readonly members: readonly TeamMemberItem[];
  readonly shops: readonly ShopSummary[];
}

export type UserActivityKind = 'sale' | 'purchase' | 'expense' | 'stock';

export interface UserActivityItem {
  readonly id: string;
  readonly kind: UserActivityKind;
  readonly title: string;
  readonly subtitle: string;
  readonly amountPaisa: number | null;
  readonly occurredAt: string;
}

export interface MemberDetailData {
  readonly member: TeamMemberItem;
  readonly totalSalesCount: number;
  readonly totalPurchasesCount: number;
  readonly totalExpensesCount: number;
  readonly activities: readonly UserActivityItem[];
}

export interface CreateMemberInput {
  readonly shopId: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly password: string;
  readonly pin: string;
}

export interface UpdateMemberInput {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly password?: string;
  readonly pin?: string;
  readonly isActive: boolean;
}
