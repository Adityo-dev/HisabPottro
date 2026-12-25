import type { UserRole } from '@/lib/constants/app';

export interface ShopSummary {
  readonly id: string;
  readonly name: string;
  readonly businessType: string;
  readonly phone: string;
  readonly address: string;
  readonly currencyCode: string;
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
}

export interface PasswordLoginInput {
  readonly phone: string;
  readonly password: string;
}

export interface PinLoginInput {
  readonly phone: string;
  readonly pin: string;
}

export interface ResetPasswordInput {
  readonly phone: string;
  readonly otp: string;
  readonly newPassword: string;
}
