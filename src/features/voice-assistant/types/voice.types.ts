export type VoiceIntentKind =
  | 'today_summary'
  | 'low_stock'
  | 'customer_due'
  | 'product_check'
  | 'add_expense'
  | 'unknown';

export interface PendingVoiceAction {
  readonly kind: 'create_expense';
  readonly title: string;
  readonly amountPaisa: number;
  readonly summaryText: string;
}

export interface VoiceResolutionResult {
  readonly intent: VoiceIntentKind;
  readonly recognizedText: string;
  readonly replyText: string;
  readonly pendingAction: PendingVoiceAction | null;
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
