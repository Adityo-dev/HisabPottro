import { addDays } from 'date-fns';

import { customerRepository } from '@/features/customers/repository/customerRepository';
import { inventoryRepository } from '@/features/inventory/repository/inventoryRepository';
import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from '@/lib/constants/app';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import type { NotificationPreferences } from '@/lib/stores/notification.store';
import { formatPaisa } from '@/lib/utils/currency';
import {
  formatDateTimeBn,
  formatIsoDateKey,
  formatShortDateBn,
} from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
import { nowIso } from '@/lib/utils/ids';
import { formatQuantity } from '@/lib/utils/number';

import type { AppNotificationItem } from '../types/notification.types';

interface PaymentRow {
  id: string;
  direction: 'in' | 'out';
  method: string;
  amount_paisa: number;
  reference_type: string;
  note: string | null;
  paid_at: string;
}

export const notificationRepository = {
  async getNotifications(
    shopId: string,
    prefs: NotificationPreferences
  ): Promise<readonly AppNotificationItem[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const items: AppNotificationItem[] = [];
    const fallbackTs = nowIso();
    const expiringCutoff = formatIsoDateKey(addDays(new Date(), 30));

    if (prefs.lowStockEnabled || prefs.expiryEnabled) {
      const overview = await inventoryRepository.getInventoryOverview(shopId);

      if (prefs.lowStockEnabled) {
        for (const prod of overview.items) {
          if (prod.currentStock <= 0) {
            items.push({
              id: `notif-stock-out-${prod.id}`,
              category: 'low_stock',
              badgeLabel: 'স্টক শেষ',
              title: `${prod.name} — স্টক শেষ`,
              description: `ন্যূনতম প্রয়োজন ${formatQuantity(prod.minStock, prod.baseUnit)}। দ্রুত ক্রয় করুন।`,
              severity: 'negative',
              amountPaisa: null,
              routeKind: 'inventory',
              entityId: prod.id,
              timestamp: fallbackTs,
            });
          } else if (prod.currentStock <= prod.minStock) {
            items.push({
              id: `notif-stock-low-${prod.id}`,
              category: 'low_stock',
              badgeLabel: 'কম স্টক',
              title: `${prod.name} — কম স্টক`,
              description: `বর্তমান মজুদ ${formatQuantity(prod.currentStock, prod.baseUnit)} (ন্যূনতম ${formatQuantity(prod.minStock, prod.baseUnit)})`,
              severity: 'warning',
              amountPaisa: null,
              routeKind: 'inventory',
              entityId: prod.id,
              timestamp: fallbackTs,
            });
          }
        }
      }

      if (prefs.expiryEnabled) {
        for (const prod of overview.items) {
          if (
            prod.trackExpiry &&
            prod.nearestExpiryDate &&
            prod.nearestExpiryDate <= expiringCutoff
          ) {
            items.push({
              id: `notif-expiry-${prod.id}`,
              category: 'expiry',
              badgeLabel: 'মেয়াদ সতর্কতা',
              title: `${prod.name} — মেয়াদ আসন্ন`,
              description: `ব্যাচ ${prod.nearestBatchNumber ?? 'নির্ধারিত'} এর মেয়াদ ${formatShortDateBn(prod.nearestExpiryDate)} তারিখে শেষ হবে।`,
              severity: 'warning',
              amountPaisa: null,
              routeKind: 'inventory',
              entityId: prod.id,
              timestamp: prod.nearestExpiryDate,
            });
          }
        }
      }
    }

    if (prefs.dueReminderEnabled) {
      const dueCustomers = await customerRepository.getCustomers(shopId, {
        dueOnly: true,
      });
      for (const customer of dueCustomers.slice(0, 12)) {
        items.push({
          id: `notif-due-${customer.id}`,
          category: 'due_reminder',
          badgeLabel: 'বাকি তাগাদা',
          title: `${customer.name} — বকেয়া পাওনা`,
          description: `মোবাইল: ${toBengaliDigits(customer.phone)} · মোট বকেয়া ${formatPaisa(customer.currentDuePaisa)}`,
          severity: 'negative',
          amountPaisa: customer.currentDuePaisa,
          routeKind: 'customer',
          entityId: customer.id,
          timestamp: customer.createdAt,
        });
      }
    }

    if (prefs.paymentAlertEnabled) {
      const paymentRows = await db.getAllAsync<PaymentRow>(
        `SELECT id, direction, method, amount_paisa, reference_type, note, paid_at
         FROM payments
         WHERE shop_id = ? AND deleted_at IS NULL
         ORDER BY paid_at DESC
         LIMIT 12`,
        [shopId]
      );
      for (const row of paymentRows) {
        const methodLabel =
          PAYMENT_METHOD_LABELS[row.method as PaymentMethodCode] ?? row.method;
        const isIncoming = row.direction === 'in';
        items.push({
          id: `notif-pay-${row.id}`,
          category: 'activity',
          badgeLabel: isIncoming ? 'পেমেন্ট জমা' : 'পেমেন্ট প্রদান',
          title: `${methodLabel} মাধ্যমে ${formatPaisa(row.amount_paisa)}`,
          description: `${row.note?.trim() || (isIncoming ? 'নগদ/বাকি আদায়' : 'সাপ্লায়ার/খরচ পরিশোধ')} · ${formatDateTimeBn(row.paid_at)}`,
          severity: isIncoming ? 'positive' : 'neutral',
          amountPaisa: row.amount_paisa,
          routeKind: 'payments',
          entityId: row.id,
          timestamp: row.paid_at,
        });
      }
    }

    return items;
  },
};
