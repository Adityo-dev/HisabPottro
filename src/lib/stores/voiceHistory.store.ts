import { create } from 'zustand';

import { createUuid, nowIso } from '@/lib/utils/ids';

import type { VoiceCommandHistoryItem } from '@/features/voice-assistant/types/voice.types';

interface VoiceHistoryState {
  readonly items: readonly VoiceCommandHistoryItem[];
  readonly addHistoryItem: (
    item: Omit<VoiceCommandHistoryItem, 'id' | 'createdAt'>
  ) => string;
  readonly markActionExecuted: (id: string) => void;
  readonly clearHistory: () => void;
}

export const useVoiceHistoryStore = create<VoiceHistoryState>((set) => ({
  items: [
    {
      id: 'voice-seed-1',
      commandText: 'আজকের বিক্রি ও লাভ কত',
      recognizedText: 'আজকের বিক্রি ও লাভ কত?',
      replyText:
        'ভয়েস অ্যাসিস্ট্যান্ট আপনার দোকানের লাইভ হিসাব দেখে উত্তর দিতে প্রস্তুত। মাইক চেপে বা নিচের যেকোনো প্রশ্ন বেছে নিয়ে চেষ্টা করুন।',
      intent: 'today_summary',
      actionExecuted: false,
      createdAt: '2026-12-30T08:30:00.000Z',
    },
  ],
  addHistoryItem: (item) => {
    const id = createUuid();
    set((state) => ({
      items: [
        {
          ...item,
          id,
          createdAt: nowIso(),
        },
        ...state.items,
      ].slice(0, 25),
    }));
    return id;
  },
  markActionExecuted: (id) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, actionExecuted: true } : item
      ),
    })),
  clearHistory: () => set({ items: [] }),
}));
