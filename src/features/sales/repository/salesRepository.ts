import { Decimal } from 'decimal.js';

import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DocumentStatus, PaymentStatus } from '@/lib/types/common.types';
import {
  canFulfillStock,
  convertToBaseUnitQuantity,
} from '@/lib/utils/calculations/inventory.calculation';
import {
  calculateDueAmountPaisa,
  calculatePaidAmountPaisa,
  derivePaymentStatus,
} from '@/lib/utils/calculations/payment.calculation';
import {
  calculateInvoiceTotals,
  calculateLineItemNetPaisa,
  calculateReturnLineRefundPaisa,
} from '@/lib/utils/calculations/sales.calculation';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  CreateSaleInput,
  PosProductOption,
  ReturnSaleInput,
  SaleDetail,
  SaleLineDetail,
  SaleListItem,
  SalePaymentDetail,
  ShopCheckoutSettings,
} from '../types/sales.types';

interface PosProductSqlRow {
  id: string;
  category_id: string;
  category_name: string | null;
  name: string;
  sku: string;
  barcode: string | null;
  base_unit: string;
  pack_unit: string | null;
  pack_conversion_factor: number;
  purchase_price_paisa: number;
  selling_price_paisa: number;
  wholesale_price_paisa: number;
  min_stock: number;
  current_stock: number | null;
}

interface SaleListSqlRow {
  id: string;
  invoice_no: string;
  customer_id: string | null;
  customer_name: string | null;
  grand_total_paisa: number;
  paid_paisa: number;
  payment_status: string;
  status: string;
  item_count: number | null;
  sold_at: string;
}

interface SaleDetailSqlRow {
  id: string;
  invoice_no: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  shop_name: string;
  shop_phone: string;
  shop_address: string;
  subtotal_paisa: number;
  discount_paisa: number;
  tax_paisa: number;
  round_off_paisa: number;
  grand_total_paisa: number;
  paid_paisa: number;
  payment_status: string;
  status: string;
  note: string | null;
  sold_at: string;
}

interface SaleItemSqlRow {
  id: string;
  product_id: string;
  product_name: string;
  unit_name: string;
  base_quantity: number;
  display_quantity: number;
  conversion_factor: number;
  unit_price_paisa: number;
  cost_price_paisa: number;
  discount_paisa: number;
  net_total_paisa: number;
  returned_base_qty: number | null;
}

interface SalePaymentSqlRow {
  id: string;
  direction: string;
  method: string;
  amount_paisa: number;
  note: string | null;
  paid_at: string;
}

export const salesRepository = {
  async getShopCheckoutSettings(shopId: string): Promise<ShopCheckoutSettings> {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      allow_negative_stock: number;
      default_tax_percent: number;
      round_to_taka: number;
      receipt_width_mm: number;
    }>(
      `SELECT allow_negative_stock, default_tax_percent, round_to_taka, receipt_width_mm
       FROM shop_settings
       WHERE shop_id = ? AND deleted_at IS NULL`,
      [shopId]
    );
    return {
      allowNegativeStock: row?.allow_negative_stock === 1,
      defaultTaxPercent: Number(row?.default_tax_percent ?? 0),
      roundToTaka: row?.round_to_taka === 1,
      receiptWidthMm: Number(row?.receipt_width_mm ?? 58),
    };
  },

  async getPosProducts(
    shopId: string,
    params?: { search?: string; categoryId?: string | null }
  ): Promise<readonly PosProductOption[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<PosProductSqlRow>(
      `SELECT p.id, p.category_id, c.name AS category_name, p.name, p.sku, p.barcode,
              p.base_unit, p.pack_unit, p.pack_conversion_factor,
              p.purchase_price_paisa, p.selling_price_paisa, p.wholesale_price_paisa,
              p.min_stock,
              COALESCE((
                SELECT SUM(sm.quantity_delta)
                FROM stock_movements sm
                WHERE sm.product_id = p.id AND sm.deleted_at IS NULL
              ), 0) AS current_stock
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.shop_id = ? AND p.deleted_at IS NULL AND p.status = 'active'
       ORDER BY p.name ASC`,
      [shopId]
    );

    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();

    return rows
      .map((r) => ({
        id: r.id,
        categoryId: r.category_id,
        categoryName: r.category_name ?? 'অন্যান্য',
        name: r.name,
        sku: r.sku,
        barcode: r.barcode,
        baseUnit: r.base_unit,
        packUnit: r.pack_unit,
        packConversionFactor: Number(r.pack_conversion_factor ?? 1),
        purchasePricePaisa: Math.round(r.purchase_price_paisa),
        sellingPricePaisa: Math.round(r.selling_price_paisa),
        wholesalePricePaisa: Math.round(r.wholesale_price_paisa),
        minStock: Number(r.min_stock ?? 0),
        currentStock: Number(r.current_stock ?? 0),
      }))
      .filter((item) => {
        if (params?.categoryId && item.categoryId !== params.categoryId) {
          return false;
        }
        if (!query) return true;
        return (
          item.name.toLowerCase().includes(query) ||
          item.sku.toLowerCase().includes(query) ||
          (item.barcode?.toLowerCase().includes(query) ?? false)
        );
      });
  },

  async createSale(
    shopId: string,
    userId: string,
    input: CreateSaleInput
  ): Promise<string> {
    if (input.items.length === 0) {
      throw new Error(
        biText(
          'বিক্রির জন্য কমপক্ষে একটি পণ্য যোগ করুন',
          'Add at least one item to complete the sale'
        )
      );
    }

    const db = await getDatabase();
    const settings = await this.getShopCheckoutSettings(shopId);

    const totals = calculateInvoiceTotals({
      lines: input.items.map((item) => ({
        quantity: item.displayQuantity,
        unitPricePaisa: item.unitPricePaisa,
        lineDiscountPaisa: item.lineDiscountPaisa,
      })),
      orderDiscountMode: input.orderDiscountMode,
      orderDiscountValue: input.orderDiscountValue,
      taxRatePercent: input.taxRatePercent,
      roundToTaka: input.roundToTaka,
    });

    const tenderedPaisa = calculatePaidAmountPaisa(input.payments);
    const appliedPaidPaisa = Math.min(totals.grandTotalPaisa, tenderedPaisa);
    const duePaisa = calculateDueAmountPaisa(
      totals.grandTotalPaisa,
      appliedPaidPaisa
    );

    if (duePaisa > 0 && !input.customerId) {
      throw new Error(
        biText(
          'বাকি বিক্রির জন্য একজন কাস্টমার নির্বাচন করুন',
          'Select a customer for credit sale'
        )
      );
    }

    for (const item of input.items) {
      const requestedBaseQty = convertToBaseUnitQuantity(
        item.displayQuantity,
        item.conversionFactor
      );
      const stockRow = await db.getFirstAsync<{ total_stock: number | null }>(
        `SELECT SUM(quantity_delta) AS total_stock FROM stock_movements
         WHERE product_id = ? AND deleted_at IS NULL`,
        [item.productId]
      );
      const currentStock = Number(stockRow?.total_stock ?? 0);
      const stockCheck = canFulfillStock({
        currentQty: currentStock,
        requestedBaseQty,
        allowNegativeStock: settings.allowNegativeStock,
      });
      if (!stockCheck.allowed) {
        throw new Error(
          biText(
            `${item.productName}-এর পর্যাপ্ত স্টক নেই`,
            `Insufficient stock for ${item.productName}`
          )
        );
      }
    }

    const countRow = await db.getFirstAsync<{ total_sales: number }>(
      `SELECT COUNT(*) AS total_sales FROM sales WHERE shop_id = ?`,
      [shopId]
    );
    const nextNumber = (countRow?.total_sales ?? 0) + 1;
    const invoiceNo = `INV-${String(nextNumber).padStart(4, '0')}`;

    const saleId = createUuid();
    const ts = nowIso();
    const paymentStatus = derivePaymentStatus(
      totals.grandTotalPaisa,
      appliedPaidPaisa
    );

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO sales
          (id, shop_id, invoice_no, customer_id, subtotal_paisa, discount_paisa, tax_paisa,
           round_off_paisa, grand_total_paisa, paid_paisa, payment_status, status, note,
           sold_by, sold_at, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?, ?, ?, NULL)`,
        [
          saleId,
          shopId,
          invoiceNo,
          input.customerId,
          totals.subtotalPaisa,
          totals.orderDiscountPaisa,
          totals.taxPaisa,
          totals.roundOffPaisa,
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
          unitPricePaisa: item.unitPricePaisa,
          lineDiscountPaisa: item.lineDiscountPaisa,
        });

        await db.runAsync(
          `INSERT INTO sale_items
            (id, sale_id, product_id, variant_id, product_name, unit_name, base_quantity,
             display_quantity, conversion_factor, unit_price_paisa, cost_price_paisa,
             discount_paisa, net_total_paisa, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            saleId,
            item.productId,
            item.variantId,
            item.productName,
            item.unitName,
            baseQty,
            item.displayQuantity,
            item.conversionFactor,
            item.unitPricePaisa,
            item.costPricePaisa,
            item.lineDiscountPaisa,
            netTotal,
            ts,
            ts,
          ]
        );

        await db.runAsync(
          `INSERT INTO stock_movements
            (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
             batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, 'SALE', ?, ?, NULL, NULL, 'sale', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            item.productId,
            item.variantId,
            -baseQty,
            item.costPricePaisa,
            saleId,
            `বিক্রি চালান ${invoiceNo}`,
            userId,
            ts,
            ts,
          ]
        );
      }

      if (input.customerId) {
        await db.runAsync(
          `INSERT INTO ledger_entries
            (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
             reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'customer', ?, 'SALE_CHARGE', ?, 0, 'sale', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            input.customerId,
            totals.grandTotalPaisa,
            saleId,
            `বিক্রি বিল ${invoiceNo}`,
            ts,
            ts,
            ts,
          ]
        );
      }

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
           VALUES (?, ?, ?, ?, 'sale', ?, 'in', ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            paymentId,
            shopId,
            input.customerId ? 'customer' : null,
            input.customerId,
            saleId,
            payment.method,
            allocated,
            `বিক্রি জমা ${invoiceNo}`,
            ts,
            userId,
            ts,
            ts,
          ]
        );

        if (input.customerId) {
          await db.runAsync(
            `INSERT INTO ledger_entries
              (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
               reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
             VALUES (?, ?, 'customer', ?, 'SALE_PAYMENT', 0, ?, 'payment', ?, ?, ?, ?, ?, NULL)`,
            [
              createUuid(),
              shopId,
              input.customerId,
              allocated,
              paymentId,
              `বিক্রি জমা ${invoiceNo}`,
              ts,
              ts,
              ts,
            ]
          );
        }

        await db.runAsync(
          `INSERT INTO cashbook_entries
            (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
             reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'CASH_IN', ?, ?, 'বিক্রি', 'sale', ?, ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            payment.method,
            allocated,
            saleId,
            invoiceNo,
            ts,
            userId,
            ts,
            ts,
          ]
        );
      }
    });

    return saleId;
  },

  async getSalesHistory(
    shopId: string,
    params?: { search?: string; filter?: string }
  ): Promise<readonly SaleListItem[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<SaleListSqlRow>(
      `SELECT s.id, s.invoice_no, s.customer_id, c.name AS customer_name,
              s.grand_total_paisa, s.paid_paisa, s.payment_status, s.status,
              s.sold_at,
              (
                SELECT COUNT(*) FROM sale_items si
                WHERE si.sale_id = s.id AND si.deleted_at IS NULL
              ) AS item_count
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE s.shop_id = ? AND s.deleted_at IS NULL
       ORDER BY s.sold_at DESC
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
          customerId: r.customer_id,
          customerName: r.customer_name ?? 'নগদ কাস্টমার',
          grandTotalPaisa: total,
          paidPaisa: paid,
          duePaisa: Math.max(0, total - paid),
          paymentStatus: r.payment_status as PaymentStatus,
          status: r.status as DocumentStatus,
          itemCount: Number(r.item_count ?? 0),
          soldAt: r.sold_at,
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
          item.customerName.toLowerCase().includes(query)
        );
      });
  },

  async getSaleById(saleId: string): Promise<SaleDetail | null> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const row = await db.getFirstAsync<SaleDetailSqlRow>(
      `SELECT s.id, s.invoice_no, s.customer_id, c.name AS customer_name,
              c.phone AS customer_phone, sh.name AS shop_name, sh.phone AS shop_phone,
              sh.address AS shop_address, s.subtotal_paisa, s.discount_paisa,
              s.tax_paisa, s.round_off_paisa, s.grand_total_paisa, s.paid_paisa,
              s.payment_status, s.status, s.note, s.sold_at
       FROM sales s
       JOIN shops sh ON sh.id = s.shop_id
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE s.id = ? AND s.deleted_at IS NULL`,
      [saleId]
    );

    if (!row) return null;

    const itemRows = await db.getAllAsync<SaleItemSqlRow>(
      `SELECT si.id, si.product_id, si.product_name, si.unit_name,
              si.base_quantity, si.display_quantity, si.conversion_factor,
              si.unit_price_paisa, si.cost_price_paisa, si.discount_paisa,
              si.net_total_paisa,
              COALESCE((
                SELECT SUM(sm.quantity_delta)
                FROM stock_movements sm
                WHERE sm.reference_type = 'sale_return'
                  AND sm.reference_id = s_id_ref.sale_id
                  AND sm.product_id = si.product_id
                  AND sm.deleted_at IS NULL
              ), 0) AS returned_base_qty
       FROM sale_items si
       CROSS JOIN (SELECT ? AS sale_id) s_id_ref
       WHERE si.sale_id = ? AND si.deleted_at IS NULL`,
      [saleId, saleId]
    );

    const items: SaleLineDetail[] = itemRows.map((item) => {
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
        unitPricePaisa: Math.round(item.unit_price_paisa),
        costPricePaisa: Math.round(item.cost_price_paisa),
        discountPaisa: Math.round(item.discount_paisa),
        netTotalPaisa: Math.round(item.net_total_paisa),
        returnedDisplayQuantity: returnedDisplay,
      };
    });

    const paymentRows = await db.getAllAsync<SalePaymentSqlRow>(
      `SELECT id, direction, method, amount_paisa, note, paid_at
       FROM payments
       WHERE (reference_type = 'sale' OR reference_type = 'sale_return')
         AND reference_id = ?
         AND deleted_at IS NULL
       ORDER BY paid_at DESC`,
      [saleId]
    );

    const payments: SalePaymentDetail[] = paymentRows.map((p) => ({
      id: p.id,
      direction: p.direction === 'out' ? 'out' : 'in',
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
      customerId: row.customer_id,
      customerName: row.customer_name ?? 'নগদ কাস্টমার',
      customerPhone: row.customer_phone,
      shopName: row.shop_name,
      shopPhone: row.shop_phone,
      shopAddress: row.shop_address,
      subtotalPaisa: Math.round(row.subtotal_paisa),
      discountPaisa: Math.round(row.discount_paisa),
      taxPaisa: Math.round(row.tax_paisa),
      roundOffPaisa: Math.round(row.round_off_paisa),
      grandTotalPaisa: total,
      paidPaisa: paid,
      duePaisa: Math.max(0, total - paid),
      paymentStatus: row.payment_status as PaymentStatus,
      status: row.status as DocumentStatus,
      note: row.note,
      itemCount: items.length,
      soldAt: row.sold_at,
      items,
      payments,
    };
  },

  async collectSaleInvoiceDue(
    shopId: string,
    userId: string,
    params: {
      saleId: string;
      method: PaymentMethodCode;
      amountPaisa: number;
      note?: string | null;
    }
  ): Promise<void> {
    const db = await getDatabase();
    const sale = await this.getSaleById(params.saleId);
    if (!sale) {
      throw new Error(biText('চালান খুঁজে পাওয়া যায়নি', 'Sale invoice not found'));
    }

    const amount = Math.round(params.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText('জমার পরিমাণ ০-এর বেশি হতে হবে', 'Payment amount must be greater than 0')
      );
    }

    const nextPaid = Math.min(sale.grandTotalPaisa, sale.paidPaisa + amount);
    const nextStatus = derivePaymentStatus(sale.grandTotalPaisa, nextPaid);
    const ts = nowIso();
    const paymentId = createUuid();
    const noteText =
      params.note?.trim() || `${sale.invoiceNo} বকেয়া পরিশোধ`;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE sales SET paid_paisa = ?, payment_status = ?, updated_at = ? WHERE id = ?`,
        [nextPaid, nextStatus, ts, sale.id]
      );

      await db.runAsync(
        `INSERT INTO payments
          (id, shop_id, party_type, party_id, reference_type, reference_id, direction,
           method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, 'sale', ?, 'in', ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          paymentId,
          shopId,
          sale.customerId ? 'customer' : null,
          sale.customerId,
          sale.id,
          params.method,
          amount,
          noteText,
          ts,
          userId,
          ts,
          ts,
        ]
      );

      if (sale.customerId) {
        await db.runAsync(
          `INSERT INTO ledger_entries
            (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
             reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'customer', ?, 'DUE_COLLECTION', 0, ?, 'payment', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            sale.customerId,
            amount,
            paymentId,
            noteText,
            ts,
            ts,
            ts,
          ]
        );
      }

      await db.runAsync(
        `INSERT INTO cashbook_entries
          (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
           reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'CASH_IN', ?, ?, 'বাকি আদায়', 'sale', ?, ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          params.method,
          amount,
          sale.id,
          `${sale.invoiceNo} · ${sale.customerName}`,
          ts,
          userId,
          ts,
          ts,
        ]
      );
    });
  },

  async returnSale(
    shopId: string,
    userId: string,
    input: ReturnSaleInput
  ): Promise<number> {
    const db = await getDatabase();
    const sale = await this.getSaleById(input.saleId);
    if (!sale) {
      throw new Error(biText('বিক্রির চালান পাওয়া যায়নি', 'Sale invoice not found'));
    }

    const activeReturns = input.items.filter((i) => i.returnDisplayQuantity > 0);
    if (activeReturns.length === 0) {
      throw new Error(
        biText(
          'রিটার্নের জন্য কমপক্ষে একটি পণ্যের পরিমাণ দিন',
          'Enter return quantity for at least one item'
        )
      );
    }

    let totalReturnValuePaisa = 0;
    const movementsToInsert: {
      productId: string;
      baseQty: number;
      unitCostPaisa: number;
    }[] = [];

    for (const ret of activeReturns) {
      const orig = sale.items.find((line) => line.id === ret.saleItemId);
      if (!orig) {
        throw new Error(biText('পণ্যের লাইন সঠিক নয়', 'Invalid invoice line'));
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

      const lineRefund = calculateReturnLineRefundPaisa({
        originalLineNetPaisa: orig.netTotalPaisa,
        originalSubtotalPaisa: sale.subtotalPaisa,
        originalGrandTotalPaisa: sale.grandTotalPaisa,
        originalQty: orig.displayQuantity,
        returnQty: ret.returnDisplayQuantity,
      });
      totalReturnValuePaisa += lineRefund;

      movementsToInsert.push({
        productId: orig.productId,
        baseQty: convertToBaseUnitQuantity(
          ret.returnDisplayQuantity,
          orig.conversionFactor
        ),
        unitCostPaisa: orig.costPricePaisa,
      });
    }

    const totalFullyReturned = sale.items.every((orig) => {
      const ret = activeReturns.find((r) => r.saleItemId === orig.id);
      const nextReturned =
        orig.returnedDisplayQuantity + (ret?.returnDisplayQuantity ?? 0);
      return nextReturned >= orig.displayQuantity;
    });

    const nextDocStatus: DocumentStatus = totalFullyReturned
      ? 'returned'
      : 'partial_return';
    const ts = nowIso();
    const cashRefund = Math.min(
      totalReturnValuePaisa,
      Math.max(0, Math.round(input.cashRefundPaisa))
    );

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE sales SET status = ?, updated_at = ? WHERE id = ?`,
        [nextDocStatus, ts, sale.id]
      );

      for (const mv of movementsToInsert) {
        await db.runAsync(
          `INSERT INTO stock_movements
            (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
             batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 'RETURN_IN', ?, ?, NULL, NULL, 'sale_return', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            mv.productId,
            mv.baseQty,
            mv.unitCostPaisa,
            sale.id,
            `রিটার্ন (${sale.invoiceNo}): ${input.note.trim()}`,
            userId,
            ts,
            ts,
          ]
        );
      }

      if (sale.customerId) {
        await db.runAsync(
          `INSERT INTO ledger_entries
            (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
             reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'customer', ?, 'SALE_RETURN_CREDIT', ?, ?, 'sale_return', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            sale.customerId,
            cashRefund,
            totalReturnValuePaisa,
            sale.id,
            `বিক্রি রিটার্ন (${sale.invoiceNo}): ${input.note.trim()}`,
            ts,
            ts,
            ts,
          ]
        );
      }

      if (cashRefund > 0) {
        const paymentId = createUuid();
        await db.runAsync(
          `INSERT INTO payments
            (id, shop_id, party_type, party_id, reference_type, reference_id, direction,
             method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, 'sale_return', ?, 'out', ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            paymentId,
            shopId,
            sale.customerId ? 'customer' : null,
            sale.customerId,
            sale.id,
            input.refundMethod,
            cashRefund,
            `বিক্রি রিটার্ন ফেরত ${sale.invoiceNo}`,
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
           VALUES (?, ?, 'CASH_OUT', ?, ?, 'বিক্রি রিটার্ন ফেরত', 'sale_return', ?, ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            shopId,
            input.refundMethod,
            cashRefund,
            sale.id,
            `${sale.invoiceNo} · ${input.note.trim()}`,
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
