import { httpClient } from '@/lib/api/httpClient';
import type { AppLocale } from '@/lib/stores/session.store';

import type {
  PendingVoiceAction,
  VoiceCapabilities,
  VoiceConversationTurn,
  VoiceResolutionResult,
  VoiceSpeakResponse,
} from '../types/voice.types';

export interface InterpretVoiceRequest {
  readonly text?: string;
  readonly audioBase64?: string;
  readonly mimeType?: string;
  readonly locale: AppLocale;
  readonly recentTurns?: readonly VoiceConversationTurn[];
}

export interface ExecuteVoiceResponse {
  readonly executed: boolean;
  readonly kind: PendingVoiceAction['kind'];
  readonly entityId: string;
}

export const voiceRepository = {
  getCapabilities(): Promise<VoiceCapabilities> {
    return httpClient.get<VoiceCapabilities>('/api/v1/voice/capabilities');
  },

  interpretCommand(input: InterpretVoiceRequest): Promise<VoiceResolutionResult> {
    return httpClient.post<VoiceResolutionResult>(
      '/api/v1/voice/interpret',
      {
        ...(input.text?.trim() ? { text: input.text.trim() } : {}),
        ...(input.audioBase64 ? { audioBase64: input.audioBase64 } : {}),
        ...(input.mimeType ? { mimeType: input.mimeType } : {}),
        locale: input.locale,
        ...(input.recentTurns?.length ? { recentTurns: input.recentTurns } : {}),
      },
      { timeoutMs: 30_000 }
    );
  },

  synthesizeSpeech(input: {
    readonly text: string;
    readonly locale: AppLocale;
  }): Promise<VoiceSpeakResponse> {
    return httpClient.post<VoiceSpeakResponse>(
      '/api/v1/voice/speak',
      {
        text: input.text,
        locale: input.locale,
      },
      { timeoutMs: 18_000 }
    );
  },

  executeAction(action: PendingVoiceAction): Promise<ExecuteVoiceResponse> {
    switch (action.kind) {
      case 'create_expense':
        if (!action.categoryId) {
          throw new Error('খরচের খাত নির্ধারিত নেই');
        }
        return httpClient.post<ExecuteVoiceResponse>('/api/v1/voice/execute', {
          kind: 'create_expense',
          categoryId: action.categoryId,
          title: action.title,
          amountPaisa: action.amountPaisa,
          paymentMethod: action.paymentMethod,
        });

      case 'collect_due':
        return httpClient.post<ExecuteVoiceResponse>('/api/v1/voice/execute', {
          kind: 'collect_due',
          customerId: action.customerId,
          amountPaisa: action.amountPaisa,
          method: action.method,
        });

      case 'add_customer_due':
        return httpClient.post<ExecuteVoiceResponse>('/api/v1/voice/execute', {
          kind: 'add_customer_due',
          customerId: action.customerId,
          amountPaisa: action.amountPaisa,
        });

      case 'pay_supplier':
        return httpClient.post<ExecuteVoiceResponse>('/api/v1/voice/execute', {
          kind: 'pay_supplier',
          supplierId: action.supplierId,
          amountPaisa: action.amountPaisa,
          method: action.method,
        });
    }
  },
};
