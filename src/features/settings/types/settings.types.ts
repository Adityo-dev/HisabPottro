import type { ShopSummary } from '@/features/auth/types/auth.types';
import type { AppLocale } from '@/lib/stores/session.store';

export interface ShopSettingsConfig {
  readonly id: string;
  readonly shopId: string;
  readonly allowNegativeStock: boolean;
  readonly defaultTaxPercent: number;
  readonly roundToTaka: boolean;
  readonly receiptWidthMm: 58 | 80;
  readonly voiceAssistantEnabled: boolean;
  readonly appLocale?: AppLocale;
  readonly receiptLocale?: AppLocale;
  readonly updatedAt: string;
}

export interface ShopSettingsStats {
  readonly productsCount: number;
  readonly salesCount: number;
  readonly customersCount: number;
  readonly purchasesCount: number;
  readonly expensesCount: number;
}

export interface SettingsOverviewData {
  readonly shop: ShopSummary;
  readonly allShops: readonly ShopSummary[];
  readonly config: ShopSettingsConfig;
  readonly stats: ShopSettingsStats;
}

export interface UpdateShopProfileInput {
  readonly shopId: string;
  readonly name: string;
  readonly businessType: string;
  readonly phone: string;
  readonly address: string;
}

export interface CreateShopInput {
  readonly name: string;
  readonly businessType: string;
  readonly phone: string;
  readonly address: string;
}

export interface UpdateShopConfigInput {
  readonly shopId: string;
  readonly allowNegativeStock: boolean;
  readonly defaultTaxPercent: number;
  readonly roundToTaka: boolean;
  readonly receiptWidthMm: 58 | 80;
  readonly voiceAssistantEnabled: boolean;
  readonly appLocale?: AppLocale;
  readonly receiptLocale?: AppLocale;
}

export interface ChangeCredentialsInput {
  readonly userId: string;
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly newPin: string;
}
