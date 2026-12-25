import { Decimal } from 'decimal.js';

export interface SaleLineCalculationInput {
  readonly quantity: number;
  readonly unitPricePaisa: number;
  readonly lineDiscountPaisa?: number;
}

export type DiscountMode = 'fixed' | 'percent';

export interface InvoiceTotalsInput {
  readonly lines: readonly SaleLineCalculationInput[];
  readonly orderDiscountMode?: DiscountMode;
  readonly orderDiscountValue?: number;
  readonly taxRatePercent?: number;
  readonly roundToTaka?: boolean;
}

export interface InvoiceTotalsResult {
  readonly subtotalPaisa: number;
  readonly orderDiscountPaisa: number;
  readonly taxablePaisa: number;
  readonly taxPaisa: number;
  readonly rawTotalPaisa: number;
  readonly roundOffPaisa: number;
  readonly grandTotalPaisa: number;
}

export function roundToPaisa(value: Decimal.Value): number {
  return new Decimal(value).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function calculateLineItemGrossPaisa(
  quantity: number,
  unitPricePaisa: number
): number {
  const qty = new Decimal(Math.max(0, quantity));
  const price = new Decimal(Math.max(0, unitPricePaisa));
  return roundToPaisa(qty.mul(price));
}

export function calculateLineItemNetPaisa(
  input: SaleLineCalculationInput
): number {
  const gross = calculateLineItemGrossPaisa(input.quantity, input.unitPricePaisa);
  const discount = Math.max(0, Math.round(input.lineDiscountPaisa ?? 0));
  return Math.max(0, gross - discount);
}

export function calculateOrderDiscountPaisa(
  subtotalPaisa: number,
  mode: DiscountMode = 'fixed',
  value = 0
): number {
  if (subtotalPaisa <= 0 || value <= 0) {
    return 0;
  }
  if (mode === 'percent') {
    const cappedPercent = Math.min(100, Math.max(0, value));
    const computed = roundToPaisa(
      new Decimal(subtotalPaisa).mul(cappedPercent).div(100)
    );
    return Math.min(subtotalPaisa, computed);
  }
  return Math.min(subtotalPaisa, Math.round(value));
}

export function calculateInvoiceTotals(
  input: InvoiceTotalsInput
): InvoiceTotalsResult {
  const subtotalPaisa = input.lines.reduce(
    (acc, line) => acc + calculateLineItemNetPaisa(line),
    0
  );

  const orderDiscountPaisa = calculateOrderDiscountPaisa(
    subtotalPaisa,
    input.orderDiscountMode ?? 'fixed',
    input.orderDiscountValue ?? 0
  );

  const taxablePaisa = Math.max(0, subtotalPaisa - orderDiscountPaisa);
  const taxRate = Math.max(0, input.taxRatePercent ?? 0);
  const taxPaisa =
    taxRate > 0
      ? roundToPaisa(new Decimal(taxablePaisa).mul(taxRate).div(100))
      : 0;

  const rawTotalPaisa = taxablePaisa + taxPaisa;

  if (!input.roundToTaka) {
    return {
      subtotalPaisa,
      orderDiscountPaisa,
      taxablePaisa,
      taxPaisa,
      rawTotalPaisa,
      roundOffPaisa: 0,
      grandTotalPaisa: rawTotalPaisa,
    };
  }

  const grandTotalPaisa =
    new Decimal(rawTotalPaisa)
      .div(100)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
      .mul(100)
      .toNumber();

  return {
    subtotalPaisa,
    orderDiscountPaisa,
    taxablePaisa,
    taxPaisa,
    rawTotalPaisa,
    roundOffPaisa: grandTotalPaisa - rawTotalPaisa,
    grandTotalPaisa,
  };
}

export function calculateReturnLineRefundPaisa(params: {
  readonly originalLineNetPaisa: number;
  readonly originalSubtotalPaisa: number;
  readonly originalGrandTotalPaisa: number;
  readonly originalQty: number;
  readonly returnQty: number;
}): number {
  const {
    originalLineNetPaisa,
    originalSubtotalPaisa,
    originalGrandTotalPaisa,
    originalQty,
    returnQty,
  } = params;

  if (originalQty <= 0 || returnQty <= 0 || originalSubtotalPaisa <= 0) {
    return 0;
  }

  const safeReturnQty = Math.min(originalQty, returnQty);
  const lineRatio = new Decimal(safeReturnQty).div(originalQty);
  const lineShareOfInvoice = new Decimal(originalLineNetPaisa).div(
    originalSubtotalPaisa
  );
  const proportionalRefund = new Decimal(originalGrandTotalPaisa)
    .mul(lineShareOfInvoice)
    .mul(lineRatio);

  return Math.max(0, roundToPaisa(proportionalRefund));
}
