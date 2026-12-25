import {
  calculateStockValuePaisa,
  calculateWeightedAverageCostPaisa,
  canFulfillStock,
  convertToBaseUnitQuantity,
} from '@/lib/utils/calculations/inventory.calculation';
import {
  calculateChangeAmountPaisa,
  calculateDueAmountPaisa,
  calculatePaidAmountPaisa,
  derivePaymentStatus,
} from '@/lib/utils/calculations/payment.calculation';
import {
  calculateGrossProfitPaisa,
  calculateLineGrossProfitPaisa,
  calculateNetProfitPaisa,
  calculateProfitMarginPercent,
} from '@/lib/utils/calculations/profit.calculation';
import {
  calculateInvoiceTotals,
  calculateLineItemNetPaisa,
  calculateReturnLineRefundPaisa,
} from '@/lib/utils/calculations/sales.calculation';

describe('Sales and return calculations', () => {
  it('computes line net, order discount before tax, and exact integer paisa totals', () => {
    const line1 = calculateLineItemNetPaisa({
      quantity: 2.5,
      unitPricePaisa: 12000,
      lineDiscountPaisa: 1000,
    });
    expect(line1).toBe(29000);

    const totals = calculateInvoiceTotals({
      lines: [
        { quantity: 2.5, unitPricePaisa: 12000, lineDiscountPaisa: 1000 },
        { quantity: 1, unitPricePaisa: 21000 },
      ],
      orderDiscountMode: 'percent',
      orderDiscountValue: 10,
      taxRatePercent: 5,
    });

    // subtotal = 29000 + 21000 = 50000
    // 10% order discount = 5000 -> taxable = 45000
    // 5% tax on 45000 = 2250 -> grandTotal = 47250
    expect(totals.subtotalPaisa).toBe(50000);
    expect(totals.orderDiscountPaisa).toBe(5000);
    expect(totals.taxablePaisa).toBe(45000);
    expect(totals.taxPaisa).toBe(2250);
    expect(totals.grandTotalPaisa).toBe(47250);
  });

  it('supports optional round-to-taka cleanly', () => {
    const totals = calculateInvoiceTotals({
      lines: [{ quantity: 1, unitPricePaisa: 10060 }],
      roundToTaka: true,
    });
    expect(totals.rawTotalPaisa).toBe(10060);
    expect(totals.grandTotalPaisa).toBe(10100);
    expect(totals.roundOffPaisa).toBe(40);
  });

  it('calculates pro-rata return refund including invoice discount and tax', () => {
    const refund = calculateReturnLineRefundPaisa({
      originalLineNetPaisa: 20000,
      originalSubtotalPaisa: 40000,
      originalGrandTotalPaisa: 38000,
      originalQty: 4,
      returnQty: 1,
    });
    expect(refund).toBe(4750);
  });
});

describe('Payment and due calculations', () => {
  it('derives paid, due, change, and payment status deterministically', () => {
    const paid = calculatePaidAmountPaisa([
      { amountPaisa: 15000 },
      { amountPaisa: 10000 },
    ]);
    expect(paid).toBe(25000);
    expect(calculateDueAmountPaisa(40000, paid)).toBe(15000);
    expect(derivePaymentStatus(40000, paid)).toBe('partial');
    expect(derivePaymentStatus(40000, 0)).toBe('due');
    expect(derivePaymentStatus(40000, 40000)).toBe('paid');
    expect(calculateChangeAmountPaisa(35000, 50000)).toBe(15000);
  });
});

describe('Inventory and weighted average cost calculations', () => {
  it('computes unit conversions, stock value, WAC, and negative stock policy', () => {
    expect(convertToBaseUnitQuantity(3, 12)).toBe(36);
    expect(calculateStockValuePaisa(10, 34500)).toBe(345000);

    const nextWac = calculateWeightedAverageCostPaisa({
      existingQty: 10,
      existingAvgCostPaisa: 10000,
      incomingQty: 10,
      incomingUnitCostPaisa: 12000,
    });
    expect(nextWac).toBe(11000);

    expect(
      canFulfillStock({
        currentQty: 5,
        requestedBaseQty: 6,
        allowNegativeStock: false,
      })
    ).toEqual({ allowed: false, remainingQty: -1 });

    expect(
      canFulfillStock({
        currentQty: 5,
        requestedBaseQty: 6,
        allowNegativeStock: true,
      })
    ).toEqual({ allowed: true, remainingQty: -1 });
  });
});

describe('Profit and margin calculations', () => {
  it('computes line gross profit, net profit, and margin percentage', () => {
    const lineProfit = calculateLineGrossProfitPaisa({
      netRevenuePaisa: 38000,
      costSnapshotPaisa: 34500,
      baseQuantity: 1,
    });
    expect(lineProfit).toBe(3500);

    const gross = calculateGrossProfitPaisa(500000, 380000);
    const net = calculateNetProfitPaisa(gross, 45000);
    expect(gross).toBe(120000);
    expect(net).toBe(75000);
    expect(calculateProfitMarginPercent(net, 500000)).toBe(15);
  });
});
