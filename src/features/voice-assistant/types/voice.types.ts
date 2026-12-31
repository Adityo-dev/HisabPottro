import type { PaymentMethodCode } from '@/lib/constants/app';

export type VoiceIntentKind =
  | 'today_summary'
  | 'period_report'
  | 'top_selling_products'
  | 'least_selling_products'
  | 'period_comparison'
  | 'expense_summary'
  | 'cashbook_summary'
  | 'recent_transactions'
  | 'low_stock'
  | 'expiry_alert'
  | 'customer_due'
  | 'supplier_payable'
  | 'product_check'
  | 'create_expense'
  | 'add_expense'
  | 'collect_due'
  | 'add_customer_due'
  | 'pay_supplier'
  | 'general_analytics'
  | 'unknown';

export type PendingVoiceAction =
  | {
      readonly kind: 'create_expense';
      readonly categoryId?: string;
      readonly categoryName?: string;
      readonly title: string;
      readonly amountPaisa: number;
      readonly paymentMethod: PaymentMethodCode;
      readonly summaryText: string;
    }
  | {
      readonly kind: 'collect_due';
      readonly customerId: string;
      readonly customerName: string;
      readonly currentDuePaisa: number;
      readonly amountPaisa: number;
      readonly method: PaymentMethodCode;
      readonly summaryText: string;
    }
  | {
      readonly kind: 'add_customer_due';
      readonly customerId: string;
      readonly customerName: string;
      readonly currentDuePaisa: number;
      readonly amountPaisa: number;
      readonly summaryText: string;
    }
  | {
      readonly kind: 'pay_supplier';
      readonly supplierId: string;
      readonly supplierName: string;
      readonly currentPayablePaisa: number;
      readonly amountPaisa: number;
      readonly method: PaymentMethodCode;
      readonly summaryText: string;
    };

export interface VoiceConversationTurn {
  readonly role: 'user' | 'model';
  readonly text: string;
}

export interface VoiceSpeakResponse {
  readonly audioBase64: string | null;
  readonly mimeType: string | null;
  readonly spokenText: string;
  readonly model: string | null;
  readonly quotaExhausted?: boolean;
}

export interface VoiceResolutionResult {
  readonly intent: VoiceIntentKind;
  readonly recognizedText: string;
  readonly replyText: string;
  readonly spokenText?: string;
  readonly source?: 'gemini' | 'rule';
  readonly pendingAction: PendingVoiceAction | null;
}

export interface VoiceCapabilities {
  readonly voiceAssistantEnabled: boolean;
  readonly aiSpeechEnabled: boolean;
  readonly neuralVoiceEnabled?: boolean;
  readonly model: string;
  readonly supportedIntents: readonly VoiceIntentKind[];
}

export interface VoiceCommandHistoryItem {
  readonly id: string;
  readonly commandText: string;
  readonly recognizedText: string;
  readonly replyText: string;
  readonly intent: VoiceIntentKind;
  readonly actionExecuted: boolean;
  readonly createdAt: string;
}

export interface VoicePresetCommand {
  readonly id: string;
  readonly label: string;
  readonly commandText: string;
  readonly hint: string;
}
