import type { UserRole } from '@/lib/constants/app';
import type { PermissionKey } from '@/lib/constants/permissions';

export interface ShopSummary {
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
  readonly deletedAt: string | null;
}

export interface AuthUser {
  readonly id: string;
  readonly shopId: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: string | null;
}

export interface DemoAccountSummary {
  readonly user: AuthUser;
  readonly shop: ShopSummary;
  readonly demoPassword: string;
  readonly demoPin: string;
}

export interface AuthSessionResult {
  readonly user: AuthUser;
  readonly shop: ShopSummary;
  readonly permissions?: readonly PermissionKey[];
}

export interface ShopSelectionOption {
  readonly shopId: string;
  readonly shopName: string;
  readonly role: UserRole;
}

export interface PasswordLoginInput {
  readonly phone: string;
  readonly password: string;
  readonly shopId?: string;
}

export interface PinLoginInput {
  readonly phone: string;
  readonly pin: string;
  readonly shopId?: string;
}

export interface RegisterShopInput {
  readonly shopName: string;
  readonly businessType: string;
  readonly shopPhone: string;
  readonly address: string;
  readonly ownerName: string;
  readonly ownerPhone: string;
  readonly password: string;
  readonly pin: string;
}

export interface ResetPasswordInput {
  readonly phone: string;
  readonly otp: string;
  readonly newPassword: string;
}
