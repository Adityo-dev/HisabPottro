import { Decimal } from 'decimal.js';

import { isNegativeStockAllowed } from '@/features/inventory/repository/inventoryRepository';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DocumentStatus, PaymentStatus } from '@/lib/types/common.types';
import {
  calculateWeightedAverageCostPaisa,
  canFulfillStock,
  convertToBaseUnitQuantity,
} from '@/lib/utils/calculations/inventory.calculation';
import {
  calculatePaidAmountPaisa,
  derivePaymentStatus,
} from '@/lib/utils/calculations/payment.calculation';
import {
  calculateInvoiceTotals,
  calculateLineItemNetPaisa,
  calculateReturnLineRefundPaisa,
  roundToPaisa,
} from '@/lib/utils/calculations/sales.calculation';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  CreatePurchaseInput,
  PurchaseDetail,
  PurchaseLineDetail,
  PurchaseListItem,
  PurchasePaymentDetail,
  PurchaseProductOption,
  ReturnPurchaseInput,
} from '../types/purchase.types';

interface PurchaseProductSqlRow {
  id: string;
  name: string;
  sku: string;
  base_unit: string;
  pack_unit: string | null;
  pack_conversion_factor: number;
  purchase_price_paisa: number;
  track_expiry: number;
  current_stock: number | null;
}

interface PurchaseListSqlRow {
  id: string;
  invoice_no: string;
  supplier_id: string;
  supplier_name: string;
  company_name: string;
  grand_total_paisa: number;
  paid_paisa: number;
  payment_status: string;
  status: string;
  item_count: number | null;
  purchased_at: string;
}

interface PurchaseDetailSqlRow {
  id: string;
  invoice_no: string;
  supplier_id: string;
  supplier_name: string;
  company_name: string;
  supplier_phone: string;
  subtotal_paisa: number;
  discount_paisa: number;
  tax_paisa: number;
  grand_total_paisa: number;
  paid_paisa: number;
  payment_status: string;
  status: string;
  note: string | null;
  purchased_at: string;
}

interface PurchaseItemSqlRow {
  id: string;
  product_id: string;
  product_name: string;
  unit_name: string;
  base_quantity: number;
  display_quantity: number;
  conversion_factor: number;
  unit_cost_paisa: number;
  discount_paisa: number;
  net_total_paisa: number;
  batch_number: string | null;
  expiry_date: string | null;
  returned_base_qty: number | null;
  current_stock: number | null;
}

interface PurchasePaymentSqlRow {
  id: string;
  direction: string;
  method: string;
  amount_paisa: number;
  note: string | null;
  paid_at: string;
}

export const purchaseRepository = {
  async getPurchaseProducts(
    shopId: string,
    search?: string
  ): Promise<readonly PurchaseProductOption[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<PurchaseProductSqlRow>(
      `SELECT p.id, p.name, p.sku, p.base_unit, p.pack_unit, p.pack_conversion_factor,
              p.purchase_price_paisa, p.track_expiry,
              COALESCE((
                SELECT SUM(sm.quantity_delta)
                FROM stock_movements sm
                WHERE sm.product_id = p.id AND sm.deleted_at IS NULL
              ), 0) AS current_stock
       FROM products p
       WHERE p.shop_id = ? AND p.deleted_at IS NULL AND p.status = 'active'
       ORDER BY p.name ASC`,
      [shopId]
    );

    const query = normalizeDigitsToEnglish(search?.trim() ?? '').toLowerCase();
    return rows
      .map((r) => ({
        id: r.id,
        name: r.name,
        sku: r.sku,
        baseUnit: r.base_unit,
        packUnit: r.pack_unit,
        packConversionFactor: Number(r.pack_conversion_factor ?? 1),
        purchasePricePaisa: Math.round(r.purchase_price_paisa),
        trackExpiry: r.track_expiry === 1,
        currentStock: Number(r.current_stock ?? 0),
      }))
      .filter((item) => {
        if (!query) return true;
        return (
          item.name.toLowerCase().includes(query) ||
          item.sku.toLowerCase().includes(query)
        );
      });
  },

  async createPurchase(
    shopId: string,
    userId: string,
    input: CreatePurchaseInput
  ): Promise<string> {
    if (!input.supplierId) {
      throw new Error(
        biText('একজন সাপ্লায়ার নির্বাচন করুন', 'Select a supplier')
      );
    }
    if (input.items.length === 0) {
      throw new Error(
        biText(
          'ক্রয়ের জন্য কমপক্ষে একটি পণ্য যোগ করুন',
          'Add at least one product to purchase'
        )
      );
    }

    const db = await getDatabase();
    const totals = calculateInvoiceTotals({
      lines: input.items.map((item) => ({
        quantity: item.displayQuantity,
        unitPricePaisa: item.unitCostPaisa,
        lineDiscountPaisa: item.lineDiscountPaisa,
      })),
      orderDiscountMode: input.orderDiscountMode,
      orderDiscountValue: input.orderDiscountValue,
      taxRatePercent: input.taxRatePercent,
      roundToTaka: false,
    });

    const tenderedPaisa = calculatePaidAmountPaisa(input.payments);
    const appliedPaidPaisa = Math.min(totals.grandTotalPaisa, tenderedPaisa);
    const paymentStatus = derivePaymentStatus(
      totals.grandTotalPaisa,
      appliedPaidPaisa
    );

    const countRow = await db.getFirstAsync<{ total_purchases: number }>(
      `SELECT COUNT(*) AS total_purchases FROM purchases WHERE shop_id = ?`,
      [shopId]
    );
    const nextNum = (countRow?.total_purchases ?? 0) + 1;
    const invoiceNo = `PUR-${String(nextNum).padStart(4, '0')}`;

    const purchaseId = createUuid();
    const ts = nowIso();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO purchases
          (id, shop_id, invoice_no, supplier_id, subtotal_paisa, discount_paisa, tax_paisa,
           grand_total_paisa, paid_paisa, payment_status, status, note,
           purchased_by, purchased_at, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?, ?, ?, NULL)`,
        [
          purchaseId,
          shopId,
          invoiceNo,
          input.supplierId,
          totals.subtotalPaisa,
          totals.orderDiscountPaisa,
          totals.taxPaisa,
          totals.grandTotalPaisa,
          appliedPaidPaisa,
          paymentStatus,
          input.note?.trim() || null,
          userId,
          ts,
          ts,
          ts,
        ]
      );

      for (const item of input.items) {
        const baseQty = convertToBaseUnitQuantity(
          item.displayQuantity,
          item.conversionFactor
        );
        const netTotal = calculateLineItemNetPaisa({
          quantity: item.displayQuantity,
          unitPricePaisa: item.unitCostPaisa,
          lineDiscountPaisa: item.lineDiscountPaisa,
        });
        const baseUnitCostPaisa = roundToPaisa(
          new Decimal(item.unitCostPaisa).div(Math.max(1, item.conversionFactor))
        );

        const existingProduct = await db.getFirstAsync<{
          purchase_price_paisa: number;
          current_stock: number | null;
        }>(
          `SELECT p.purchase_price_paisa,
                  (
                    SELECT SUM(sm.quantity_delta) FROM stock_movements sm
                    WHERE sm.product_id = p.id AND sm.deleted_at IS NULL
                  ) AS current_stock
           FROM products p
           WHERE p.id = ?`,
          [item.productId]
        );

        if (existingProduct) {
          const nextWac = calculateWeightedAverageCostPaisa({
            existingQty: Number(existingProduct.current_stock ?? 0),
            existingAvgCostPaisa: Math.round(
              existingProduct.purchase_price_paisa
            ),
            incomingQty: baseQty,
            incomingUnitCostPaisa: baseUnitCostPaisa,
          });
          await db.runAsync(
            `UPDATE products SET purchase_price_paisa = ?, updated_at = ? WHERE id = ?`,
            [nextWac, ts, item.productId]
          );
        }

        await db.runAsync(
          `INSERT INTO purchase_items
            (id, purchase_id, product_id, variant_id, product_name, unit_name, base_quantity,
             display_quantity, conversion_factor, unit_cost_paisa, discount_paisa,
             net_total_paisa, batch_number, expiry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            purchaseId,
            item.productId,
            item.productName,
            item.unitName,
            baseQty,
            item.displayQuantity,
            item.conversionFactor,
            item.unitCostPaisa,
            item.lineDiscountPaisa,
            netTotal,
            item.batchNumber?.trim() || null,
            item.expiryDate?.trim() || null,
            ts,
            ts,
          ]
        );

        await db.runAsync(
          `INSERT INTO stock_movements
            (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
             batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 'PURCHASE', ?, ?, ?, ?, 'purchase', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            item.productId,
            baseQty,
            baseUnitCostPaisa,
            item.batchNumber?.trim() || null,
            item.expiryDate?.trim() || null,
            purchaseId,
            `ক্রয় চালান ${invoiceNo}`,
            userId,
            ts,
            ts,
          ]
        );
      }

      await db.runAsync(
        `INSERT INTO ledger_entries
          (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
           reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'supplier', ?, 'PURCHASE_BILL', 0, ?, 'purchase', ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          input.supplierId,
          totals.grandTotalPaisa,
          purchaseId,
          `ক্রয় বিল ${invoiceNo}`,
          ts,
          ts,
          ts,
        ]
      );

      let remainingCap = appliedPaidPaisa;
      for (const payment of input.payments) {
        if (payment.amountPaisa <= 0 || remainingCap <= 0) continue;
        const allocated = Math.min(remainingCap, Math.round(payment.amountPaisa));
        remainingCap -= allocated;
        const paymentId = createUuid();

        await db.runAsync(
          `INSERT INTO payments
            (id, shop_id, party_type, party_id, reference_type, reference_id, direction,
             method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'supplier', ?, 'purchase', ?, 'out', ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            paymentId,
            shopId,
            input.supplierId,
            purchaseId,
            payment.method,
            allocated,
            `ক্রয় বাবদ পরিশোধ ${invoiceNo}`,
            ts,
            userId,
            ts,
            ts,
          ]
        );

        await db.runAsync(
          `INSERT INTO ledger_entries
            (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
             reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'supplier', ?, 'PURCHASE_PAYMENT', ?, 0, 'payment', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            input.supplierId,
            allocated,
            paymentId,
            `ক্রয় পরিশোধ ${invoiceNo}`,
            ts,
            ts,
            ts,
          ]
        );

        await db.runAsync(
          `INSERT INTO cashbook_entries
            (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
             reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'CASH_OUT', ?, ?, 'পণ্য ক্রয়', 'purchase', ?, ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            payment.method,
            allocated,
            purchaseId,
            invoiceNo,
            ts,
            userId,
            ts,
            ts,
          ]
        );
      }
    });

    return purchaseId;
  },

  async getPurchasesHistory(
    shopId: string,
    params?: { search?: string; filter?: string }
  ): Promise<readonly PurchaseListItem[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<PurchaseListSqlRow>(
      `SELECT p.id, p.invoice_no, p.supplier_id, sp.name AS supplier_name,
              sp.company_name, p.grand_total_paisa, p.paid_paisa,
              p.payment_status, p.status, p.purchased_at,
              (
                SELECT COUNT(*) FROM purchase_items pi
                WHERE pi.purchase_id = p.id AND pi.deleted_at IS NULL
              ) AS item_count
       FROM purchases p
       JOIN suppliers sp ON sp.id = p.supplier_id
       WHERE p.shop_id = ? AND p.deleted_at IS NULL
       ORDER BY p.purchased_at DESC
       LIMIT 100`,
      [shopId]
    );

    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();
    const filter = params?.filter ?? 'all';

    return rows
      .map((r) => {
        const total = Math.round(r.grand_total_paisa);
        const paid = Math.round(r.paid_paisa);
        return {
          id: r.id,
          invoiceNo: r.invoice_no,
          supplierId: r.supplier_id,
          supplierName: r.supplier_name,
          companyName: r.company_name,
          grandTotalPaisa: total,
          paidPaisa: paid,
          payablePaisa: Math.max(0, total - paid),
          paymentStatus: r.payment_status as PaymentStatus,
          status: r.status as DocumentStatus,
          itemCount: Number(r.item_count ?? 0),
          purchasedAt: r.purchased_at,
        };
      })
      .filter((item) => {
        if (filter === 'paid' && item.paymentStatus !== 'paid') return false;
        if (filter === 'partial' && item.paymentStatus !== 'partial') {
          return false;
        }
        if (filter === 'due' && item.paymentStatus !== 'due') return false;
        if (
          filter === 'returned' &&
          item.status !== 'returned' &&
          item.status !== 'partial_return'
        ) {
          return false;
        }
        if (!query) return true;
        return (
          item.invoiceNo.toLowerCase().includes(query) ||
          item.supplierName.toLowerCase().includes(query) ||
          item.companyName.toLowerCase().includes(query)
        );
      });
  },

  async getPurchaseById(purchaseId: string): Promise<PurchaseDetail | null> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const row = await db.getFirstAsync<PurchaseDetailSqlRow>(
      `SELECT p.id, p.invoice_no, p.supplier_id, sp.name AS supplier_name,
              sp.company_name, sp.phone AS supplier_phone, p.subtotal_paisa,
              p.discount_paisa, p.tax_paisa, p.grand_total_paisa, p.paid_paisa,
              p.payment_status, p.status, p.note, p.purchased_at
       FROM purchases p
       JOIN suppliers sp ON sp.id = p.supplier_id
       WHERE p.id = ? AND p.deleted_at IS NULL`,
      [purchaseId]
    );

    if (!row) return null;

    const itemRows = await db.getAllAsync<PurchaseItemSqlRow>(
      `SELECT pi.id, pi.product_id, pi.product_name, pi.unit_name,
              pi.base_quantity, pi.display_quantity, pi.conversion_factor,
              pi.unit_cost_paisa, pi.discount_paisa, pi.net_total_paisa,
              pi.batch_number, pi.expiry_date,
              COALESCE((
                SELECT ABS(SUM(sm.quantity_delta))
                FROM stock_movements sm
                WHERE sm.reference_type = 'purchase_return'
                  AND sm.reference_id = p_ref.purchase_id
                  AND sm.product_id = pi.product_id
                  AND sm.deleted_at IS NULL
              ), 0) AS returned_base_qty,
              COALESCE((
                SELECT SUM(sm2.quantity_delta)
                FROM stock_movements sm2
                WHERE sm2.product_id = pi.product_id AND sm2.deleted_at IS NULL
              ), 0) AS current_stock
       FROM purchase_items pi
       CROSS JOIN (SELECT ? AS purchase_id) p_ref
       WHERE pi.purchase_id = ? AND pi.deleted_at IS NULL`,
      [purchaseId, purchaseId]
    );

    const items: PurchaseLineDetail[] = itemRows.map((item) => {
      const factor = Math.max(1, Number(item.conversion_factor ?? 1));
      const returnedBase = Math.max(0, Number(item.returned_base_qty ?? 0));
      const returnedDisplay = new Decimal(returnedBase)
        .div(factor)
        .toDecimalPlaces(4, Decimal.ROUND_HALF_UP)
        .toNumber();
      return {
        id: item.id,
        productId: item.product_id,
        productName: item.product_name,
        unitName: item.unit_name,
        displayQuantity: Number(item.display_quantity),
        baseQuantity: Number(item.base_quantity),
        conversionFactor: factor,
        unitCostPaisa: Math.round(item.unit_cost_paisa),
        discountPaisa: Math.round(item.discount_paisa),
        netTotalPaisa: Math.round(item.net_total_paisa),
        batchNumber: item.batch_number,
        expiryDate: item.expiry_date,
        returnedDisplayQuantity: returnedDisplay,
        currentProductStock: Number(item.current_stock ?? 0),
      };
    });

    const paymentRows = await db.getAllAsync<PurchasePaymentSqlRow>(
      `SELECT id, direction, method, amount_paisa, note, paid_at
       FROM payments
       WHERE (reference_type = 'purchase' OR reference_type = 'purchase_return')
         AND reference_id = ?
         AND deleted_at IS NULL
       ORDER BY paid_at DESC`,
      [purchaseId]
    );

    const payments: PurchasePaymentDetail[] = paymentRows.map((p) => ({
      id: p.id,
      direction: p.direction === 'in' ? 'in' : 'out',
      method: p.method as PaymentMethodCode,
      amountPaisa: Math.round(p.amount_paisa),
      note: p.note,
      paidAt: p.paid_at,
    }));

    const total = Math.round(row.grand_total_paisa);
    const paid = Math.round(row.paid_paisa);

    return {
      id: row.id,
      invoiceNo: row.invoice_no,
      supplierId: row.supplier_id,
      supplierName: row.supplier_name,
      companyName: row.company_name,
      supplierPhone: row.supplier_phone,
      subtotalPaisa: Math.round(row.subtotal_paisa),
      discountPaisa: Math.round(row.discount_paisa),
      taxPaisa: Math.round(row.tax_paisa),
      grandTotalPaisa: total,
      paidPaisa: paid,
      payablePaisa: Math.max(0, total - paid),
      paymentStatus: row.payment_status as PaymentStatus,
      status: row.status as DocumentStatus,
      note: row.note,
      itemCount: items.length,
      purchasedAt: row.purchased_at,
      items,
      payments,
    };
  },

  async payPurchaseInvoiceDue(
    shopId: string,
    userId: string,
    params: {
      purchaseId: string;
      method: PaymentMethodCode;
      amountPaisa: number;
      note?: string | null;
    }
  ): Promise<void> {
    const db = await getDatabase();
    const purchase = await this.getPurchaseById(params.purchaseId);
    if (!purchase) {
      throw new Error(
        biText('ক্রয় চালান খুঁজে পাওয়া যায়নি', 'Purchase invoice not found')
      );
    }

    const amount = Math.round(params.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'পরিশোধের পরিমাণ ০-এর বেশি হতে হবে',
          'Payment amount must be greater than 0'
        )
      );
    }

    const nextPaid = Math.min(
      purchase.grandTotalPaisa,
      purchase.paidPaisa + amount
    );
    const nextStatus = derivePaymentStatus(purchase.grandTotalPaisa, nextPaid);
    const ts = nowIso();
    const paymentId = createUuid();
    const noteText =
      params.note?.trim() || `${purchase.invoiceNo} দেনা পরিশোধ`;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE purchases SET paid_paisa = ?, payment_status = ?, updated_at = ? WHERE id = ?`,
        [nextPaid, nextStatus, ts, purchase.id]
      );

      await db.runAsync(
        `INSERT INTO payments
          (id, shop_id, party_type, party_id, reference_type, reference_id, direction,
           method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'supplier', ?, 'purchase', ?, 'out', ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          paymentId,
          shopId,
          purchase.supplierId,
          purchase.id,
          params.method,
          amount,
          noteText,
          ts,
          userId,
          ts,
          ts,
        ]
      );

      await db.runAsync(
        `INSERT INTO ledger_entries
          (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
           reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'supplier', ?, 'SUPPLIER_PAYMENT', ?, 0, 'payment', ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          purchase.supplierId,
          amount,
          paymentId,
          noteText,
          ts,
          ts,
          ts,
        ]
      );

      await db.runAsync(
        `INSERT INTO cashbook_entries
          (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
           reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'CASH_OUT', ?, ?, 'সাপ্লায়ার পরিশোধ', 'purchase', ?, ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          params.method,
          amount,
          purchase.id,
          `${purchase.invoiceNo} · ${purchase.companyName}`,
          ts,
          userId,
          ts,
          ts,
        ]
      );
    });
  },

  async returnPurchase(
    shopId: string,
    userId: string,
    input: ReturnPurchaseInput
  ): Promise<number> {
    const db = await getDatabase();
    const purchase = await this.getPurchaseById(input.purchaseId);
    if (!purchase) {
      throw new Error(
        biText('ক্রয় চালান খুঁজে পাওয়া যায়নি', 'Purchase invoice not found')
      );
    }

    const activeReturns = input.items.filter((i) => i.returnDisplayQuantity > 0);
    if (activeReturns.length === 0) {
      throw new Error(
        biText(
          'কমপক্ষে একটি পণ্যের রিটার্ন পরিমাণ দিন',
          'Enter return quantity for at least one product'
        )
      );
    }

    const allowNegative = await isNegativeStockAllowed(shopId);
    let totalReturnValuePaisa = 0;
    const movementsToInsert: {
      productId: string;
      baseQty: number;
      unitCostPaisa: number;
    }[] = [];

    for (const ret of activeReturns) {
      const orig = purchase.items.find((l) => l.id === ret.purchaseItemId);
      if (!orig) {
        throw new Error(biText('ক্রয় লাইন সঠিক নয়', 'Invalid purchase line'));
      }
      const remainingReturnable = Math.max(
        0,
        orig.displayQuantity - orig.returnedDisplayQuantity
      );
      if (ret.returnDisplayQuantity > remainingReturnable) {
        throw new Error(
          biText(
            `${orig.productName}-এর সর্বোচ্চ ${remainingReturnable} ${orig.unitName} ফেরত দেওয়া যাবে`,
            `Maximum returnable for ${orig.productName} is ${remainingReturnable}`
          )
        );
      }

      const baseQty = convertToBaseUnitQuantity(
        ret.returnDisplayQuantity,
        orig.conversionFactor
      );

      const stockCheck = canFulfillStock({
        currentQty: orig.currentProductStock,
        requestedBaseQty: baseQty,
        allowNegativeStock: allowNegative,
      });
      if (!stockCheck.allowed) {
        throw new Error(
          biText(
            `${orig.productName}-এর স্টকে পর্যাপ্ত পরিমাণ নেই`,
            `Insufficient stock for ${orig.productName}`
          )
        );
      }

      const lineCredit = calculateReturnLineRefundPaisa({
        originalLineNetPaisa: orig.netTotalPaisa,
        originalSubtotalPaisa: purchase.subtotalPaisa,
        originalGrandTotalPaisa: purchase.grandTotalPaisa,
        originalQty: orig.displayQuantity,
        returnQty: ret.returnDisplayQuantity,
      });
      totalReturnValuePaisa += lineCredit;

      movementsToInsert.push({
        productId: orig.productId,
        baseQty,
        unitCostPaisa: Math.round(orig.unitCostPaisa / orig.conversionFactor),
      });
    }

    const allReturned = purchase.items.every((orig) => {
      const ret = activeReturns.find((r) => r.purchaseItemId === orig.id);
      return (
        orig.returnedDisplayQuantity + (ret?.returnDisplayQuantity ?? 0) >=
        orig.displayQuantity
      );
    });

    const nextDocStatus: DocumentStatus = allReturned
      ? 'returned'
      : 'partial_return';
    const ts = nowIso();
    const cashReceived = Math.min(
      totalReturnValuePaisa,
      Math.max(0, Math.round(input.cashRefundReceivedPaisa))
    );

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE purchases SET status = ?, updated_at = ? WHERE id = ?`,
        [nextDocStatus, ts, purchase.id]
      );

      for (const mv of movementsToInsert) {
        await db.runAsync(
          `INSERT INTO stock_movements
            (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
             batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 'RETURN_OUT', ?, ?, NULL, NULL, 'purchase_return', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            mv.productId,
            -mv.baseQty,
            mv.unitCostPaisa,
            purchase.id,
            `ক্রয় রিটার্ন (${purchase.invoiceNo}): ${input.note.trim()}`,
            userId,
            ts,
            ts,
          ]
        );
      }

      await db.runAsync(
        `INSERT INTO ledger_entries
          (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
           reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'supplier', ?, 'PURCHASE_RETURN_DEBIT', ?, ?, 'purchase_return', ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          purchase.supplierId,
          totalReturnValuePaisa,
          cashReceived,
          purchase.id,
          `ক্রয় রিটার্ন (${purchase.invoiceNo}): ${input.note.trim()}`,
          ts,
          ts,
          ts,
        ]
      );

      if (cashReceived > 0) {
        const paymentId = createUuid();
        await db.runAsync(
          `INSERT INTO payments
            (id, shop_id, party_type, party_id, reference_type, reference_id, direction,
             method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'supplier', ?, 'purchase_return', ?, 'in', ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            paymentId,
            shopId,
            purchase.supplierId,
            purchase.id,
            input.refundMethod,
            cashReceived,
            `ক্রয় রিটার্ন নগদ প্রাপ্তি ${purchase.invoiceNo}`,
            ts,
            userId,
            ts,
            ts,
          ]
        );

        await db.runAsync(
          `INSERT INTO cashbook_entries
            (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
             reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'CASH_IN', ?, ?, 'ক্রয় রিটার্ন ফেরত', 'purchase_return', ?, ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            input.refundMethod,
            cashReceived,
            purchase.id,
            `${purchase.invoiceNo} · ${input.note.trim()}`,
            ts,
            userId,
            ts,
            ts,
          ]
        );
      }
    });

    return totalReturnValuePaisa;
  },
};
