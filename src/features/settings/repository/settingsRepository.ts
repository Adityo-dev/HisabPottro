import { normalizeBangladeshPhone } from '@/features/auth/schemas/auth.schema';
import type { ShopSummary } from '@/features/auth/types/auth.types';
import { httpClient } from '@/lib/api/httpClient';
import { tokenStorage } from '@/lib/api/tokenStorage';
import { APP_CONFIG } from '@/lib/constants/app';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import { type AppLocale, useSessionStore } from '@/lib/stores/session.store';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  AuditLogItem,
  ChangeCredentialsInput,
  CreateShopInput,
  SettingsOverviewData,
  ShopSettingsConfig,
  UpdateShopConfigInput,
  UpdateShopProfileInput,
} from '../types/settings.types';

interface BackendShopSettingsDto {
  readonly id: string;
  readonly shopId: string;
  readonly allowNegativeStock: boolean;
  readonly defaultTaxPercent: number | string;
  readonly roundToTaka: boolean;
  readonly receiptWidthMm: number;
  readonly voiceAssistantEnabled: boolean;
  readonly appLocale?: AppLocale;
  readonly receiptLocale?: AppLocale;
  readonly updatedAt: string;
}

interface BackendShopDetailsDto {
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
  readonly settings?: BackendShopSettingsDto | null;
  readonly stats?: {
    readonly productsCount: number;
    readonly salesCount: number;
    readonly customersCount: number;
    readonly purchasesCount: number;
    readonly expensesCount: number;
  };
}

function mapShop(dto: BackendShopDetailsDto): ShopSummary {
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

function mapSettingsConfig(
  dto: BackendShopSettingsDto | null | undefined,
  shopId: string
): ShopSettingsConfig {
  if (!dto) {
    return {
      id: createUuid(),
      shopId,
      allowNegativeStock: false,
      defaultTaxPercent: 0,
      roundToTaka: false,
      receiptWidthMm: 58,
      voiceAssistantEnabled: true,
      appLocale: 'bn',
      receiptLocale: 'bn',
      updatedAt: nowIso(),
    };
  }
  return {
    id: dto.id,
    shopId: dto.shopId,
    allowNegativeStock: Boolean(dto.allowNegativeStock),
    defaultTaxPercent: Number(dto.defaultTaxPercent ?? 0),
    roundToTaka: Boolean(dto.roundToTaka),
    receiptWidthMm: dto.receiptWidthMm === 80 ? 80 : 58,
    voiceAssistantEnabled: Boolean(dto.voiceAssistantEnabled),
    appLocale: dto.appLocale === 'en' ? 'en' : 'bn',
    receiptLocale: dto.receiptLocale === 'en' ? 'en' : 'bn',
    updatedAt: dto.updatedAt,
  };
}

async function persistLocalLocalesFallback(
  shopId: string,
  patch: { readonly appLocale?: AppLocale; readonly receiptLocale?: AppLocale }
): Promise<void> {
  try {
    const db = await getDatabase();
    const ts = nowIso();
    await db.runAsync(
      `UPDATE shop_settings
       SET app_locale = COALESCE(?, app_locale),
           receipt_locale = COALESCE(?, receipt_locale),
           updated_at = ?
       WHERE shop_id = ? AND deleted_at IS NULL`,
      [patch.appLocale ?? null, patch.receiptLocale ?? null, ts, shopId]
    );
  } catch {
    // Best-effort local preference cache
  }
}

export const settingsRepository = {
  async getSettingsOverview(shopId: string): Promise<SettingsOverviewData> {
    const data = await httpClient.get<BackendShopDetailsDto>('/api/v1/shop');
    const shop = mapShop(data);
    const config = mapSettingsConfig(data.settings, shop.id || shopId);

    const store = useSessionStore.getState();
    if (store.user && store.currentShopId === shop.id) {
      store.setAuthSession({
        user: store.user,
        shop,
        permissions: store.permissions ?? undefined,
      });
    }

    return {
      shop,
      allShops: [shop],
      config,
      stats: data.stats ?? {
        productsCount: 0,
        salesCount: 0,
        customersCount: 0,
        purchasesCount: 0,
        expensesCount: 0,
      },
    };
  },

  async updateShopProfile(input: UpdateShopProfileInput): Promise<void> {
    const updated = await httpClient.patch<BackendShopDetailsDto>(
      '/api/v1/shop',
      {
        name: input.name.trim(),
        businessType: input.businessType.trim(),
        phone: normalizeBangladeshPhone(input.phone),
        address: input.address.trim(),
      }
    );

    const shop = mapShop(updated);
    const store = useSessionStore.getState();
    if (store.user) {
      store.setAuthSession({
        user: store.user,
        shop,
        permissions: store.permissions ?? undefined,
      });
    }
  },

  async createNewShop(_input: CreateShopInput): Promise<ShopSummary> {
    throw new Error(
      biText(
        'নতুন আলাদা দোকান খুলতে বর্তমান অ্যাকাউন্ট থেকে লগআউট করে নতুন মালিক অ্যাকাউন্ট নিবন্ধন করুন',
        'To open a separate shop, sign out and register a new shop owner account'
      )
    );
  },

  async updateShopConfig(input: UpdateShopConfigInput): Promise<void> {
    await httpClient.patch<BackendShopSettingsDto>('/api/v1/shop/settings', {
      allowNegativeStock: input.allowNegativeStock,
      defaultTaxPercent: input.defaultTaxPercent,
      roundToTaka: input.roundToTaka,
      receiptWidthMm: input.receiptWidthMm,
      voiceAssistantEnabled: input.voiceAssistantEnabled,
      ...(input.appLocale ? { appLocale: input.appLocale } : {}),
      ...(input.receiptLocale ? { receiptLocale: input.receiptLocale } : {}),
    });
  },

  async updateShopLocale(
    shopId: string,
    patch: { readonly appLocale?: AppLocale; readonly receiptLocale?: AppLocale }
  ): Promise<void> {
    await persistLocalLocalesFallback(shopId, patch);

    if (!tokenStorage.getAccessToken()) {
      return;
    }

    await httpClient.patch<BackendShopSettingsDto>('/api/v1/shop/settings', {
      ...(patch.appLocale ? { appLocale: patch.appLocale } : {}),
      ...(patch.receiptLocale ? { receiptLocale: patch.receiptLocale } : {}),
    });
  },

  async loadPersistedLocales(): Promise<{
    readonly appLocale: AppLocale;
    readonly receiptLocale: AppLocale;
  }> {
    try {
      const db = await getDatabase();
      const row = await db.getFirstAsync<{
        app_locale: string | null;
        receipt_locale: string | null;
      }>(
        `SELECT app_locale, receipt_locale FROM shop_settings
         WHERE deleted_at IS NULL
         ORDER BY created_at ASC
         LIMIT 1`
      );
      return {
        appLocale: row?.app_locale === 'en' ? 'en' : 'bn',
        receiptLocale: row?.receipt_locale === 'en' ? 'en' : 'bn',
      };
    } catch {
      return { appLocale: 'bn', receiptLocale: 'bn' };
    }
  },

  async changeAccountCredentials(input: ChangeCredentialsInput): Promise<void> {
    await httpClient.post('/api/v1/auth/change-credentials', {
      currentPassword: input.currentPassword.trim(),
      newPassword: input.newPassword.trim(),
      newPin: normalizeDigitsToEnglish(input.newPin).trim(),
    });
  },

  async getAuditLogs(page = 1, limit = 30): Promise<readonly AuditLogItem[]> {
    const res = await httpClient.requestEnvelope<AuditLogItem[]>(
      '/api/v1/shop/audit-logs',
      {
        query: { page, limit },
      }
    );
    return res.data;
  },

  async buildBackupSummaryJson(shopId: string): Promise<string> {
    const overview = await this.getSettingsOverview(shopId);
    return JSON.stringify(
      {
        app: APP_CONFIG.appNameBn,
        version: '1.0.0',
        exportedAt: nowIso(),
        mode: 'cloud_postgresql',
        shop: {
          id: overview.shop.id,
          name: overview.shop.name,
          businessType: overview.shop.businessType,
          phone: overview.shop.phone,
          address: overview.shop.address,
        },
        settings: overview.config,
        counts: overview.stats,
      },
      null,
      2
    );
  },

  async resetDemoDatabase(): Promise<void> {
    throw new Error(
      biText(
        'ক্লাউড ডাটাবেজে সরাসরি ডেমো রিসেট সাপোর্টেড নয়',
        'Demo database reset is not available in live server mode'
      )
    );
  },
};
