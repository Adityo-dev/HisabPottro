import { normalizeBangladeshPhone } from '@/features/auth/schemas/auth.schema';
import type { ShopSummary } from '@/features/auth/types/auth.types';
import { APP_CONFIG } from '@/lib/constants/app';
import { ensureShopDataSeeded, resetShopDemoData } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { AppLocale } from '@/lib/stores/session.store';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  ChangeCredentialsInput,
  CreateShopInput,
  SettingsOverviewData,
  ShopSettingsConfig,
  UpdateShopConfigInput,
  UpdateShopProfileInput,
} from '../types/settings.types';

interface ShopRow {
  id: string;
  name: string;
  business_type: string;
  phone: string;
  address: string;
  currency_code: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ShopSettingsRow {
  id: string;
  shop_id: string;
  allow_negative_stock: number;
  default_tax_percent: number;
  round_to_taka: number;
  receipt_width_mm: number;
  voice_assistant_enabled: number;
  app_locale?: string;
  receipt_locale?: string;
  updated_at: string;
}

function mapShopRow(row: ShopRow): ShopSummary {
  return {
    id: row.id,
    name: row.name,
    businessType: row.business_type,
    phone: row.phone,
    address: row.address,
    currencyCode: row.currency_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapSettingsRow(
  row: ShopSettingsRow | null,
  shopId: string
): ShopSettingsConfig {
  if (!row) {
    return {
      id: createUuid(),
      shopId,
      allowNegativeStock: false,
      defaultTaxPercent: 0,
      roundToTaka: true,
      receiptWidthMm: 58,
      voiceAssistantEnabled: true,
      appLocale: 'bn',
      receiptLocale: 'bn',
      updatedAt: nowIso(),
    };
  }
  return {
    id: row.id,
    shopId: row.shop_id,
    allowNegativeStock: row.allow_negative_stock === 1,
    defaultTaxPercent: Number(row.default_tax_percent ?? 0),
    roundToTaka: row.round_to_taka === 1,
    receiptWidthMm: row.receipt_width_mm === 80 ? 80 : 58,
    voiceAssistantEnabled: row.voice_assistant_enabled !== 0,
    appLocale: row.app_locale === 'en' ? 'en' : 'bn',
    receiptLocale: row.receipt_locale === 'en' ? 'en' : 'bn',
    updatedAt: row.updated_at,
  };
}

const DEFAULT_EXPENSE_CATEGORY_NAMES = [
  'দোকান ভাড়া',
  'বিদ্যুৎ ও ইউটিলিটি',
  'যাতায়াত ও কুলি',
  'চা-নাস্তা ও আপ্যায়ন',
] as const;

export const settingsRepository = {
  async getSettingsOverview(shopId: string): Promise<SettingsOverviewData> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const shopRows = await db.getAllAsync<ShopRow>(
      'SELECT * FROM shops WHERE deleted_at IS NULL ORDER BY created_at ASC'
    );
    const activeShopRow =
      shopRows.find((s) => s.id === shopId) ?? shopRows[0] ?? null;

    if (!activeShopRow) {
      throw new Error(
        biText('সক্রিয় দোকানের তথ্য পাওয়া যায়নি', 'Active shop details not found')
      );
    }

    const configRow = await db.getFirstAsync<ShopSettingsRow>(
      'SELECT * FROM shop_settings WHERE shop_id = ? AND deleted_at IS NULL',
      [activeShopRow.id]
    );

    const [productsCountRow, salesCountRow, customersCountRow, purchasesCountRow, expensesCountRow] =
      await Promise.all([
        db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) as count FROM products WHERE shop_id = ? AND deleted_at IS NULL',
          [activeShopRow.id]
        ),
        db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) as count FROM sales WHERE shop_id = ? AND deleted_at IS NULL',
          [activeShopRow.id]
        ),
        db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) as count FROM customers WHERE shop_id = ? AND deleted_at IS NULL',
          [activeShopRow.id]
        ),
        db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) as count FROM purchases WHERE shop_id = ? AND deleted_at IS NULL',
          [activeShopRow.id]
        ),
        db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) as count FROM expenses WHERE shop_id = ? AND deleted_at IS NULL',
          [activeShopRow.id]
        ),
      ]);

    return {
      shop: mapShopRow(activeShopRow),
      allShops: shopRows.map(mapShopRow),
      config: mapSettingsRow(configRow, activeShopRow.id),
      stats: {
        productsCount: productsCountRow?.count ?? 0,
        salesCount: salesCountRow?.count ?? 0,
        customersCount: customersCountRow?.count ?? 0,
        purchasesCount: purchasesCountRow?.count ?? 0,
        expensesCount: expensesCountRow?.count ?? 0,
      },
    };
  },

  async updateShopProfile(input: UpdateShopProfileInput): Promise<void> {
    const db = await getDatabase();
    const ts = nowIso();
    const phone = normalizeBangladeshPhone(input.phone);

    await db.runAsync(
      `UPDATE shops
       SET name = ?, business_type = ?, phone = ?, address = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [
        input.name.trim(),
        input.businessType.trim(),
        phone,
        input.address.trim(),
        ts,
        input.shopId,
      ]
    );
  },

  async createNewShop(input: CreateShopInput): Promise<ShopSummary> {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    const phone = normalizeBangladeshPhone(input.phone);

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO shops
          (id, name, business_type, phone, address, currency_code, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, 'BDT', ?, ?, NULL)`,
        [
          id,
          input.name.trim(),
          input.businessType.trim(),
          phone,
          input.address.trim(),
          ts,
          ts,
        ]
      );

      await db.runAsync(
        `INSERT INTO shop_settings
          (id, shop_id, allow_negative_stock, default_tax_percent, round_to_taka, receipt_width_mm, voice_assistant_enabled, created_at, updated_at, deleted_at)
         VALUES (?, ?, 0, 0, 1, 58, 1, ?, ?, NULL)`,
        [createUuid(), id, ts, ts]
      );

      for (const name of DEFAULT_EXPENSE_CATEGORY_NAMES) {
        await db.runAsync(
          `INSERT INTO expense_categories
            (id, shop_id, name, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, NULL)`,
          [createUuid(), id, name, ts, ts]
        );
      }
    });

    const row = await db.getFirstAsync<ShopRow>(
      'SELECT * FROM shops WHERE id = ?',
      [id]
    );
    if (!row) {
      throw new Error(
        biText('নতুন দোকান তৈরি করা যায়নি', 'Could not create new shop')
      );
    }
    return mapShopRow(row);
  },

  async updateShopConfig(input: UpdateShopConfigInput): Promise<void> {
    const db = await getDatabase();
    const ts = nowIso();

    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM shop_settings WHERE shop_id = ? AND deleted_at IS NULL',
      [input.shopId]
    );

    if (existing) {
      await db.runAsync(
        `UPDATE shop_settings
         SET allow_negative_stock = ?, default_tax_percent = ?, round_to_taka = ?,
             receipt_width_mm = ?, voice_assistant_enabled = ?,
             app_locale = COALESCE(?, app_locale),
             receipt_locale = COALESCE(?, receipt_locale),
             updated_at = ?
         WHERE id = ?`,
        [
          input.allowNegativeStock ? 1 : 0,
          input.defaultTaxPercent,
          input.roundToTaka ? 1 : 0,
          input.receiptWidthMm,
          input.voiceAssistantEnabled ? 1 : 0,
          input.appLocale ?? null,
          input.receiptLocale ?? null,
          ts,
          existing.id,
        ]
      );
    } else {
      await db.runAsync(
        `INSERT INTO shop_settings
          (id, shop_id, allow_negative_stock, default_tax_percent, round_to_taka, receipt_width_mm, voice_assistant_enabled, app_locale, receipt_locale, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          input.shopId,
          input.allowNegativeStock ? 1 : 0,
          input.defaultTaxPercent,
          input.roundToTaka ? 1 : 0,
          input.receiptWidthMm,
          input.voiceAssistantEnabled ? 1 : 0,
          input.appLocale ?? 'bn',
          input.receiptLocale ?? 'bn',
          ts,
          ts,
        ]
      );
    }
  },

  async updateShopLocale(
    shopId: string,
    patch: { readonly appLocale?: AppLocale; readonly receiptLocale?: AppLocale }
  ): Promise<void> {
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
  },

  async loadPersistedLocales(): Promise<{
    readonly appLocale: AppLocale;
    readonly receiptLocale: AppLocale;
  }> {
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
  },

  async changeAccountCredentials(input: ChangeCredentialsInput): Promise<void> {
    const db = await getDatabase();
    const userRow = await db.getFirstAsync<{
      id: string;
      password_hash: string;
    }>(
      'SELECT id, password_hash FROM users WHERE id = ? AND deleted_at IS NULL',
      [input.userId]
    );
    if (!userRow) {
      throw new Error(
        biText('ব্যবহারকারীর তথ্য পাওয়া যায়নি', 'User record not found')
      );
    }
    if (userRow.password_hash !== input.currentPassword.trim()) {
      throw new Error(
        biText('বর্তমান পাসওয়ার্ড সঠিক নয়', 'Current password is incorrect')
      );
    }

    const cleanPin = normalizeDigitsToEnglish(input.newPin).trim();
    await db.runAsync(
      `UPDATE users SET password_hash = ?, pin_hash = ?, updated_at = ? WHERE id = ?`,
      [input.newPassword.trim(), cleanPin, nowIso(), input.userId]
    );
  },

  async buildBackupSummaryJson(shopId: string): Promise<string> {
    const overview = await this.getSettingsOverview(shopId);
    return JSON.stringify(
      {
        app: APP_CONFIG.appNameBn,
        version: '1.0.0',
        exportedAt: nowIso(),
        mode: 'frontend_demo_backup',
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
    await resetShopDemoData();
  },
};
