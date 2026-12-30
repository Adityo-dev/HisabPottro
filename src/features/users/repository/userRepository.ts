import { normalizeBangladeshPhone } from '@/features/auth/schemas/auth.schema';
import type { ShopSummary } from '@/features/auth/types/auth.types';
import type { UserRole } from '@/lib/constants/app';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  CreateMemberInput,
  MemberDetailData,
  TeamMemberItem,
  TeamOverviewData,
  UpdateMemberInput,
  UserActivityItem,
} from '../types/user.types';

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

interface MemberRow {
  id: string;
  shop_id: string;
  shop_name: string;
  full_name: string;
  phone: string;
  role: string;
  password_hash: string;
  pin_hash: string;
  is_active: number;
  created_at: string;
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

function mapMemberRow(row: MemberRow): TeamMemberItem {
  return {
    id: row.id,
    shopId: row.shop_id,
    shopName: row.shop_name,
    fullName: row.full_name,
    phone: row.phone,
    role: row.role as UserRole,
    isActive: row.is_active === 1,
    demoPassword: row.password_hash,
    demoPin: row.pin_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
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
  async getTeamOverview(shopId) {
    const db = await getDatabase();
    const shopRows = await db.getAllAsync<ShopRow>(
      'SELECT * FROM shops WHERE deleted_at IS NULL ORDER BY created_at ASC'
    );
    const memberRows = await db.getAllAsync<MemberRow>(
      `SELECT u.id, u.shop_id, s.name AS shop_name, u.full_name, u.phone, u.role,
              u.password_hash, u.pin_hash, u.is_active, u.created_at, u.updated_at
       FROM users u
       INNER JOIN shops s ON s.id = u.shop_id
       WHERE u.shop_id = ? AND u.deleted_at IS NULL
       ORDER BY u.created_at ASC`,
      [shopId]
    );

    const members = memberRows.map(mapMemberRow).sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      const roleDiff = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
      if (roleDiff !== 0) return roleDiff;
      return a.fullName.localeCompare(b.fullName, 'bn');
    });

    return {
      members,
      shops: shopRows.map(mapShopRow),
    };
  },

  async getMemberDetail(memberId) {
    const db = await getDatabase();
    const row = await db.getFirstAsync<MemberRow>(
      `SELECT u.id, u.shop_id, s.name AS shop_name, u.full_name, u.phone, u.role,
              u.password_hash, u.pin_hash, u.is_active, u.created_at, u.updated_at
       FROM users u
       INNER JOIN shops s ON s.id = u.shop_id
       WHERE u.id = ? AND u.deleted_at IS NULL`,
      [memberId]
    );
    if (!row) return null;

    const salesCountRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM sales WHERE sold_by = ? AND deleted_at IS NULL',
      [memberId]
    );
    const purchaseCountRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM purchases WHERE purchased_by = ? AND deleted_at IS NULL',
      [memberId]
    );
    const expenseCountRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM expenses WHERE recorded_by = ? AND deleted_at IS NULL',
      [memberId]
    );

    const saleRows = await db.getAllAsync<{
      id: string;
      invoice_no: string;
      grand_total_paisa: number;
      sold_at: string;
    }>(
      `SELECT id, invoice_no, grand_total_paisa, sold_at
       FROM sales
       WHERE sold_by = ? AND deleted_at IS NULL
       ORDER BY sold_at DESC
       LIMIT 10`,
      [memberId]
    );

    const purchaseRows = await db.getAllAsync<{
      id: string;
      invoice_no: string;
      grand_total_paisa: number;
      purchased_at: string;
    }>(
      `SELECT id, invoice_no, grand_total_paisa, purchased_at
       FROM purchases
       WHERE purchased_by = ? AND deleted_at IS NULL
       ORDER BY purchased_at DESC
       LIMIT 8`,
      [memberId]
    );

    const expenseRows = await db.getAllAsync<{
      id: string;
      title: string;
      amount_paisa: number;
      spent_at: string;
    }>(
      `SELECT id, title, amount_paisa, spent_at
       FROM expenses
       WHERE recorded_by = ? AND deleted_at IS NULL
       ORDER BY spent_at DESC
       LIMIT 8`,
      [memberId]
    );

    const stockRows = await db.getAllAsync<{
      id: string;
      movement_type: string;
      quantity_delta: number;
      product_name: string;
      created_at: string;
    }>(
      `SELECT m.id, m.movement_type, m.quantity_delta, p.name AS product_name, m.created_at
       FROM stock_movements m
       INNER JOIN products p ON p.id = m.product_id
       WHERE m.created_by = ? AND m.deleted_at IS NULL
       ORDER BY m.created_at DESC
       LIMIT 8`,
      [memberId]
    );

    const activities: UserActivityItem[] = [
      ...saleRows.map((s) => ({
        id: `sale-${s.id}`,
        kind: 'sale' as const,
        title: `বিক্রি চালান ${s.invoice_no}`,
        subtitle: 'বিক্রয় রেকর্ড',
        amountPaisa: s.grand_total_paisa,
        occurredAt: s.sold_at,
      })),
      ...purchaseRows.map((p) => ({
        id: `purchase-${p.id}`,
        kind: 'purchase' as const,
        title: `ক্রয় চালান ${p.invoice_no}`,
        subtitle: 'ক্রয় এন্ট্রি',
        amountPaisa: p.grand_total_paisa,
        occurredAt: p.purchased_at,
      })),
      ...expenseRows.map((e) => ({
        id: `expense-${e.id}`,
        kind: 'expense' as const,
        title: e.title,
        subtitle: 'দোকানের খরচ',
        amountPaisa: e.amount_paisa,
        occurredAt: e.spent_at,
      })),
      ...stockRows.map((m) => ({
        id: `stock-${m.id}`,
        kind: 'stock' as const,
        title: m.product_name,
        subtitle: `স্টক কার্যক্রম (${m.quantity_delta >= 0 ? 'জমা' : 'বের'})`,
        amountPaisa: null,
        occurredAt: m.created_at,
      })),
    ]
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
      .slice(0, 20);

    return {
      member: mapMemberRow(row),
      totalSalesCount: salesCountRow?.count ?? 0,
      totalPurchasesCount: purchaseCountRow?.count ?? 0,
      totalExpensesCount: expenseCountRow?.count ?? 0,
      activities,
    };
  },

  async createMember(input) {
    const db = await getDatabase();
    const phone = normalizeBangladeshPhone(input.phone);
    const pin = normalizeDigitsToEnglish(input.pin).trim();
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM users WHERE phone = ? AND deleted_at IS NULL',
      [phone]
    );
    if (existing) {
      throw new Error(
        biText(
          'এই মোবাইল নম্বরে ইতিমধ্যে একজন সদস্য নিবন্ধিত আছেন',
          'A member is already registered with this mobile number'
        )
      );
    }

    const id = createUuid();
    const now = nowIso();
    await db.runAsync(
      `INSERT INTO users
        (id, shop_id, full_name, phone, role, password_hash, pin_hash, is_active, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, NULL)`,
      [
        id,
        input.shopId,
        input.fullName.trim(),
        phone,
        input.role,
        input.password.trim(),
        pin,
        now,
        now,
      ]
    );

    const created = await db.getFirstAsync<MemberRow>(
      `SELECT u.id, u.shop_id, s.name AS shop_name, u.full_name, u.phone, u.role,
              u.password_hash, u.pin_hash, u.is_active, u.created_at, u.updated_at
       FROM users u
       INNER JOIN shops s ON s.id = u.shop_id
       WHERE u.id = ?`,
      [id]
    );
    if (!created) {
      throw new Error(
        biText('নতুন সদস্য সংরক্ষণ করা যায়নি', 'Could not save new member')
      );
    }
    return mapMemberRow(created);
  },

  async updateMember(input, actingUserId) {
    const db = await getDatabase();
    const phone = normalizeBangladeshPhone(input.phone);
    const pin = normalizeDigitsToEnglish(input.pin).trim();

    if (actingUserId && input.id === actingUserId && !input.isActive) {
      throw new Error(
        biText(
          'নিজের চলমান অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না',
          'Cannot deactivate your own active account'
        )
      );
    }

    const duplicate = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM users WHERE phone = ? AND id != ? AND deleted_at IS NULL',
      [phone, input.id]
    );
    if (duplicate) {
      throw new Error(
        biText(
          'এই মোবাইল নম্বরটি অন্য সদস্যের অ্যাকাউন্টে ব্যবহৃত হচ্ছে',
          'This mobile number is used by another member'
        )
      );
    }

    const now = nowIso();
    await db.runAsync(
      `UPDATE users
       SET full_name = ?, phone = ?, role = ?, password_hash = ?, pin_hash = ?, is_active = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [
        input.fullName.trim(),
        phone,
        input.role,
        input.password.trim(),
        pin,
        input.isActive ? 1 : 0,
        now,
        input.id,
      ]
    );

    const updated = await db.getFirstAsync<MemberRow>(
      `SELECT u.id, u.shop_id, s.name AS shop_name, u.full_name, u.phone, u.role,
              u.password_hash, u.pin_hash, u.is_active, u.created_at, u.updated_at
       FROM users u
       INNER JOIN shops s ON s.id = u.shop_id
       WHERE u.id = ?`,
      [input.id]
    );
    if (!updated) {
      throw new Error(
        biText(
          'সদস্যের তথ্য আপডেট করা যায়নি',
          'Could not update member record'
        )
      );
    }
    return mapMemberRow(updated);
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
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      'UPDATE users SET deleted_at = ?, is_active = 0, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [now, now, memberId]
    );
  },
};
