import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import type { UserRole } from '@/lib/constants/app';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { nowIso } from '@/lib/utils/ids';

import { normalizeBangladeshPhone } from '../schemas/auth.schema';
import type {
  AuthSessionResult,
  AuthUser,
  DemoAccountSummary,
  PasswordLoginInput,
  PinLoginInput,
  ResetPasswordInput,
  ShopSummary,
} from '../types/auth.types';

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

interface UserRow {
  id: string;
  shop_id: string;
  full_name: string;
  phone: string;
  role: string;
  password_hash: string;
  pin_hash: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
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

function mapUserRow(row: UserRow): AuthUser {
  return {
    id: row.id,
    shopId: row.shop_id,
    fullName: row.full_name,
    phone: row.phone,
    role: row.role as UserRole,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

let seedInitPromise: Promise<void> | null = null;

async function ensureAuthSeeded(): Promise<void> {
  if (!seedInitPromise) {
    seedInitPromise = (async () => {
      const db = await getDatabase();
      const existing = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM users'
      );
      if ((existing?.count ?? 0) > 0) {
        return;
      }

      await db.withTransactionAsync(async () => {
        for (const shop of SEED_SHOPS) {
          await db.runAsync(
            `INSERT OR IGNORE INTO shops
              (id, name, business_type, phone, address, currency_code, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, 'BDT', ?, ?, NULL)`,
            [
              shop.id,
              shop.name,
              shop.businessType,
              shop.phone,
              shop.address,
              shop.createdAt,
              shop.updatedAt,
            ]
          );
        }

        for (const user of SEED_USERS) {
          await db.runAsync(
            `INSERT OR IGNORE INTO users
              (id, shop_id, full_name, phone, role, password_hash, pin_hash, is_active, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, NULL)`,
            [
              user.id,
              user.shopId,
              user.fullName,
              user.phone,
              user.role,
              user.demoPassword,
              user.demoPin,
              user.createdAt,
              user.updatedAt,
            ]
          );
        }
      });
    })().catch((err) => {
      seedInitPromise = null;
      throw err;
    });
  }
  return seedInitPromise;
}

export interface AuthRepository {
  getDemoAccounts(): Promise<readonly DemoAccountSummary[]>;
  getSessionDetails(userId: string, shopId: string): Promise<AuthSessionResult | null>;
  loginWithPassword(input: PasswordLoginInput): Promise<AuthSessionResult>;
  loginWithPin(input: PinLoginInput): Promise<AuthSessionResult>;
  resetDemoPassword(input: ResetPasswordInput): Promise<void>;
}

export const authRepository: AuthRepository = {
  async getDemoAccounts() {
    await ensureAuthSeeded();
    const db = await getDatabase();
    const users = await db.getAllAsync<UserRow>(
      'SELECT * FROM users WHERE deleted_at IS NULL AND is_active = 1 ORDER BY created_at ASC'
    );
    const shops = await db.getAllAsync<ShopRow>(
      'SELECT * FROM shops WHERE deleted_at IS NULL'
    );

    const shopMap = new Map(shops.map((s) => [s.id, mapShopRow(s)]));
    const seedLookup = new Map(SEED_USERS.map((u) => [u.id, u]));

    const accounts: DemoAccountSummary[] = [];
    for (const row of users) {
      const shop = shopMap.get(row.shop_id);
      if (!shop) continue;
      const seedMeta = seedLookup.get(row.id);
      accounts.push({
        user: mapUserRow(row),
        shop,
        demoPassword: row.password_hash || seedMeta?.demoPassword || '',
        demoPin: row.pin_hash || seedMeta?.demoPin || '',
      });
    }
    return accounts;
  },

  async getSessionDetails(userId, shopId) {
    await ensureAuthSeeded();
    const db = await getDatabase();
    const userRow = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE id = ? AND deleted_at IS NULL AND is_active = 1',
      [userId]
    );
    const shopRow = await db.getFirstAsync<ShopRow>(
      'SELECT * FROM shops WHERE id = ? AND deleted_at IS NULL',
      [shopId]
    );
    if (!userRow || !shopRow) {
      return null;
    }
    return {
      user: mapUserRow(userRow),
      shop: mapShopRow(shopRow),
    };
  },

  async loginWithPassword(input) {
    await ensureAuthSeeded();
    const db = await getDatabase();
    const phone = normalizeBangladeshPhone(input.phone);
    const userRow = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE phone = ? AND deleted_at IS NULL',
      [phone]
    );

    if (!userRow) {
      throw new Error(
        biText(
          'এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি',
          'No account found with this mobile number'
        )
      );
    }
    if (userRow.is_active !== 1) {
      throw new Error(
        biText(
          'এই অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয় আছে',
          'This account is currently inactive'
        )
      );
    }
    if (userRow.password_hash !== input.password.trim()) {
      throw new Error(biText('পাসওয়ার্ড সঠিক নয়', 'Incorrect password'));
    }

    const shopRow = await db.getFirstAsync<ShopRow>(
      'SELECT * FROM shops WHERE id = ? AND deleted_at IS NULL',
      [userRow.shop_id]
    );
    if (!shopRow) {
      throw new Error(biText('দোকানের তথ্য পাওয়া যায়নি', 'Shop record not found'));
    }

    return {
      user: mapUserRow(userRow),
      shop: mapShopRow(shopRow),
    };
  },

  async loginWithPin(input) {
    await ensureAuthSeeded();
    const db = await getDatabase();
    const phone = normalizeBangladeshPhone(input.phone);
    const pin = normalizeDigitsToEnglish(input.pin).trim();
    const userRow = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE phone = ? AND deleted_at IS NULL',
      [phone]
    );

    if (!userRow) {
      throw new Error(
        biText(
          'এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি',
          'No account found with this mobile number'
        )
      );
    }
    if (userRow.is_active !== 1) {
      throw new Error(
        biText(
          'এই অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয় আছে',
          'This account is currently inactive'
        )
      );
    }
    if (userRow.pin_hash !== pin) {
      throw new Error(biText('৪ সংখ্যার পিন সঠিক নয়', 'Incorrect 4-digit PIN'));
    }

    const shopRow = await db.getFirstAsync<ShopRow>(
      'SELECT * FROM shops WHERE id = ? AND deleted_at IS NULL',
      [userRow.shop_id]
    );
    if (!shopRow) {
      throw new Error(biText('দোকানের তথ্য পাওয়া যায়নি', 'Shop record not found'));
    }

    return {
      user: mapUserRow(userRow),
      shop: mapShopRow(shopRow),
    };
  },

  async resetDemoPassword(input) {
    await ensureAuthSeeded();
    const db = await getDatabase();
    const phone = normalizeBangladeshPhone(input.phone);
    const otp = normalizeDigitsToEnglish(input.otp).trim();

    if (otp !== '1234') {
      throw new Error(
        biText(
          'ডেমো যাচাই কোড সঠিক নয় (সঠিক কোড: ১২৩৪)',
          'Invalid demo verification code (valid code: 1234)'
        )
      );
    }

    const userRow = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE phone = ? AND deleted_at IS NULL',
      [phone]
    );
    if (!userRow) {
      throw new Error(
        biText(
          'এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি',
          'No account found with this mobile number'
        )
      );
    }

    await db.runAsync(
      'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
      [input.newPassword.trim(), nowIso(), userRow.id]
    );
  },
};
