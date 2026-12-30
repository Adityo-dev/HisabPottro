import { addDays } from 'date-fns';

import { customerRepository } from '@/features/customers/repository/customerRepository';
import { inventoryRepository } from '@/features/inventory/repository/inventoryRepository';
import {
  getPaymentMethodLabel,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { NotificationPreferences } from '@/lib/stores/notification.store';
import { formatPaisa } from '@/lib/utils/currency';
import {
  formatDateTimeBn,
  formatIsoDateKey,
  formatShortDateBn,
} from '@/lib/utils/date';
import { toLocaleDigits } from '@/lib/utils/digits';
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
              badgeLabel: biText('স্টক শেষ', 'Out of Stock'),
              title: `${prod.name} — ${biText('স্টক শেষ', 'Out of Stock')}`,
              description: biText(
                `ন্যূনতম প্রয়োজন ${formatQuantity(prod.minStock, prod.baseUnit)}। দ্রুত ক্রয় করুন।`,
                `Minimum required ${formatQuantity(prod.minStock, prod.baseUnit)}. Restock soon.`
              ),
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
              badgeLabel: biText('কম স্টক', 'Low Stock'),
              title: `${prod.name} — ${biText('কম স্টক', 'Low Stock')}`,
              description: biText(
                `বর্তমান মজুদ ${formatQuantity(prod.currentStock, prod.baseUnit)} (ন্যূনতম ${formatQuantity(prod.minStock, prod.baseUnit)})`,
                `Current stock ${formatQuantity(prod.currentStock, prod.baseUnit)} (min ${formatQuantity(prod.minStock, prod.baseUnit)})`
              ),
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
              badgeLabel: biText('মেয়াদ সতর্কতা', 'Expiry Alert'),
              title: `${prod.name} — ${biText('মেয়াদ আসন্ন', 'Expiring Soon')}`,
              description: biText(
                `ব্যাচ ${prod.nearestBatchNumber ?? 'নির্ধারিত'} এর মেয়াদ ${formatShortDateBn(prod.nearestExpiryDate)} তারিখে শেষ হবে।`,
                `Batch ${prod.nearestBatchNumber ?? 'Assigned'} expires on ${formatShortDateBn(prod.nearestExpiryDate)}.`
              ),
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
          badgeLabel: biText('বাকি তাগাদা', 'Due Reminder'),
          title: `${customer.name} — ${biText('বকেয়া পাওনা', 'Outstanding Due')}`,
          description: biText(
            `মোবাইল: ${toLocaleDigits(customer.phone)} · মোট বকেয়া ${formatPaisa(customer.currentDuePaisa)}`,
            `Mobile: ${toLocaleDigits(customer.phone)} · Total due ${formatPaisa(customer.currentDuePaisa)}`
          ),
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
        const methodLabel = getPaymentMethodLabel(
          row.method as PaymentMethodCode
        );
        const isIncoming = row.direction === 'in';
        items.push({
          id: `notif-pay-${row.id}`,
          category: 'activity',
          badgeLabel: isIncoming
            ? biText('পেমেন্ট জমা', 'Payment Received')
            : biText('পেমেন্ট প্রদান', 'Payment Out'),
          title: biText(
            `${methodLabel} মাধ্যমে ${formatPaisa(row.amount_paisa)}`,
            `${formatPaisa(row.amount_paisa)} via ${methodLabel}`
          ),
          description: `${
            row.note?.trim() ||
            (isIncoming
              ? biText('নগদ/বাকি আদায়', 'Cash / Due Collection')
              : biText('সাপ্লায়ার/খরচ পরিশোধ', 'Supplier / Expense Payment'))
          } · ${formatDateTimeBn(row.paid_at)}`,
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
