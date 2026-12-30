export interface AuditFields {
  readonly id: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: string | null;
}

export type PartyType = 'customer' | 'supplier';

export type PaymentStatus = 'paid' | 'partial' | 'due';

export type DocumentStatus = 'completed' | 'returned' | 'partial_return' | 'void';

export type StockMovementType =
  | 'OPENING'
  | 'PURCHASE'
  | 'SALE'
  | 'RETURN_IN'
  | 'RETURN_OUT'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT';

export type LedgerEntryType =
  | 'SALE_CHARGE'
  | 'SALE_PAYMENT'
  | 'SALE_RETURN_CREDIT'
  | 'KHATA_DUE'
  | 'PURCHASE_BILL'
  | 'PURCHASE_PAYMENT'
  | 'PURCHASE_RETURN_DEBIT'
  | 'DUE_COLLECTION'
  | 'SUPPLIER_PAYMENT'
  | 'OPENING_BALANCE';

export type CashbookEntryType = 'CASH_IN' | 'CASH_OUT' | 'OPENING';
