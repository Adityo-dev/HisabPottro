import { useQuery } from '@tanstack/react-query';

import { tokenStorage } from '@/lib/api/tokenStorage';
import { useSessionStore } from '@/lib/stores/session.store';

import { voiceRepository } from '../repository/voiceRepository';
import type { VoiceCapabilities } from '../types/voice.types';

const DEFAULT_CAPABILITIES: VoiceCapabilities = {
  voiceAssistantEnabled: true,
  aiSpeechEnabled: false,
  neuralVoiceEnabled: false,
  model: 'rule-engine',
  supportedIntents: [
    'today_summary',
    'period_report',
    'top_selling_products',
    'least_selling_products',
    'period_comparison',
    'expense_summary',
    'cashbook_summary',
    'recent_transactions',
    'low_stock',
    'expiry_alert',
    'customer_due',
    'supplier_payable',
    'product_check',
    'create_expense',
    'collect_due',
    'add_customer_due',
    'pay_supplier',
    'general_analytics',
  ],
};

export function useVoiceCapabilitiesQuery() {
  const shopId = useSessionStore((s) => s.currentShopId);

  return useQuery({
    queryKey: ['voice-capabilities', shopId ?? 'none'] as const,
    queryFn: async (): Promise<VoiceCapabilities> => {
      const hasToken =
        Boolean(tokenStorage.getAccessToken()) ||
        Boolean(await tokenStorage.getRefreshToken());
      if (!hasToken) {
        return DEFAULT_CAPABILITIES;
      }
      return voiceRepository.getCapabilities();
    },
    placeholderData: DEFAULT_CAPABILITIES,
    staleTime: 60_000,
  });
}
